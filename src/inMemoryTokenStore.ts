import { TokenStore, TokenStoreRefreshRecord } from './types';

export function createInMemoryTokenStore(): TokenStore {
  const map = new Map<string, TokenStoreRefreshRecord & { refreshToken: string }>();

  return {
    async saveRefreshToken(record) {
      map.set(record.tokenId, record);
    },
    async revokeRefreshToken(tokenId) {
      const rec = map.get(tokenId);
      if (rec) {
        rec.revoked = true;
        map.set(tokenId, rec);
      }
    },
    async isRefreshTokenRevoked(tokenId) {
      const rec = map.get(tokenId);
      return !!rec && !!rec.revoked;
    },
    async findRefreshRecord(tokenId) {
      return map.get(tokenId) ?? null;
    }
  };
}
