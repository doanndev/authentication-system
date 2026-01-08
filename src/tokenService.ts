import jwt from 'jsonwebtoken';
import { AuthPayload } from './types';

export function signAccessToken(payload: AuthPayload, secret: string, expiresInSec: number): string {
  return jwt.sign(payload as any, secret, { expiresIn: expiresInSec });
}

export function signRefreshToken(tokenId: string, userId: string, secret: string, expiresInSec: number): string {
  // store minimal payload: token id and user
  return jwt.sign({ tid: tokenId, sub: userId }, secret, { expiresIn: expiresInSec });
}

export function verifyAccessToken(token: string, secret: string): AuthPayload {
  const decoded = jwt.verify(token, secret) as any;
  return {
    userId: decoded.userId,
    permissions: decoded.permissions,
    roles: decoded.roles,
    iat: decoded.iat,
    exp: decoded.exp,
  };
}

export function decodeRefreshToken(token: string, secret: string): { tokenId: string; userId: string; iat?: number; exp?: number } {
  const decoded = jwt.verify(token, secret) as any;
  return { tokenId: decoded.tid, userId: decoded.sub, iat: decoded.iat, exp: decoded.exp };
}
