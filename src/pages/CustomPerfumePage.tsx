import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { buildWhatsAppUrl } from '../components/WhatsAppFloatingButton.tsx';

export const CustomPerfumePage: React.FC = () => {
  const { t, settings, showToast } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [fragranceType, setFragranceType] = useState('شرقي وعود');
  const [bottleSize, setBottleSize] = useState('50 ml');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const whatsapp = settings?.whatsapp_number || settings?.phone || '+962781401901';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          fragrance_type: fragranceType,
          bottle_size: bottleSize,
          description,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error');
      setSubmitted(true);
      showToast(t('تم إرسال طلب تركيب العطر بنجاح', 'Custom perfume request submitted'), 'success');
    } catch (err: any) {
      showToast(err?.message || t('تعذر إرسال الطلب', 'Failed to submit request'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="bg-[#10100F] text-white rounded-2xl p-8 border border-[#C5A15B]/30 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5A15B]">
            <Sparkles className="w-4 h-4" />
            <span>{t('خدمة تركيب العطور الخاصة', 'Custom Perfume Mixing Atelier')}</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#DFC58C]">
            {t('صمم عطرك الخاص مع الحلواني', 'Create Your Bespoke Fragrance')}
          </h1>
          <p className="text-sm text-white/80 leading-relaxed max-w-2xl">
            {t(
              'أخبرنا بنوع الروائح التي تفضلها وحجم العبوة المطلوب، وسيقوم فريقنا بمراجعة طلبك والتواصل معك لتنسيق التركيبة المناسبة.',
              'Share your preferred scent profile and desired bottle size. Our team will review your request and follow up directly.'
            )}
          </p>
        </div>

        {submitted ? (
          <div className="bg-white rounded-2xl border border-[#10100F]/10 p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#183B32] mx-auto" />
            <h2 className="font-display text-2xl font-bold text-[#10100F]">
              {t('تم استلام طلب التركيب الخاص بك', 'Your Custom Blend Request is Received')}
            </h2>
            <p className="text-sm text-[#51392A] max-w-md mx-auto">
              {t(
                'تم تسجيل طلبك في لوحة الإدارة وسنتواصل معك على رقم الهاتف المرفق قريباً.',
                'Your request has been logged in our system and our team will contact you shortly.'
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href={buildWhatsAppUrl(
                  whatsapp,
                  t(
                    `مرحباً الحلواني، أرسلت طلب تركيب عطر خاص باسم ${customerName} (${fragranceType} - ${bottleSize}).`,
                    `Hello Al Halawani, I submitted a custom perfume request under ${customerName} (${fragranceType} - ${bottleSize}).`
                  )
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#183B32] text-white text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('متابعة عبر واتساب', 'Follow Up on WhatsApp')}</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setDescription('');
                  setNotes('');
                }}
                className="px-5 py-2.5 rounded-lg border border-[#10100F]/20 text-sm font-semibold"
              >
                {t('إرسال طلب آخر', 'Submit Another Request')}
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-5"
          >
            <div className="grid sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('الاسم الكامل *', 'Customer Name *')}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('رقم الهاتف *', 'Phone Number *')}
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  placeholder="+9627..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('نوع العطر المفضل *', 'Preferred Fragrance Type *')}
                </label>
                <select
                  value={fragranceType}
                  onChange={(e) => setFragranceType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                >
                  <option value="شرقي وعود">{t('شرقي وعود', 'Oriental & Oud')}</option>
                  <option value="مسك وعنبر">{t('مسك وعنبر', 'Musk & Amber')}</option>
                  <option value="زهري وناعم">{t('زهري وناعم', 'Floral & Soft')}</option>
                  <option value="خشبي وتوابل">{t('خشبي وتوابل', 'Woody & Spicy')}</option>
                  <option value="فرنسي منعش">{t('فرنسي منعش', 'Fresh French Inspired')}</option>
                  <option value="خلطة مخصصة">{t('خلطة مخصصة متعددة النوتات', 'Custom Multi-Note Blend')}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#10100F]">
                  {t('حجم العبوة المطلوب *', 'Desired Bottle Size *')}
                </label>
                <select
                  value={bottleSize}
                  onChange={(e) => setBottleSize(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
                >
                  <option value="12 ml (Tola)">12 ml (تولة)</option>
                  <option value="30 ml">30 ml</option>
                  <option value="50 ml">50 ml</option>
                  <option value="100 ml">100 ml</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#10100F]">
                {t('وصف الرائحة المطلوبة', 'Fragrance Description')}
              </label>
              <textarea
                rows={4}
                required
                placeholder={t(
                  'مثال: أرغب بعطر يجمع بين العود الهادئ والفانيليا مع لمسة حمضية منعشة...',
                  'Example: I would like a warm oud and vanilla blend with subtle bergamot...'
                )}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#10100F]">
                {t('ملاحظات إضافية (التركيز أو مناسبة الاستخدام)', 'Additional Notes')}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-[#F7F3EA] border border-[#10100F]/15 text-sm outline-none focus:border-[#C5A15B]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold hover:bg-[#DFC58C] transition-colors disabled:opacity-60"
            >
              {submitting
                ? t('جاري إرسال الطلب...', 'Submitting...')
                : t('إرسال طلب التركيب', 'Submit Custom Perfume Request')}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
