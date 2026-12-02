import React, { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product, Review } from '../types/store.ts';
import { ProductCard } from '../components/ProductCard.tsx';
import { buildWhatsAppUrl } from '../components/WhatsAppFloatingButton.tsx';

export const ProductDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const {
    lang,
    t,
    navigate,
    categories,
    settings,
    addToCart,
    setIsCartOpen,
    toggleWishlist,
    isWishlisted,
    showToast,
  } = useStore();

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Review form state
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setProduct(data.product);
        setReviews(data.reviews || []);
        setRelated(data.related || []);
        setSelectedImageIdx(0);
        setQuantity(1);
        setSelectedVariantId(data.product?.variants?.[0]?.id || null);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  // Inject Product JSON-LD
  useEffect(() => {
    if (!product) return;
    const scriptId = 'alhalawani-product-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    const price = product.sale_price ?? product.base_price;
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name_ar,
      description: product.description_ar,
      sku: product.sku,
      image: product.images.map((i) => i.url),
      offers: {
        '@type': 'Offer',
        priceCurrency: settings?.currency || 'JOD',
        price: price.toFixed(2),
        availability:
          product.stock_quantity > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
    });
    return () => {
      script?.remove();
    };
  }, [product, settings?.currency]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F7F3EA] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10">
          <div className="aspect-[4/3] rounded-2xl bg-[#10100F]/10 animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 bg-[#10100F]/10 rounded animate-pulse" />
            <div className="h-6 w-1/3 bg-[#10100F]/10 rounded animate-pulse" />
            <div className="h-28 w-full bg-[#10100F]/10 rounded animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-[#F7F3EA] py-20 px-4 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">{t('المنتج غير موجود', 'Product Not Found')}</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-2.5 rounded-lg bg-[#10100F] text-white text-sm font-semibold"
        >
          {t('العودة للمتجر', 'Back to Shop')}
        </button>
      </main>
    );
  }

  const category = categories.find((c) => c.id === product.category_id);
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0] || null;
  const activePrice = selectedVariant
    ? selectedVariant.sale_price !== null
      ? selectedVariant.sale_price
      : selectedVariant.price
    : product.sale_price !== null
      ? product.sale_price
      : product.base_price;
  const originalPrice = selectedVariant ? selectedVariant.price : product.base_price;
  const hasDiscount = activePrice < originalPrice;
  const availableStock = selectedVariant ? selectedVariant.stock_quantity : product.stock_quantity;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;
  const currencyLabel = lang === 'ar' ? 'د.أ' : settings?.currency || 'JOD';
  const mainImg =
    product.images[selectedImageIdx]?.url ||
    product.images[0]?.url ||
    '/src/assets/images/cat_essential_oils_1796170615810.jpg';
  const wishlisted = isWishlisted(product.id);
  const whatsappNumber = settings?.whatsapp_number || settings?.phone || '+962781401901';

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: t(product.name_ar, product.name_en),
          url,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(t('تم نسخ رابط المنتج', 'Product link copied'), 'success');
    } catch {
      showToast(t('تعذر نسخ الرابط', 'Unable to copy link'), 'error');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          customer_name: revName,
          rating: revRating,
          comment: revComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error');
      showToast(
        t(
          'شكراً لك! تم استلام تقييمك وسيُنشر بعد مراجعة الإدارة.',
          'Thank you! Your review has been submitted for approval.'
        ),
        'success'
      );
      setRevName('');
      setRevComment('');
      setRevRating(5);
    } catch (err: any) {
      showToast(err?.message || t('تعذر إرسال التقييم', 'Failed to submit review'), 'error');
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-[#51392A]">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#10100F]">
            {t('الرئيسية', 'Home')}
          </button>
          <span>/</span>
          {category && (
            <>
              <button
                type="button"
                onClick={() => navigate(`/categories/${category.slug}`)}
                className="hover:text-[#10100F]"
              >
                {t(category.name_ar, category.name_en)}
              </button>
              <span>/</span>
            </>
          )}
          <span className="text-[#10100F] font-semibold truncate">
            {t(product.name_ar, product.name_en)}
          </span>
        </nav>

        {/* Contiguous Product Module */}
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-[#10100F]/10">
              <img
                src={mainImg}
                alt={t(product.name_ar, product.name_en)}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      selectedImageIdx === idx ? 'border-[#C5A15B]' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={t(img.alt_ar, img.alt_en)}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Panel */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#51392A]">
                <span>{category ? t(category.name_ar, category.name_en) : ''}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">SKU: {activeSku}</span>
                {product.is_sample_catalog && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{t('عنصر كتالوج قابل للتعديل', 'Editable Catalog Item')}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
                {t(product.name_ar, product.name_en)}
              </h1>
            </div>

            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl sm:text-3xl font-bold text-[#C5A15B]">
                {activePrice.toFixed(2)} {currencyLabel}
              </span>
              {hasDiscount && (
                <span className="text-base text-[#51392A]/60 line-through">
                  {originalPrice.toFixed(2)} {currencyLabel}
                </span>
              )}
            </div>

            <p className="text-sm sm:text-base text-[#51392A] leading-relaxed">
              {t(product.description_ar, product.description_en)}
            </p>

            {/* Variants / Sizes */}
            {product.variants.length > 0 && (
              <div className="space-y-2.5">
                <span className="block text-xs font-bold text-[#10100F]">
                  {t('اختر الحجم / التركيز:', 'Select Size / Option:')}
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    const vOut = variant.stock_quantity <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                          isSelected
                            ? 'bg-[#10100F] text-[#DFC58C] border-[#10100F]'
                            : 'bg-[#F7F3EA] text-[#10100F] border-[#10100F]/15 hover:border-[#C5A15B]'
                        } ${vOut ? 'opacity-50' : ''}`}
                      >
                        {t(variant.label_ar, variant.label_en)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock Indicator */}
            <div className="text-xs font-semibold">
              {availableStock > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[#183B32]">
                  <Check className="w-4 h-4" />
                  {t(`متوفر في المخزون (${availableStock})`, `In Stock (${availableStock} available)`)}
                </span>
              ) : (
                <span className="text-red-600">{t('غير متوفر حالياً', 'Out of Stock')}</span>
              )}
            </div>

            {/* Quantity & Primary Actions */}
            <div className="space-y-3 pt-2 border-t border-[#10100F]/10">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-[#10100F]/20 rounded-lg bg-[#F7F3EA]">
                  <button
                    type="button"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label={t('تقليل الكمية', 'Decrease')}
                    className="w-10 h-11 flex items-center justify-center disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    disabled={quantity >= availableStock}
                    onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                    aria-label={t('زيادة الكمية', 'Increase')}
                    className="w-10 h-11 flex items-center justify-center disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={() => {
                    addToCart(product, selectedVariant, quantity);
                    setIsCartOpen(true);
                  }}
                  className="flex-1 min-w-[160px] h-11 px-6 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors disabled:bg-neutral-300 disabled:text-neutral-500 inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t('أضف إلى السلة', 'Add to Cart')}</span>
                </button>

                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={() => {
                    addToCart(product, selectedVariant, quantity);
                    navigate('/checkout');
                  }}
                  className="h-11 px-5 rounded-lg bg-[#10100F] text-white text-sm font-semibold hover:bg-[#183B32] transition-colors disabled:bg-neutral-300 disabled:text-neutral-500"
                >
                  {t('اشترِ الآن', 'Buy Now')}
                </button>
              </div>

              {/* Secondary Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#10100F]/15 text-xs font-semibold hover:bg-[#F7F3EA]"
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-[#C5A15B] text-[#C5A15B]' : ''}`} />
                  <span>{t('المفضلة', 'Wishlist')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#10100F]/15 text-xs font-semibold hover:bg-[#F7F3EA]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{t('مشاركة المنتج', 'Share')}</span>
                </button>

                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    t(
                      `مرحباً الحلواني للزيوت العطرية، أود الاستفسار عن منتج: ${product.name_ar}`,
                      `Hello Al Halawani, I would like to inquire about: ${product.name_en}`
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#183B32] text-white text-xs font-semibold hover:bg-[#10100F]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t('استفسر عبر واتساب', 'Ask on WhatsApp')}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Review Form */}
        <section className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#10100F]">
              {t('تقييمات العملاء', 'Customer Reviews')}
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#51392A]">
                {t(
                  'لا توجد تقييمات معتمدة لهذا المنتج حتى الآن. كن أول من يشاركنا رأيه.',
                  'No approved reviews for this product yet. Be the first to share your experience.'
                )}
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="pb-4 border-b border-[#10100F]/10 last:border-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#10100F]">{rev.customer_name}</span>
                      <span className="text-[#C5A15B]">{'★'.repeat(rev.rating)}</span>
                    </div>
                    <p className="text-sm text-[#51392A] mt-1.5">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmitReview}
            className="lg:col-span-5 bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#10100F]">
              {t('أضف تقييمك', 'Write a Review')}
            </h3>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#51392A]">
                {t('الاسم', 'Your Name')}
              </label>
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/10 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#51392A]">
                {t('التقييم', 'Rating')}
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className="p-1"
                    aria-label={`${star} stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= revRating ? 'fill-[#C5A15B] text-[#C5A15B]' : 'text-neutral-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#51392A]">
                {t('رأيك بالمنتج', 'Comment')}
              </label>
              <textarea
                rows={3}
                required
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/10 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>
            <button
              type="submit"
              disabled={revSubmitting}
              className="w-full py-2.5 rounded-lg bg-[#10100F] text-white text-sm font-semibold hover:bg-[#183B32] transition-colors disabled:opacity-60"
            >
              {revSubmitting ? t('جاري الإرسال...', 'Submitting...') : t('إرسال التقييم', 'Submit Review')}
            </button>
          </form>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#10100F]">
              {t('منتجات ذات صلة', 'Related Products')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
