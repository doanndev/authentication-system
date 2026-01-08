import { v4 as uuidv4 } from 'uuid';
import {
  AuthCore,
  AuthCoreConfig,
  AuthPayload,
  AuthResult,
  PasswordService,
  TokenStore,
  UserProvider,
  TokenStoreRefreshRecord,
} from './types';
import * as tokenService from './tokenService';

export function createAuthCore(opts: {
  config: AuthCoreConfig;
  userProvider: UserProvider;
  tokenStore: TokenStore;
  passwordService: PasswordService;
}): AuthCore {
  const { config, userProvider, tokenStore, passwordService } = opts;

  async function buildAuthResult(userId: string, roles: { id: string; name: string; permissions: number }[] | null): Promise<AuthResult> {
    const permissions = roles ? roles.reduce((acc, r) => acc | r.permissions, 0) : 0;
    const payload: AuthPayload = { userId, permissions, roles: roles ? roles.map(r => r.name) : [] };

    const accessToken = tokenService.signAccessToken(payload, config.jwt.accessSecret, config.jwt.accessExpiresInSeconds);

    const tokenId = uuidv4();
    const refreshToken = tokenService.signRefreshToken(tokenId, userId, config.jwt.refreshSecret, config.jwt.refreshExpiresInSeconds);

    const now = Date.now();
    const rec: TokenStoreRefreshRecord & { refreshToken: string } = {
      tokenId,
      userId,
      revoked: false,
      replacedBy: null,
      createdAt: now,
      refreshToken,
    } as any;

    await tokenStore.saveRefreshToken(rec);

    return {
      accessToken,
      refreshToken,
      expiresIn: config.jwt.accessExpiresInSeconds,
      user: userId
        ? {
            id: userId,
            roles: roles ? roles.map(r => r.name) : [],
            permissions: [],
          }
        : null,
    };
  }

  return {
    async login(identifier: string, password: string) {
      const user = await userProvider.findByIdentifier(identifier);
      if (!user) throw new Error('Invalid credentials');

      const ok = await passwordService.compare(password, user.passwordHash);
      if (!ok) throw new Error('Invalid credentials');

      return buildAuthResult(user.id, user.roles);
    },

    async verifyAccessToken(token: string) {
      try {
        return tokenService.verifyAccessToken(token, config.jwt.accessSecret);
      } catch (err) {
        throw new Error('Invalid token');
      }
    },

    async refresh(refreshToken: string) {
      // decode
      const decoded = tokenService.decodeRefreshToken(refreshToken, config.jwt.refreshSecret);
      const record = await tokenStore.findRefreshRecord(decoded.tokenId);
      if (!record) throw new Error('Invalid refresh token');

      if (record.revoked) {
        // possible reuse detection: revoke all tokens of user
        // naive approach: revoke the found token and throw special error
        throw new Error('Token reuse detected');
      }

      // rotate: create a new token, mark current replacedBy and revoke old
      const newTokenId = uuidv4();
      const newRefreshToken = tokenService.signRefreshToken(newTokenId, decoded.userId, config.jwt.refreshSecret, config.jwt.refreshExpiresInSeconds);

      // mark old token replacedBy and revoke
      record.revoked = true;
      record.replacedBy = newTokenId;
      await tokenStore.saveRefreshToken({ ...record, refreshToken: record.refreshToken });

      const now = Date.now();
      const newRecord: TokenStoreRefreshRecord & { refreshToken: string } = {
        tokenId: newTokenId,
        userId: decoded.userId,
        revoked: false,
        replacedBy: null,
        createdAt: now,
        refreshToken: newRefreshToken,
      } as any;

      await tokenStore.saveRefreshToken(newRecord);

      // build new access token
      // find user to get roles
      const user = await userProvider.findById(decoded.userId);
      const roles = user ? user.roles : null;

      const permissions = roles ? roles.reduce((acc, r) => acc | r.permissions, 0) : 0;
      const payload: AuthPayload = { userId: decoded.userId, permissions, roles: roles ? roles.map(r => r.name) : [] };

      const accessToken = tokenService.signAccessToken(payload, config.jwt.accessSecret, config.jwt.accessExpiresInSeconds);

      return {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: config.jwt.accessExpiresInSeconds,
        user: user
          ? {
              id: user.id,
              roles: roles ? roles.map(r => r.name) : [],
              permissions: [],
            }
          : null,
      };
    },

    async logout(refreshToken: string) {
      const decoded = tokenService.decodeRefreshToken(refreshToken, config.jwt.refreshSecret);
      await tokenStore.revokeRefreshToken(decoded.tokenId);
    },

    hasPermission(userPermission: number, requiredPermission: number) {
      return (userPermission & requiredPermission) === requiredPermission;
    },
  };
}
