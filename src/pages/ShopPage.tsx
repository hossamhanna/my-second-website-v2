import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

interface ShopPageProps {
  categorySlug?: string;
  categoriesOverview?: boolean;
}

export const ShopPage: React.FC<ShopPageProps> = ({ categorySlug, categoriesOverview = false }) => {
  const { t, navigate, categories, products, wishlist, currentPath } = useStore();

  const urlParams = useMemo(() => new URLSearchParams(currentPath.split('?')[1] || ''), [currentPath]);
  const wishlistOnly = urlParams.get('wishlist') === '1';
  const saleOnlyDefault = urlParams.get('sale') === '1';
  const defaultSort = urlParams.get('sort') || 'featured';

  const [selectedCategory, setSelectedCategory] = useState<string>(categorySlug || 'all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<string>(defaultSort);
  const [onlySale, setOnlySale] = useState<boolean>(saleOnlyDefault);

  // Sync route categorySlug if route changes
  React.useEffect(() => {
    setSelectedCategory(categorySlug || 'all');
    setSelectedSubcategory('all');
  }, [categorySlug]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory) || null,
    [categories, selectedCategory]
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (wishlistOnly) {
      list = list.filter((p) => wishlist.includes(p.id));
    }
    if (selectedCategory !== 'all' && activeCategoryObj) {
      list = list.filter((p) => p.category_id === activeCategoryObj.id);
    }
    if (selectedSubcategory !== 'all') {
      list = list.filter((p) => p.subcategory === selectedSubcategory);
    }
    if (onlySale) {
      list = list.filter(
        (p) =>
          (p.sale_price !== null && p.sale_price < p.base_price) ||
          p.variants.some((v) => v.sale_price !== null && v.sale_price < v.price)
      );
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name_ar.toLowerCase().includes(q) ||
          p.name_en.toLowerCase().includes(q) ||
          p.description_ar.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (sortBy === 'price_asc') {
      list.sort((a, b) => (a.sale_price ?? a.base_price) - (b.sale_price ?? b.base_price));
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.sale_price ?? b.base_price) - (a.sale_price ?? a.base_price));
    } else if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else {
      list.sort((a, b) => Number(b.best_seller) - Number(a.best_seller));
    }

    return list;
  }, [
    products,
    wishlistOnly,
    wishlist,
    selectedCategory,
    activeCategoryObj,
    selectedSubcategory,
    onlySale,
    searchTerm,
    sortBy,
  ]);

  if (categoriesOverview) {
    return (
      <main className="min-h-screen bg-[#F7F3EA] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="space-y-2 border-b border-[#10100F]/10 pb-6">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#10100F]">
              {t('أقسام المتجر', 'Store Categories')}
            </h1>
            <p className="text-sm text-[#51392A]">
              {t(
                'اختر القسم الذي يناسب ذوقك العطري أو اطلب تركيبة خاصة بك',
                'Select a fragrance category or request a bespoke custom blend'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl overflow-hidden border border-[#10100F]/10 flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#10100F]">
                  <img
                    src={cat.image_url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'}
                    alt={t(cat.name_ar, cat.name_en)}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <h2 className="font-display text-lg font-bold text-[#10100F]">
                    {t(cat.name_ar, cat.name_en)}
                  </h2>
                  <p className="text-xs text-[#51392A] leading-relaxed flex-1">
                    {t(cat.description_ar, cat.description_en)}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        cat.slug === 'custom-mixing'
                          ? '/custom-perfume'
                          : `/categories/${cat.slug}`
                      )
                    }
                    className="w-full py-2.5 rounded-lg bg-[#10100F] text-white text-xs font-semibold hover:bg-[#183B32] transition-colors"
                  >
                    {cat.slug === 'custom-mixing'
                      ? t('طلب تركيب عطر', 'Request Custom Blend')
                      : t('تصفح المنتجات', 'Browse Products')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header Banner */}
        <div className="bg-[#10100F] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#C5A15B]/30">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#DFC58C]">
              {wishlistOnly
                ? t('قائمة المفضلة', 'My Wishlist')
                : activeCategoryObj
                  ? t(activeCategoryObj.name_ar, activeCategoryObj.name_en)
                  : t('متجر الحلواني للزيوت العطرية', 'Al Halawani Fragrance Shop')}
            </h1>
            <p className="text-sm text-white/75 mt-1">
              {activeCategoryObj
                ? t(activeCategoryObj.description_ar, activeCategoryObj.description_en)
                : t(
                    'استكشف جميع الزيوت العطرية والعطور والمسك والعود والبخور ومستلزمات العطور',
                    'Explore all essential oils, perfumes, musk, oud, bakhoor, and accessories'
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/custom-perfume')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-xs font-bold hover:bg-[#DFC58C] transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('خدمة تركيب العطور', 'Custom Perfume Mixing')}</span>
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSubcategory('all');
              if (categorySlug) navigate('/shop');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#10100F] text-[#DFC58C]'
                : 'bg-white text-[#10100F] border border-[#10100F]/10 hover:border-[#C5A15B]'
            }`}
          >
            {t('الكل', 'All')}
          </button>
          {categories
            .filter((c) => c.slug !== 'custom-mixing')
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setSelectedSubcategory('all');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedCategory === cat.slug
                    ? 'bg-[#10100F] text-[#DFC58C]'
                    : 'bg-white text-[#10100F] border border-[#10100F]/10 hover:border-[#C5A15B]'
                }`}
              >
                {t(cat.name_ar, cat.name_en)}
              </button>
            ))}
        </div>

        {/* Subcategories (when applicable) */}
        {activeCategoryObj?.subcategories && activeCategoryObj.subcategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#51392A]">
              {t('التصنيف الفرعي:', 'Subcategory:')}
            </span>
            <button
              type="button"
              onClick={() => setSelectedSubcategory('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                selectedSubcategory === 'all'
                  ? 'bg-[#183B32] text-white'
                  : 'bg-white text-[#51392A] border border-[#10100F]/10'
              }`}
            >
              {t('الكل', 'All')}
            </button>
            {activeCategoryObj.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubcategory(sub)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  selectedSubcategory === sub
                    ? 'bg-[#183B32] text-white'
                    : 'bg-white text-[#51392A] border border-[#10100F]/10'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* Search, Sale Toggle & Sort Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-xl border border-[#10100F]/10">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#51392A] absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('ابحث باسم المنتج أو الرمز...', 'Search by name or SKU...')}
              className="w-full ps-9 pe-3 py-2 rounded-lg bg-[#F7F3EA] text-sm outline-none border border-transparent focus:border-[#C5A15B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#10100F] cursor-pointer">
              <input
                type="checkbox"
                checked={onlySale}
                onChange={(e) => setOnlySale(e.target.checked)}
                className="accent-[#183B32] w-4 h-4"
              />
              <span>{t('العروض المخفضة فقط', 'Discounts Only')}</span>
            </label>

            <div className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#51392A]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#F7F3EA] text-xs font-semibold text-[#10100F] outline-none border border-[#10100F]/10"
              >
                <option value="featured">{t('الأكثر مبيعاً ومميز', 'Featured & Best Sellers')}</option>
                <option value="newest">{t('الأحدث', 'Newest')}</option>
                <option value="price_asc">{t('السعر: من الأقل للأعلى', 'Price: Low to High')}</option>
                <option value="price_desc">{t('السعر: من الأعلى للأقل', 'Price: High to Low')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#10100F]/10 p-12 text-center space-y-3">
            <p className="font-display text-lg font-bold text-[#10100F]">
              {t('لا توجد منتجات مطابقة لخيارات البحث', 'No products match your selection')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSubcategory('all');
                setSearchTerm('');
                setOnlySale(false);
                navigate('/shop');
              }}
              className="px-5 py-2.5 rounded-lg bg-[#10100F] text-white text-xs font-semibold"
            >
              {t('إعادة ضبط الفلاتر', 'Reset Filters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
