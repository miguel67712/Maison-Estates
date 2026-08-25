import { Request, Response, NextFunction } from 'express';
import { verifyAccess, JwtPayload } from '../lib/jwt';

export interface AuthRequest extends Request { user?: JwtPayload; }

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) { res.status(401).json({ error: 'Authentication required' }); return; }
  try { req.user = verifyAccess(h.slice(7)); next(); }
  catch { res.status(401).json({ error: 'Invalid or expired token' }); }
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const h = req.headers.authorization;
  if (h?.startsWith('Bearer ')) { try { req.user = verifyAccess(h.slice(7)); } catch {} }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) { res.status(401).json({ error: 'Authentication required' }); return; }
    if (!roles.includes(req.user.role)) { res.status(403).json({ error: 'Insufficient permissions' }); return; }
    next();
  };
}

export const requireAdmin        = requireRole('admin');
export const requireAgentOrAbove = requireRole('agent','owner','admin');
