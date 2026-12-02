import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  Banner,
  CartItem,
  Category,
  Language,
  Product,
  ProductVariant,
  PublicBootstrapData,
  Review,
  StoreSettings,
} from '../types/store.ts';

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (ar: string, en: string) => string;
  currentPath: string;
  navigate: (path: string) => void;
  loading: boolean;
  error: string | null;
  refreshStorefront: () => Promise<void>;
  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  banners: Banner[];
  approvedReviews: Review[];
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variant: ProductVariant | null, quantity?: number) => void;
  updateCartQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string | null) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'alhalawani_cart_v1';
const WISHLIST_STORAGE_KEY = 'alhalawani_wishlist_v1';
const LANG_STORAGE_KEY = 'alhalawani_lang_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname + window.location.search;
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storeData, setStoreData] = useState<PublicBootstrapData | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const t = useCallback(
    (ar: string, en: string) => (lang === 'ar' ? ar : en || ar),
    [lang]
  );

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3500);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('تعذر تحميل بيانات المتجر');
      const json = (await res.json()) as PublicBootstrapData;
      setStoreData(json);
    } catch (err: any) {
      setError(err?.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  // Inject Organization Schema.org JSON-LD when settings load
  useEffect(() => {
    if (!storeData?.settings) return;
    const s = storeData.settings;
    const scriptId = 'alhalawani-org-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: s.business_name_ar,
      alternateName: s.business_name_en,
      telephone: s.phone,
      email: s.email,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Basman Street 3, Downtown Amman',
        addressLocality: 'Amman',
        addressCountry: 'JO',
      },
      priceRange: 'JOD',
      url: window.location.origin,
    });
  }, [storeData?.settings]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (path === currentPath) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPath]);

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant | null, quantity = 1) => {
      const available = variant ? variant.stock_quantity : product.stock_quantity;
      if (available <= 0) {
        showToast(t('عذراً، هذا المنتج غير متوفر حالياً', 'Sorry, this item is out of stock'), 'error');
        return;
      }
      const unitPrice = variant
        ? variant.sale_price !== null
          ? variant.sale_price
          : variant.price
        : product.sale_price !== null
          ? product.sale_price
          : product.base_price;

      const variantId = variant ? variant.id : null;

      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (i) => i.productId === product.id && i.variantId === variantId
        );
        if (existingIdx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(available, updated[existingIdx].quantity + quantity);
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: nextQty,
            unit_price: unitPrice,
            max_stock: available,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            variantId,
            slug: product.slug,
            name_ar: product.name_ar,
            name_en: product.name_en,
            variant_label_ar: variant?.label_ar || '',
            variant_label_en: variant?.label_en || '',
            image_url: product.images[0]?.url || '',
            unit_price: unitPrice,
            quantity: Math.min(available, quantity),
            max_stock: available,
          },
        ];
      });
      showToast(
        t(`تمت إضافة "${product.name_ar}" إلى السلة`, `Added "${product.name_en}" to cart`),
        'success'
      );
    },
    [showToast, t]
  );

  const updateCartQuantity = useCallback(
    (productId: string, variantId: string | null, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
        );
        return;
      }
      setCart((prev) =>
        prev.map((item) => {
          if (item.productId === productId && item.variantId === variantId) {
            return { ...item, quantity: Math.min(item.max_stock, quantity) };
          }
          return item;
        })
      );
    },
    []
  );

  const removeFromCart = useCallback((productId: string, variantId: string | null) => {
    setCart((prev) =>
      prev.filter((i) => !(i.productId === productId && i.variantId === variantId))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(
          exists
            ? t('تمت الإزالة من المفضلة', 'Removed from wishlist')
            : t('تمت الإضافة إلى المفضلة', 'Added to wishlist'),
          'info'
        );
        return next;
      });
    },
    [showToast, t]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal =
    Math.round(cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0) * 100) / 100;

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        t,
        currentPath,
        navigate,
        loading,
        error,
        refreshStorefront,
        settings: storeData?.settings || null,
        categories: storeData?.categories || [],
        products: storeData?.products || [],
        banners: storeData?.banners || [],
        approvedReviews: storeData?.approvedReviews || [],
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        wishlist,
        toggleWishlist,
        isWishlisted,
        toasts,
        showToast,
        adminToken,
        setAdminToken,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        className="fixed bottom-5 left-5 right-5 sm:left-6 sm:right-auto z-50 flex flex-col gap-2 pointer-events-none max-w-sm"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-lg shadow-lg border text-sm font-medium transition-all ${
              toast.type === 'error'
                ? 'bg-[#10100F] text-white border-red-500/60'
                : toast.type === 'info'
                  ? 'bg-[#10100F] text-[#DFC58C] border-[#C5A15B]/40'
                  : 'bg-[#183B32] text-white border-[#C5A15B]/50'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
