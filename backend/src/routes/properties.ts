import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import pool from '../lib/db';
import { authenticate, optionalAuth, AuthRequest } from '../middleware/auth';
import { audit } from '../middleware/audit';

const router = Router();

// Multer setup
const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    const dir = path.join(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname).toLowerCase()}`),
});
const upload = multer({
  storage,
  limits: { fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024 },
  fileFilter: (_, file, cb) =>
    /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype) ? cb(null, true) : cb(new Error('Images only')),
});

// FR-11..15: Search & list
router.get('/', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const { q, listing_kind, property_type, city, min_price, max_price, bedrooms, bathrooms,
          page = '1', limit = '12', sort = 'newest', owner_id, status: sf } = req.query as Record<string,string>;

  const pageNum = Math.max(1, parseInt(page));
  const lim     = Math.min(50, Math.max(1, parseInt(limit)));
  const offset  = (pageNum - 1) * lim;
  const params: any[] = []; const where: string[] = [];

  if (req.user?.role === 'admin') {
    if (sf)       { where.push('p.status=?'); params.push(sf); }
    if (owner_id) { where.push('p.owner_id=?'); params.push(owner_id); }
  } else if (owner_id && req.user?.sub === owner_id) {
    where.push('p.owner_id=?'); params.push(owner_id);
  } else {
    where.push("p.status IN ('approved','sold','rented')");
  }

  if (q)             { where.push('MATCH(p.title,p.description,p.city,p.address) AGAINST (? IN BOOLEAN MODE)'); params.push(`${q}*`); }
  if (listing_kind)  { where.push('p.listing_kind=?');  params.push(listing_kind); }
  if (property_type) { where.push('p.property_type=?'); params.push(property_type); }
  if (city)          { where.push('p.city LIKE ?');      params.push(`%${city}%`); }
  if (min_price)     { where.push('p.price>=?');         params.push(Number(min_price)); }
  if (max_price)     { where.push('p.price<=?');         params.push(Number(max_price)); }
  if (bedrooms)      { where.push('p.bedrooms>=?');      params.push(Number(bedrooms)); }
  if (bathrooms)     { where.push('p.bathrooms>=?');     params.push(Number(bathrooms)); }

  const orderBy = ({price_asc:'p.price ASC',price_desc:'p.price DESC',views:'p.views DESC'} as any)[sort] || 'p.created_at DESC';
  const wStr    = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.execute<any[]>(
    `SELECT p.*, u.full_name AS owner_name,
            (SELECT pi.image_url FROM property_images pi WHERE pi.property_id=p.id ORDER BY pi.display_order LIMIT 1) AS cover_image
     FROM properties p JOIN users u ON u.id=p.owner_id ${wStr}
     ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, lim, offset],
  );
  const [[{ total }]] = await pool.execute<any[]>(`SELECT COUNT(*) AS total FROM properties p ${wStr}`, params);
  res.json({ data: rows, total, page: pageNum, limit: lim, pages: Math.ceil(total / lim) });
});

// FR-16..19: Get single property
router.get('/:id', optionalAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const isAdmin = req.user?.role === 'admin';
  const [rows] = await pool.execute<any[]>(
    `SELECT p.*, u.full_name AS owner_name, u.email AS owner_email, u.phone AS owner_phone, u.avatar_url AS owner_avatar
     FROM properties p JOIN users u ON u.id=p.owner_id
     WHERE p.id=? AND (p.status IN ('approved','sold','rented') OR p.owner_id=? OR ?)`,
    [req.params.id, req.user?.sub ?? '', isAdmin ? 1 : 0],
  );
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  const [images] = await pool.execute<any[]>(
    'SELECT id, image_url, display_order FROM property_images WHERE property_id=? ORDER BY display_order',
    [req.params.id],
  );
  pool.execute('UPDATE properties SET views=views+1 WHERE id=?', [req.params.id]).catch(() => {});
  res.json({ ...rows[0], images });
});

// FR-6: Create property
router.post('/', authenticate, [
  body('title').trim().notEmpty(),
  body('description').trim().notEmpty(),
  body('price').isFloat({ min: 0 }),
  body('listing_kind').isIn(['rent','sale']),
  body('property_type').isIn(['house','apartment','condo','villa','studio','commercial','land']),
  body('city').trim().notEmpty(),
  body('address').trim().notEmpty(),
], async (req: AuthRequest, res: Response): Promise<void> => {
  const errs = validationResult(req);
  if (!errs.isEmpty()) { res.status(422).json({ errors: errs.array() }); return; }
  const id = uuidv4();
  const { title,description,price,listing_kind,property_type,city,address,
          bedrooms=0,bathrooms=0,area_sqft,latitude,longitude,
          contact_name,contact_email,contact_phone } = req.body;
  await pool.execute(
    `INSERT INTO properties (id,owner_id,title,description,price,listing_kind,property_type,city,address,bedrooms,bathrooms,area_sqft,latitude,longitude,contact_name,contact_email,contact_phone)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id,req.user!.sub,title,description,Number(price),listing_kind,property_type,city,address,
     Number(bedrooms),Number(bathrooms),area_sqft??null,latitude??null,longitude??null,
     contact_name??null,contact_email??null,contact_phone??null],
  );
  await audit('create_property','properties',id,req,`title:${title}`);
  res.status(201).json({ id, message: 'Submitted for review. Goes live after admin approval.' });
});

// FR-7: Upload images
router.post('/:id/images', authenticate, upload.array('images', 10), async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>('SELECT owner_id FROM properties WHERE id=?', [req.params.id]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  if (rows[0].owner_id !== req.user!.sub && req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return; }
  const files = req.files as Express.Multer.File[];
  if (!files?.length) { res.status(400).json({ error: 'No images' }); return; }
  const base = `${req.protocol}://${req.get('host')}`;
  for (let i = 0; i < files.length; i++) {
    await pool.execute('INSERT INTO property_images (id,property_id,image_url,display_order) VALUES (?,?,?,?)',
      [uuidv4(), req.params.id, `${base}/uploads/${files[i].filename}`, i]);
  }
  res.json({ message: `${files.length} image(s) uploaded` });
});

// Delete image
router.delete('/:id/images/:imgId', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [p] = await pool.execute<any[]>('SELECT owner_id FROM properties WHERE id=?', [req.params.id]);
  if (!p.length) { res.status(404).json({ error: 'Not found' }); return; }
  if (p[0].owner_id !== req.user!.sub && req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return; }
  const [img] = await pool.execute<any[]>('SELECT image_url FROM property_images WHERE id=? AND property_id=?', [req.params.imgId, req.params.id]);
  if (!img.length) { res.status(404).json({ error: 'Image not found' }); return; }
  const fn = img[0].image_url.split('/uploads/').pop();
  if (fn) fs.unlink(path.join(process.cwd(), process.env.UPLOAD_DIR||'uploads', fn), () => {});
  await pool.execute('DELETE FROM property_images WHERE id=?', [req.params.imgId]);
  res.json({ message: 'Deleted' });
});

// FR-8: Update property
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>('SELECT owner_id,status FROM properties WHERE id=?', [req.params.id]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  if (rows[0].owner_id !== req.user!.sub && req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return; }
  const ownerFields = ['title','description','price','listing_kind','property_type','city','address','bedrooms','bathrooms','area_sqft','latitude','longitude','contact_name','contact_email','contact_phone'];
  const allowed = req.user!.role === 'admin' ? [...ownerFields,'status','featured'] : ownerFields;
  const fields: string[] = []; const values: any[] = [];
  for (const k of allowed) if (req.body[k] !== undefined) { fields.push(`${k}=?`); values.push(req.body[k]); }
  if (!fields.length) { res.status(400).json({ error: 'No fields' }); return; }
  if (req.user!.role !== 'admin' && rows[0].status === 'approved') { fields.push('status=?'); values.push('pending'); }
  values.push(req.params.id);
  await pool.execute(`UPDATE properties SET ${fields.join(',')} WHERE id=?`, values);
  await audit('update_property','properties',req.params.id,req);
  res.json({ message: 'Updated' });
});

// FR-10: Mark sold/rented
router.patch('/:id/status', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const { status } = req.body;
  const roleMap: Record<string,string[]> = { admin:['pending','approved','rejected','sold','rented'], owner:['sold','rented'], agent:['sold','rented'] };
  if (!roleMap[req.user!.role]?.includes(status)) { res.status(403).json({ error: `Cannot set status: ${status}` }); return; }
  const [rows] = await pool.execute<any[]>('SELECT owner_id FROM properties WHERE id=?', [req.params.id]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  if (rows[0].owner_id !== req.user!.sub && req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return; }
  await pool.execute('UPDATE properties SET status=? WHERE id=?', [status, req.params.id]);
  await audit('status_change','properties',req.params.id,req,`→${status}`);
  res.json({ message: `Marked ${status}` });
});

// FR-9: Delete property
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const [rows] = await pool.execute<any[]>('SELECT owner_id FROM properties WHERE id=?', [req.params.id]);
  if (!rows.length) { res.status(404).json({ error: 'Not found' }); return; }
  if (rows[0].owner_id !== req.user!.sub && req.user!.role !== 'admin') { res.status(403).json({ error: 'Forbidden' }); return; }
  await pool.execute('DELETE FROM properties WHERE id=?', [req.params.id]);
  await audit('delete_property','properties',req.params.id,req);
  res.json({ message: 'Deleted' });
});

export default router;
