import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Tag, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Order, PaymentMethod } from '../types/store.ts';
import { getOrderStatusLabel } from '../utils/orderStatus.ts';

const JORDAN_CITIES = [
  'عمّان (Amman)',
  'الزرقاء (Zarqa)',
  'إربد (Irbid)',
  'العقبة (Aqaba)',
  'السلط (Salt)',
  'مادبا (Madaba)',
  'جرش (Jerash)',
  'عجلون (Ajloun)',
  'الكرك (Karak)',
  'المفرق (Mafraq)',
  'معان (Maan)',
  'الطفيلة (Tafilah)',
];

const LAST_ORDER_KEY = 'alhalawani_last_confirmed_order';

export const CheckoutPage: React.FC = () => {
  const {
    lang,
    t,
    cart,
    cartSubtotal,
    clearCart,
    settings,
    navigate,
    showToast,
    refreshStorefront,
    currentPath,
  } = useStore();

  const initialCoupon = useMemo(() => {
    const params = new URLSearchParams(currentPath.split('?')[1] || '');
    return params.get('coupon') || '';
  }, [currentPath]);

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(() => {
    if (cart.length === 0) {
      try {
        const raw = sessionStorage.getItem(LAST_ORDER_KEY);
        return raw ? (JSON.parse(raw) as Order) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [idempotencyKey] = useState<string>(() => {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('الأردن');
  const [city, setCity] = useState(JORDAN_CITIES[0]);
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [verifiedDiscount, setVerifiedDiscount] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const currencyLabel = lang === 'ar' ? 'د.أ' : settings?.currency || 'JOD';

  const isAmman = city.includes('عمّان') || city.toLowerCase().includes('amman');
  const afterDiscount = Math.max(0, cartSubtotal - verifiedDiscount);
  const baseDelivery = isAmman
    ? settings?.delivery_fee_amman ?? 2.0
    : settings?.delivery_fee_governorates ?? 4.0;
  const deliveryFee =
    settings && settings.free_delivery_threshold > 0 && afterDiscount >= settings.free_delivery_threshold
      ? 0
      : baseDelivery;
  const taxRate = settings?.tax_rate ?? 0;
  const taxAmount = Math.round(afterDiscount * (taxRate / 100) * 100) / 100;
  const grandTotal = Math.round((afterDiscount + deliveryFee + taxAmount) * 100) / 100;

  React.useEffect(() => {
    if (initialCoupon && cartSubtotal > 0) {
      fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: initialCoupon, subtotal: cartSubtotal }),
      })
        .then((r) => r.json())
        .then((res) => {
          if (res.valid) {
            setVerifiedDiscount(res.discount);
            setAppliedCouponCode(initialCoupon.toUpperCase());
          }
        })
        .catch(() => undefined);
    }
  }, [initialCoupon, cartSubtotal]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim(), subtotal: cartSubtotal }),
      });
      const json = await res.json();
      if (!json.valid) {
        setVerifiedDiscount(0);
        setAppliedCouponCode(null);
        showToast(json.message || t('كود الخصم غير صالح', 'Invalid coupon'), 'error');
      } else {
        setVerifiedDiscount(json.discount);
        setAppliedCouponCode(couponCode.trim().toUpperCase());
        showToast(t('تم تفعيل كود الخصم', 'Coupon activated'), 'success');
      }
    } catch {
      showToast(t('تعذر التحقق من الكوبون', 'Error checking coupon'), 'error');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          customer_name: fullName,
          phone,
          country,
          city,
          area,
          address,
          customer_notes: customerNotes,
          payment_method: paymentMethod,
          coupon_code: appliedCouponCode || undefined,
          items: cart.map((i) => ({
            product_id: i.productId,
            variant_id: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || t('تعذر إتمام الطلب', 'Order failed'));
      }
      const created: Order = json.order;
      setConfirmedOrder(created);
      try {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(created));
      } catch {
        // ignore
      }
      clearCart();
      await refreshStorefront();
      showToast(t('تم تأكيد طلبك بنجاح', 'Order placed successfully'), 'success');
    } catch (err: any) {
      showToast(err?.message || t('حدث خطأ أثناء تأكيد الطلب', 'Checkout error'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const paymentLabel =
      confirmedOrder.payment_method === 'bank_transfer'
        ? t('تحويل بنكي / CliQ', 'Bank Transfer / CliQ')
        : t('الدفع عند الاستلام', 'Cash on Delivery');

    return (
      <main className="min-h-screen bg-[#F7F3EA] py-12 px-4">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-2.5">
            <CheckCircle2 className="w-14 h-14 text-[#183B32] mx-auto" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
              {t('تم تأكيد واستلام طلبك بنجاح', 'Order Confirmed Successfully')}
            </h1>
            <p className="text-sm text-[#51392A]">
              {t(
                'شكراً لتسوقك من الحلواني للزيوت العطرية. يمكنك تتبع حالة طلبك في أي وقت باستخدام رقم الطلب ورقم الهاتف.',
                'Thank you for shopping with Al Halawani Essential Oils. You can track your order anytime using your order number and phone.'
              )}
            </p>
          </div>

          <div className="bg-[#F7F3EA] rounded-xl p-5 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#51392A]">{t('رقم الطلب', 'Order Number')}</span>
              <span className="font-bold text-[#10100F] tabular-nums" dir="ltr">
                {confirmedOrder.order_number}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#51392A]">{t('حالة الطلب الحالية', 'Current Order Status')}</span>
              <span className="font-bold text-[#183B32]">
                {getOrderStatusLabel(confirmedOrder.order_status, lang)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#51392A]">{t('اسم العميل', 'Customer Name')}</span>
              <span className="font-semibold">{confirmedOrder.customer_name}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#51392A]">{t('رقم الهاتف', 'Phone Number')}</span>
              <span className="font-semibold tabular-nums" dir="ltr">
                {confirmedOrder.phone}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#51392A]">{t('طريقة الدفع', 'Payment Method')}</span>
              <span className="font-semibold">{paymentLabel}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#51392A] shrink-0">{t('عنوان التوصيل', 'Delivery Address')}</span>
              <span className="font-semibold text-end">
                {confirmedOrder.city} — {confirmedOrder.area} — {confirmedOrder.address}
              </span>
            </div>
          </div>

          {/* Ordered Products */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-bold text-[#10100F]">
              {t('المنتجات المطلوبة', 'Ordered Products')}
            </h2>
            <div className="divide-y divide-[#10100F]/10 border border-[#10100F]/10 rounded-xl px-4">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.product_image && (
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="w-12 h-12 rounded-lg object-cover border border-[#10100F]/10 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#10100F] truncate">{item.product_name}</p>
                      <p className="text-xs text-[#51392A]">
                        {item.selected_variant ? `${item.selected_variant} · ` : ''}
                        {item.unit_price.toFixed(2)} {currencyLabel} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold tabular-nums shrink-0">
                    {item.total_price.toFixed(2)} {currencyLabel}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-sm pt-2">
              <div className="flex justify-between text-[#51392A]">
                <span>{t('المجموع الفرعي', 'Subtotal')}</span>
                <span className="tabular-nums">
                  {confirmedOrder.subtotal.toFixed(2)} {currencyLabel}
                </span>
              </div>
              {confirmedOrder.discount > 0 && (
                <div className="flex justify-between text-[#183B32]">
                  <span>{t('الخصم', 'Discount')}</span>
                  <span className="tabular-nums">
                    -{confirmedOrder.discount.toFixed(2)} {currencyLabel}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#51392A]">
                <span>{t('رسوم التوصيل', 'Delivery Fee')}</span>
                <span className="tabular-nums">
                  {confirmedOrder.delivery_fee === 0
                    ? t('مجاني', 'Free')
                    : `${confirmedOrder.delivery_fee.toFixed(2)} ${currencyLabel}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold border-t border-[#10100F]/10 pt-2">
                <span>{t('الإجمالي النهائي', 'Final Total')}</span>
                <span className="text-[#C5A15B] tabular-nums">
                  {confirmedOrder.total.toFixed(2)} {currencyLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/track-order?order=${encodeURIComponent(confirmedOrder.order_number)}`
                )
              }
              className="px-6 py-3 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors"
            >
              {t('تتبع طلبك', 'Track Your Order')}
            </button>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem(LAST_ORDER_KEY);
                navigate('/shop');
              }}
              className="px-6 py-3 rounded-lg bg-[#10100F] text-white text-sm font-semibold hover:bg-[#183B32] transition-colors"
            >
              {t('العودة للمتجر', 'Back to Shop')}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-[#F7F3EA] py-20 px-4 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#10100F]">
          {t('لا توجد منتجات في السلة لإتمام الطلب', 'Your cart is empty')}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 rounded-lg bg-[#10100F] text-white text-sm font-semibold"
        >
          {t('العودة للمتجر', 'Return to Shop')}
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <h1 className="font-display text-3xl font-bold text-[#10100F]">
          {t('إتمام الطلب', 'Checkout')}
        </h1>

        <form onSubmit={handlePlaceOrder} className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Customer & Shipping Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-xl font-bold text-[#10100F]">
              {t('بيانات التوصيل والعميل', 'Customer & Delivery Details')}
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('الاسم الكامل *', 'Full Name *')}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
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
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('الدولة *', 'Country *')}
                </label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('المدينة / المحافظة *', 'City *')}
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                >
                  {JORDAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('المنطقة / الحي *', 'Area / Neighborhood *')}
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('العنوان التفصيلي *', 'Full Delivery Address *')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('اسم الشارع، رقم البناية، الطابق...', 'Street, building, floor...')}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#10100F]">
                {t('ملاحظات الطلب (اختياري)', 'Order Notes (Optional)')}
              </label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>

            {/* Payment Method */}
            <div className="space-y-3 pt-4 border-t border-[#10100F]/10">
              <h3 className="font-display text-base font-bold text-[#10100F]">
                {t('طريقة الدفع', 'Payment Method')}
              </h3>

              <label className="flex items-start gap-3 p-4 rounded-xl border border-[#10100F]/15 bg-[#F7F3EA] cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#183B32]"
                />
                <div>
                  <span className="block text-sm font-bold text-[#10100F]">
                    {t('الدفع عند الاستلام (Cash on Delivery)', 'Cash on Delivery')}
                  </span>
                  <span className="block text-xs text-[#51392A] mt-0.5">
                    {t(
                      'ادفع نقداً للمندوب عند استلام الطلب.',
                      'Pay in cash upon delivery.'
                    )}
                  </span>
                </div>
              </label>

              {settings?.bank_transfer_enabled && (
                <label className="flex items-start gap-3 p-4 rounded-xl border border-[#10100F]/15 bg-[#F7F3EA] cursor-pointer">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                    className="mt-1 accent-[#183B32]"
                  />
                  <div>
                    <span className="block text-sm font-bold text-[#10100F]">
                      {t('تحويل بنكي / CliQ', 'Bank Transfer / CliQ')}
                    </span>
                    <span className="block text-xs text-[#51392A] mt-0.5">
                      {t(
                        settings.bank_transfer_instructions_ar,
                        settings.bank_transfer_instructions_en
                      )}
                    </span>
                  </div>
                </label>
              )}
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#10100F]">
              {t('ملخص الطلب', 'Order Summary')}
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pe-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || 'base'}`}
                  className="flex items-center justify-between gap-3 text-sm pb-3 border-b border-[#10100F]/10 last:border-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={t(item.name_ar, item.name_en)}
                        className="w-12 h-12 rounded-lg object-cover border border-[#10100F]/10 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#10100F] truncate">
                        {t(item.name_ar, item.name_en)}
                      </p>
                      <p className="text-xs text-[#51392A]">
                        {item.variant_label_ar ? `${t(item.variant_label_ar, item.variant_label_en)} · ` : ''}
                        {item.unit_price.toFixed(2)} {currencyLabel} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold tabular-nums shrink-0">
                    {(item.unit_price * item.quantity).toFixed(2)} {currencyLabel}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Box */}
            <div className="flex gap-2 pt-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#51392A] absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder={t('كود الخصم', 'Promo code')}
                  className="w-full ps-9 pe-3 py-2 rounded-lg bg-[#F7F3EA] text-xs outline-none border border-[#10100F]/10"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-2 rounded-lg bg-[#10100F] text-white text-xs font-semibold"
              >
                {t('تطبيق', 'Apply')}
              </button>
            </div>

            <div className="space-y-2.5 text-sm border-t border-[#10100F]/10 pt-4">
              <div className="flex justify-between">
                <span className="text-[#51392A]">{t('المجموع الفرعي', 'Subtotal')}</span>
                <span className="font-semibold tabular-nums">
                  {cartSubtotal.toFixed(2)} {currencyLabel}
                </span>
              </div>
              {verifiedDiscount > 0 && (
                <div className="flex justify-between text-[#183B32]">
                  <span>
                    {t('الخصم', 'Discount')} ({appliedCouponCode})
                  </span>
                  <span className="font-semibold tabular-nums">
                    -{verifiedDiscount.toFixed(2)} {currencyLabel}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#51392A] inline-flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#C5A15B]" />
                  {t('رسوم التوصيل', 'Delivery Fee')}
                </span>
                <span className="font-semibold tabular-nums">
                  {deliveryFee === 0
                    ? t('مجاني', 'Free')
                    : `${deliveryFee.toFixed(2)} ${currencyLabel}`}
                </span>
              </div>
              {taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#51392A]">{t('الضريبة', 'Tax')}</span>
                  <span className="font-semibold tabular-nums">
                    {taxAmount.toFixed(2)} {currencyLabel}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold border-t border-[#10100F]/10 pt-3">
                <span>{t('الإجمالي النهائي', 'Final Total')}</span>
                <span className="text-[#C5A15B] tabular-nums">
                  {grandTotal.toFixed(2)} {currencyLabel}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>
                {submitting
                  ? t('جاري تأكيد الطلب...', 'Confirming Order...')
                  : t('تأكيد الطلب', 'Confirm Order')}
              </span>
            </button>
          </aside>
        </form>
      </div>
    </main>
  );
};
