import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const WhatsAppFloatingButton: React.FC = () => {
  const { settings, t, currentPath } = useStore();
  const [open, setOpen] = useState(false);

  if (currentPath.startsWith('/admin')) return null;

  const phone = settings?.whatsapp_number || settings?.phone || '+962781401901';

  const options = [
    {
      label: t('استفسار عام عن المنتجات', 'General Product Inquiry'),
      msg: t(
        'مرحباً الحلواني للزيوت العطرية، لدي استفسار عن منتجاتكم.',
        'Hello Al Halawani Essential Oils, I have an inquiry about your products.'
      ),
    },
    {
      label: t('طلب تركيب عطر خاص', 'Custom Perfume Mixing Inquiry'),
      msg: t(
        'مرحباً، أرغب بالاستفسار عن خدمة تركيب العطور الخاصة.',
        'Hello, I would like to inquire about custom perfume mixing.'
      ),
    },
    {
      label: t('متابعة أو دعم طلب حالي', 'Order Support'),
      msg: t(
        'مرحباً، أود الاستفسار عن حالة طلبي من متجر الحلواني للزيوت العطرية.',
        'Hello, I need support regarding my order at Al Halawani Essential Oils.'
      ),
    },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-40 no-print">
      {open && (
        <div className="mb-3 w-64 bg-[#10100F] text-white rounded-xl border border-[#C5A15B]/40 shadow-2xl p-3 space-y-2">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-xs font-semibold text-[#DFC58C]">
              {t('تواصل مباشر عبر واتساب', 'Direct WhatsApp Support')}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('إغلاق', 'Close')}
              className="text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {options.map((opt) => (
            <a
              key={opt.label}
              href={buildWhatsAppUrl(phone, opt.msg)}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-3 py-2 rounded-lg text-xs bg-white/5 hover:bg-[#183B32] text-white transition-colors"
            >
              {opt.label}
            </a>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('تواصل عبر واتساب', 'Contact via WhatsApp')}
        className="w-12 h-12 rounded-full bg-[#183B32] text-white border border-[#C5A15B]/50 shadow-xl flex items-center justify-center hover:bg-[#C5A15B] hover:text-[#10100F] transition-colors"
      >
        <MessageCircle className="w-5 h-5" />
      </button>
    </div>
  );
};
