import { Request } from 'express';
import pool from '../lib/db';

export async function audit(action: string, entity: string, entityId: string, req: Request, detail?: string): Promise<void> {
  const userId = (req as any).user?.sub ?? null;
  const ip = ((req.headers['x-forwarded-for'] as string) || '').split(',')[0].trim() || req.socket?.remoteAddress || null;
  try {
    await pool.execute('INSERT INTO audit_log (user_id,action,entity,entity_id,ip_address,detail) VALUES (?,?,?,?,?,?)',
      [userId, action, entity, entityId, ip, detail ?? null]);
  } catch { /* non-fatal */ }
}
