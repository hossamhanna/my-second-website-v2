import React from 'react';
import { ArrowLeft, ArrowRight, Clock, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { buildWhatsAppUrl } from '../components/WhatsAppFloatingButton.tsx';
import { SocialLinks } from '../components/SocialLinks.tsx';

export const HomePage: React.FC = () => {
  const {
    lang,
    t,
    navigate,
    loading,
    settings,
    categories,
    products,
    banners,
    approvedReviews,
  } = useStore();

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const bestSellers = products.filter((p) => p.best_seller).slice(0, 4);
  const newArrivals = [...products]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);
  const specialOffers = products
    .filter((p) => {
      const hasBaseSale = p.sale_price !== null && p.sale_price < p.base_price;
      const hasVarSale = p.variants.some((v) => v.sale_price !== null && v.sale_price < v.price);
      return hasBaseSale || hasVarSale;
    })
    .slice(0, 4);

  const galleryItems = banners.filter((b) => b.placement === 'gallery');
  const phone = settings?.whatsapp_number || settings?.phone || '+962781401901';

  const whyChooseUs = [
    {
      num: '01',
      title: t('تنوع المنتجات العطرية', 'Wide Fragrance Selection'),
      desc: t(
        'زيوت عطرية مركزة، عطور رجالية ونسائية، مسك وعود وبخور في مكان واحد.',
        'Concentrated essential oils, men’s & women’s perfumes, musk, oud, and bakhoor under one roof.'
      ),
    },
    {
      num: '02',
      title: t('خيارات متعددة تناسب الأذواق', 'Options for Every Preference'),
      desc: t(
        'أحجام وتركيزات متنوعة مع إمكانية طلب تركيب عطر خاص بك.',
        'Flexible bottle sizes and concentrations, plus bespoke custom perfume mixing.'
      ),
    },
    {
      num: '03',
      title: t('سهولة الطلب', 'Effortless Ordering'),
      desc: t(
        'تصفح واضح، سلة مشتريات فورية، وتأكيد طلب سريع مع تتبع مباشر.',
        'Streamlined browsing, instant cart management, and fast checkout with live order tracking.'
      ),
    },
    {
      num: '04',
      title: t('خدمة التواصل المباشر', 'Direct Personal Support'),
      desc: t(
        'تواصل مباشر عبر الواتساب والهاتف للاستفسار عن أي عطر أو طلب خاص.',
        'Direct WhatsApp and phone consultation for fragrance advice and bespoke orders.'
      ),
    },
  ];

  return (
    <main>
      {/* SECTION 1: HERO */}
      <section className="relative bg-[#10100F] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6 z-10">
            <p className="text-xs sm:text-sm tracking-wide text-[#DFC58C] font-medium">
              {t('الحلواني للزيوت العطرية · عمّان، الأردن', 'Al Halawani Essential Oils · Amman, Jordan')}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-white">
              {t(
                settings?.hero_headline_ar || 'عالم من الروائح التي تحكي عنك',
                settings?.hero_headline_en || 'A World of Scents That Speak for You'
              )}
            </h1>
            <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-xl">
              {t(
                settings?.hero_subtitle_ar ||
                  'اكتشف تشكيلتنا من الزيوت العطرية والعطور والبخور، واختر عطرك الذي يعبر عن شخصيتك.',
                settings?.hero_subtitle_en ||
                  'Discover our curated collection of essential oils, concentrated perfumes, musk, oud, and bakhoor.'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors whitespace-nowrap"
              >
                <span>{t('تسوق الآن', 'Shop Now')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/categories')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg border border-[#C5A15B]/50 text-[#DFC58C] text-sm font-semibold hover:bg-[#C5A15B]/10 transition-colors whitespace-nowrap"
              >
                <span>{t('اكتشف مجموعتنا', 'Explore Our Collection')}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden border border-[#C5A15B]/30 bg-[#181816]">
              <img
                src={
                  settings?.hero_image_url ||
                  '/src/assets/images/hero_oud_perfume_1796170614764.jpg'
                }
                alt={t('الحلواني للزيوت العطرية', 'Al Halawani Essential Oils')}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#10100F]/60 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SHOP BY CATEGORY */}
      <section className="py-16 lg:py-20 bg-[#F7F3EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#10100F]/10 pb-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
                {t('تسوق حسب القسم', 'Shop by Category')}
              </h2>
              <p className="text-sm text-[#51392A] mt-1">
                {t(
                  'تصفح الأقسام العطرية المتكاملة من الزيوت والعود إلى المباخر والتركيب الخاص',
                  'Browse our fragrance categories from essential oils and oud to burners and custom blending'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/categories')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#51392A] hover:text-[#C5A15B] whitespace-nowrap"
            >
              <span>{t('عرض جميع الأقسام', 'View All Categories')}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[4/3] rounded-xl bg-[#10100F]/10 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      cat.slug === 'custom-mixing'
                        ? '/custom-perfume'
                        : `/categories/${cat.slug}`
                    )
                  }
                  className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-[#10100F] text-white text-start border border-[#C5A15B]/20"
                >
                  <img
                    src={cat.image_url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'}
                    alt={t(cat.name_ar, cat.name_en)}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-4">
                    <h3 className="font-display text-base sm:text-lg font-bold text-white group-hover:text-[#DFC58C] transition-colors">
                      {t(cat.name_ar, cat.name_en)}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: BEST SELLERS */}
      <section className="py-16 bg-white border-y border-[#10100F]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
                {t('الأكثر طلباً', 'Best Sellers')}
              </h2>
              <p className="text-sm text-[#51392A] mt-1">
                {t('مختارات مميزة يحددها المتجر للعرض', 'Featured selections curated in the catalog')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-sm font-semibold text-[#51392A] hover:text-[#C5A15B] whitespace-nowrap"
            >
              {t('تسوق الكل', 'Shop All')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: NEW ARRIVALS */}
      <section className="py-16 bg-[#F7F3EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
                {t('وصل حديثاً', 'New Arrivals')}
              </h2>
              <p className="text-sm text-[#51392A] mt-1">
                {t('أحدث الإضافات في كتالوج المتجر', 'Latest additions to the store catalog')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop?sort=newest')}
              className="text-sm font-semibold text-[#51392A] hover:text-[#C5A15B] whitespace-nowrap"
            >
              {t('عرض المزيد', 'See More')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: SPECIAL OFFERS */}
      {specialOffers.length > 0 && (
        <section className="py-16 bg-[#10100F] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex items-end justify-between gap-4 border-b border-[#C5A15B]/20 pb-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#DFC58C]">
                  {t('العروض الخاصة', 'Special Offers')}
                </h2>
                <p className="text-sm text-white/75 mt-1">
                  {t(
                    'منتجات مختارة بأسعار مخفضة لفترة محدودة',
                    'Selected fragrances currently offered at discounted prices'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shop?sale=1')}
                className="text-sm font-semibold text-[#C5A15B] hover:text-[#DFC58C] whitespace-nowrap"
              >
                {t('جميع العروض', 'All Offers')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {specialOffers.map((product) => (
                <ProductCard key={product.id} product={product} darkSurface />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: WHY CHOOSE US */}
      <section className="py-16 bg-white border-b border-[#10100F]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
              {t('لماذا الحلواني للزيوت العطرية؟', 'Why Al Halawani Essential Oils?')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChooseUs.map((item) => (
              <div
                key={item.num}
                className="p-6 rounded-xl bg-[#F7F3EA] border border-[#10100F]/10 space-y-3"
              >
                <span className="font-display text-xl font-bold text-[#C5A15B] tabular-nums">
                  {item.num}.
                </span>
                <h3 className="font-display text-lg font-bold text-[#10100F]">{item.title}</h3>
                <p className="text-sm text-[#51392A] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: ABOUT THE STORE & CUSTOM PERFUME MIXING */}
      <section className="py-16 lg:py-20 bg-[#183B32] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#C5A15B]/30">
              <img
                src={
                  settings?.about_image_url ||
                  '/src/assets/images/about_atelier_mixing_1796170616991.jpg'
                }
                alt={t('عن متجر الحلواني للزيوت العطرية', 'About Al Halawani Atelier')}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#DFC58C]">
              {t(
                settings?.about_title_ar || 'الحلواني للزيوت العطرية — عمّان، وسط البلد',
                settings?.about_title_en || 'Al Halawani Essential Oils — Downtown Amman'
              )}
            </h2>
            <p className="text-base text-white/85 leading-relaxed">
              {t(
                settings?.about_body_ar || '',
                settings?.about_body_en || ''
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/custom-perfume')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t('اطلب تركيب عطرك الخاص', 'Request Custom Mixing')}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="px-6 py-3 rounded-lg border border-white/30 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                {t('اقرأ المزيد عنا', 'Learn More')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: REAL CUSTOMER REVIEWS */}
      <section className="py-16 bg-[#F7F3EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
                {t('آراء العملاء', 'Customer Reviews')}
              </h2>
              <p className="text-sm text-[#51392A] mt-1">
                {t(
                  'تقييمات العملاء الحقيقية المعتمدة من الإدارة',
                  'Verified customer reviews approved by our store team'
                )}
              </p>
            </div>
          </div>

          {approvedReviews.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white border border-[#10100F]/10 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-[#10100F]">
                {t(
                  'لا توجد تقييمات منشورة حتى الآن',
                  'No published customer reviews yet'
                )}
              </p>
              <p className="text-sm text-[#51392A] max-w-lg mx-auto">
                {t(
                  'نعرض آراء العملاء الحقيقية فقط بعد مراجعتها. يمكنك إضافة تقييمك مباشرة من صفحة أي منتج.',
                  'We display real customer reviews only after moderation. You can submit a review directly on any product page.'
                )}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {approvedReviews.slice(0, 6).map((rev) => (
                <div
                  key={rev.id}
                  className="p-6 rounded-xl bg-white border border-[#10100F]/10 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-[#51392A]">
                    <span className="font-semibold text-[#10100F]">{rev.customer_name}</span>
                    <span className="text-[#C5A15B] font-bold tabular-nums">
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)}
                    </span>
                  </div>
                  <p className="text-sm text-[#10100F]/85 leading-relaxed">{rev.comment}</p>
                  <p className="text-xs text-[#51392A]/75 tabular-nums">
                    {new Date(rev.created_at).toLocaleDateString(lang === 'ar' ? 'ar-JO' : 'en-US')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 9: SOCIAL MEDIA & ATELIER GALLERY */}
      {(galleryItems.length > 0 ||
        (settings?.facebook_enabled !== false && Boolean(settings?.facebook_url)) ||
        (settings?.instagram_enabled !== false && Boolean(settings?.instagram_url))) && (
        <section className="py-16 bg-white border-t border-[#10100F]/8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10100F]">
                  {t('تواصل معنا ومعرض الحلواني', 'Follow Al Halawani & Gallery')}
                </h2>
                <p className="text-sm text-[#51392A] mt-1">
                  {t(
                    'تابع حساباتنا الرسمية لأحدث الإصدارات العطرية ولقطات من ركن التركيب الخاص',
                    'Follow our official Facebook and Instagram pages for new releases and blending studio moments'
                  )}
                </p>
              </div>
              <SocialLinks showLabels ringOffsetClass="focus-visible:ring-offset-white" />
            </div>

            {galleryItems.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {galleryItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.link_url || '/shop')}
                    className="group relative aspect-square rounded-xl overflow-hidden bg-[#10100F] text-start"
                  >
                    <img
                      src={item.image_url}
                      alt={t(item.title_ar, item.title_en)}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <span className="absolute bottom-3 inset-x-3 text-xs sm:text-sm font-semibold text-white">
                      {t(item.title_ar, item.title_en)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 10: LOCATION & CONTACT */}
      <section className="py-16 bg-[#F7F3EA] border-t border-[#10100F]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#10100F]/10 p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#10100F]">
                {t('موقعنا في وسط البلد، عمّان', 'Visit Us in Downtown Amman')}
              </h2>
              <div className="space-y-3 text-sm text-[#51392A]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#C5A15B] shrink-0 mt-0.5" />
                  <span>
                    {t(
                      settings?.address_ar || 'شارع بسمان 3، وسط البلد، عمّان، الأردن',
                      settings?.address_en || 'Basman Street 3, Downtown Amman, Jordan'
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#C5A15B] shrink-0" />
                  <a
                    href={`tel:${settings?.phone || '+962781401901'}`}
                    dir="ltr"
                    className="font-semibold text-[#10100F] hover:text-[#C5A15B] tabular-nums"
                  >
                    {settings?.phone || '+962781401901'}
                  </a>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#C5A15B] shrink-0 mt-0.5" />
                  <span>
                    {t(
                      settings?.working_hours_ar || '',
                      settings?.working_hours_en || ''
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl(
                  phone,
                  t(
                    'مرحباً الحلواني للزيوت العطرية، أود الاستفسار عن موقعكم ومنتجاتكم.',
                    'Hello Al Halawani Essential Oils, I would like to inquire about your store.'
                  )
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#183B32] text-white text-sm font-semibold hover:bg-[#10100F] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('تواصل عبر واتساب', 'Chat on WhatsApp')}</span>
              </a>
              <a
                href={
                  settings?.google_maps_url ||
                  'https://maps.google.com/?q=Basman+Street+3+Downtown+Amman+Jordan'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#10100F]/20 text-[#10100F] text-sm font-semibold hover:bg-[#F7F3EA] transition-colors"
              >
                <span>{t('فتح في خرائط جوجل', 'Open in Google Maps')}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[300px] rounded-2xl overflow-hidden border border-[#10100F]/10 bg-white">
            <iframe
              title={t('خريطة متجر الحلواني للزيوت العطرية', 'Al Halawani Store Map')}
              src={
                settings?.google_maps_embed_url ||
                'https://maps.google.com/maps?q=Basman%20Street%203,%20Downtown%20Amman,%20Jordan&t=&z=16&ie=UTF8&iwloc=&output=embed'
              }
              className="w-full h-full min-h-[320px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </main>
  );
};
