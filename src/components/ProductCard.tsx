import React, { useState } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types/store.ts';
import { useStore } from '../context/StoreContext.tsx';

interface ProductCardProps {
  product: Product;
  darkSurface?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, darkSurface = false }) => {
  const { t, lang, navigate, addToCart, toggleWishlist, isWishlisted, categories, settings } =
    useStore();
  const [imgError, setImgError] = useState(false);

  const category = categories.find((c) => c.id === product.category_id);
  const firstVariant = product.variants[0] || null;
  const activePrice = firstVariant
    ? firstVariant.sale_price !== null
      ? firstVariant.sale_price
      : firstVariant.price
    : product.sale_price !== null
      ? product.sale_price
      : product.base_price;
  const originalPrice = firstVariant ? firstVariant.price : product.base_price;
  const hasDiscount = activePrice < originalPrice;
  const discountPct = hasDiscount
    ? Math.round(((originalPrice - activePrice) / originalPrice) * 100)
    : 0;
  const inStock = firstVariant ? firstVariant.stock_quantity > 0 : product.stock_quantity > 0;
  const wishlisted = isWishlisted(product.id);
  const currency = settings?.currency || 'JOD';
  const currencyLabel = lang === 'ar' ? 'د.أ' : currency;
  const imageUrl = product.images[0]?.url;

  return (
    <article
      className={`group flex flex-col rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${
        darkSurface
          ? 'bg-[#181816] border border-[#C5A15B]/20 text-white'
          : 'bg-white border border-[#10100F]/10 text-[#10100F]'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#10100F]/5">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block w-full h-full text-start focus-visible:outline-2 focus-visible:outline-[#C5A15B]"
          aria-label={t(product.name_ar, product.name_en)}
        >
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={t(product.name_ar, product.name_en)}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#183B32] to-[#10100F] text-[#DFC58C] p-6 text-center">
              <span className="text-sm font-semibold">{t(product.name_ar, product.name_en)}</span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={t('إضافة إلى المفضلة', 'Toggle wishlist')}
          className={`absolute top-3 ${lang === 'ar' ? 'left-3' : 'right-3'} w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
            wishlisted
              ? 'bg-[#C5A15B] text-[#10100F]'
              : 'bg-[#10100F]/70 text-white hover:bg-[#C5A15B] hover:text-[#10100F]'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5 gap-2.5">
        {/* Clean unboxed metadata (zero-pill rule) */}
        <div
          className={`flex items-center gap-2 text-xs ${
            darkSurface ? 'text-[#DFC58C]/80' : 'text-[#51392A]'
          }`}
        >
          <span>{category ? t(category.name_ar, category.name_en) : ''}</span>
          {hasDiscount && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#C5A15B]">
                {t(`خصم ${discountPct}%`, `${discountPct}% Off`)}
              </span>
            </>
          )}
          {!inStock && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-red-600 font-medium">{t('نفد المخزون', 'Out of Stock')}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="text-start font-display text-base font-semibold leading-snug hover:text-[#C5A15B] transition-colors line-clamp-2"
        >
          {t(product.name_ar, product.name_en)}
        </button>

        <div className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-current/10">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-bold text-[#C5A15B]">
              {activePrice.toFixed(2)} {currencyLabel}
            </span>
            {hasDiscount && (
              <span
                className={`text-xs line-through ${
                  darkSurface ? 'text-white/45' : 'text-[#10100F]/45'
                }`}
              >
                {originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product, firstVariant, 1)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              inStock
                ? 'bg-[#C5A15B] text-[#10100F] hover:bg-[#DFC58C]'
                : 'bg-neutral-300 text-neutral-500 cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t('أضف للسلة', 'Add')}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
