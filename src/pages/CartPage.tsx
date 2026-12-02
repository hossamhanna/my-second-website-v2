import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const CartPage: React.FC = () => {
  const {
    lang,
    t,
    cart,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    settings,
    navigate,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(
    null
  );
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const currencyLabel = lang === 'ar' ? 'د.أ' : settings?.currency || 'JOD';
  const deliveryEstimate =
    cartSubtotal === 0
      ? 0
      : settings && settings.free_delivery_threshold > 0 && cartSubtotal >= settings.free_delivery_threshold
        ? 0
        : settings?.delivery_fee_amman ?? 2.0;

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const finalTotal = Math.max(0, cartSubtotal - discount + deliveryEstimate);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      const json = await res.json();
      if (!json.valid) {
        showToast(json.message || t('كود الخصم غير صالح', 'Invalid coupon code'), 'error');
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({ code: couponInput.trim().toUpperCase(), discount: json.discount });
        showToast(t('تم تطبيق كود الخصم بنجاح', 'Coupon applied'), 'success');
      }
    } catch {
      showToast(t('تعذر التحقق من الكوبون', 'Could not verify coupon'), 'error');
    } finally {
      setCheckingCoupon(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <h1 className="font-display text-3xl font-bold text-[#10100F]">
          {t('سلة التسوق', 'Shopping Cart')}
        </h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#10100F]/10 p-14 text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-[#C5A15B] mx-auto" />
            <h2 className="font-display text-xl font-bold text-[#10100F]">
              {t('سلة التسوق فارغة حالياً', 'Your shopping cart is empty')}
            </h2>
            <p className="text-sm text-[#51392A] max-w-md mx-auto">
              {t(
                'أضف منتجاتك المفضلة من الزيوت العطرية والعطور والبخور لمتابعة الطلب.',
                'Add your favorite essential oils, perfumes, or bakhoor to proceed.'
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-7 py-3 rounded-lg bg-[#10100F] text-white text-sm font-semibold hover:bg-[#183B32] transition-colors"
            >
              {t('متابعة التسوق', 'Continue Shopping')}
            </button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || 'base'}`}
                  className="bg-white rounded-2xl border border-[#10100F]/10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                >
                  <img
                    src={
                      item.image_url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'
                    }
                    alt={t(item.name_ar, item.name_en)}
                    className="w-24 h-24 rounded-xl object-cover shrink-0 bg-[#10100F]/5"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${item.slug}`)}
                      className="text-start font-display text-base font-bold text-[#10100F] hover:text-[#C5A15B]"
                    >
                      {t(item.name_ar, item.name_en)}
                    </button>
                    {(item.variant_label_ar || item.variant_label_en) && (
                      <p className="text-xs text-[#51392A]">
                        {t(item.variant_label_ar, item.variant_label_en)}
                      </p>
                    )}
                    <p className="text-xs text-[#51392A] tabular-nums">
                      {t('سعر الوحدة:', 'Unit Price:')} {item.unit_price.toFixed(2)} {currencyLabel}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="inline-flex items-center border border-[#10100F]/15 rounded-lg bg-[#F7F3EA]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                        }
                        aria-label={t('تقليل', 'Decrease')}
                        className="w-9 h-9 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                        }
                        aria-label={t('زيادة', 'Increase')}
                        className="w-9 h-9 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-end min-w-[80px] tabular-nums font-bold text-[#10100F]">
                      {(item.unit_price * item.quantity).toFixed(2)} {currencyLabel}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variantId)}
                      aria-label={t('حذف', 'Delete')}
                      className="p-2 text-[#51392A] hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#10100F]/10 p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#10100F]">
                {t('ملخص السلة', 'Order Summary')}
              </h2>

              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#51392A] absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={t('كود الخصم (مثال: HALAWANI10)', 'Coupon code')}
                    className="w-full ps-9 pe-3 py-2 rounded-lg bg-[#F7F3EA] text-xs outline-none border border-[#10100F]/10"
                  />
                </div>
                <button
                  type="submit"
                  disabled={checkingCoupon}
                  className="px-4 py-2 rounded-lg bg-[#10100F] text-white text-xs font-semibold hover:bg-[#183B32]"
                >
                  {t('تطبيق', 'Apply')}
                </button>
              </form>

              <div className="space-y-2.5 text-sm border-t border-[#10100F]/10 pt-4">
                <div className="flex justify-between">
                  <span className="text-[#51392A]">{t('المجموع الفرعي', 'Subtotal')}</span>
                  <span className="font-semibold tabular-nums">
                    {cartSubtotal.toFixed(2)} {currencyLabel}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#183B32]">
                    <span>
                      {t('الخصم', 'Discount')} ({appliedCoupon?.code})
                    </span>
                    <span className="font-semibold tabular-nums">
                      -{discount.toFixed(2)} {currencyLabel}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#51392A]">{t('التوصيل التقديري (عمّان)', 'Est. Delivery')}</span>
                  <span className="font-semibold tabular-nums">
                    {deliveryEstimate === 0
                      ? t('مجاني', 'Free')
                      : `${deliveryEstimate.toFixed(2)} ${currencyLabel}`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold border-t border-[#10100F]/10 pt-3">
                  <span>{t('الإجمالي التقديري', 'Estimated Total')}</span>
                  <span className="text-[#C5A15B] tabular-nums">
                    {finalTotal.toFixed(2)} {currencyLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    appliedCoupon
                      ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
                      : '/checkout'
                  )
                }
                className="w-full py-3 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors"
              >
                {t('الانتقال لإتمام الطلب', 'Proceed to Checkout')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="w-full py-2.5 rounded-lg border border-[#10100F]/15 text-xs font-semibold hover:bg-[#F7F3EA]"
              >
                {t('متابعة التسوق', 'Continue Shopping')}
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};
