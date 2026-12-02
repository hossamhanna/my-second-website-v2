import React, { useMemo, useState } from 'react';
import { Clock, PackageSearch, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Order } from '../types/store.ts';
import {
  getOrderStatusLabel,
  getStatusBadgeClass,
  ORDER_STATUS_SEQUENCE,
} from '../utils/orderStatus.ts';

export const TrackOrderPage: React.FC = () => {
  const { lang, t, currentPath, settings } = useStore();
  const initialOrder = useMemo(() => {
    const p = new URLSearchParams(currentPath.split('?')[1] || '');
    return p.get('order') || '';
  }, [currentPath]);

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const currencyLabel = lang === 'ar' ? 'د.أ' : settings?.currency || 'JOD';

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_number: orderNumber, phone }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t('لم يتم العثور على الطلب', 'Order not found'));
      setOrder(json.order);
    } catch (err: any) {
      setError(err?.message || t('تعذر تتبع الطلب', 'Tracking failed'));
    } finally {
      setLoading(false);
    }
  };

  const currentIdx = order ? ORDER_STATUS_SEQUENCE.indexOf(order.order_status) : -1;

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="bg-[#10100F] text-white rounded-2xl p-8 border border-[#C5A15B]/30 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5A15B]">
            <PackageSearch className="w-4 h-4" />
            <span>{t('تتبع حالة الطلب', 'Order Tracking')}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#DFC58C]">
            {t('تحقق من حالة طلبك', 'Check Your Order Status')}
          </h1>
          <p className="text-sm text-white/75">
            {t(
              'أدخل رقم الطلب ورقم الهاتف المستخدم عند الشراء لعرض تفاصيل وحالة الشحنة بأمان.',
              'Enter your order number and matching phone number to securely view your order status.'
            )}
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#10100F]">
                {t('رقم الطلب *', 'Order Number *')}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                placeholder="HAL-261001"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#10100F]">
                {t('رقم الهاتف *', 'Phone Number *')}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                placeholder="+9627..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#51392A]">
              <ShieldCheck className="w-4 h-4 text-[#183B32]" />
              {t('محمي بالتحقق من رقم الهاتف', 'Protected by phone verification')}
            </span>

            <button
              type="submit"
              disabled={loading}
              className="px-7 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors disabled:opacity-60"
            >
              {loading ? t('جاري البحث...', 'Searching...') : t('تتبع الطلب', 'Track Order')}
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
        </form>

        {order && (
          <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#10100F]/10 pb-4">
              <div>
                <p className="text-xs text-[#51392A]">{t('رقم الطلب', 'Order Number')}</p>
                <p className="font-display text-xl font-bold text-[#10100F] tabular-nums" dir="ltr">
                  {order.order_number}
                </p>
              </div>
              <div className="text-end space-y-1">
                <p className="text-xs text-[#51392A]">{t('الحالة الحالية', 'Current Status')}</p>
                <span
                  className={`inline-block px-3 py-1 rounded-md text-xs font-bold ${getStatusBadgeClass(
                    order.order_status
                  )}`}
                >
                  {getOrderStatusLabel(order.order_status, lang)}
                </span>
              </div>
            </div>

            {/* 5-Stage Progress Bar or Cancelled Notice */}
            {order.order_status === 'CANCELLED' ? (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 font-semibold">
                {t('تم إلغاء هذا الطلب.', 'This order has been cancelled.')}
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {ORDER_STATUS_SEQUENCE.map((st, idx) => {
                  const completed = currentIdx >= idx;
                  return (
                    <div key={st} className="text-center space-y-2">
                      <div
                        className={`h-2 rounded-full transition-colors ${
                          completed ? 'bg-[#183B32]' : 'bg-[#10100F]/10'
                        }`}
                      />
                      <span
                        className={`block text-[11px] font-semibold ${
                          completed ? 'text-[#10100F]' : 'text-[#51392A]/50'
                        }`}
                      >
                        {getOrderStatusLabel(st, lang)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 text-sm bg-[#F7F3EA] p-4 rounded-xl">
              <div>
                <p className="text-xs text-[#51392A]">{t('اسم العميل', 'Customer')}</p>
                <p className="font-semibold">{order.customer_name}</p>
              </div>
              <div>
                <p className="text-xs text-[#51392A]">{t('تاريخ الطلب', 'Order Date')}</p>
                <p className="font-semibold tabular-nums">
                  {new Date(order.created_at).toLocaleString(lang === 'ar' ? 'ar-JO' : 'en-US')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#51392A]">{t('طريقة الدفع', 'Payment Method')}</p>
                <p className="font-semibold">
                  {order.payment_method === 'bank_transfer'
                    ? t('تحويل بنكي / CliQ', 'Bank Transfer / CliQ')
                    : t('الدفع عند الاستلام', 'Cash on Delivery')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#51392A]">{t('العنوان', 'Delivery Address')}</p>
                <p className="font-semibold">
                  {order.city} — {order.area} — {order.address}
                </p>
              </div>
            </div>

            {/* Status History Timeline */}
            {Array.isArray(order.status_history) && order.status_history.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#10100F] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#C5A15B]" />
                  <span>{t('سجل مراحل الطلب', 'Order Status Timeline')}</span>
                </h3>
                <div className="space-y-2 border-s-2 border-[#C5A15B]/40 ps-4">
                  {order.status_history.map((entry) => (
                    <div key={entry.id} className="text-xs flex flex-wrap justify-between gap-2">
                      <span className="font-semibold text-[#10100F]">
                        {entry.old_status
                          ? `${getOrderStatusLabel(entry.old_status, lang)} ← ${getOrderStatusLabel(
                              entry.new_status,
                              lang
                            )}`
                          : getOrderStatusLabel(entry.new_status, lang)}
                      </span>
                      <span className="text-[#51392A] tabular-nums">
                        {new Date(entry.created_at).toLocaleString(lang === 'ar' ? 'ar-JO' : 'en-US')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-bold text-[#10100F]">
                {t('المنتجات المطلوبة', 'Order Items')}
              </h3>
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center gap-3 text-sm py-2 border-b border-[#10100F]/10 last:border-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.product_image && (
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="w-11 h-11 rounded-lg object-cover border border-[#10100F]/10 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="font-semibold">{item.product_name}</span>
                      {item.selected_variant && (
                        <span className="text-xs text-[#51392A]"> ({item.selected_variant})</span>
                      )}
                      <span className="text-xs text-[#51392A]"> × {item.quantity}</span>
                    </div>
                  </div>
                  <span className="font-bold tabular-nums shrink-0">
                    {item.total_price.toFixed(2)} {currencyLabel}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-base font-bold pt-2">
                <span>{t('الإجمالي المدفوع / المطلوب', 'Total Amount')}</span>
                <span className="text-[#C5A15B] tabular-nums">
                  {order.total.toFixed(2)} {currencyLabel}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
