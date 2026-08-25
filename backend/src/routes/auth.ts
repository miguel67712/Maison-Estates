import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import pool from '../lib/db';
import { signAccess, issueRefreshToken, rotateRefreshToken, revokeRefreshToken, revokeAllUserTokens, JwtPayload } from '../lib/jwt';
import { authenticate, AuthRequest } from '../middleware/auth';
import { audit } from '../middleware/audit';

const router = Router();
const ip = (r: Request) => ((r.headers['x-forwarded-for'] as string)||'').split(',')[0].trim()||r.socket?.remoteAddress;
const ua = (r: Request) => r.headers['user-agent'];

// FR-1: Register
router.post('/register', [
  body('full_name').trim().notEmpty().withMessage('Name required'),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password min 8 chars'),
  body('role').optional().isIn(['customer','agent','owner']),
  body('phone').optional().trim(),
], async (req: Request, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const { full_name, email, password, phone, role = 'customer' } = req.body;
  const [ex] = await pool.execute<any[]>('SELECT id FROM users WHERE email=?', [email]);
  if (ex.length) { res.status(409).json({ error: 'Email already registered' }); return; }
  const hash = await bcrypt.hash(password, 12);
  const id   = uuidv4();
  const assignedRole = email === process.env.ADMIN_EMAIL ? 'admin' : role;
  await pool.execute('INSERT INTO users (id,full_name,email,password_hash,phone,role) VALUES (?,?,?,?,?,?)',
    [id, full_name, email, hash, phone??null, assignedRole]);
  await audit('register','users',id,req);
  const payload: JwtPayload = { sub: id, email, role: assignedRole };
  res.status(201).json({
    accessToken:  signAccess(payload),
    refreshToken: await issueRefreshToken(id, ip(req), ua(req)),
    user: { id, full_name, email, role: assignedRole },
  });
});

// FR-2: Login (constant-time, prevents enumeration)
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req: Request, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const { email, password } = req.body;
  const [rows] = await pool.execute<any[]>('SELECT id,full_name,email,password_hash,role,is_active FROM users WHERE email=?', [email]);
  const user = rows[0];
  const dummy = '$2b$12$invalidhashfortimingattk';
  const ok = user ? await bcrypt.compare(password, user.password_hash) : await bcrypt.compare(password, dummy);
  if (!user || !ok) { await audit('login_fail','users',email,req); res.status(401).json({ error: 'Invalid email or password' }); return; }
  if (!user.is_active) { res.status(403).json({ error: 'Account disabled. Contact support.' }); return; }
  await audit('login','users',user.id,req);
  const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
  res.json({
    accessToken:  signAccess(payload),
    refreshToken: await issueRefreshToken(user.id, ip(req), ua(req)),
    user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role },
  });
});

// Refresh token rotation
router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (!refreshToken) { res.status(400).json({ error: 'refreshToken required' }); return; }
  const result = await rotateRefreshToken(refreshToken, ip(req), ua(req));
  if (!result) { res.status(401).json({ error: 'Invalid or expired refresh token' }); return; }
  res.json(result);
});

// FR-5: Logout
router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (refreshToken) await revokeRefreshToken(refreshToken);
  res.json({ message: 'Logged out' });
});

// FR-3: Forgot password (no email enumeration)
router.post('/forgot-password', [body('email').isEmail().normalizeEmail()],
  async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;
    const [rows] = await pool.execute<any[]>('SELECT id FROM users WHERE email=?', [email]);
    if (!rows.length) { res.json({ message: 'If that email is registered, a reset link was sent.' }); return; }
    const token = uuidv4();
    const exp   = new Date(Date.now() + 3_600_000);
    await pool.execute('UPDATE users SET reset_token=?, reset_expires=? WHERE id=?', [token, exp, rows[0].id]);
    // Production: send email `${process.env.FRONTEND_URL}/reset-password?token=${token}`
    console.log(`[DEV] Reset: ${process.env.FRONTEND_URL}/reset-password?token=${token}`);
    await audit('forgot_password','users',rows[0].id,req);
    res.json({ message: 'If that email is registered, a reset link was sent.' });
  },
);

// FR-3: Reset password
router.post('/reset-password', [
  body('token').notEmpty(), body('password').isLength({ min: 8 }),
], async (req: Request, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const { token, password } = req.body;
  const [rows] = await pool.execute<any[]>('SELECT id FROM users WHERE reset_token=? AND reset_expires>NOW()', [token]);
  if (!rows.length) { res.status(400).json({ error: 'Invalid or expired token' }); return; }
  const hash = await bcrypt.hash(password, 12);
  await pool.execute('UPDATE users SET password_hash=?,reset_token=NULL,reset_expires=NULL WHERE id=?', [hash, rows[0].id]);
  await revokeAllUserTokens(rows[0].id);
  await audit('password_reset','users',rows[0].id,req);
  res.json({ message: 'Password updated. Please sign in again.' });
});

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>(
    'SELECT id,full_name,email,phone,avatar_url,bio,role,created_at FROM users WHERE id=?', [req.user!.sub]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  res.json(rows[0]);
});

// Update profile
router.patch('/me', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const allowed = ['full_name','phone','bio'];
  const fields: string[] = []; const values: any[] = [];
  for (const k of allowed) if (req.body[k] !== undefined) { fields.push(`${k}=?`); values.push(req.body[k]); }
  if (!fields.length) { res.status(400).json({ error: 'No valid fields' }); return; }
  values.push(req.user!.sub);
  await pool.execute(`UPDATE users SET ${fields.join(',')} WHERE id=?`, values);
  res.json({ message: 'Profile updated' });
});

// Change password
router.post('/change-password', authenticate, [
  body('current_password').notEmpty(), body('new_password').isLength({ min: 8 }),
], async (req: AuthRequest, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const [rows] = await pool.execute<any[]>('SELECT password_hash FROM users WHERE id=?', [req.user!.sub]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  const ok = await bcrypt.compare(req.body.current_password, rows[0].password_hash);
  if (!ok) { res.status(400).json({ error: 'Current password incorrect' }); return; }
  const hash = await bcrypt.hash(req.body.new_password, 12);
  await pool.execute('UPDATE users SET password_hash=? WHERE id=?', [hash, req.user!.sub]);
  await revokeAllUserTokens(req.user!.sub);
  await audit('change_password','users',req.user!.sub,req);
  res.json({ message: 'Password changed. Please sign in again.' });
});

export default router;
