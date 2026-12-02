import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const CartDrawer: React.FC = () => {
  const {
    lang,
    t,
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    settings,
    navigate,
  } = useStore();

  if (!isCartOpen) return null;

  const currencyLabel = lang === 'ar' ? 'د.أ' : settings?.currency || 'JOD';
  const freeThreshold = settings?.free_delivery_threshold ?? 50;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div
        className="fixed inset-0"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label={t('سلة التسوق', 'Shopping Cart')}
        className={`relative z-10 w-full max-w-md bg-[#F7F3EA] text-[#10100F] h-full flex flex-col shadow-2xl ${
          lang === 'ar' ? 'mr-auto' : 'ml-auto'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 bg-[#10100F] text-white border-b border-[#C5A15B]/30">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C5A15B]" />
            <h2 className="font-display text-lg font-semibold">
              {t('سلة التسوق', 'Shopping Cart')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label={t('إغلاق', 'Close')}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {freeThreshold > 0 && cart.length > 0 && (
          <div className="px-6 py-3 bg-[#183B32] text-white text-xs text-center">
            {remainingForFree > 0
              ? t(
                  `أضف منتجات بقيمة ${remainingForFree.toFixed(2)} د.أ للحصول على توصيل مجاني`,
                  `Add ${remainingForFree.toFixed(2)} JOD more for complimentary delivery`
                )
              : t('تهانينا! طلبك مؤهل للتوصيل المجاني', 'You qualify for complimentary delivery')}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-4">
              <div className="w-16 h-16 rounded-full bg-[#10100F]/5 flex items-center justify-center text-[#51392A]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-[#10100F]">
                  {t('سلة التسوق فارغة', 'Your cart is empty')}
                </p>
                <p className="text-sm text-[#51392A] mt-1">
                  {t(
                    'استكشف تشكيلة الزيوت العطرية والعطور والبخور.',
                    'Explore our essential oils, perfumes, and bakhoor.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-2.5 rounded-lg bg-[#10100F] text-white text-sm font-semibold hover:bg-[#183B32] transition-colors"
              >
                {t('تصفح المتجر', 'Continue Shopping')}
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantId || 'base'}`}
                className="flex gap-4 p-3.5 bg-white rounded-xl border border-[#10100F]/10"
              >
                <img
                  src={item.image_url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'}
                  alt={t(item.name_ar, item.name_en)}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-lg object-cover shrink-0 bg-[#10100F]/5"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartOpen(false);
                        navigate(`/product/${item.slug}`);
                      }}
                      className="text-start text-sm font-semibold text-[#10100F] hover:text-[#C5A15B] line-clamp-1"
                    >
                      {t(item.name_ar, item.name_en)}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variantId)}
                      aria-label={t('إزالة', 'Remove')}
                      className="text-[#51392A] hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {(item.variant_label_ar || item.variant_label_en) && (
                    <p className="text-xs text-[#51392A] mt-0.5">
                      {t(item.variant_label_ar, item.variant_label_en)}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#10100F]/15 rounded-lg bg-[#F7F3EA]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                        }
                        aria-label={t('تقليل الكمية', 'Decrease quantity')}
                        className="w-7 h-7 flex items-center justify-center hover:text-[#C5A15B]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                        }
                        aria-label={t('زيادة الكمية', 'Increase quantity')}
                        className="w-7 h-7 flex items-center justify-center hover:text-[#C5A15B]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#10100F] tabular-nums">
                      {(item.unit_price * item.quantity).toFixed(2)} {currencyLabel}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#10100F]/10 space-y-4">
            <div className="flex items-center justify-between text-base font-bold">
              <span>{t('المجموع الفرعي', 'Subtotal')}</span>
              <span className="tabular-nums text-[#10100F]">
                {cartSubtotal.toFixed(2)} {currencyLabel}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 px-4 rounded-lg border border-[#10100F]/20 text-sm font-semibold hover:bg-[#F7F3EA] transition-colors"
              >
                {t('عرض السلة', 'View Cart')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors"
              >
                {t('إتمام الطلب', 'Checkout')}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
