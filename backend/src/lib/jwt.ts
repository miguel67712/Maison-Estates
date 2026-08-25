import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from './db';

const ACCESS_SECRET  = process.env.JWT_SECRET         || 'CHANGE_ME';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'CHANGE_ME_REFRESH';
const ACCESS_EXP     = process.env.JWT_EXPIRES_IN     || '15m';
const REFRESH_DAYS   = 7;

export interface JwtPayload { sub: string; email: string; role: string; iat?: number; exp?: number; }

export function signAccess(p: Omit<JwtPayload, 'iat'|'exp'>): string {
  return jwt.sign(p, ACCESS_SECRET, { expiresIn: ACCESS_EXP } as jwt.SignOptions);
}

export function verifyAccess(token: string): JwtPayload {
  return jwt.verify(token, ACCESS_SECRET) as JwtPayload;
}

export async function issueRefreshToken(userId: string, ip?: string, ua?: string): Promise<string> {
  const token   = uuidv4();
  const expires = new Date(Date.now() + REFRESH_DAYS * 86400_000);
  await pool.execute(
    'INSERT INTO refresh_tokens (id,user_id,token,expires_at,ip_address,user_agent) VALUES (?,?,?,?,?,?)',
    [uuidv4(), userId, token, expires, ip ?? null, ua ?? null],
  );
  return token;
}

export async function rotateRefreshToken(
  old: string, ip?: string, ua?: string,
): Promise<{ accessToken: string; refreshToken: string } | null> {
  const [rows] = await pool.execute<any[]>(
    `SELECT rt.user_id, u.email, u.role
     FROM refresh_tokens rt JOIN users u ON u.id = rt.user_id
     WHERE rt.token=? AND rt.revoked=0 AND rt.expires_at>NOW() AND u.is_active=1`,
    [old],
  );
  if (!rows.length) return null;
  const { user_id, email, role } = rows[0];
  await pool.execute('UPDATE refresh_tokens SET revoked=1 WHERE token=?', [old]);
  const payload: JwtPayload = { sub: user_id, email, role };
  return { accessToken: signAccess(payload), refreshToken: await issueRefreshToken(user_id, ip, ua) };
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await pool.execute('UPDATE refresh_tokens SET revoked=1 WHERE token=?', [token]);
}

export async function revokeAllUserTokens(userId: string): Promise<void> {
  await pool.execute('UPDATE refresh_tokens SET revoked=1 WHERE user_id=?', [userId]);
}
