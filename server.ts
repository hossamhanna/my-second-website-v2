import 'dotenv/config';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  requireAdmin,
  safeComparePlain,
  signAdminToken,
  verifyAdminToken,
  verifyPassword,
} from './src/server/auth.ts';
import {
  adminDeleteBanner,
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeleteProduct,
  adminUpdateCustomRequest,
  adminUpdateOrder,
  adminUpdateReviewStatus,
  adminUpdateSettings,
  adminUpsertBanner,
  adminUpsertCategory,
  adminUpsertCoupon,
  adminUpsertProduct,
  createOrderOnServer,
  getAdminAuthRecord,
  getAdminOverview,
  getProductBySlug,
  getPublicBootstrap,
  setAdminAuthRecord,
  submitCustomPerfumeRequest,
  submitReviewOnServer,
  trackOrderOnServer,
  validateCouponOnServer,
} from './src/server/repository.ts';

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');

async function startServer() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Serve uploaded media safely with strict path boundary check
  app.get('/uploads/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fsSync.existsSync(resolved)) {
      return res.status(404).end();
    }
    res.sendFile(resolved);
  });

  // Dynamic SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      const data = await getPublicBootstrap();
      const staticPaths = [
        '/',
        '/shop',
        '/categories',
        '/custom-perfume',
        '/track-order',
        '/about',
        '/contact',
        '/faq',
        '/privacy-policy',
        '/terms',
        '/shipping-returns',
      ];
      const urls = [
        ...staticPaths.map((p) => `${baseUrl}${p}`),
        ...data.categories.map((c) => `${baseUrl}/categories/${encodeURIComponent(c.slug)}`),
        ...data.products.map((p) => `${baseUrl}/product/${encodeURIComponent(p.slug)}`),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`)
        .join('\n')}\n</urlset>`;
      res.type('application/xml').send(xml);
    } catch {
      res.status(500).end();
    }
  });

  // ================= PUBLIC API ROUTES =================

  app.get('/api/storefront', async (_req, res) => {
    try {
      const data = await getPublicBootstrap();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load storefront data' });
    }
  });

  app.get('/api/products/:slug', async (req, res) => {
    try {
      const result = await getProductBySlug(req.params.slug);
      if (!result) {
        return res.status(404).json({ error: 'المنتج غير موجود' });
      }
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load product' });
    }
  });

  app.post('/api/coupons/validate', async (req, res) => {
    try {
      const code = String(req.body?.code || '');
      const subtotal = Number(req.body?.subtotal || 0);
      const result = await validateCouponOnServer(code, subtotal);
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ valid: false, discount: 0, message: err?.message || 'خطأ في الكوبون' });
    }
  });

  app.post('/api/orders', async (req, res) => {
    try {
      const order = await createOrderOnServer(req.body);
      res.status(201).json({ order });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'تعذر إتمام الطلب' });
    }
  });

  app.post('/api/orders/track', async (req, res) => {
    try {
      const orderNumber = String(req.body?.order_number || '');
      const phone = String(req.body?.phone || '');
      const order = await trackOrderOnServer(orderNumber, phone);
      if (!order) {
        return res
          .status(404)
          .json({ error: 'لم يتم العثور على طلب مطابق لرقم الطلب ورقم الهاتف المدخل' });
      }
      res.json({ order });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'تعذر تتبع الطلب' });
    }
  });

  app.post('/api/reviews', async (req, res) => {
    try {
      const review = await submitReviewOnServer(req.body);
      res.status(201).json({
        review,
        message: 'تم استلام تقييمك وسيتم نشره بعد مراجعة الإدارة.',
      });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'تعذر إرسال التقييم' });
    }
  });

  app.post('/api/custom-requests', async (req, res) => {
    try {
      const created = await submitCustomPerfumeRequest(req.body);
      res.status(201).json({ request: created });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'تعذر إرسال طلب التركيب' });
    }
  });

  // ================= ADMIN AUTH ROUTES =================

  app.get('/api/admin/auth/status', async (req, res) => {
    try {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      const authRecord = await getAdminAuthRecord();
      const needsSetup = !envPasscode && !authRecord;
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const authenticated = Boolean(token && verifyAdminToken(token));
      res.json({ needsSetup, envConfigured: Boolean(envPasscode), authenticated });
    } catch {
      res.status(500).json({ error: 'Auth status check failed' });
    }
  });

  app.post('/api/admin/auth/setup', async (req, res) => {
    try {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      const existing = await getAdminAuthRecord();
      if (envPasscode || existing) {
        return res.status(403).json({ error: 'تم إعداد كلمة مرور الإدارة مسبقاً' });
      }
      const password = String(req.body?.password || '');
      if (password.length < 6) {
        return res.status(400).json({ error: 'كلمة المرور يجب أن لا تقل عن 6 أحرف' });
      }
      const { hash, salt } = hashPassword(password);
      await setAdminAuthRecord(hash, salt);
      const token = signAdminToken();
      res.status(201).json({ token });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Setup failed' });
    }
  });

  app.post('/api/admin/auth/login', async (req, res) => {
    try {
      const password = String(req.body?.password || '');
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        if (!safeComparePlain(password, envPasscode)) {
          return res.status(401).json({ error: 'كلمة المرور غير صحيحة' });
        }
        return res.json({ token: signAdminToken() });
      }
      const authRecord = await getAdminAuthRecord();
      if (!authRecord) {
        return res.status(400).json({ error: 'يرجى إعداد كلمة مرور الإدارة أولاً' });
      }
      if (!verifyPassword(password, authRecord.password_hash, authRecord.salt)) {
        return res.status(401).json({ error: 'كلمة المرور غير صحيحة' });
      }
      res.json({ token: signAdminToken() });
    } catch {
      res.status(500).json({ error: 'Login failed' });
    }
  });

  // ================= PROTECTED ADMIN ROUTES =================

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    try {
      const overview = await getAdminOverview();
      res.json(overview);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load admin overview' });
    }
  });

  app.get('/api/admin/schema-sql', requireAdmin, async (_req, res) => {
    try {
      const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
      const sql = await fs.readFile(schemaPath, 'utf8');
      res.json({ sql });
    } catch {
      res.status(404).json({ error: 'Schema SQL file not found' });
    }
  });

  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    try {
      const dataUrl = String(req.body?.dataUrl || '');
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return res.status(400).json({ error: 'صيغة الصورة غير مدعومة (PNG / JPG / WEBP فقط)' });
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'حجم الصورة يتجاوز الحد المسموح (2MB)' });
      }
      // Verify file magic bytes
      const isPng = buffer[0] === 0x89 && buffer[1] === 0x50;
      const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8;
      const isWebp =
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';
      if (!isPng && !isJpg && !isWebp) {
        return res.status(400).json({ error: 'محتوى الصورة غير صالح' });
      }

      const filename = `${crypto.randomUUID()}.${ext}`;
      const dest = path.resolve(UPLOADS_DIR, filename);
      if (!dest.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid upload path' });
      }
      await fs.writeFile(dest, buffer);
      res.status(201).json({ url: `/uploads/${filename}` });
    } catch {
      res.status(500).json({ error: 'Image upload failed' });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    try {
      const product = await adminUpsertProduct(req.body);
      res.json({ product });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to save product' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    try {
      await adminDeleteProduct(req.params.id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to delete product' });
    }
  });

  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    try {
      const category = await adminUpsertCategory(req.body);
      res.json({ category });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to save category' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    try {
      await adminDeleteCategory(req.params.id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to delete category' });
    }
  });

  app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    try {
      const order = await adminUpdateOrder(req.params.id, req.body);
      res.json({ order });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to update order' });
    }
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
    try {
      const action = req.body?.status;
      if (action !== 'approved' && action !== 'rejected' && action !== 'delete') {
        return res.status(400).json({ error: 'Invalid review action' });
      }
      await adminUpdateReviewStatus(req.params.id, action);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to update review' });
    }
  });

  app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
    try {
      const coupon = await adminUpsertCoupon(req.body);
      res.json({ coupon });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to save coupon' });
    }
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
    try {
      await adminDeleteCoupon(req.params.id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to delete coupon' });
    }
  });

  app.patch('/api/admin/custom-requests/:id', requireAdmin, async (req, res) => {
    try {
      const updated = await adminUpdateCustomRequest(req.params.id, req.body);
      res.json({ request: updated });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to update custom request' });
    }
  });

  app.post('/api/admin/banners', requireAdmin, async (req, res) => {
    try {
      const banner = await adminUpsertBanner(req.body);
      res.json({ banner });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to save gallery item' });
    }
  });

  app.delete('/api/admin/banners/:id', requireAdmin, async (req, res) => {
    try {
      await adminDeleteBanner(req.params.id);
      res.json({ ok: true });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to delete gallery item' });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    try {
      const settings = await adminUpdateSettings(req.body);
      res.json({ settings });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Failed to update settings' });
    }
  });

  // Vite Dev Middleware or Production Static Serving
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Al Halawani server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
