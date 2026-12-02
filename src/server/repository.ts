import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createInitialSeedState, type DatabaseState } from './seedData.ts';
import type {
  AdminDashboardStats,
  Banner,
  Category,
  Coupon,
  Customer,
  CustomPerfumeRequest,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicBootstrapData,
  Review,
  StoreSettings,
} from '../types/store.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'store.json');

let writeLock: Promise<void> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeLock.then(fn, fn);
  writeLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getBackendStatus() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anon = process.env.SUPABASE_ANON_KEY?.trim();
  const supabaseConfigured = Boolean(url && key);
  return {
    mode: supabaseConfigured ? 'supabase' : 'local_persistent_store',
    supabaseConfigured,
    hasAnonKey: Boolean(anon),
    schemaPath: '/supabase/schema.sql',
  };
}

async function readState(): Promise<DatabaseState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseState;
    if (!parsed.settings || !Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) {
      throw new Error('Corrupted store shape');
    }
    if (!Array.isArray(parsed.inventory_logs)) parsed.inventory_logs = [];
    // Ensure verified social media fields and migrate placeholder defaults if unchanged
    if (parsed.settings.instagram_url === 'https://instagram.com') {
      parsed.settings.instagram_url = 'https://www.instagram.com/alhalawani_perfume/';
    }
    if (parsed.settings.facebook_url === 'https://facebook.com') {
      parsed.settings.facebook_url = 'https://www.facebook.com/halwaniperfume';
    }
    if (parsed.settings.tiktok_url === 'https://tiktok.com') {
      parsed.settings.tiktok_url = '';
    }
    if (parsed.settings.instagram_enabled === undefined) {
      parsed.settings.instagram_enabled = Boolean(parsed.settings.instagram_url);
    }
    if (parsed.settings.facebook_enabled === undefined) {
      parsed.settings.facebook_enabled = Boolean(parsed.settings.facebook_url);
    }
    if (Array.isArray(parsed.orders)) {
      parsed.orders = parsed.orders.map((o) => ({
        ...o,
        stock_deducted: o.stock_deducted !== undefined ? o.stock_deducted : o.order_status !== 'CANCELLED',
        status_history: Array.isArray(o.status_history)
          ? o.status_history
          : [
              {
                id: crypto.randomUUID(),
                order_id: o.id,
                old_status: null,
                new_status: o.order_status,
                changed_by: 'system',
                created_at: o.created_at,
              },
            ],
      }));
    }
    return parsed;
  } catch {
    const initial = createInitialSeedState();
    await writeState(initial);
    return initial;
  }
}

async function writeState(state: DatabaseState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DATA_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempFile, DATA_FILE);
}

function logAdminActivity(
  state: DatabaseState,
  action: string,
  entity_type: string,
  entity_id: string,
  details: string
) {
  state.admin_activity_logs.unshift({
    id: crypto.randomUUID(),
    action,
    entity_type,
    entity_id,
    details,
    created_at: new Date().toISOString(),
  });
  if (state.admin_activity_logs.length > 200) {
    state.admin_activity_logs = state.admin_activity_logs.slice(0, 200);
  }
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('00962')) return digits.slice(5);
  if (digits.startsWith('962')) return digits.slice(3);
  if (digits.startsWith('07')) return digits.slice(1);
  return digits;
}

export async function getAdminAuthRecord() {
  const state = await readState();
  return state.admin_auth || null;
}

export async function setAdminAuthRecord(passwordHash: string, salt: string) {
  return withLock(async () => {
    const state = await readState();
    if (state.admin_auth) {
      throw new Error('Admin account has already been claimed');
    }
    state.admin_auth = {
      password_hash: passwordHash,
      salt,
      claimed_at: new Date().toISOString(),
    };
    logAdminActivity(state, 'ADMIN_CLAIMED', 'auth', 'admin', 'First-run admin passcode configured');
    await writeState(state);
    return true;
  });
}

export async function getPublicBootstrap(): Promise<PublicBootstrapData> {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    try {
      const [settingsRes, catRes, prodRes, imgRes, varRes, banRes, revRes] = await Promise.all([
        supabase.from('store_settings').select('*').eq('id', 'default').maybeSingle(),
        supabase.from('categories').select('*').eq('active', true).order('sort_order', { ascending: true }),
        supabase.from('products').select('*').eq('active', true).order('created_at', { ascending: false }),
        supabase.from('product_images').select('*').order('sort_order', { ascending: true }),
        supabase.from('product_variants').select('*'),
        supabase.from('banners').select('*').eq('active', true).order('sort_order', { ascending: true }),
        supabase.from('reviews').select('*').eq('status', 'approved').order('created_at', { ascending: false }),
      ]);

      if (!settingsRes.error && settingsRes.data && !catRes.error && !prodRes.error) {
        const images = imgRes.data || [];
        const variants = varRes.data || [];
        const products: Product[] = (prodRes.data || []).map((p: any) => ({
          ...p,
          base_price: Number(p.base_price),
          sale_price: p.sale_price !== null ? Number(p.sale_price) : null,
          images: images.filter((i: any) => i.product_id === p.id),
          variants: variants
            .filter((v: any) => v.product_id === p.id)
            .map((v: any) => ({
              ...v,
              price: Number(v.price),
              sale_price: v.sale_price !== null ? Number(v.sale_price) : null,
            })),
        }));
        return {
          settings: settingsRes.data as StoreSettings,
          categories: (catRes.data || []) as Category[],
          products,
          banners: (banRes.data || []) as Banner[],
          approvedReviews: (revRes.data || []) as Review[],
        };
      }
    } catch {
      // Fall back cleanly to local persistent store if Supabase tables are not initialized yet
    }
  }

  const state = await readState();
  return {
    settings: state.settings,
    categories: state.categories
      .filter((c) => c.active)
      .sort((a, b) => a.sort_order - b.sort_order),
    products: state.products.filter((p) => p.active),
    banners: state.banners
      .filter((b) => b.active)
      .sort((a, b) => a.sort_order - b.sort_order),
    approvedReviews: state.reviews.filter((r) => r.status === 'approved'),
  };
}

export async function getProductBySlug(slug: string) {
  const data = await getPublicBootstrap();
  const product = data.products.find((p) => p.slug === slug);
  if (!product) return null;
  const reviews = data.approvedReviews.filter((r) => r.product_id === product.id);
  const related = data.products
    .filter((p) => p.id !== product.id && p.category_id === product.category_id)
    .slice(0, 4);
  return { product, reviews, related };
}

export async function validateCouponOnServer(
  code: string,
  subtotal: number
): Promise<{ valid: boolean; discount: number; coupon?: Coupon; message?: string }> {
  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode) {
    return { valid: false, discount: 0, message: 'يرجى إدخال كود الخصم' };
  }
  const state = await readState();
  const coupon = state.coupons.find((c) => c.code.toUpperCase() === normalizedCode);
  if (!coupon || !coupon.active) {
    return { valid: false, discount: 0, message: 'كود الخصم غير صالح أو غير مفعل' };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return { valid: false, discount: 0, message: 'انتهت صلاحية كود الخصم' };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      discount: 0,
      message: `الحد الأدنى لاستخدام الكوبون هو ${coupon.min_order_amount.toFixed(2)} د.أ`,
    };
  }
  let discount =
    coupon.discount_type === 'percentage'
      ? (subtotal * coupon.discount_value) / 100
      : coupon.discount_value;
  discount = Math.min(subtotal, Math.round(discount * 100) / 100);
  return { valid: true, discount, coupon };
}

export interface CreateOrderInput {
  idempotency_key: string;
  customer_name: string;
  phone: string;
  country: string;
  city: string;
  area: string;
  address: string;
  customer_notes?: string;
  payment_method: PaymentMethod;
  coupon_code?: string;
  items: {
    product_id: string;
    variant_id?: string | null;
    quantity: number;
  }[];
}

export async function createOrderOnServer(input: CreateOrderInput): Promise<Order> {
  return withLock(async () => {
    const state = await readState();

    // Prevent duplicate orders on refresh/retry
    if (input.idempotency_key) {
      const existing = state.orders.find((o) => o.idempotency_key === input.idempotency_key);
      if (existing) {
        return existing;
      }
    }

    if (!input.customer_name?.trim() || input.customer_name.trim().length < 2) {
      throw new Error('الاسم الكامل مطلوب');
    }
    if (!input.phone?.trim() || normalizePhone(input.phone).length < 8) {
      throw new Error('رقم الهاتف غير صالح');
    }
    if (!input.city?.trim() || !input.area?.trim() || !input.address?.trim()) {
      throw new Error('يرجى إكمال بيانات العنوان والتوصيل');
    }
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new Error('سلة التسوق فارغة');
    }
    if (input.payment_method === 'bank_transfer' && !state.settings.bank_transfer_enabled) {
      throw new Error('التحويل البنكي غير متاح حالياً');
    }

    const orderId = crypto.randomUUID();
    const verifiedItems: OrderItem[] = [];
    let subtotal = 0;

    // Validate stock and compute authoritative server-side prices
    const stockAdjustments: { product: Product; variantId?: string | null; qty: number }[] = [];

    for (const reqItem of input.items) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty <= 0 || qty > 100) {
        throw new Error('كمية المنتج غير صالحة');
      }
      const product = state.products.find((p) => p.id === reqItem.product_id && p.active);
      if (!product) {
        throw new Error('أحد المنتجات المطلوبة غير متاح حالياً');
      }

      let unitPrice = product.sale_price !== null ? product.sale_price : product.base_price;
      let selectedVariantLabel = '';
      let availableStock = product.stock_quantity;

      if (reqItem.variant_id) {
        const variant = product.variants.find((v) => v.id === reqItem.variant_id);
        if (!variant) {
          throw new Error(`الخيار المحدد للمنتج ${product.name_ar} غير متوفر`);
        }
        unitPrice = variant.sale_price !== null ? variant.sale_price : variant.price;
        selectedVariantLabel = variant.label_ar;
        availableStock = variant.stock_quantity;
      }

      if (availableStock < qty) {
        throw new Error(
          `الكمية المطلوبة من "${product.name_ar}" غير متوفرة في المخزون (المتوفر: ${availableStock})`
        );
      }

      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      subtotal = Math.round((subtotal + lineTotal) * 100) / 100;

      verifiedItems.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: product.id,
        product_name: product.name_ar,
        product_name_en: product.name_en,
        product_image: product.images[0]?.url || '',
        selected_variant: selectedVariantLabel,
        variant_id: reqItem.variant_id || null,
        quantity: qty,
        unit_price: unitPrice,
        total_price: lineTotal,
      });

      stockAdjustments.push({ product, variantId: reqItem.variant_id, qty });
    }

    if (subtotal < state.settings.min_order_amount) {
      throw new Error(
        `الحد الأدنى للطلب هو ${state.settings.min_order_amount.toFixed(2)} ${state.settings.currency}`
      );
    }

    // Apply coupon on server
    let discount = 0;
    let appliedCoupon: Coupon | undefined;
    if (input.coupon_code?.trim()) {
      const normalized = input.coupon_code.trim().toUpperCase();
      const c = state.coupons.find((cp) => cp.code.toUpperCase() === normalized);
      if (!c || !c.active) {
        throw new Error('كود الخصم غير صالح');
      }
      if (c.expires_at && new Date(c.expires_at).getTime() < Date.now()) {
        throw new Error('كود الخصم منتهي الصلاحية');
      }
      if (subtotal < c.min_order_amount) {
        throw new Error(`الحد الأدنى للكوبون هو ${c.min_order_amount.toFixed(2)} د.أ`);
      }
      discount =
        c.discount_type === 'percentage' ? (subtotal * c.discount_value) / 100 : c.discount_value;
      discount = Math.min(subtotal, Math.round(discount * 100) / 100);
      appliedCoupon = c;
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const isAmman =
      input.city.includes('عمان') ||
      input.city.includes('عمّان') ||
      input.city.toLowerCase().includes('amman');
    const baseDelivery = isAmman
      ? state.settings.delivery_fee_amman
      : state.settings.delivery_fee_governorates;
    const deliveryFee =
      state.settings.free_delivery_threshold > 0 &&
      afterDiscount >= state.settings.free_delivery_threshold
        ? 0
        : baseDelivery;
    const taxAmount =
      state.settings.tax_rate > 0
        ? Math.round(afterDiscount * (state.settings.tax_rate / 100) * 100) / 100
        : 0;
    const total = Math.round((afterDiscount + deliveryFee + taxAmount) * 100) / 100;

    // Decrement inventory atomically & record inventory logs
    const orderNumber = `HAL-${new Date().getFullYear().toString().slice(-2)}${String(
      state.orders.length + 1001
    )}`;
    const invTs = new Date().toISOString();
    for (const adj of stockAdjustments) {
      if (adj.variantId) {
        const v = adj.product.variants.find((vr) => vr.id === adj.variantId);
        if (v) v.stock_quantity = Math.max(0, v.stock_quantity - adj.qty);
        adj.product.stock_quantity = adj.product.variants.reduce(
          (acc, item) => acc + item.stock_quantity,
          0
        );
      } else {
        adj.product.stock_quantity = Math.max(0, adj.product.stock_quantity - adj.qty);
      }
      state.inventory_logs.unshift({
        id: crypto.randomUUID(),
        product_id: adj.product.id,
        product_name: adj.product.name_ar,
        variant_id: adj.variantId || null,
        change_amount: -adj.qty,
        reason: 'ORDER_CREATED',
        reference_id: orderNumber,
        created_at: invTs,
      });
    }
    if (state.inventory_logs.length > 500) {
      state.inventory_logs = state.inventory_logs.slice(0, 500);
    }

    // Upsert customer record
    const normPhone = normalizePhone(input.phone);
    let customer = state.customers.find((c) => normalizePhone(c.phone) === normPhone);
    const ts = new Date().toISOString();
    if (!customer) {
      customer = {
        id: crypto.randomUUID(),
        full_name: input.customer_name.trim(),
        phone: input.phone.trim(),
        country: input.country?.trim() || 'Jordan',
        city: input.city.trim(),
        area: input.area.trim(),
        address: input.address.trim(),
        total_orders: 1,
        total_spent: total,
        created_at: ts,
        updated_at: ts,
      };
      state.customers.unshift(customer);
    } else {
      customer.full_name = input.customer_name.trim();
      customer.city = input.city.trim();
      customer.area = input.area.trim();
      customer.address = input.address.trim();
      customer.total_orders += 1;
      customer.total_spent = Math.round((customer.total_spent + total) * 100) / 100;
      customer.updated_at = ts;
    }

    const order: Order = {
      id: orderId,
      order_number: orderNumber,
      idempotency_key: input.idempotency_key || crypto.randomUUID(),
      customer_id: customer.id,
      customer_name: input.customer_name.trim(),
      phone: input.phone.trim(),
      country: input.country?.trim() || 'Jordan',
      city: input.city.trim(),
      area: input.area.trim(),
      address: input.address.trim(),
      subtotal,
      discount,
      coupon_code: appliedCoupon ? appliedCoupon.code : null,
      delivery_fee: deliveryFee,
      tax_amount: taxAmount,
      total,
      payment_method: input.payment_method,
      payment_status: 'PENDING',
      order_status: 'NEW',
      stock_deducted: true,
      customer_notes: input.customer_notes?.trim() || '',
      admin_notes: '',
      items: verifiedItems,
      status_history: [
        {
          id: crypto.randomUUID(),
          order_id: orderId,
          old_status: null,
          new_status: 'NEW',
          changed_by: 'customer',
          created_at: ts,
        },
      ],
      created_at: ts,
      updated_at: ts,
    };

    state.orders.unshift(order);

    if (appliedCoupon) {
      appliedCoupon.usage_count += 1;
      state.coupon_usage.unshift({
        id: crypto.randomUUID(),
        coupon_id: appliedCoupon.id,
        order_id: order.id,
        customer_phone: order.phone,
        discount_applied: discount,
        created_at: ts,
      });
    }

    await writeState(state);
    return order;
  });
}

export async function trackOrderOnServer(orderNumber: string, phone: string): Promise<Order | null> {
  const cleanOrderNum = orderNumber.trim().toUpperCase();
  const cleanPhone = normalizePhone(phone.trim());
  if (!cleanOrderNum || cleanPhone.length < 7) return null;

  const state = await readState();
  const order = state.orders.find(
    (o) =>
      o.order_number.toUpperCase() === cleanOrderNum && normalizePhone(o.phone) === cleanPhone
  );
  if (!order) return null;

  // Strip internal admin notes from public tracking payload
  return {
    ...order,
    admin_notes: '',
  };
}

export async function submitReviewOnServer(input: {
  product_id: string;
  customer_name: string;
  rating: number;
  comment: string;
}): Promise<Review> {
  return withLock(async () => {
    const state = await readState();
    const product = state.products.find((p) => p.id === input.product_id && p.active);
    if (!product) throw new Error('المنتج غير موجود');
    const rating = Math.round(Number(input.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      throw new Error('التقييم يجب أن يكون من 1 إلى 5');
    }
    if (!input.customer_name?.trim() || !input.comment?.trim()) {
      throw new Error('الاسم والتعليق مطلوبان');
    }

    const review: Review = {
      id: crypto.randomUUID(),
      product_id: product.id,
      product_name: product.name_ar,
      customer_name: input.customer_name.trim().slice(0, 80),
      rating,
      comment: input.comment.trim().slice(0, 600),
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    state.reviews.unshift(review);
    await writeState(state);
    return review;
  });
}

export async function submitCustomPerfumeRequest(input: {
  customer_name: string;
  phone: string;
  fragrance_type: string;
  bottle_size: string;
  description: string;
  notes?: string;
}): Promise<CustomPerfumeRequest> {
  return withLock(async () => {
    if (!input.customer_name?.trim() || !input.phone?.trim() || !input.fragrance_type?.trim()) {
      throw new Error('الاسم ورقم الهاتف ونوع العطر المفضل مطلوبة');
    }
    const state = await readState();
    const request: CustomPerfumeRequest = {
      id: crypto.randomUUID(),
      customer_name: input.customer_name.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 30),
      fragrance_type: input.fragrance_type.trim().slice(0, 100),
      bottle_size: input.bottle_size?.trim().slice(0, 40) || '50ml',
      description: input.description?.trim().slice(0, 800) || '',
      notes: input.notes?.trim().slice(0, 600) || '',
      status: 'NEW',
      admin_notes: '',
      created_at: new Date().toISOString(),
    };
    state.custom_perfume_requests.unshift(request);
    await writeState(state);
    return request;
  });
}

// ================= ADMIN OPERATIONS =================

export async function getAdminOverview(): Promise<{
  stats: AdminDashboardStats;
  products: Product[];
  categories: Category[];
  orders: Order[];
  customers: Customer[];
  reviews: Review[];
  coupons: Coupon[];
  customRequests: CustomPerfumeRequest[];
  banners: Banner[];
  settings: StoreSettings;
  backendStatus: ReturnType<typeof getBackendStatus>;
}> {
  const state = await readState();
  const validOrders = state.orders.filter((o) => o.order_status !== 'CANCELLED');
  const totalSales = Math.round(validOrders.reduce((sum, o) => sum + o.total, 0) * 100) / 100;

  // Build real 7-day / recent sales series from actual orders
  const salesMap = new Map<string, { total: number; count: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    salesMap.set(key, { total: 0, count: 0 });
  }
  for (const order of validOrders) {
    const day = order.created_at.slice(0, 10);
    if (salesMap.has(day)) {
      const curr = salesMap.get(day)!;
      curr.total = Math.round((curr.total + order.total) * 100) / 100;
      curr.count += 1;
    }
  }

  const productPerf = new Map<string, { product_id: string; name: string; quantity: number; revenue: number }>();
  for (const order of validOrders) {
    for (const item of order.items) {
      const existing = productPerf.get(item.product_id) || {
        product_id: item.product_id,
        name: item.product_name,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += item.quantity;
      existing.revenue = Math.round((existing.revenue + item.total_price) * 100) / 100;
      productPerf.set(item.product_id, existing);
    }
  }

  const topProducts = Array.from(productPerf.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const stats: AdminDashboardStats = {
    totalSales,
    totalOrders: state.orders.length,
    newOrders: state.orders.filter((o) => o.order_status === 'NEW').length,
    confirmedOrders: state.orders.filter((o) => o.order_status === 'CONFIRMED').length,
    processingOrders: state.orders.filter((o) => o.order_status === 'PROCESSING').length,
    shippedOrders: state.orders.filter((o) => o.order_status === 'SHIPPED').length,
    deliveredOrders: state.orders.filter((o) => o.order_status === 'DELIVERED').length,
    cancelledOrders: state.orders.filter((o) => o.order_status === 'CANCELLED').length,
    totalProducts: state.products.length,
    lowStockProducts: state.products.filter((p) => p.stock_quantity <= 5).length,
    salesSeries: Array.from(salesMap.entries()).map(([date, val]) => ({
      date,
      total: val.total,
      count: val.count,
    })),
    topProducts,
    recentOrders: state.orders.slice(0, 6),
    recentActivity: state.admin_activity_logs.slice(0, 12),
    inventoryLogs: (state.inventory_logs || []).slice(0, 40),
  };

  return {
    stats,
    products: state.products,
    categories: state.categories.sort((a, b) => a.sort_order - b.sort_order),
    orders: state.orders,
    customers: state.customers,
    reviews: state.reviews.map((r) => ({
      ...r,
      product_name:
        r.product_name || state.products.find((p) => p.id === r.product_id)?.name_ar || '',
    })),
    coupons: state.coupons,
    customRequests: state.custom_perfume_requests,
    banners: state.banners.sort((a, b) => a.sort_order - b.sort_order),
    settings: state.settings,
    backendStatus: getBackendStatus(),
  };
}

export async function adminUpsertProduct(payload: Partial<Product> & { id?: string }): Promise<Product> {
  return withLock(async () => {
    const state = await readState();
    const ts = new Date().toISOString();
    const isEdit = Boolean(payload.id && state.products.some((p) => p.id === payload.id));
    const id = isEdit ? payload.id! : crypto.randomUUID();

    const slugBase = (payload.slug || payload.name_en || payload.name_ar || 'product')
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF-]+/g, '-')
      .replace(/^-|-$/g, '');

    const existing = isEdit ? state.products.find((p) => p.id === id)! : null;
    const variants = Array.isArray(payload.variants)
      ? payload.variants.map((v) => ({
          id: v.id || crypto.randomUUID(),
          product_id: id,
          label_ar: v.label_ar || v.size_ml || 'حجم قياسي',
          label_en: v.label_en || v.size_ml || 'Standard',
          size_ml: v.size_ml || '',
          price: Math.max(0, Number(v.price) || 0),
          sale_price:
            v.sale_price !== null && v.sale_price !== undefined && v.sale_price !== ('' as any)
              ? Math.max(0, Number(v.sale_price))
              : null,
          stock_quantity: Math.max(0, Math.floor(Number(v.stock_quantity) || 0)),
          sku: v.sku || `${payload.sku || 'SKU'}-${v.size_ml || 'V'}`,
        }))
      : existing?.variants || [];

    const images = Array.isArray(payload.images)
      ? payload.images
          .filter((img) => img.url?.trim())
          .map((img, idx) => ({
            id: img.id || crypto.randomUUID(),
            product_id: id,
            url: img.url.trim(),
            alt_ar: img.alt_ar || payload.name_ar || '',
            alt_en: img.alt_en || payload.name_en || '',
            sort_order: idx + 1,
          }))
      : existing?.images || [];

    const totalStock =
      variants.length > 0
        ? variants.reduce((sum, v) => sum + v.stock_quantity, 0)
        : Math.max(0, Math.floor(Number(payload.stock_quantity ?? existing?.stock_quantity ?? 0)));

    const product: Product = {
      id,
      name_ar: (payload.name_ar ?? existing?.name_ar ?? '').trim(),
      name_en: (payload.name_en ?? existing?.name_en ?? '').trim(),
      slug:
        existing?.slug && payload.slug === existing.slug
          ? existing.slug
          : `${slugBase || 'item'}-${id.slice(0, 4)}`,
      description_ar: payload.description_ar ?? existing?.description_ar ?? '',
      description_en: payload.description_en ?? existing?.description_en ?? '',
      category_id: payload.category_id ?? existing?.category_id ?? state.categories[0]?.id ?? '',
      subcategory: payload.subcategory ?? existing?.subcategory ?? '',
      base_price: Math.max(0, Number(payload.base_price ?? existing?.base_price ?? 0)),
      sale_price:
        payload.sale_price !== undefined
          ? payload.sale_price !== null && payload.sale_price !== ('' as any)
            ? Math.max(0, Number(payload.sale_price))
            : null
          : existing?.sale_price ?? null,
      sku: (payload.sku ?? existing?.sku ?? `HAL-${Date.now().toString().slice(-5)}`).trim(),
      stock_quantity: totalStock,
      featured: Boolean(payload.featured ?? existing?.featured ?? false),
      best_seller: Boolean(payload.best_seller ?? existing?.best_seller ?? false),
      active: payload.active !== undefined ? Boolean(payload.active) : existing?.active ?? true,
      is_sample_catalog: false,
      created_at: existing?.created_at || ts,
      images,
      variants,
    };

    if (!product.name_ar) throw new Error('اسم المنتج بالعربية مطلوب');

    if (isEdit) {
      state.products = state.products.map((p) => (p.id === id ? product : p));
      logAdminActivity(state, 'UPDATE_PRODUCT', 'product', id, `Updated product ${product.name_ar}`);
    } else {
      state.products.unshift(product);
      logAdminActivity(state, 'CREATE_PRODUCT', 'product', id, `Created product ${product.name_ar}`);
    }

    await writeState(state);
    return product;
  });
}

export async function adminDeleteProduct(id: string) {
  return withLock(async () => {
    const state = await readState();
    const target = state.products.find((p) => p.id === id);
    if (!target) throw new Error('المنتج غير موجود');
    state.products = state.products.filter((p) => p.id !== id);
    logAdminActivity(state, 'DELETE_PRODUCT', 'product', id, `Deleted product ${target.name_ar}`);
    await writeState(state);
    return { deleted: true };
  });
}

export async function adminUpsertCategory(payload: Partial<Category> & { id?: string }): Promise<Category> {
  return withLock(async () => {
    const state = await readState();
    const isEdit = Boolean(payload.id && state.categories.some((c) => c.id === payload.id));
    const id = isEdit ? payload.id! : crypto.randomUUID();
    const existing = isEdit ? state.categories.find((c) => c.id === id)! : null;

    const category: Category = {
      id,
      name_ar: (payload.name_ar ?? existing?.name_ar ?? '').trim(),
      name_en: (payload.name_en ?? existing?.name_en ?? '').trim(),
      slug:
        (payload.slug ?? existing?.slug ?? payload.name_en ?? `cat-${id.slice(0, 6)}`)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-'),
      description_ar: payload.description_ar ?? existing?.description_ar ?? '',
      description_en: payload.description_en ?? existing?.description_en ?? '',
      image_url: payload.image_url ?? existing?.image_url ?? '',
      sort_order: Number(payload.sort_order ?? existing?.sort_order ?? state.categories.length + 1),
      active: payload.active !== undefined ? Boolean(payload.active) : existing?.active ?? true,
      subcategories: payload.subcategories ?? existing?.subcategories ?? [],
      created_at: existing?.created_at || new Date().toISOString(),
    };

    if (!category.name_ar) throw new Error('اسم القسم بالعربية مطلوب');

    if (isEdit) {
      state.categories = state.categories.map((c) => (c.id === id ? category : c));
      logAdminActivity(state, 'UPDATE_CATEGORY', 'category', id, `Updated category ${category.name_ar}`);
    } else {
      state.categories.push(category);
      logAdminActivity(state, 'CREATE_CATEGORY', 'category', id, `Created category ${category.name_ar}`);
    }

    await writeState(state);
    return category;
  });
}

export async function adminDeleteCategory(id: string) {
  return withLock(async () => {
    const state = await readState();
    const hasProducts = state.products.some((p) => p.category_id === id);
    if (hasProducts) {
      throw new Error('لا يمكن حذف قسم يحتوي على منتجات حالية');
    }
    state.categories = state.categories.filter((c) => c.id !== id);
    logAdminActivity(state, 'DELETE_CATEGORY', 'category', id, `Deleted category ${id}`);
    await writeState(state);
    return { deleted: true };
  });
}

export async function adminUpdateOrder(
  id: string,
  updates: {
    order_status?: OrderStatus;
    payment_status?: Order['payment_status'];
    admin_notes?: string;
  }
): Promise<Order> {
  return withLock(async () => {
    const state = await readState();
    const order = state.orders.find((o) => o.id === id);
    if (!order) throw new Error('الطلب غير موجود');

    const prevStatus = order.order_status;
    const nowIso = new Date().toISOString();

    if (updates.order_status && updates.order_status !== prevStatus) {
      if (prevStatus === 'DELIVERED' || prevStatus === 'CANCELLED') {
        throw new Error(
          `لا يمكن تغيير حالة الطلب بعد الوصول إلى الحالة النهائية (${prevStatus})`
        );
      }

      const validOrder: Record<OrderStatus, OrderStatus[]> = {
        NEW: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
        CONFIRMED: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
        PROCESSING: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
        SHIPPED: ['DELIVERED', 'CANCELLED'],
        DELIVERED: [],
        CANCELLED: [],
      };
      if (!validOrder[prevStatus].includes(updates.order_status)) {
        throw new Error(`انتقال الحالة من ${prevStatus} إلى ${updates.order_status} غير مسموح`);
      }

      order.order_status = updates.order_status;
      if (!Array.isArray(order.status_history)) order.status_history = [];
      order.status_history.push({
        id: crypto.randomUUID(),
        order_id: order.id,
        old_status: prevStatus,
        new_status: updates.order_status,
        changed_by: 'admin',
        created_at: nowIso,
      });

      // Restore stock safely if cancelling an order whose stock was previously deducted
      if (updates.order_status === 'CANCELLED' && order.stock_deducted !== false) {
        for (const item of order.items) {
          const prod = state.products.find((p) => p.id === item.product_id);
          if (prod) {
            if (item.variant_id) {
              const v = prod.variants.find((vr) => vr.id === item.variant_id);
              if (v) v.stock_quantity += item.quantity;
              prod.stock_quantity = prod.variants.reduce((s, vr) => s + vr.stock_quantity, 0);
            } else {
              prod.stock_quantity += item.quantity;
            }
            state.inventory_logs.unshift({
              id: crypto.randomUUID(),
              product_id: prod.id,
              product_name: prod.name_ar,
              variant_id: item.variant_id || null,
              change_amount: item.quantity,
              reason: 'ORDER_CANCELLED',
              reference_id: order.order_number,
              created_at: nowIso,
            });
          }
        }
        order.stock_deducted = false;
      }
    }
    if (updates.payment_status) {
      order.payment_status = updates.payment_status;
    }
    if (updates.admin_notes !== undefined) {
      order.admin_notes = updates.admin_notes;
    }
    order.updated_at = nowIso;

    logAdminActivity(
      state,
      'UPDATE_ORDER',
      'order',
      order.order_number,
      `Order ${order.order_number} -> ${order.order_status}`
    );
    await writeState(state);
    return order;
  });
}

export async function adminUpdateReviewStatus(
  id: string,
  status: 'approved' | 'rejected' | 'delete'
) {
  return withLock(async () => {
    const state = await readState();
    if (status === 'delete') {
      state.reviews = state.reviews.filter((r) => r.id !== id);
      logAdminActivity(state, 'DELETE_REVIEW', 'review', id, 'Deleted customer review');
    } else {
      const review = state.reviews.find((r) => r.id === id);
      if (!review) throw new Error('التقييم غير موجود');
      review.status = status;
      logAdminActivity(state, 'MODERATE_REVIEW', 'review', id, `Review marked ${status}`);
    }
    await writeState(state);
    return { ok: true };
  });
}

export async function adminUpsertCoupon(payload: Partial<Coupon> & { id?: string }): Promise<Coupon> {
  return withLock(async () => {
    const state = await readState();
    const isEdit = Boolean(payload.id && state.coupons.some((c) => c.id === payload.id));
    const id = isEdit ? payload.id! : crypto.randomUUID();
    const existing = isEdit ? state.coupons.find((c) => c.id === id)! : null;

    const code = (payload.code ?? existing?.code ?? '').trim().toUpperCase();
    if (!code) throw new Error('رمز الكوبون مطلوب');

    const coupon: Coupon = {
      id,
      code,
      discount_type: payload.discount_type ?? existing?.discount_type ?? 'percentage',
      discount_value: Math.max(0.01, Number(payload.discount_value ?? existing?.discount_value ?? 10)),
      min_order_amount: Math.max(0, Number(payload.min_order_amount ?? existing?.min_order_amount ?? 0)),
      expires_at: payload.expires_at !== undefined ? payload.expires_at : existing?.expires_at ?? null,
      active: payload.active !== undefined ? Boolean(payload.active) : existing?.active ?? true,
      usage_count: existing?.usage_count ?? 0,
      created_at: existing?.created_at || new Date().toISOString(),
    };

    if (isEdit) {
      state.coupons = state.coupons.map((c) => (c.id === id ? coupon : c));
      logAdminActivity(state, 'UPDATE_COUPON', 'coupon', id, `Updated coupon ${coupon.code}`);
    } else {
      state.coupons.unshift(coupon);
      logAdminActivity(state, 'CREATE_COUPON', 'coupon', id, `Created coupon ${coupon.code}`);
    }
    await writeState(state);
    return coupon;
  });
}

export async function adminDeleteCoupon(id: string) {
  return withLock(async () => {
    const state = await readState();
    state.coupons = state.coupons.filter((c) => c.id !== id);
    logAdminActivity(state, 'DELETE_COUPON', 'coupon', id, `Deleted coupon ${id}`);
    await writeState(state);
    return { deleted: true };
  });
}

export async function adminUpdateCustomRequest(
  id: string,
  updates: { status?: CustomPerfumeRequest['status']; admin_notes?: string }
) {
  return withLock(async () => {
    const state = await readState();
    const reqItem = state.custom_perfume_requests.find((r) => r.id === id);
    if (!reqItem) throw new Error('الطلب غير موجود');
    if (updates.status) reqItem.status = updates.status;
    if (updates.admin_notes !== undefined) reqItem.admin_notes = updates.admin_notes;
    logAdminActivity(
      state,
      'UPDATE_CUSTOM_REQUEST',
      'custom_request',
      id,
      `Custom request for ${reqItem.customer_name} -> ${reqItem.status}`
    );
    await writeState(state);
    return reqItem;
  });
}

export async function adminUpsertBanner(payload: Partial<Banner> & { id?: string }): Promise<Banner> {
  return withLock(async () => {
    const state = await readState();
    const isEdit = Boolean(payload.id && state.banners.some((b) => b.id === payload.id));
    const id = isEdit ? payload.id! : crypto.randomUUID();
    const existing = isEdit ? state.banners.find((b) => b.id === id)! : null;

    const banner: Banner = {
      id,
      title_ar: (payload.title_ar ?? existing?.title_ar ?? '').trim(),
      title_en: (payload.title_en ?? existing?.title_en ?? '').trim(),
      image_url: (payload.image_url ?? existing?.image_url ?? '').trim(),
      link_url: (payload.link_url ?? existing?.link_url ?? '/shop').trim(),
      placement: payload.placement ?? existing?.placement ?? 'gallery',
      sort_order: Number(payload.sort_order ?? existing?.sort_order ?? state.banners.length + 1),
      active: payload.active !== undefined ? Boolean(payload.active) : existing?.active ?? true,
      created_at: existing?.created_at || new Date().toISOString(),
    };
    if (!banner.image_url) throw new Error('رابط الصورة مطلوب');

    if (isEdit) {
      state.banners = state.banners.map((b) => (b.id === id ? banner : b));
      logAdminActivity(state, 'UPDATE_BANNER', 'banner', id, `Updated gallery/banner ${banner.title_ar}`);
    } else {
      state.banners.push(banner);
      logAdminActivity(state, 'CREATE_BANNER', 'banner', id, `Added gallery/banner ${banner.title_ar}`);
    }
    await writeState(state);
    return banner;
  });
}

export async function adminDeleteBanner(id: string) {
  return withLock(async () => {
    const state = await readState();
    state.banners = state.banners.filter((b) => b.id !== id);
    logAdminActivity(state, 'DELETE_BANNER', 'banner', id, `Deleted banner ${id}`);
    await writeState(state);
    return { deleted: true };
  });
}

function sanitizeSocialUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // fallback invalid
  }
  throw new Error('رابط الحساب الاجتماعي يجب أن يبدأ بـ https:// أو http://');
}

export async function adminUpdateSettings(updates: Partial<StoreSettings>): Promise<StoreSettings> {
  return withLock(async () => {
    const state = await readState();
    const nextInstagramUrl =
      updates.instagram_url !== undefined
        ? sanitizeSocialUrl(updates.instagram_url)
        : state.settings.instagram_url;
    const nextFacebookUrl =
      updates.facebook_url !== undefined
        ? sanitizeSocialUrl(updates.facebook_url)
        : state.settings.facebook_url;

    state.settings = {
      ...state.settings,
      ...updates,
      id: 'default',
      instagram_url: nextInstagramUrl,
      instagram_enabled:
        updates.instagram_enabled !== undefined
          ? Boolean(updates.instagram_enabled)
          : state.settings.instagram_enabled ?? true,
      facebook_url: nextFacebookUrl,
      facebook_enabled:
        updates.facebook_enabled !== undefined
          ? Boolean(updates.facebook_enabled)
          : state.settings.facebook_enabled ?? true,
      tax_rate: Math.max(0, Number(updates.tax_rate ?? state.settings.tax_rate)),
      delivery_fee_amman: Math.max(
        0,
        Number(updates.delivery_fee_amman ?? state.settings.delivery_fee_amman)
      ),
      delivery_fee_governorates: Math.max(
        0,
        Number(updates.delivery_fee_governorates ?? state.settings.delivery_fee_governorates)
      ),
      free_delivery_threshold: Math.max(
        0,
        Number(updates.free_delivery_threshold ?? state.settings.free_delivery_threshold)
      ),
      min_order_amount: Math.max(
        0,
        Number(updates.min_order_amount ?? state.settings.min_order_amount)
      ),
      updated_at: new Date().toISOString(),
    };
    logAdminActivity(state, 'UPDATE_SETTINGS', 'settings', 'default', 'Updated store content and settings');
    await writeState(state);
    return state.settings;
  });
}
