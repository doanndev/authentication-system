import { describe, it, expect } from 'vitest';
import * as tokenService from '../src/tokenService';
import { AuthPayload } from '../src/types';

describe('TokenService', () => {
  const accessSecret = 'access-secret';
  const refreshSecret = 'refresh-secret';

  it('signs and verifies access token', () => {
    const payload: AuthPayload = { userId: 'u1', permissions: 3, roles: ['admin'] };
    const at = tokenService.signAccessToken(payload, accessSecret, 60);
    const decoded = tokenService.verifyAccessToken(at, accessSecret);
    expect(decoded.userId).toBe('u1');
    expect(decoded.permissions).toBe(3);
  });

  it('signs and decodes refresh token', () => {
    const tid = 'tid-1';
    const rt = tokenService.signRefreshToken(tid, 'u1', refreshSecret, 60 * 60);
    const dec = tokenService.decodeRefreshToken(rt, refreshSecret);
    expect(dec.tokenId).toBe(tid);
    expect(dec.userId).toBe('u1');
  });
});
