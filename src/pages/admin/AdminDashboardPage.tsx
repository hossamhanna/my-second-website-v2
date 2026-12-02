import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  FolderTree,
  Image as ImageIcon,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import type {
  AdminDashboardStats,
  Banner,
  Category,
  Coupon,
  Customer,
  CustomPerfumeRequest,
  Order,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
} from '../../types/store.ts';
import { AdminProductModal } from './AdminProductModal.tsx';
import { AdminOrderModal } from './AdminOrderModal.tsx';
import { buildWhatsAppUrl } from '../../components/WhatsAppFloatingButton.tsx';
import {
  getAllowedOrderStatuses,
  getOrderStatusLabel,
  getStatusBadgeClass,
} from '../../utils/orderStatus.ts';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'customers'
  | 'promotions'
  | 'custom_requests'
  | 'reports'
  | 'reviews'
  | 'gallery'
  | 'settings';

interface OverviewPayload {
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
  backendStatus: {
    mode: string;
    supabaseConfigured: boolean;
    hasAnonKey: boolean;
    schemaPath: string;
  };
}

export const AdminDashboardPage: React.FC = () => {
  const { t, lang, adminToken, setAdminToken, showToast, refreshStorefront } = useStore();

  const [authChecking, setAuthChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [data, setData] = useState<OverviewPayload | null>(null);

  // Filters, Notifications & Modals
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [orderDateFilter, setOrderDateFilter] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pendingCancelOrder, setPendingCancelOrder] = useState<Order | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const prevOrderCountRef = useRef<number | null>(null);

  const [productSearch, setProductSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);

  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Category quick form
  const [catForm, setCatForm] = useState<Partial<Category>>({
    name_ar: '',
    name_en: '',
    slug: '',
    description_ar: '',
    image_url: '',
    sort_order: 1,
    active: true,
  });

  // Coupon quick form
  const [couponForm, setCouponForm] = useState<Partial<Coupon>>({
    code: '',
    discount_type: 'percentage',
    discount_value: 10,
    min_order_amount: 0,
    expires_at: null,
    active: true,
  });

  // Banner/Gallery quick form
  const [bannerForm, setBannerForm] = useState<Partial<Banner>>({
    title_ar: '',
    title_en: '',
    image_url: '',
    link_url: '/shop',
    placement: 'gallery',
    sort_order: 1,
    active: true,
  });

  // Settings form
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);
  const [schemaSql, setSchemaSql] = useState<string | null>(null);

  const checkAuthStatus = useCallback(async () => {
    setAuthChecking(true);
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
      });
      const json = await res.json();
      setNeedsSetup(Boolean(json.needsSetup));
      if (adminToken && !json.authenticated) {
        setAdminToken(null);
      }
    } catch {
      // ignore
    } finally {
      setAuthChecking(false);
    }
  }, [adminToken, setAdminToken]);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const fetchOverview = useCallback(
    async (silent = false) => {
      if (!adminToken) return;
      if (!silent) setLoadingData(true);
      try {
        const res = await fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (res.status === 401) {
          setAdminToken(null);
          return;
        }
        const json = (await res.json()) as OverviewPayload;
        const incomingCount = json.orders.length;
        if (
          prevOrderCountRef.current !== null &&
          incomingCount > prevOrderCountRef.current &&
          json.settings.order_notifications_enabled
        ) {
          showToast(
            t('وصل طلب جديد! يرجى مراجعة قائمة الطلبات.', 'A new order has arrived!'),
            'info'
          );
        }
        prevOrderCountRef.current = incomingCount;
        setData(json);
        if (!silent) {
          setSettingsDraft(json.settings);
        }
      } catch {
        if (!silent) {
          showToast(t('تعذر تحميل بيانات لوحة التحكم', 'Failed to load dashboard'), 'error');
        }
      } finally {
        if (!silent) setLoadingData(false);
      }
    },
    [adminToken, setAdminToken, showToast, t]
  );

  useEffect(() => {
    if (adminToken) {
      fetchOverview(false);
      const timer = window.setInterval(() => {
        fetchOverview(true);
      }, 10000);
      return () => window.clearInterval(timer);
    }
  }, [adminToken, fetchOverview]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsSetup && passwordInput !== confirmPasswordInput) {
      showToast(t('كلمتا المرور غير متطابقتين', 'Passwords do not match'), 'error');
      return;
    }
    setAuthSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Auth failed');
      setAdminToken(json.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setNeedsSetup(false);
      showToast(t('تم تسجيل الدخول إلى لوحة الإدارة', 'Signed in to Admin Dashboard'), 'success');
    } catch (err: any) {
      showToast(err?.message || t('فشل تسجيل الدخول', 'Authentication failed'), 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAfterMutation = async () => {
    await Promise.all([fetchOverview(false), refreshStorefront()]);
  };

  const handleInlineStatusUpdate = async (order: Order, nextStatus: OrderStatus) => {
    if (!adminToken || nextStatus === order.order_status) return;
    if (nextStatus === 'CANCELLED') {
      setPendingCancelOrder(order);
      return;
    }
    setUpdatingOrderId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ order_status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      showToast(
        t(
          `تم تحديث حالة الطلب ${order.order_number} إلى ${getOrderStatusLabel(nextStatus, 'ar')}`,
          `Order ${order.order_number} updated to ${nextStatus}`
        ),
        'success'
      );
      await handleAfterMutation();
    } catch (err: any) {
      showToast(err?.message || t('تعذر تحديث حالة الطلب', 'Failed to update status'), 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const confirmCancelOrderAction = async () => {
    if (!pendingCancelOrder || !adminToken) return;
    setUpdatingOrderId(pendingCancelOrder.id);
    try {
      const res = await fetch(`/api/admin/orders/${pendingCancelOrder.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ order_status: 'CANCELLED' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Cancel failed');
      showToast(
        t(
          `تم إلغاء الطلب ${pendingCancelOrder.order_number} واسترجاع المخزون بنجاح`,
          `Order ${pendingCancelOrder.order_number} cancelled and stock restored`
        ),
        'info'
      );
      setPendingCancelOrder(null);
      await handleAfterMutation();
    } catch (err: any) {
      showToast(err?.message || t('تعذر إلغاء الطلب', 'Failed to cancel order'), 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = orderSearch.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.order_status !== orderStatusFilter) return false;
      if (orderDateFilter && !o.created_at.startsWith(orderDateFilter)) return false;
      if (
        q &&
        !o.order_number.toLowerCase().includes(q) &&
        !o.customer_name.toLowerCase().includes(q) &&
        !o.phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, orderSearch, orderStatusFilter, orderDateFilter]);

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    const q = productSearch.trim().toLowerCase();
    if (!q) return data.products;
    return data.products.filter(
      (p) =>
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [data, productSearch]);

  const filteredCustomers = useMemo(() => {
    if (!data) return [];
    const q = customerSearch.trim().toLowerCase();
    if (!q) return data.customers;
    return data.customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [data, customerSearch]);

  if (authChecking) {
    return (
      <main className="min-h-screen bg-[#10100F] text-white flex items-center justify-center p-6">
        <p className="text-sm text-[#DFC58C]">{t('جاري التحقق من الجلسة...', 'Checking session...')}</p>
      </main>
    );
  }

  if (!adminToken) {
    return (
      <main className="min-h-screen bg-[#10100F] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#181816] rounded-2xl border border-[#C5A15B]/35 p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-full bg-[#C5A15B]/15 text-[#C5A15B] flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#DFC58C]">
              {needsSetup
                ? t('إعداد كلمة مرور الإدارة لأول مرة', 'First-Run Admin Password Setup')
                : t('تسجيل دخول لوحة الإدارة', 'Admin Dashboard Sign In')}
            </h1>
            <p className="text-xs text-white/70">
              {needsSetup
                ? t(
                    'قم بتعيين كلمة مرور آمنة (6 أحرف على الأقل) لحماية لوحة تحكم متجر الحلواني.',
                    'Set a secure admin password (min 6 characters) to claim and protect the dashboard.'
                  )
                : t(
                    'أدخل كلمة مرور الإدارة للوصول إلى الطلبات والمنتجات والإعدادات.',
                    'Enter your admin password to manage orders, products, and settings.'
                  )}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#DFC58C]">
                {t('كلمة المرور', 'Password')}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#10100F] border border-[#C5A15B]/30 text-sm text-white outline-none focus:border-[#C5A15B]"
              />
            </div>

            {needsSetup && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#DFC58C]">
                  {t('تأكيد كلمة المرور', 'Confirm Password')}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#10100F] border border-[#C5A15B]/30 text-sm text-white outline-none focus:border-[#C5A15B]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors disabled:opacity-60"
            >
              {authSubmitting
                ? t('جاري التحقق...', 'Authenticating...')
                : needsSetup
                  ? t('حفظ والدخول للوحة الإدارة', 'Claim & Open Dashboard')
                  : t('تسجيل الدخول', 'Sign In')}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const stats = data?.stats;
  const maxChartVal = Math.max(1, ...(stats?.salesSeries.map((s) => s.total) || [1]));
  const newOrdersList = useMemo(
    () => (data ? data.orders.filter((o) => o.order_status === 'NEW') : []),
    [data]
  );

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: t('الرئيسية', 'Dashboard'), icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: 'orders',
      label: t('الطلبات', 'Orders'),
      icon: <ShoppingCart className="w-4 h-4" />,
      badge: stats?.newOrders || 0,
    },
    { id: 'products', label: t('المنتجات', 'Products'), icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: t('الأقسام', 'Categories'), icon: <FolderTree className="w-4 h-4" /> },
    { id: 'customers', label: t('العملاء', 'Customers'), icon: <Users className="w-4 h-4" /> },
    {
      id: 'promotions',
      label: t('العروض والكوبونات', 'Offers & Coupons'),
      icon: <Tag className="w-4 h-4" />,
    },
    {
      id: 'custom_requests',
      label: t('طلبات تركيب العطور', 'Custom Mixing'),
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'reports',
      label: t('التقارير', 'Reports'),
      icon: <FileSpreadsheet className="w-4 h-4" />,
    },
    { id: 'reviews', label: t('التقييمات', 'Reviews'), icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'gallery', label: t('المعرض والبنرات', 'Gallery'), icon: <ImageIcon className="w-4 h-4" /> },
    {
      id: 'settings',
      label: t('إعدادات المتجر', 'Store Settings'),
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const handleExportOrdersCsv = () => {
    if (!data) return;
    const headers = [
      'Order Number',
      'Date',
      'Customer',
      'Phone',
      'City',
      'Area',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Subtotal',
      'Discount',
      'Delivery Fee',
      'Total (JOD)',
    ];
    const rows = data.orders.map((o) =>
      [
        o.order_number,
        o.created_at,
        `"${o.customer_name.replace(/"/g, '""')}"`,
        o.phone,
        `"${o.city.replace(/"/g, '""')}"`,
        `"${o.area.replace(/"/g, '""')}"`,
        o.payment_method,
        o.payment_status,
        o.order_status,
        o.subtotal.toFixed(2),
        o.discount.toFixed(2),
        o.delivery_fee.toFixed(2),
        o.total.toFixed(2),
      ].join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alhalawani-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F7F3EA] text-[#10100F] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#10100F] text-white shrink-0 border-b lg:border-b-0 lg:border-e border-[#C5A15B]/20 no-print flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <p className="font-display text-base font-bold text-[#DFC58C]">
                {t('إدارة الحلواني', 'Al Halawani Admin')}
              </p>
              <p className="text-[11px] text-white/60">
                {data?.backendStatus.supabaseConfigured
                  ? 'PostgreSQL / Supabase'
                  : t('تخزين الخادم المحلي', 'Local Server Store')}
              </p>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label={t('إشعارات الطلبات', 'Order Notifications')}
                className="p-2 rounded-lg text-white/80 hover:text-[#DFC58C] hover:bg-white/10 relative"
              >
                <Bell className="w-4 h-4" />
                {newOrdersList.length > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C5A15B] text-[#10100F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {newOrdersList.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? 'bg-[#C5A15B] text-[#10100F]'
                    : 'text-white/80 hover:bg-white/5 hover:text-[#DFC58C]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                      tab === item.id
                        ? 'bg-[#10100F] text-[#DFC58C]'
                        : 'bg-[#C5A15B] text-[#10100F]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap text-red-300 hover:bg-red-950/50 hover:text-red-200 transition-colors lg:mt-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('تسجيل الخروج', 'Sign Out')}</span>
            </button>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 overflow-x-hidden space-y-6">
        {/* Notification Drawer / Live New Orders Alert */}
        {notificationsOpen && (
          <div className="bg-white rounded-2xl border border-[#C5A15B]/50 p-4 space-y-3 no-print">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#C5A15B]" />
                <span>
                  {t('إشعارات الطلبات الجديدة', 'New Order Notifications')} ({newOrdersList.length})
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="p-1 text-[#51392A] hover:text-[#10100F]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {newOrdersList.length === 0 ? (
              <p className="text-xs text-[#51392A]">
                {t('لا توجد طلبات جديدة بانتظار المراجعة حالياً.', 'No pending new orders right now.')}
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {newOrdersList.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F7F3EA] text-xs"
                  >
                    <div>
                      <span className="font-bold tabular-nums" dir="ltr">
                        {ord.order_number}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span className="font-semibold">{ord.customer_name}</span>
                      <span className="mx-1.5">·</span>
                      <span className="text-[#51392A] tabular-nums">
                        {ord.total.toFixed(2)} JOD
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationsOpen(false);
                        setSelectedOrder(ord);
                      }}
                      className="px-3 py-1 rounded bg-[#183B32] text-white font-semibold"
                    >
                      {t('فتح الطلب', 'Open Order')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {data && data.settings.order_notifications_enabled && newOrdersList.length > 0 && tab !== 'orders' && (
          <div className="bg-[#10100F] text-white rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-[#C5A15B]/40 no-print">
            <div className="flex items-center gap-2.5 text-xs">
              <Bell className="w-4 h-4 text-[#C5A15B]" />
              <span>
                {t(
                  `لديك ${newOrdersList.length} طلبات جديدة بانتظار التأكيد والتجهيز.`,
                  `You have ${newOrdersList.length} new orders awaiting confirmation.`
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setTab('orders');
                setOrderStatusFilter('NEW');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold hover:bg-[#DFC58C]"
            >
              {t('عرض الطلبات الجديدة', 'View New Orders')}
            </button>
          </div>
        )}

        {loadingData && !data ? (
          <div className="p-12 text-center text-sm text-[#51392A]">
            {t('جاري تحميل البيانات...', 'Loading dashboard data...')}
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {tab === 'overview' && stats && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-bold">{t('ملخص الأداء والمبيعات', 'Dashboard Overview')}</h1>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {[
                    { label: t('إجمالي المبيعات', 'Total Sales'), value: `${stats.totalSales.toFixed(2)} JOD` },
                    { label: t('إجمالي الطلبات', 'Total Orders'), value: stats.totalOrders },
                    { label: t('طلبات جديدة', 'New Orders'), value: stats.newOrders },
                    { label: t('طلبات مؤكدة', 'Confirmed'), value: stats.confirmedOrders },
                    { label: t('قيد التجهيز', 'Processing'), value: stats.processingOrders },
                    { label: t('تم التسليم', 'Delivered'), value: stats.deliveredOrders },
                    { label: t('ملغاة', 'Cancelled'), value: stats.cancelledOrders },
                    { label: t('إجمالي المنتجات', 'Total Products'), value: stats.totalProducts },
                    { label: t('مخزون منخفض (≤5)', 'Low Stock (≤5)'), value: stats.lowStockProducts },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-xl border border-[#10100F]/10 p-4 space-y-1"
                    >
                      <p className="text-xs text-[#51392A]">{kpi.label}</p>
                      <p className="font-display text-xl font-bold text-[#10100F] tabular-nums">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Sales Chart & Top Products */}
                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-4">
                    <h2 className="font-display text-base font-bold">
                      {t('مبيعات آخر 7 أيام (JOD)', 'Last 7 Days Sales (JOD)')}
                    </h2>
                    <div className="h-48 flex items-end gap-3 pt-4">
                      {stats.salesSeries.map((day) => {
                        const pct = Math.max(4, Math.round((day.total / maxChartVal) * 100));
                        return (
                          <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[10px] font-semibold text-[#51392A] tabular-nums">
                              {day.total > 0 ? day.total.toFixed(1) : '0'}
                            </span>
                            <div
                              className="w-full rounded-t-md bg-[#183B32] transition-all"
                              style={{ height: `${pct}%` }}
                              title={`${day.date}: ${day.total.toFixed(2)} JOD (${day.count})`}
                            />
                            <span className="text-[10px] text-[#51392A] tabular-nums">
                              {day.date.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-4">
                    <h2 className="font-display text-base font-bold">
                      {t('أفضل المنتجات مبيعاً', 'Top-Selling Products')}
                    </h2>
                    {stats.topProducts.length === 0 ? (
                      <p className="text-xs text-[#51392A] py-8 text-center">
                        {t('لا توجد مبيعات مسجلة بعد', 'No recorded sales yet')}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {stats.topProducts.map((tp) => (
                          <div
                            key={tp.product_id}
                            className="flex items-center justify-between text-xs pb-2 border-b border-[#10100F]/10 last:border-0"
                          >
                            <div>
                              <p className="font-semibold">{tp.name}</p>
                              <p className="text-[#51392A] tabular-nums">
                                {t('الكمية المباعة:', 'Sold:')} {tp.quantity}
                              </p>
                            </div>
                            <span className="font-bold text-[#C5A15B] tabular-nums">
                              {tp.revenue.toFixed(2)} JOD
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Orders & Activity */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-4">
                    <h2 className="font-display text-base font-bold">
                      {t('أحدث الطلبات', 'Recent Orders')}
                    </h2>
                    {stats.recentOrders.length === 0 ? (
                      <p className="text-xs text-[#51392A]">{t('لا توجد طلبات حتى الآن', 'No orders yet')}</p>
                    ) : (
                      <div className="space-y-2.5">
                        {stats.recentOrders.map((ord) => (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F7F3EA] hover:bg-[#DFC58C]/20 text-xs text-start"
                          >
                            <div>
                              <span className="font-bold tabular-nums">{ord.order_number}</span>
                              <span className="mx-1.5">·</span>
                              <span>{ord.customer_name}</span>
                            </div>
                            <div className="flex items-center gap-3 tabular-nums">
                              <span className="font-semibold">{ord.order_status}</span>
                              <span className="font-bold text-[#183B32]">{ord.total.toFixed(2)} JOD</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-4">
                    <h2 className="font-display text-base font-bold">
                      {t('سجل نشاط الإدارة', 'Admin Activity Log')}
                    </h2>
                    {stats.recentActivity.length === 0 ? (
                      <p className="text-xs text-[#51392A]">{t('لا توجد أنشطة مسجلة بعد', 'No activity logged yet')}</p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {stats.recentActivity.map((log) => (
                          <div key={log.id} className="text-xs pb-2 border-b border-[#10100F]/10 last:border-0">
                            <p className="font-semibold text-[#10100F]">{log.details}</p>
                            <p className="text-[#51392A] tabular-nums">
                              {log.action} · {new Date(log.created_at).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ORDERS TAB */}
            {tab === 'orders' && data && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl font-bold">{t('إدارة الطلبات', 'Orders Management')}</h1>
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10100F] text-white text-xs font-semibold hover:bg-[#183B32]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('تصدير CSV', 'Export CSV')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-3 bg-white p-4 rounded-xl border border-[#10100F]/10">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-[#51392A] absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder={t('بحث برقم الطلب، اسم العميل، أو الهاتف...', 'Search order #, customer, phone...')}
                      className="w-full ps-9 pe-3 py-2 rounded-lg bg-[#F7F3EA] text-xs outline-none"
                    />
                  </div>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs font-semibold"
                  >
                    <option value="ALL">{t('كل الحالات', 'All Statuses')}</option>
                    {(['NEW', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as OrderStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {getOrderStatusLabel(s, lang)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={orderDateFilter}
                    onChange={(e) => setOrderDateFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                </div>

                <div className="bg-white rounded-2xl border border-[#10100F]/10 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F7F3EA] text-[#51392A]">
                      <tr>
                        <th className="p-3 text-start">{t('رقم الطلب', 'Order #')}</th>
                        <th className="p-3 text-start">{t('العميل', 'Customer')}</th>
                        <th className="p-3 text-start">{t('الهاتف', 'Phone')}</th>
                        <th className="p-3 text-start">{t('التاريخ', 'Date')}</th>
                        <th className="p-3 text-start">{t('الدفع', 'Payment')}</th>
                        <th className="p-3 text-start">{t('حالة الطلب', 'Status')}</th>
                        <th className="p-3 text-end">{t('الإجمالي', 'Total')}</th>
                        <th className="p-3 text-end">{t('إجراءات', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-[#51392A]">
                            {t('لا توجد طلبات مطابقة', 'No matching orders')}
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => {
                          const allowed = getAllowedOrderStatuses(o.order_status);
                          const isTerminal =
                            o.order_status === 'DELIVERED' || o.order_status === 'CANCELLED';
                          return (
                            <tr key={o.id} className="border-t border-[#10100F]/10 hover:bg-[#F7F3EA]/50">
                              <td className="p-3 font-bold tabular-nums whitespace-nowrap" dir="ltr">
                                {o.order_number}
                              </td>
                              <td className="p-3">
                                <p className="font-semibold">{o.customer_name}</p>
                                <p className="text-[11px] text-[#51392A]">{o.city}</p>
                              </td>
                              <td className="p-3 tabular-nums whitespace-nowrap" dir="ltr">
                                {o.phone}
                              </td>
                              <td className="p-3 tabular-nums whitespace-nowrap text-[#51392A]">
                                {new Date(o.created_at).toLocaleDateString(lang === 'ar' ? 'ar-JO' : 'en-US')}
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                {o.payment_method === 'bank_transfer'
                                  ? t('تحويل بنكي', 'Bank Transfer')
                                  : t('عند الاستلام', 'COD')}
                              </td>
                              <td className="p-3">
                                <select
                                  value={o.order_status}
                                  disabled={isTerminal || updatingOrderId === o.id}
                                  onChange={(e) =>
                                    handleInlineStatusUpdate(o, e.target.value as OrderStatus)
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[#10100F]/10 outline-none ${getStatusBadgeClass(
                                    o.order_status
                                  )} disabled:opacity-80`}
                                >
                                  {allowed.map((st) => (
                                    <option key={st} value={st} className="bg-white text-[#10100F]">
                                      {getOrderStatusLabel(st, lang)}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-3 text-end font-bold tabular-nums whitespace-nowrap">
                                {o.total.toFixed(2)} JOD
                              </td>
                              <td className="p-3 text-end whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <a
                                    href={buildWhatsAppUrl(
                                      o.phone,
                                      t(
                                        `مرحباً ${o.customer_name}، طلبك رقم ${o.order_number} الآن "${getOrderStatusLabel(
                                          o.order_status,
                                          'ar'
                                        )}".`,
                                        `Hello ${o.customer_name}, your order ${o.order_number} is now "${getOrderStatusLabel(
                                          o.order_status,
                                          'en'
                                        )}".`
                                      )
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={t('إرسال تحديث واتساب', 'Send WhatsApp update')}
                                    className="p-1.5 rounded-lg bg-[#183B32] text-white hover:bg-[#10100F]"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrder(o)}
                                    className="px-3 py-1.5 rounded-lg bg-[#10100F] text-white font-semibold hover:bg-[#183B32]"
                                  >
                                    {t('التفاصيل', 'Details')}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PRODUCTS TAB */}
            {tab === 'products' && data && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl font-bold">{t('إدارة المنتجات', 'Products Management')}</h1>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold hover:bg-[#DFC58C]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('منتج جديد', 'New Product')}</span>
                  </button>
                </div>

                <div className="bg-white p-4 rounded-xl border border-[#10100F]/10">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder={t('بحث باسم المنتج أو SKU...', 'Search product name or SKU...')}
                    className="w-full max-w-md px-3.5 py-2 rounded-lg bg-[#F7F3EA] text-xs outline-none"
                  />
                </div>

                <div className="bg-white rounded-2xl border border-[#10100F]/10 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F7F3EA] text-[#51392A]">
                      <tr>
                        <th className="p-3 text-start">{t('المنتج', 'Product')}</th>
                        <th className="p-3 text-start">SKU</th>
                        <th className="p-3 text-start">{t('السعر', 'Price')}</th>
                        <th className="p-3 text-start">{t('المخزون', 'Stock')}</th>
                        <th className="p-3 text-start">{t('الحالة', 'Status')}</th>
                        <th className="p-3 text-end">{t('إجراءات', 'Actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className="border-t border-[#10100F]/10">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.images[0]?.url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'}
                                alt={p.name_ar}
                                className="w-10 h-10 rounded-lg object-cover shrink-0"
                              />
                              <div>
                                <p className="font-semibold">{t(p.name_ar, p.name_en)}</p>
                                <p className="text-[#51392A]">
                                  {p.best_seller ? t('الأكثر طلباً · ', 'Best Seller · ') : ''}
                                  {p.variants.length > 0 ? `${p.variants.length} ${t('أحجام', 'variants')}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 tabular-nums" dir="ltr">{p.sku}</td>
                          <td className="p-3 tabular-nums font-semibold">
                            {(p.sale_price ?? p.base_price).toFixed(2)} JOD
                          </td>
                          <td className={`p-3 tabular-nums font-bold ${p.stock_quantity <= 5 ? 'text-red-600' : ''}`}>
                            {p.stock_quantity}
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch('/api/admin/products', {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${adminToken}`,
                                  },
                                  body: JSON.stringify({ id: p.id, active: !p.active }),
                                });
                                handleAfterMutation();
                              }}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                                p.active ? 'bg-[#183B32] text-white' : 'bg-neutral-200 text-neutral-700'
                              }`}
                            >
                              {p.active ? t('منشور', 'Active') : t('مخفي', 'Hidden')}
                            </button>
                          </td>
                          <td className="p-3 text-end space-x-2 space-x-reverse">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="px-3 py-1.5 rounded bg-[#F7F3EA] font-semibold hover:bg-[#DFC58C]/40"
                            >
                              {t('تعديل', 'Edit')}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch(`/api/admin/products/${p.id}`, {
                                  method: 'DELETE',
                                  headers: { Authorization: `Bearer ${adminToken}` },
                                });
                                if (res.ok) {
                                  showToast(t('تم حذف المنتج', 'Product deleted'), 'info');
                                  handleAfterMutation();
                                }
                              }}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                              aria-label="Delete"
                            >
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* CATEGORIES TAB */}
            {tab === 'categories' && data && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-bold">{t('إدارة الأقسام', 'Categories Management')}</h1>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch('/api/admin/categories', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${adminToken}`,
                      },
                      body: JSON.stringify(catForm),
                    });
                    if (res.ok) {
                      showToast(t('تم حفظ القسم', 'Category saved'), 'success');
                      setCatForm({
                        name_ar: '',
                        name_en: '',
                        slug: '',
                        description_ar: '',
                        image_url: '',
                        sort_order: data.categories.length + 1,
                        active: true,
                      });
                      handleAfterMutation();
                    }
                  }}
                  className="bg-white rounded-2xl border border-[#10100F]/10 p-6 grid sm:grid-cols-3 gap-4"
                >
                  <input
                    type="text"
                    required
                    placeholder={t('اسم القسم (عربي)', 'Arabic Name')}
                    value={catForm.name_ar || ''}
                    onChange={(e) => setCatForm((p) => ({ ...p, name_ar: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                  <input
                    type="text"
                    placeholder={t('اسم القسم (إنجليزي)', 'English Name')}
                    value={catForm.name_en || ''}
                    onChange={(e) => setCatForm((p) => ({ ...p, name_en: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="slug-name"
                    value={catForm.slug || ''}
                    onChange={(e) => setCatForm((p) => ({ ...p, slug: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="Image URL"
                    value={catForm.image_url || ''}
                    onChange={(e) => setCatForm((p) => ({ ...p, image_url: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs sm:col-span-2"
                  />
                  <input
                    type="number"
                    placeholder={t('الترتيب', 'Order')}
                    value={catForm.sort_order ?? 1}
                    onChange={(e) => setCatForm((p) => ({ ...p, sort_order: Number(e.target.value) }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 justify-self-start px-6 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold"
                  >
                    {catForm.id ? t('تحديث القسم', 'Update Category') : t('إضافة قسم', 'Add Category')}
                  </button>
                </form>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.categories.map((cat) => (
                    <div key={cat.id} className="bg-white rounded-xl border border-[#10100F]/10 p-4 flex gap-3 items-center">
                      <img
                        src={cat.image_url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'}
                        alt={cat.name_ar}
                        className="w-14 h-14 rounded-lg object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm truncate">{t(cat.name_ar, cat.name_en)}</p>
                        <p className="text-xs text-[#51392A] tabular-nums">#{cat.sort_order} · {cat.active ? t('مفعل', 'Active') : t('معطل', 'Inactive')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCatForm(cat)}
                        className="px-2.5 py-1 rounded bg-[#F7F3EA] text-xs font-semibold"
                      >
                        {t('تعديل', 'Edit')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CUSTOMERS TAB */}
            {tab === 'customers' && data && (
              <div className="space-y-5">
                <h1 className="font-display text-2xl font-bold">{t('إدارة العملاء', 'Customers')}</h1>
                <div className="bg-white p-4 rounded-xl border border-[#10100F]/10">
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder={t('بحث باسم العميل أو الهاتف أو المدينة...', 'Search customer...')}
                    className="w-full max-w-md px-3.5 py-2 rounded-lg bg-[#F7F3EA] text-xs outline-none"
                  />
                </div>
                <div className="bg-white rounded-2xl border border-[#10100F]/10 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F7F3EA] text-[#51392A]">
                      <tr>
                        <th className="p-3 text-start">{t('الاسم', 'Name')}</th>
                        <th className="p-3 text-start">{t('الهاتف', 'Phone')}</th>
                        <th className="p-3 text-start">{t('المدينة', 'City')}</th>
                        <th className="p-3 text-center">{t('عدد الطلبات', 'Orders')}</th>
                        <th className="p-3 text-end">{t('إجمالي المشتريات', 'Total Spent')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-[#51392A]">
                            {t('لا يوجد عملاء مسجلون بعد', 'No customers recorded yet')}
                          </td>
                        </tr>
                      ) : (
                        filteredCustomers.map((c) => (
                          <tr
                            key={c.id}
                            onClick={() => setSelectedCustomer(c)}
                            className="border-t border-[#10100F]/10 hover:bg-[#F7F3EA]/60 cursor-pointer"
                          >
                            <td className="p-3 font-semibold">{c.full_name}</td>
                            <td className="p-3 tabular-nums" dir="ltr">{c.phone}</td>
                            <td className="p-3">{c.city}</td>
                            <td className="p-3 text-center tabular-nums">{c.total_orders}</td>
                            <td className="p-3 text-end font-bold tabular-nums">{c.total_spent.toFixed(2)} JOD</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {selectedCustomer && (
                  <div className="bg-white rounded-xl border border-[#C5A15B]/40 p-5 space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-sm">
                        {t('سجل طلبات العميل:', 'Order History:')} {selectedCustomer.full_name}
                      </h3>
                      <button type="button" onClick={() => setSelectedCustomer(null)}>
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {data.orders
                      .filter((o) => o.customer_id === selectedCustomer.id)
                      .map((o) => (
                        <div key={o.id} className="flex justify-between text-xs py-1.5 border-b border-[#10100F]/10">
                          <span className="tabular-nums font-semibold">{o.order_number}</span>
                          <span>{o.order_status}</span>
                          <span className="tabular-nums font-bold">{o.total.toFixed(2)} JOD</span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* CUSTOM REQUESTS TAB */}
            {tab === 'custom_requests' && data && (
              <div className="space-y-5">
                <h1 className="font-display text-2xl font-bold">
                  {t('طلبات تركيب العطور الخاصة', 'Custom Perfume Requests')}
                </h1>
                {data.customRequests.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#10100F]/10 p-8 text-center text-sm text-[#51392A]">
                    {t('لا توجد طلبات تركيب حالياً', 'No custom perfume requests yet')}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.customRequests.map((req) => (
                      <div key={req.id} className="bg-white rounded-2xl border border-[#10100F]/10 p-5 space-y-3">
                        <div className="flex flex-wrap justify-between items-center gap-3">
                          <div>
                            <p className="font-bold text-sm">{req.customer_name}</p>
                            <p className="text-xs text-[#51392A] tabular-nums" dir="ltr">
                              {req.phone} · {req.fragrance_type} · {req.bottle_size}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={buildWhatsAppUrl(
                                req.phone,
                                t(`مرحباً ${req.customer_name}، بخصوص طلب تركيب العطر الخاص من الحلواني...`, `Hello ${req.customer_name}, regarding your custom perfume request...`)
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-[#183B32] text-white text-xs font-semibold"
                            >
                              WhatsApp
                            </a>
                            <select
                              value={req.status}
                              onChange={async (e) => {
                                await fetch(`/api/admin/custom-requests/${req.id}`, {
                                  method: 'PATCH',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${adminToken}`,
                                  },
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                handleAfterMutation();
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#F7F3EA] text-xs font-semibold"
                            >
                              <option value="NEW">NEW</option>
                              <option value="REVIEWED">REVIEWED</option>
                              <option value="IN_PROGRESS">IN_PROGRESS</option>
                              <option value="COMPLETED">COMPLETED</option>
                            </select>
                          </div>
                        </div>
                        <p className="text-xs text-[#10100F]">{req.description}</p>
                        {req.notes && <p className="text-xs text-[#51392A]">{req.notes}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* REVIEWS TAB */}
            {tab === 'reviews' && data && (
              <div className="space-y-5">
                <h1 className="font-display text-2xl font-bold">{t('مراجعة تقييمات العملاء', 'Customer Reviews Moderation')}</h1>
                {data.reviews.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#10100F]/10 p-8 text-center text-sm text-[#51392A]">
                    {t('لا توجد تقييمات مرسلة بعد', 'No customer reviews submitted yet')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.reviews.map((rev) => (
                      <div key={rev.id} className="bg-white rounded-xl border border-[#10100F]/10 p-5 flex flex-wrap justify-between gap-4 items-center">
                        <div className="space-y-1 max-w-xl">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold">{rev.customer_name}</span>
                            <span>·</span>
                            <span className="text-[#C5A15B]">{'★'.repeat(rev.rating)}</span>
                            <span>·</span>
                            <span className="text-[#51392A]">{rev.product_name}</span>
                            <span>·</span>
                            <span className="font-semibold">{rev.status}</span>
                          </div>
                          <p className="text-sm">{rev.comment}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/reviews/${rev.id}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({ status: 'approved' }),
                              });
                              handleAfterMutation();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#183B32] text-white text-xs font-semibold"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t('اعتماد', 'Approve')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/reviews/${rev.id}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({ status: 'rejected' }),
                              });
                              handleAfterMutation();
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#10100F]/20 text-xs font-semibold"
                          >
                            {t('رفض', 'Reject')}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/reviews/${rev.id}`, {
                                method: 'PATCH',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: `Bearer ${adminToken}`,
                                },
                                body: JSON.stringify({ status: 'delete' }),
                              });
                              handleAfterMutation();
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PROMOTIONS / COUPONS TAB */}
            {tab === 'promotions' && data && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-bold">{t('كوبونات الخصم والعروض', 'Coupons & Promotions')}</h1>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch('/api/admin/coupons', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${adminToken}`,
                      },
                      body: JSON.stringify(couponForm),
                    });
                    if (res.ok) {
                      showToast(t('تم حفظ الكوبون', 'Coupon saved'), 'success');
                      setCouponForm({
                        code: '',
                        discount_type: 'percentage',
                        discount_value: 10,
                        min_order_amount: 0,
                        expires_at: null,
                        active: true,
                      });
                      handleAfterMutation();
                    }
                  }}
                  className="bg-white rounded-2xl border border-[#10100F]/10 p-6 grid sm:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label className="text-[11px] font-bold">{t('الرمز', 'Code')}</label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      placeholder="HALAWANI15"
                      value={couponForm.code || ''}
                      onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold">{t('النوع', 'Type')}</label>
                    <select
                      value={couponForm.discount_type}
                      onChange={(e) =>
                        setCouponForm((p) => ({
                          ...p,
                          discount_type: e.target.value as 'percentage' | 'fixed',
                        }))
                      }
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                    >
                      <option value="percentage">{t('نسبة مئوية %', 'Percentage %')}</option>
                      <option value="fixed">{t('مبلغ ثابت JOD', 'Fixed JOD')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold">{t('القيمة', 'Value')}</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      dir="ltr"
                      value={couponForm.discount_value ?? 10}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, discount_value: Number(e.target.value) }))
                      }
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold">{t('الحد الأدنى للطلب', 'Min Order')}</label>
                    <input
                      type="number"
                      step="0.01"
                      dir="ltr"
                      value={couponForm.min_order_amount ?? 0}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, min_order_amount: Number(e.target.value) }))
                      }
                      className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold"
                  >
                    {t('إنشاء كوبون', 'Save Coupon')}
                  </button>
                </form>

                <div className="bg-white rounded-2xl border border-[#10100F]/10 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F7F3EA]">
                      <tr>
                        <th className="p-3 text-start">{t('الكود', 'Code')}</th>
                        <th className="p-3 text-start">{t('الخصم', 'Discount')}</th>
                        <th className="p-3 text-start">{t('الحد الأدنى', 'Min Order')}</th>
                        <th className="p-3 text-start">{t('الاستخدامات', 'Uses')}</th>
                        <th className="p-3 text-start">{t('الحالة', 'Status')}</th>
                        <th className="p-3 text-end">{t('حذف', 'Delete')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.coupons.map((c) => (
                        <tr key={c.id} className="border-t border-[#10100F]/10">
                          <td className="p-3 font-bold tabular-nums" dir="ltr">{c.code}</td>
                          <td className="p-3 tabular-nums">
                            {c.discount_value} {c.discount_type === 'percentage' ? '%' : 'JOD'}
                          </td>
                          <td className="p-3 tabular-nums">{c.min_order_amount.toFixed(2)} JOD</td>
                          <td className="p-3 tabular-nums">{c.usage_count}</td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch('/api/admin/coupons', {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${adminToken}`,
                                  },
                                  body: JSON.stringify({ id: c.id, active: !c.active }),
                                });
                                handleAfterMutation();
                              }}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                                c.active ? 'bg-[#183B32] text-white' : 'bg-neutral-200'
                              }`}
                            >
                              {c.active ? t('مفعل', 'Active') : t('معطل', 'Disabled')}
                            </button>
                          </td>
                          <td className="p-3 text-end">
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/coupons/${c.id}`, {
                                  method: 'DELETE',
                                  headers: { Authorization: `Bearer ${adminToken}` },
                                });
                                handleAfterMutation();
                              }}
                              className="p-1.5 text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* GALLERY & BANNERS TAB */}
            {tab === 'gallery' && data && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-bold">{t('معرض الصور والبنرات', 'Gallery & Banners')}</h1>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch('/api/admin/banners', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${adminToken}`,
                      },
                      body: JSON.stringify(bannerForm),
                    });
                    if (res.ok) {
                      showToast(t('تم إضافة الصورة للمعرض', 'Gallery item saved'), 'success');
                      setBannerForm({
                        title_ar: '',
                        title_en: '',
                        image_url: '',
                        link_url: '/shop',
                        placement: 'gallery',
                        sort_order: data.banners.length + 1,
                        active: true,
                      });
                      handleAfterMutation();
                    }
                  }}
                  className="bg-white rounded-2xl border border-[#10100F]/10 p-6 grid sm:grid-cols-4 gap-3"
                >
                  <input
                    type="text"
                    required
                    placeholder={t('العنوان عربي', 'Arabic Title')}
                    value={bannerForm.title_ar || ''}
                    onChange={(e) => setBannerForm((p) => ({ ...p, title_ar: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                  <input
                    type="text"
                    placeholder={t('العنوان إنجليزي', 'English Title')}
                    value={bannerForm.title_en || ''}
                    onChange={(e) => setBannerForm((p) => ({ ...p, title_en: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                  <input
                    type="text"
                    required
                    dir="ltr"
                    placeholder="Image URL"
                    value={bannerForm.image_url || ''}
                    onChange={(e) => setBannerForm((p) => ({ ...p, image_url: e.target.value }))}
                    className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold"
                  >
                    {t('إضافة للمعرض', 'Add to Gallery')}
                  </button>
                </form>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {data.banners.map((b) => (
                    <div key={b.id} className="bg-white rounded-xl border border-[#10100F]/10 overflow-hidden">
                      <img src={b.image_url} alt={b.title_ar} className="w-full aspect-square object-cover" />
                      <div className="p-3 flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold truncate">{t(b.title_ar, b.title_en)}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch(`/api/admin/banners/${b.id}`, {
                              method: 'DELETE',
                              headers: { Authorization: `Bearer ${adminToken}` },
                            });
                            handleAfterMutation();
                          }}
                          className="text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REPORTS TAB */}
            {tab === 'reports' && data && stats && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl font-bold">
                    {t('التقارير وسجل المخزون', 'Sales Reports & Inventory Logs')}
                  </h1>
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold hover:bg-[#DFC58C]"
                  >
                    <Download className="w-4 h-4" />
                    <span>{t('تحميل تقرير الطلبات CSV', 'Download Orders CSV')}</span>
                  </button>
                </div>

                {/* Order Status & Payment Breakdown */}
                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-3">
                    <h2 className="font-display text-base font-bold">
                      {t('توزيع حالات الطلبات', 'Order Status Breakdown')}
                    </h2>
                    <div className="space-y-2 text-xs">
                      {(
                        [
                          'NEW',
                          'CONFIRMED',
                          'PROCESSING',
                          'SHIPPED',
                          'DELIVERED',
                          'CANCELLED',
                        ] as OrderStatus[]
                      ).map((st) => {
                        const count = data.orders.filter((o) => o.order_status === st).length;
                        const revenue = data.orders
                          .filter((o) => o.order_status === st)
                          .reduce((s, o) => s + o.total, 0);
                        return (
                          <div
                            key={st}
                            className="flex items-center justify-between py-1.5 border-b border-[#10100F]/10 last:border-0"
                          >
                            <span className="font-semibold">{getOrderStatusLabel(st, lang)}</span>
                            <span className="tabular-nums text-[#51392A]">
                              {count} {t('طلب', 'orders')} ·{' '}
                              <strong className="text-[#10100F]">{revenue.toFixed(2)} JOD</strong>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-3">
                    <h2 className="font-display text-base font-bold">
                      {t('تنبيهات المخزون المنخفض (≤ 5)', 'Low Stock Alerts (≤ 5)')}
                    </h2>
                    {data.products.filter((p) => p.stock_quantity <= 5).length === 0 ? (
                      <p className="text-xs text-[#51392A] py-4">
                        {t('كافة المنتجات بمستويات مخزون آمنة.', 'All products have sufficient stock.')}
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs max-h-60 overflow-y-auto">
                        {data.products
                          .filter((p) => p.stock_quantity <= 5)
                          .map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between py-1.5 border-b border-[#10100F]/10 last:border-0"
                            >
                              <span className="font-semibold">{t(p.name_ar, p.name_en)}</span>
                              <span className="font-bold text-red-600 tabular-nums">
                                {p.stock_quantity} {t('متبقي', 'left')}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Inventory Logs */}
                <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-4">
                  <h2 className="font-display text-base font-bold">
                    {t('سجل حركات المخزون الآلي', 'Automated Inventory Movement Log')}
                  </h2>
                  {stats.inventoryLogs.length === 0 ? (
                    <p className="text-xs text-[#51392A]">
                      {t('لا توجد حركات مخزون مسجلة بعد', 'No inventory movements logged yet')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-[#F7F3EA] text-[#51392A]">
                          <tr>
                            <th className="p-2.5 text-start">{t('المنتج', 'Product')}</th>
                            <th className="p-2.5 text-start">{t('السبب', 'Reason')}</th>
                            <th className="p-2.5 text-start">{t('رقم المرجع', 'Reference')}</th>
                            <th className="p-2.5 text-center">{t('التغير', 'Change')}</th>
                            <th className="p-2.5 text-end">{t('التاريخ', 'Date')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.inventoryLogs.map((log) => (
                            <tr key={log.id} className="border-t border-[#10100F]/10">
                              <td className="p-2.5 font-semibold">{log.product_name}</td>
                              <td className="p-2.5">
                                {log.reason === 'ORDER_CANCELLED'
                                  ? t('استرجاع إلغاء طلب', 'Order Cancelled Restore')
                                  : log.reason === 'ORDER_CREATED'
                                    ? t('خصم طلب جديد', 'Order Created Deduction')
                                    : t('تعديل إداري', 'Manual Adjustment')}
                              </td>
                              <td className="p-2.5 tabular-nums" dir="ltr">
                                {log.reference_id}
                              </td>
                              <td
                                className={`p-2.5 text-center font-bold tabular-nums ${
                                  log.change_amount > 0 ? 'text-[#183B32]' : 'text-red-700'
                                }`}
                                dir="ltr"
                              >
                                {log.change_amount > 0 ? `+${log.change_amount}` : log.change_amount}
                              </td>
                              <td className="p-2.5 text-end tabular-nums text-[#51392A]">
                                {new Date(log.created_at).toLocaleString(
                                  lang === 'ar' ? 'ar-JO' : 'en-US'
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STORE CONTENT & SETTINGS TAB */}
            {tab === 'settings' && settingsDraft && data && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-bold">
                  {t('إعدادات المتجر والمحتوى والربط', 'Store Content, Settings & Database')}
                </h1>

                {/* Database Connection Card (only inside Admin Settings) */}
                <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Database className="w-5 h-5 text-[#183B32]" />
                      <div>
                        <h2 className="font-display text-base font-bold">
                          {t('حالة قاعدة البيانات (PostgreSQL / Supabase)', 'Database Connection Status')}
                        </h2>
                        <p className="text-xs text-[#51392A]">
                          {data.backendStatus.supabaseConfigured
                            ? t(
                                'متصل بـ Supabase PostgreSQL عبر بيانات البيئة في الخادم.',
                                'Connected to Supabase PostgreSQL via server environment variables.'
                              )
                            : t(
                                'يعمل المتجر حالياً على قاعدة التخزين الدائمة في الخادم المحلي (data/store.json). لتفعيل Supabase PostgreSQL، أضف SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY و SUPABASE_ANON_KEY في إعدادات الأسرار ونفذ ملف supabase/schema.sql.',
                                'Running on persistent local server store (data/store.json). To connect Supabase PostgreSQL, configure SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_ANON_KEY in Secrets and apply supabase/schema.sql.'
                              )}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (schemaSql) {
                          setSchemaSql(null);
                          return;
                        }
                        const res = await fetch('/api/admin/schema-sql', {
                          headers: { Authorization: `Bearer ${adminToken}` },
                        });
                        const json = await res.json();
                        setSchemaSql(json.sql || '');
                      }}
                      className="px-4 py-2 rounded-lg border border-[#10100F]/20 text-xs font-semibold"
                    >
                      {schemaSql ? t('إخفاء Schema SQL', 'Hide Schema SQL') : t('عرض Supabase Schema SQL', 'View Supabase Schema SQL')}
                    </button>
                  </div>

                  {schemaSql && (
                    <pre
                      dir="ltr"
                      className="p-4 rounded-xl bg-[#10100F] text-[#DFC58C] text-[11px] overflow-x-auto max-h-72"
                    >
                      {schemaSql}
                    </pre>
                  )}
                </div>

                {/* Settings Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch('/api/admin/settings', {
                      method: 'PUT',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${adminToken}`,
                      },
                      body: JSON.stringify(settingsDraft),
                    });
                    const json = await res.json();
                    if (res.ok) {
                      showToast(t('تم حفظ إعدادات المتجر', 'Store settings updated'), 'success');
                      handleAfterMutation();
                    } else {
                      showToast(json?.error || t('تعذر حفظ الإعدادات', 'Failed to save settings'), 'error');
                    }
                  }}
                  className="bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-6"
                >
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold">{t('اسم المتجر (عربي)', 'Business Name (AR)')}</label>
                      <input
                        type="text"
                        value={settingsDraft.business_name_ar}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, business_name_ar: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('اسم المتجر (إنجليزي)', 'Business Name (EN)')}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsDraft.business_name_en}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, business_name_en: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('رقم الهاتف', 'Phone')}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsDraft.phone}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('رقم الواتساب', 'WhatsApp Number')}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsDraft.whatsapp_number}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsapp_number: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('العنوان (عربي)', 'Address (AR)')}</label>
                      <input
                        type="text"
                        value={settingsDraft.address_ar}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, address_ar: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('ساعات العمل (عربي)', 'Working Hours (AR)')}</label>
                      <input
                        type="text"
                        value={settingsDraft.working_hours_ar}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, working_hours_ar: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                  </div>

                  {/* Hero & About Content */}
                  <div className="border-t border-[#10100F]/10 pt-5 grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold">{t('العنوان الرئيسي (Hero)', 'Hero Headline (AR)')}</label>
                      <input
                        type="text"
                        value={settingsDraft.hero_headline_ar}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, hero_headline_ar: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('رابط صورة الواجهة (Hero Image)', 'Hero Image URL')}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsDraft.hero_image_url}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, hero_image_url: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold">{t('الوصف التعريفي للواجهة', 'Hero Subtitle (AR)')}</label>
                      <textarea
                        rows={2}
                        value={settingsDraft.hero_subtitle_ar}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, hero_subtitle_ar: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-bold">{t('نص قسم "من نحن"', 'About Section Body (AR)')}</label>
                      <textarea
                        rows={3}
                        value={settingsDraft.about_body_ar}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, about_body_ar: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                  </div>

                  {/* Delivery, Currency & Payment Settings */}
                  <div className="border-t border-[#10100F]/10 pt-5 grid grid-cols-2 sm:grid-cols-5 gap-4">
                    <div>
                      <label className="text-xs font-bold">{t('العملة', 'Currency')}</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsDraft.currency}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, currency: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('توصيل عمّان', 'Amman Fee')}</label>
                      <input
                        type="number"
                        step="0.1"
                        dir="ltr"
                        value={settingsDraft.delivery_fee_amman}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, delivery_fee_amman: Number(e.target.value) })}
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('توصيل المحافظات', 'Governorates Fee')}</label>
                      <input
                        type="number"
                        step="0.1"
                        dir="ltr"
                        value={settingsDraft.delivery_fee_governorates}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, delivery_fee_governorates: Number(e.target.value) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('حد التوصيل المجاني', 'Free Delivery Over')}</label>
                      <input
                        type="number"
                        step="0.5"
                        dir="ltr"
                        value={settingsDraft.free_delivery_threshold}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, free_delivery_threshold: Number(e.target.value) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold">{t('الحد الأدنى للطلب', 'Min Order')}</label>
                      <input
                        type="number"
                        step="0.5"
                        dir="ltr"
                        value={settingsDraft.min_order_amount}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, min_order_amount: Number(e.target.value) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Official Social Media Accounts Configuration */}
                  <div className="border-t border-[#10100F]/10 pt-5 space-y-4">
                    <h3 className="font-display text-sm font-bold text-[#10100F]">
                      {t('حسابات التواصل الاجتماعي الرسمية', 'Official Social Media Links')}
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-[#F7F3EA] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-[#10100F]">
                            {t('رابط فيسبوك (Facebook URL)', 'Facebook URL')}
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settingsDraft.facebook_enabled !== false}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  facebook_enabled: e.target.checked,
                                })
                              }
                              className="accent-[#183B32]"
                            />
                            <span>{t('مفعل', 'Enabled')}</span>
                          </label>
                        </div>
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://www.facebook.com/halwaniperfume"
                          value={settingsDraft.facebook_url || ''}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, facebook_url: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#10100F]/10 text-xs"
                        />
                      </div>

                      <div className="p-4 rounded-xl bg-[#F7F3EA] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-[#10100F]">
                            {t('رابط إنستغرام (Instagram URL)', 'Instagram URL')}
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settingsDraft.instagram_enabled !== false}
                              onChange={(e) =>
                                setSettingsDraft({
                                  ...settingsDraft,
                                  instagram_enabled: e.target.checked,
                                })
                              }
                              className="accent-[#183B32]"
                            />
                            <span>{t('مفعل', 'Enabled')}</span>
                          </label>
                        </div>
                        <input
                          type="url"
                          dir="ltr"
                          placeholder="https://www.instagram.com/alhalawani_perfume/"
                          value={settingsDraft.instagram_url || ''}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, instagram_url: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#10100F]/10 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.bank_transfer_enabled}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, bank_transfer_enabled: e.target.checked })
                        }
                        className="accent-[#183B32]"
                      />
                      <span>{t('تفعيل التحويل البنكي / CliQ عند الدفع', 'Enable Bank Transfer / CliQ')}</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settingsDraft.order_notifications_enabled}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, order_notifications_enabled: e.target.checked })
                        }
                        className="accent-[#183B32]"
                      />
                      <span>{t('تفعيل تنبيهات الطلبات الجديدة', 'Order Notifications Enabled')}</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="px-7 py-3 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold hover:bg-[#DFC58C]"
                  >
                    {t('حفظ كافة الإعدادات', 'Save All Settings')}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </main>

      {editingProduct !== undefined && data && (
        <AdminProductModal
          product={editingProduct}
          categories={data.categories}
          adminToken={adminToken}
          onClose={() => setEditingProduct(undefined)}
          onSaved={handleAfterMutation}
          t={t}
          showToast={showToast}
        />
      )}

      {selectedOrder && data && (
        <AdminOrderModal
          order={selectedOrder}
          settings={data.settings}
          adminToken={adminToken}
          lang={lang}
          onClose={() => setSelectedOrder(null)}
          onUpdated={handleAfterMutation}
          t={t}
          showToast={showToast}
        />
      )}

      {pendingCancelOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#10100F]/15 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#10100F]">
                  {t('تأكيد إلغاء الطلب', 'Confirm Order Cancellation')}
                </h3>
                <p className="text-xs text-[#51392A] leading-relaxed">
                  {t(
                    `هل أنت متأكد من إلغاء الطلب رقم ${pendingCancelOrder.order_number}؟ سيتم إرجاع كميات المنتجات المطلوبة إلى المخزون تلقائياً ولن يمكن تغيير حالة الطلب بعدها.`,
                    `Are you sure you want to cancel order ${pendingCancelOrder.order_number}? Stock will be restored automatically.`
                  )}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingCancelOrder(null)}
                className="px-4 py-2 rounded-lg border border-[#10100F]/20 text-xs font-semibold"
              >
                {t('تراجع', 'Keep Order')}
              </button>
              <button
                type="button"
                disabled={updatingOrderId === pendingCancelOrder.id}
                onClick={confirmCancelOrderAction}
                className="px-5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-60"
              >
                {updatingOrderId === pendingCancelOrder.id
                  ? t('جاري الإلغاء...', 'Cancelling...')
                  : t('تأكيد الإلغاء', 'Confirm Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
