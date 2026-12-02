import React, { useMemo, useState } from 'react';
import { ChevronDown, Globe, Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export const Navbar: React.FC = () => {
  const {
    lang,
    setLang,
    t,
    navigate,
    currentPath,
    categories,
    products,
    cartCount,
    setIsCartOpen,
    wishlist,
    settings,
  } = useStore();

  const [catOpen, setCatOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name_ar.toLowerCase().includes(q) ||
          p.name_en.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleNav = (path: string) => {
    setCatOpen(false);
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#10100F]/95 backdrop-blur-md text-white border-b border-[#C5A15B]/25 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-2.5 text-start whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C5A15B]"
          >
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt={t(settings.business_name_ar, settings.business_name_en)}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#DFC58C]">
                {t('الحلواني للزيوت العطرية', 'AL HALAWANI')}
              </span>
            )}
          </button>

          {/* Zone 2: Primary Nav Links */}
          <nav
            aria-label={t('القائمة الرئيسية', 'Primary Navigation')}
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-white/85"
          >
            <button
              type="button"
              onClick={() => handleNav('/')}
              className={`hover:text-[#DFC58C] transition-colors whitespace-nowrap shrink-0 ${
                currentPath === '/' ? 'text-[#C5A15B]' : ''
              }`}
            >
              {t('الرئيسية', 'Home')}
            </button>

            <button
              type="button"
              onClick={() => handleNav('/shop')}
              className={`hover:text-[#DFC58C] transition-colors whitespace-nowrap shrink-0 ${
                currentPath.startsWith('/shop') ? 'text-[#C5A15B]' : ''
              }`}
            >
              {t('المتجر', 'Shop')}
            </button>

            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 hover:text-[#DFC58C] transition-colors whitespace-nowrap shrink-0 ${
                  currentPath.startsWith('/categories') ? 'text-[#C5A15B]' : ''
                }`}
              >
                <span>{t('الأقسام', 'Categories')}</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {catOpen && (
                <div className="absolute top-full pt-2 w-64 z-50">
                  <div className="bg-[#181816] border border-[#C5A15B]/30 rounded-xl shadow-2xl p-2 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => handleNav('/categories')}
                      className="w-full text-start px-3 py-2 rounded-lg text-xs font-semibold text-[#C5A15B] hover:bg-white/5"
                    >
                      {t('جميع الأقسام', 'All Categories')}
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          handleNav(
                            cat.slug === 'custom-mixing'
                              ? '/custom-perfume'
                              : `/categories/${cat.slug}`
                          )
                        }
                        className="w-full text-start px-3 py-2 rounded-lg text-sm text-white/90 hover:bg-white/5 hover:text-[#DFC58C] transition-colors"
                      >
                        {t(cat.name_ar, cat.name_en)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNav('/about')}
              className={`hover:text-[#DFC58C] transition-colors whitespace-nowrap shrink-0 ${
                currentPath === '/about' ? 'text-[#C5A15B]' : ''
              }`}
            >
              {t('من نحن', 'About')}
            </button>

            <button
              type="button"
              onClick={() => handleNav('/contact')}
              className={`hover:text-[#DFC58C] transition-colors whitespace-nowrap shrink-0 ${
                currentPath === '/contact' ? 'text-[#C5A15B]' : ''
              }`}
            >
              {t('تواصل معنا', 'Contact')}
            </button>
          </nav>

          {/* Zone 3: Utility Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t('بحث', 'Search')}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white/85 hover:text-[#DFC58C] hover:bg-white/5 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('/shop?wishlist=1')}
              aria-label={t('المفضلة', 'Wishlist')}
              className="relative w-10 h-10 rounded-lg hidden sm:flex items-center justify-center text-white/85 hover:text-[#DFC58C] hover:bg-white/5 transition-colors"
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#C5A15B] text-[#10100F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={t('سلة التسوق', 'Shopping Cart')}
              className="relative w-10 h-10 rounded-lg flex items-center justify-center text-white/85 hover:text-[#DFC58C] hover:bg-white/5 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#C5A15B] text-[#10100F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              aria-label={t('تغيير اللغة', 'Switch language')}
              className="inline-flex items-center gap-1 px-2.5 h-9 rounded-lg border border-[#C5A15B]/35 text-xs font-semibold text-[#DFC58C] hover:bg-[#C5A15B]/15 transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={t('القائمة', 'Menu')}
              className="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-white/90 hover:bg-white/5"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#161614] border-t border-[#C5A15B]/20 px-4 py-4 space-y-2">
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('الرئيسية', 'Home')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/shop')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('المتجر', 'Shop')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/categories')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('الأقسام', 'Categories')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/custom-perfume')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('تركيب العطور الخاصة', 'Custom Perfume Mixing')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/track-order')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('تتبع الطلب', 'Track Order')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/about')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('من نحن', 'About Us')}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/contact')}
              className="block w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5"
            >
              {t('تواصل معنا', 'Contact Us')}
            </button>
          </div>
        )}
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
          <div className="w-full max-w-xl bg-[#F7F3EA] text-[#10100F] rounded-2xl shadow-2xl border border-[#C5A15B]/40 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3.5 bg-white border-b border-[#10100F]/10">
              <Search className="w-5 h-5 text-[#C5A15B]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'ابحث عن زيت عطري، عطر، مسك، عود، أو بخور...',
                  'Search essential oils, perfumes, musk, oud, or bakhoor...'
                )}
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t('إغلاق البحث', 'Close search')}
                className="p-1.5 rounded-lg hover:bg-[#10100F]/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3 space-y-1.5">
              {searchQuery.trim() === '' ? (
                <p className="text-xs text-[#51392A] text-center py-6">
                  {t('اكتب اسم المنتج أو الرمز للبحث السريع', 'Type a product name or SKU to search')}
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-sm text-[#51392A] text-center py-6">
                  {t('لم يتم العثور على نتائج مطابقة', 'No matching products found')}
                </p>
              ) : (
                searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate(`/product/${p.slug}`);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white transition-colors text-start"
                  >
                    <img
                      src={p.images[0]?.url || '/src/assets/images/cat_essential_oils_1796170615810.jpg'}
                      alt={t(p.name_ar, p.name_en)}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{t(p.name_ar, p.name_en)}</p>
                      <p className="text-xs text-[#51392A] tabular-nums">
                        {(p.sale_price ?? p.base_price).toFixed(2)} {lang === 'ar' ? 'د.أ' : 'JOD'}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
