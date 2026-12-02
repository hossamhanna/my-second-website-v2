import React from 'react';
import { MapPin, Phone, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { SocialLinks } from './SocialLinks.tsx';

export const Footer: React.FC = () => {
  const { t, navigate, categories, settings } = useStore();

  const businessName = t(
    settings?.business_name_ar || 'الحلواني للزيوت العطرية',
    settings?.business_name_en || 'Al Halawani Essential Oils'
  );
  const address = t(
    settings?.address_ar || 'شارع بسمان 3، وسط البلد، عمّان، الأردن',
    settings?.address_en || 'Basman Street 3, Downtown Amman, Jordan'
  );
  const hours = t(
    settings?.working_hours_ar || 'السبت - الخميس: 9:30 صباحاً - 9:00 مساءً',
    settings?.working_hours_en || 'Sat - Thu: 9:30 AM - 9:00 PM'
  );
  const phone = settings?.phone || '+962781401901';

  return (
    <footer className="bg-[#10100F] text-white border-t border-[#C5A15B]/25 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Address */}
        <div className="space-y-4">
          <h3 className="font-display text-xl font-bold text-[#DFC58C]">{businessName}</h3>
          <p className="text-sm text-white/75 leading-relaxed">
            {t(
              settings?.footer_note_ar ||
                'الزيوت العطرية المركزة، العطور الرجالية والنسائية، المسك والعود، البخور وتركيب العطور الخاصة في عمّان.',
              settings?.footer_note_en ||
                'Concentrated essential oils, men’s and women’s fragrances, musk, oud, bakhoor, and bespoke blending in Amman.'
            )}
          </p>
          <div className="space-y-2 text-xs text-white/75 pt-2">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#C5A15B] shrink-0 mt-0.5" />
              <span>{address}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#C5A15B] shrink-0" />
              <a href={`tel:${phone}`} dir="ltr" className="hover:text-[#DFC58C] tabular-nums">
                {phone}
              </a>
            </div>
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#C5A15B] shrink-0 mt-0.5" />
              <span>{hours}</span>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-semibold text-[#C5A15B]">
            {t('روابط سريعة', 'Quick Links')}
          </h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <button type="button" onClick={() => navigate('/shop')} className="hover:text-[#DFC58C]">
                {t('المتجر الكامل', 'Shop All')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/custom-perfume')}
                className="hover:text-[#DFC58C]"
              >
                {t('تركيب العطور الخاصة', 'Custom Perfume Mixing')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/track-order')}
                className="hover:text-[#DFC58C]"
              >
                {t('تتبع الطلب', 'Track Order')}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/about')} className="hover:text-[#DFC58C]">
                {t('من نحن', 'About Us')}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#DFC58C]">
                {t('تواصل معنا', 'Contact Us')}
              </button>
            </li>
          </ul>
        </div>

        {/* Categories */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-semibold text-[#C5A15B]">
            {t('أقسام المتجر', 'Categories')}
          </h4>
          <ul className="space-y-2 text-sm text-white/80">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      cat.slug === 'custom-mixing'
                        ? '/custom-perfume'
                        : `/categories/${cat.slug}`
                    )
                  }
                  className="hover:text-[#DFC58C]"
                >
                  {t(cat.name_ar, cat.name_en)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Policies & Social */}
        <div className="space-y-3">
          <h4 className="font-display text-sm font-semibold text-[#C5A15B]">
            {t('السياسات وخدمة العملاء', 'Policies & Support')}
          </h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <button type="button" onClick={() => navigate('/faq')} className="hover:text-[#DFC58C]">
                {t('الأسئلة الشائعة', 'FAQ')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/shipping-returns')}
                className="hover:text-[#DFC58C]"
              >
                {t('سياسة الشحن والاسترجاع', 'Shipping & Returns')}
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('/privacy-policy')}
                className="hover:text-[#DFC58C]"
              >
                {t('سياسة الخصوصية', 'Privacy Policy')}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/terms')} className="hover:text-[#DFC58C]">
                {t('الشروط والأحكام', 'Terms & Conditions')}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/admin')} className="hover:text-[#DFC58C]">
                {t('لوحة تحكم الإدارة', 'Admin Dashboard')}
              </button>
            </li>
          </ul>
          <div className="pt-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#C5A15B]">
              {t('تابعونا عبر حساباتنا الرسمية', 'Follow Our Official Accounts')}
            </p>
            <SocialLinks ringOffsetClass="focus-visible:ring-offset-[#10100F]" />
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()} {businessName}. {t('جميع الحقوق محفوظة.', 'All rights reserved.')}
          </p>
          <p>{t('عمّان، الأردن — العملة: دينار أردني (JOD)', 'Amman, Jordan · Currency: JOD')}</p>
        </div>
      </div>
    </footer>
  );
};
