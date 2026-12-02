import React, { useEffect } from 'react';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CustomPerfumePage } from './pages/CustomPerfumePage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';

function AppRouter() {
  const { currentPath, t, error, refreshStorefront } = useStore();
  const pathname = currentPath.split('?')[0].replace(/\/+$/, '') || '/';
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  // Dynamic per-page SEO title
  useEffect(() => {
    const brand = t('الحلواني للزيوت العطرية', 'Al Halawani Essential Oils');
    let pageTitle = brand;
    if (pathname === '/shop') pageTitle = `${t('المتجر', 'Shop')} | ${brand}`;
    else if (pathname.startsWith('/categories')) pageTitle = `${t('الأقسام', 'Categories')} | ${brand}`;
    else if (pathname === '/cart') pageTitle = `${t('سلة التسوق', 'Shopping Cart')} | ${brand}`;
    else if (pathname === '/checkout') pageTitle = `${t('إتمام الطلب', 'Checkout')} | ${brand}`;
    else if (pathname === '/track-order') pageTitle = `${t('تتبع الطلب', 'Track Order')} | ${brand}`;
    else if (pathname === '/custom-perfume') pageTitle = `${t('تركيب العطور', 'Custom Mixing')} | ${brand}`;
    else if (pathname === '/about') pageTitle = `${t('من نحن', 'About Us')} | ${brand}`;
    else if (pathname === '/contact') pageTitle = `${t('تواصل معنا', 'Contact Us')} | ${brand}`;
    else if (pathname === '/faq') pageTitle = `${t('الأسئلة الشائعة', 'FAQ')} | ${brand}`;
    else if (pathname === '/admin') pageTitle = `${t('لوحة الإدارة', 'Admin Dashboard')} | ${brand}`;
    document.title = pageTitle;
  }, [pathname, t]);

  const renderPage = () => {
    if (error) {
      return (
        <main className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center gap-4">
          <p className="text-base font-semibold text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => refreshStorefront()}
            className="px-6 py-2.5 rounded-lg bg-[#10100F] text-white text-sm font-semibold"
          >
            {t('إعادة المحاولة', 'Retry')}
          </button>
        </main>
      );
    }

    if (pathname === '/') return <HomePage />;
    if (pathname === '/shop') return <ShopPage />;
    if (pathname === '/categories') return <ShopPage categoriesOverview />;
    if (pathname.startsWith('/categories/')) {
      const slug = decodeURIComponent(pathname.slice('/categories/'.length));
      if (slug === 'custom-mixing') return <CustomPerfumePage />;
      return <ShopPage categorySlug={slug} />;
    }
    if (pathname.startsWith('/product/')) {
      const slug = decodeURIComponent(pathname.slice('/product/'.length));
      return <ProductDetailPage slug={slug} />;
    }
    if (pathname === '/cart') return <CartPage />;
    if (pathname === '/checkout') return <CheckoutPage />;
    if (pathname === '/track-order') return <TrackOrderPage />;
    if (pathname === '/custom-perfume') return <CustomPerfumePage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactPage />;
    if (pathname === '/faq') return <FaqPage />;
    if (pathname === '/privacy-policy') return <PolicyPage type="privacy" />;
    if (pathname === '/terms') return <PolicyPage type="terms" />;
    if (pathname === '/shipping-returns') return <PolicyPage type="shipping" />;
    if (isAdmin) return <AdminDashboardPage />;

    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F3EA] text-[#10100F]">
      {!isAdmin && <Navbar />}
      <div className="flex-1">{renderPage()}</div>
      {!isAdmin && <Footer />}
      {!isAdmin && <CartDrawer />}
      {!isAdmin && <WhatsAppFloatingButton />}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
