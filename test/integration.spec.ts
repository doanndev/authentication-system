import { describe, it, expect } from 'vitest';
import { createBcryptPasswordService } from '../src/passwordService';
import { createInMemoryTokenStore } from '../src/inMemoryTokenStore';
import { createInMemoryUserProvider } from '../src/inMemoryUserProvider';
import { createAuthCore } from '../src/index';
import { AuthCoreConfig } from '../src/types';

describe('AuthCore integration', () => {
  it('login -> refresh -> logout flow', async () => {
    const passwordSvc = createBcryptPasswordService(4);
    const tokenStore = createInMemoryTokenStore();

    const plain = 'secret123';
    const hash = await passwordSvc.hash(plain);

    const users = [
      {
        id: 'u1',
        identifier: 'alice@example.com',
        passwordHash: hash,
        roles: [
          { id: 'r1', name: 'admin', permissions: 1 | 2 | 4 },
        ],
      },
    ];

    const userProvider = createInMemoryUserProvider(users as any);

    const config: AuthCoreConfig = {
      jwt: {
        accessSecret: 'access-secret',
        refreshSecret: 'refresh-secret',
        accessExpiresInSeconds: 60,
        refreshExpiresInSeconds: 60 * 60,
      },
      password: { saltRounds: 4 },
    };

    const core = createAuthCore({ config, userProvider, tokenStore, passwordService: passwordSvc });

    const login = await core.login('alice@example.com', plain);
    expect(login.accessToken).toBeTruthy();
    expect(login.refreshToken).toBeTruthy();

    // verify access token
    const payload = await core.verifyAccessToken(login.accessToken);
    expect(payload.userId).toBe('u1');

    // refresh
    const refreshed = await core.refresh(login.refreshToken);
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).toBeTruthy();
    expect(refreshed.refreshToken).not.toBe(login.refreshToken);

    // using the old refresh token should be treated as reuse
    await expect(core.refresh(login.refreshToken)).rejects.toThrow(/reuse/i);

    // logout revoke current refresh
    await core.logout(refreshed.refreshToken);
    await expect(core.refresh(refreshed.refreshToken)).rejects.toThrow();
  });
});
