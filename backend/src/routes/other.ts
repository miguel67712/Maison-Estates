import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import pool from '../lib/db';
import { authenticate, optionalAuth, requireAdmin, AuthRequest } from '../middleware/auth';
import { audit } from '../middleware/audit';

// ── Inquiries (FR-20, FR-24..26) ─────────────────────────────
export const inquiryRouter = Router();

inquiryRouter.post('/', optionalAuth, [
  body('property_id').notEmpty(),
  body('sender_name').trim().notEmpty(),
  body('sender_email').isEmail().normalizeEmail(),
  body('message').trim().isLength({ min: 10 }),
  body('inquiry_type').isIn(['general','viewing','rental','purchase']),
], async (req: AuthRequest, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const { property_id, sender_name, sender_email, sender_phone, message, inquiry_type } = req.body;
  const [prop] = await pool.execute<any[]>("SELECT id,owner_id FROM properties WHERE id=? AND status IN ('approved','sold','rented')", [property_id]);
  if (!prop.length) { res.status(404).json({ error: 'Property not found' }); return; }
  const id = uuidv4();
  await pool.execute(
    'INSERT INTO inquiries (id,property_id,sender_id,recipient_id,sender_name,sender_email,sender_phone,message,inquiry_type) VALUES (?,?,?,?,?,?,?,?,?)',
    [id, property_id, req.user?.sub??null, prop[0].owner_id, sender_name, sender_email, sender_phone??null, message, inquiry_type],
  );
  await audit('inquiry','inquiries',id,req);
  res.status(201).json({ id, message: 'Inquiry sent' });
});

// FR-26: Track inquiry status
inquiryRouter.get('/received', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const isAdmin = req.user!.role === 'admin';
  const [rows] = await pool.execute<any[]>(
    `SELECT i.*, p.title AS property_title, p.city FROM inquiries i
     JOIN properties p ON p.id=i.property_id
     WHERE ${isAdmin ? '1=1' : 'i.recipient_id=?'} ORDER BY i.created_at DESC`,
    isAdmin ? [] : [req.user!.sub],
  );
  res.json(rows);
});

inquiryRouter.get('/sent', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>(
    'SELECT i.*, p.title AS property_title FROM inquiries i JOIN properties p ON p.id=i.property_id WHERE i.sender_id=? ORDER BY i.created_at DESC',
    [req.user!.sub],
  );
  res.json(rows);
});

inquiryRouter.patch('/:id/status', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = req.body;
  if (!['new','in_progress','approved','rejected','closed'].includes(status)) { res.status(422).json({ error: 'Invalid status' }); return; }
  const [rows] = await pool.execute<any[]>('SELECT recipient_id FROM inquiries WHERE id=?', [req.params.id]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  if (rows[0].recipient_id !== req.user!.sub && req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return; }
  await pool.execute('UPDATE inquiries SET status=? WHERE id=?', [status, req.params.id]);
  res.json({ message: 'Updated' });
});

// ── Favorites (FR-21..23) ─────────────────────────────────────
export const favoriteRouter = Router();

favoriteRouter.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>(
    `SELECT p.*, f.created_at AS favorited_at,
            (SELECT pi.image_url FROM property_images pi WHERE pi.property_id=p.id ORDER BY pi.display_order LIMIT 1) AS cover_image
     FROM favorites f JOIN properties p ON p.id=f.property_id WHERE f.user_id=? ORDER BY f.created_at DESC`,
    [req.user!.sub],
  );
  res.json(rows);
});

// FR-21 & FR-22: Toggle favorite
favoriteRouter.post('/:pid', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [prop] = await pool.execute<any[]>('SELECT id FROM properties WHERE id=?', [req.params.pid]);
  if (!prop.length) { res.status(404).json({ error: 'Not found' }); return; }
  const [ex] = await pool.execute<any[]>('SELECT user_id FROM favorites WHERE user_id=? AND property_id=?', [req.user!.sub, req.params.pid]);
  if (ex.length) {
    await pool.execute('DELETE FROM favorites WHERE user_id=? AND property_id=?', [req.user!.sub, req.params.pid]);
    res.json({ favorited: false, message: 'Removed from favorites' });
  } else {
    await pool.execute('INSERT INTO favorites (user_id,property_id) VALUES (?,?)', [req.user!.sub, req.params.pid]);
    res.json({ favorited: true, message: 'Added to favorites' });
  }
});

favoriteRouter.get('/:pid/check', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>('SELECT user_id FROM favorites WHERE user_id=? AND property_id=?', [req.user!.sub, req.params.pid]);
  res.json({ favorited: rows.length > 0 });
});

// ── Booking Requests (FR-27..30) ──────────────────────────────
export const bookingRouter = Router();

bookingRouter.post('/', authenticate, [
  body('property_id').notEmpty(),
  body('request_type').isIn(['viewing','rental','purchase']),
  body('preferred_date').optional().isDate(),
], async (req: AuthRequest, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const { property_id, request_type, preferred_date, message } = req.body;
  const [prop] = await pool.execute<any[]>("SELECT id FROM properties WHERE id=? AND status='approved'", [property_id]);
  if (!prop.length) { res.status(404).json({ error: 'Property not available' }); return; }
  const id = uuidv4();
  await pool.execute('INSERT INTO booking_requests (id,property_id,requester_id,request_type,preferred_date,message) VALUES (?,?,?,?,?,?)',
    [id, property_id, req.user!.sub, request_type, preferred_date??null, message??null]);
  await audit('booking_created','booking_requests',id,req);
  res.status(201).json({ id, message: 'Booking request submitted' });
});

bookingRouter.get('/mine', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>(
    'SELECT br.*, p.title AS property_title, p.city FROM booking_requests br JOIN properties p ON p.id=br.property_id WHERE br.requester_id=? ORDER BY br.created_at DESC',
    [req.user!.sub],
  );
  res.json(rows);
});

bookingRouter.get('/received', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const isAdmin = req.user!.role === 'admin';
  const [rows] = await pool.execute<any[]>(
    `SELECT br.*, p.title AS property_title, p.city, u.full_name AS requester_name, u.email AS requester_email, u.phone AS requester_phone
     FROM booking_requests br JOIN properties p ON p.id=br.property_id JOIN users u ON u.id=br.requester_id
     WHERE ${isAdmin ? '1=1' : 'p.owner_id=?'} ORDER BY br.created_at DESC`,
    isAdmin ? [] : [req.user!.sub],
  );
  res.json(rows);
});

// FR-29: Approve/reject booking
bookingRouter.patch('/:id/status', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { status, agent_notes } = req.body;
  if (!['pending','approved','rejected','cancelled'].includes(status)) { res.status(422).json({ error: 'Invalid status' }); return; }
  const [rows] = await pool.execute<any[]>(
    'SELECT br.requester_id, p.owner_id FROM booking_requests br JOIN properties p ON p.id=br.property_id WHERE br.id=?',
    [req.params.id],
  );
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  const canCancel = status === 'cancelled' && rows[0].requester_id === req.user!.sub;
  const canManage = rows[0].owner_id === req.user!.sub || req.user!.role === 'admin';
  if (!canCancel && !canManage) { res.status(403).json({ error: 'Forbidden' }); return; }
  await pool.execute('UPDATE booking_requests SET status=?,agent_notes=? WHERE id=?', [status, agent_notes??null, req.params.id]);
  await audit('booking_status','booking_requests',req.params.id,req,`→${status}`);
  res.json({ message: `Booking ${status}` });
});

// ── Transactions (FR-31..34) ──────────────────────────────────
export const transactionRouter = Router();

transactionRouter.post('/', authenticate, [
  body('property_id').notEmpty(),
  body('amount').isFloat({ min: 0 }),
], async (req: AuthRequest, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const { property_id, amount, payment_method, notes } = req.body;
  const id = uuidv4();
  await pool.execute('INSERT INTO transactions (id,user_id,property_id,amount,payment_method,notes) VALUES (?,?,?,?,?,?)',
    [id, req.user!.sub, property_id, Number(amount), payment_method??null, notes??null]);
  await audit('transaction','transactions',id,req,`amount:${amount}`);
  res.status(201).json({ id, message: 'Transaction recorded' });
});

transactionRouter.get('/mine', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>(
    'SELECT t.*, p.title AS property_title FROM transactions t JOIN properties p ON p.id=t.property_id WHERE t.user_id=? ORDER BY t.created_at DESC',
    [req.user!.sub],
  );
  res.json(rows);
});

// FR-34: Admin view all transactions
transactionRouter.get('/', authenticate, requireAdmin, async (_req, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>(
    'SELECT t.*, p.title AS property_title, u.full_name, u.email FROM transactions t JOIN properties p ON p.id=t.property_id JOIN users u ON u.id=t.user_id ORDER BY t.created_at DESC LIMIT 200',
  );
  res.json(rows);
});

// ── Admin (FR-35..39) ─────────────────────────────────────────
export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);

// FR-38: Stats / reports
adminRouter.get('/stats', async (_req, res: Response): Promise<void> => {
  const [[ps]] = await pool.execute<any[]>("SELECT COUNT(*) AS total, SUM(status='pending') AS pending, SUM(status='approved') AS approved, SUM(status='rejected') AS rejected, SUM(status='sold') AS sold, SUM(status='rented') AS rented FROM properties");
  const [[us]] = await pool.execute<any[]>("SELECT COUNT(*) AS total, SUM(role='admin') AS admins, SUM(role='agent') AS agents, SUM(role='owner') AS owners, SUM(role='customer') AS customers, SUM(is_active=0) AS inactive FROM users");
  const [[is_]] = await pool.execute<any[]>("SELECT COUNT(*) AS total, SUM(status='new') AS new_count FROM inquiries");
  const [[bs]] = await pool.execute<any[]>("SELECT COUNT(*) AS total, SUM(status='pending') AS pending FROM booking_requests");
  const [[ts]] = await pool.execute<any[]>("SELECT COUNT(*) AS total, SUM(payment_status='completed') AS completed, COALESCE(SUM(CASE WHEN payment_status='completed' THEN amount END),0) AS revenue FROM transactions");
  res.json({ properties: ps, users: us, inquiries: is_, bookings: bs, transactions: ts });
});

// FR-35: Manage users
adminRouter.get('/users', async (_req, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>('SELECT id,full_name,email,phone,role,is_active,created_at FROM users ORDER BY created_at DESC');
  res.json(rows);
});

adminRouter.patch('/users/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const { role, is_active } = req.body;
  const fields: string[] = []; const values: any[] = [];
  if (role && ['customer','agent','owner','admin'].includes(role)) { fields.push('role=?'); values.push(role); }
  if (is_active !== undefined) { fields.push('is_active=?'); values.push(is_active ? 1 : 0); }
  if (!fields.length) { res.status(400).json({ error: 'No fields' }); return; }
  values.push(req.params.id);
  await pool.execute(`UPDATE users SET ${fields.join(',')} WHERE id=?`, values);
  await audit('admin_update_user','users',req.params.id,req as any,JSON.stringify({ role, is_active }));
  res.json({ message: 'User updated' });
});

// FR-36: Approve/reject listings
adminRouter.patch('/properties/:id/status', async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = req.body;
  if (!['pending','approved','rejected','sold','rented'].includes(status)) { res.status(422).json({ error: 'Invalid' }); return; }
  await pool.execute('UPDATE properties SET status=? WHERE id=?', [status, req.params.id]);
  await audit('admin_prop_status','properties',req.params.id,req as any,`→${status}`);
  res.json({ message: `Property ${status}` });
});

// FR-37: Remove listings
adminRouter.delete('/properties/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  await pool.execute('DELETE FROM properties WHERE id=?', [req.params.id]);
  await audit('admin_delete_prop','properties',req.params.id,req as any);
  res.json({ message: 'Deleted' });
});

// FR-39: Audit log / system activity
adminRouter.get('/audit-log', async (req, res: Response): Promise<void> => {
  const limit = Math.min(200, parseInt(req.query.limit as string)||50);
  const offset = parseInt(req.query.offset as string)||0;
  const [rows] = await pool.execute<any[]>(
    'SELECT al.*, u.full_name, u.email FROM audit_log al LEFT JOIN users u ON u.id=al.user_id ORDER BY al.created_at DESC LIMIT ? OFFSET ?',
    [limit, offset],
  );
  res.json(rows);
});

// Update transaction status
adminRouter.patch('/transactions/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const { payment_status } = req.body;
  if (!['pending','completed','failed','refunded'].includes(payment_status)) { res.status(422).json({ error: 'Invalid' }); return; }
  await pool.execute('UPDATE transactions SET payment_status=? WHERE id=?', [payment_status, req.params.id]);
  await audit('admin_txn_status','transactions',req.params.id,req as any,`→${payment_status}`);
  res.json({ message: 'Updated' });
});
