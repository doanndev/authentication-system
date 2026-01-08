export interface AuthPayload {
  userId: string;
  permissions: number; // bitmask
  roles: string[];
  iat?: number;
  exp?: number;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // seconds
  user: {
    id: string;
    roles: string[];
    permissions: string[]; // optional human-readable list for adapter
  } | null;
}

export interface User {
  id: string;
  identifier: string; // email/username
  passwordHash: string;
  roles: { id: string; name: string; permissions: number }[];
}

export interface AuthCoreConfig {
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessExpiresInSeconds: number;
    refreshExpiresInSeconds: number;
  };
  password: {
    saltRounds: number;
  };
}

export interface UserProvider {
  findById(id: string): Promise<User | null>;
  findByIdentifier(identifier: string): Promise<User | null>;
}

export interface TokenStoreRefreshRecord {
  tokenId: string;
  userId: string;
  revoked: boolean;
  replacedBy?: string | null;
  createdAt: number;
  lastUsedAt?: number;
}

export interface TokenStore {
  saveRefreshToken(record: TokenStoreRefreshRecord & { refreshToken: string }): Promise<void>;
  revokeRefreshToken(tokenId: string): Promise<void>;
  isRefreshTokenRevoked(tokenId: string): Promise<boolean>;
  // return stored record including the raw refreshToken so callers can inspect
  findRefreshRecord(tokenId: string): Promise<(TokenStoreRefreshRecord & { refreshToken: string }) | null>;
}

export interface PasswordService {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}

export interface AuthCore {
  login(identifier: string, password: string): Promise<AuthResult>;
  verifyAccessToken(token: string): Promise<AuthPayload>;
  refresh(refreshToken: string): Promise<AuthResult>;
  logout(refreshToken: string): Promise<void>;

  hasPermission(userPermission: number, requiredPermission: number): boolean;
}

export enum Permission {
  USER_READ = 1 << 0,
  USER_CREATE = 1 << 1,
  USER_UPDATE = 1 << 2,
  USER_DELETE = 1 << 3,
  ORDER_APPROVE = 1 << 4,
  ORDER_CANCEL = 1 << 5,
}
