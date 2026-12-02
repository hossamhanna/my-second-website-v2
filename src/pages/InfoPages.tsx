import React from 'react';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { buildWhatsAppUrl } from '../components/WhatsAppFloatingButton.tsx';
import { SocialLinks } from '../components/SocialLinks.tsx';

export const AboutPage: React.FC = () => {
  const { t, settings, navigate } = useStore();
  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="bg-[#10100F] text-white rounded-2xl p-8 sm:p-12 grid md:grid-cols-12 gap-8 items-center border border-[#C5A15B]/30">
          <div className="md:col-span-7 space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#DFC58C]">
              {t(
                settings?.about_title_ar || 'الحلواني للزيوت العطرية — عمّان، وسط البلد',
                settings?.about_title_en || 'Al Halawani Essential Oils — Downtown Amman'
              )}
            </h1>
            <p className="text-base text-white/80 leading-relaxed">
              {t(settings?.about_body_ar || '', settings?.about_body_en || '')}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-2.5 rounded-lg bg-[#C5A15B] text-[#10100F] text-sm font-bold"
              >
                {t('تصفح المتجر', 'Browse Shop')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/custom-perfume')}
                className="px-6 py-2.5 rounded-lg border border-white/30 text-white text-sm font-semibold"
              >
                {t('تركيب العطور الخاصة', 'Custom Mixing')}
              </button>
            </div>
          </div>
          <div className="md:col-span-5">
            <img
              src={
                settings?.about_image_url ||
                '/src/assets/images/about_atelier_mixing_1796170616991.jpg'
              }
              alt={t('الحلواني للزيوت العطرية', 'Al Halawani Essential Oils')}
              className="w-full aspect-[4/3] object-cover rounded-xl"
            />
          </div>
        </div>
      </div>
    </main>
  );
};

export const ContactPage: React.FC = () => {
  const { t, settings } = useStore();
  const phone = settings?.phone || '+962781401901';
  const whatsapp = settings?.whatsapp_number || phone;

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-[#10100F]">
            {t('تواصل معنا', 'Contact Us')}
          </h1>
          <p className="text-sm text-[#51392A]">
            {t(
              'يسعدنا استقبال استفساراتكم وطلباتكم مباشرة في متجرنا بوسط البلد أو عبر الهاتف والواتساب.',
              'Visit our Downtown Amman store or contact us directly by phone or WhatsApp.'
            )}
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#10100F]/10 p-7 space-y-6">
            <div className="space-y-4 text-sm text-[#51392A]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C5A15B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#10100F]">{t('العنوان', 'Address')}</p>
                  <p>{t(settings?.address_ar || '', settings?.address_en || '')}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#C5A15B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#10100F]">{t('رقم الهاتف', 'Phone')}</p>
                  <a href={`tel:${phone}`} dir="ltr" className="tabular-nums hover:text-[#C5A15B]">
                    {phone}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#C5A15B] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#10100F]">{t('ساعات العمل', 'Working Hours')}</p>
                  <p>{t(settings?.working_hours_ar || '', settings?.working_hours_en || '')}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={buildWhatsAppUrl(
                  whatsapp,
                  t(
                    'مرحباً الحلواني للزيوت العطرية، لدي استفسار.',
                    'Hello Al Halawani Essential Oils, I have an inquiry.'
                  )
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#183B32] text-white text-sm font-semibold hover:bg-[#10100F] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t('واتساب مباشر', 'WhatsApp Chat')}</span>
              </a>
              <a
                href={settings?.google_maps_url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-lg border border-[#10100F]/20 text-sm font-semibold hover:bg-[#F7F3EA] transition-colors"
              >
                {t('الاتجاهات عبر خرائط جوجل', 'Directions on Google Maps')}
              </a>
            </div>

            {(settings?.facebook_enabled !== false && settings?.facebook_url) ||
            (settings?.instagram_enabled !== false && settings?.instagram_url) ? (
              <div className="pt-5 border-t border-[#10100F]/10 space-y-3">
                <p className="text-xs font-bold text-[#10100F]">
                  {t('الحسابات الرسمية على مواقع التواصل', 'Official Social Media')}
                </p>
                <SocialLinks showLabels ringOffsetClass="focus-visible:ring-offset-white" />
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-7 min-h-[340px] rounded-2xl overflow-hidden border border-[#10100F]/10 bg-white">
            <iframe
              title="Al Halawani Location"
              src={settings?.google_maps_embed_url}
              className="w-full h-full min-h-[340px] border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </main>
  );
};

export const FaqPage: React.FC = () => {
  const { t } = useStore();
  const faqs = [
    {
      q: t('كيف يمكنني تتبع طلبي بعد الشراء؟', 'How can I track my order after checkout?'),
      a: t(
        'يمكنك الدخول إلى صفحة "تتبع الطلب" وإدخال رقم الطلب ورقم الهاتف المستخدم عند الشراء لعرض الحالة المحدثة مباشرة.',
        'Visit the Track Order page and enter your order number along with the phone number used at checkout.'
      ),
    },
    {
      q: t('هل تتوفر خدمة تركيب عطور خاصة؟', 'Do you offer custom perfume mixing?'),
      a: t(
        'نعم، يمكنك تعبئة نموذج "تركيب العطور الخاصة" وتحديد نوع العطر والحجم والوصف وسنتواصل معك مباشرة.',
        'Yes, submit the Custom Perfume Mixing form with your preferred fragrance profile and bottle size.'
      ),
    },
    {
      q: t('ما هي طرق الدفع المتاحة؟', 'What payment methods are supported?'),
      a: t(
        'يتوفر الدفع عند الاستلام في جميع محافظات المملكة الأردنية الهاشمية، بالإضافة إلى التحويل البنكي / CliQ عند تفعيله.',
        'Cash on Delivery is available across Jordan, alongside Bank Transfer / CliQ when enabled.'
      ),
    },
    {
      q: t('كم يستغرق التوصيل داخل عمّان والمحافظات؟', 'How long does delivery take?'),
      a: t(
        'عادةً خلال 24-48 ساعة داخل عمّان و2-4 أيام عمل للمحافظات حسب جدول التوصيل.',
        'Typically 24-48 hours within Amman and 2-4 business days across governorates.'
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl font-bold text-[#10100F]">
          {t('الأسئلة الشائعة', 'Frequently Asked Questions')}
        </h1>
        <div className="space-y-4">
          {faqs.map((item, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-[#10100F]/10 p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-[#10100F]">{item.q}</h2>
              <p className="text-sm text-[#51392A] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
};

export const PolicyPage: React.FC<{ type: 'privacy' | 'terms' | 'shipping' }> = ({ type }) => {
  const { t, settings } = useStore();

  const title =
    type === 'privacy'
      ? t('سياسة الخصوصية', 'Privacy Policy')
      : type === 'terms'
        ? t('الشروط والأحكام', 'Terms and Conditions')
        : t('سياسة الشحن والاسترجاع', 'Shipping and Returns Policy');

  const sections =
    type === 'privacy'
      ? [
          {
            h: t('البيانات التي نجمعها', 'Information We Collect'),
            p: t(
              'نستخدم بيانات التواصل والعنوان فقط لتجهيز وتوصيل طلباتكم وتحديث حالتها عبر خدمة تتبع الطلبات.',
              'We collect contact and delivery details strictly to fulfill your orders and provide order tracking.'
            ),
          },
          {
            h: t('حماية معلومات العملاء', 'Customer Data Protection'),
            p: t(
              'لا يتم مشاركة أرقام الهواتف أو العناوين مع أي جهة خارج نطاق التوصيل، كما يتطلب تتبع الطلب التحقق من تطابق رقم الهاتف.',
              'Customer phone numbers and addresses are never shared outside fulfillment, and order tracking requires phone verification.'
            ),
          },
        ]
      : type === 'terms'
        ? [
            {
              h: t('الأسعار وتوفر المنتجات', 'Pricing & Availability'),
              p: t(
                'جميع الأسعار المعروضة بالدينار الأردني (JOD) وتخضع للتحقق الفوري من المخزون عند تأكيد الطلب.',
                'All listed prices are in Jordanian Dinar (JOD) and verified against live stock at checkout.'
              ),
            },
            {
              h: t('إلغاء وتعديل الطلبات', 'Order Cancellations'),
              p: t(
                'يمكن التواصل معنا عبر الهاتف أو الواتساب لتعديل أو إلغاء الطلب قبل خروجه للشحن.',
                'You may contact us via phone or WhatsApp to modify or cancel an order prior to dispatch.'
              ),
            },
          ]
        : [
            {
              h: t('رسوم ومناطق التوصيل', 'Delivery Fees & Coverage'),
              p: t(
                `التوصيل داخل عمّان ${settings?.delivery_fee_amman?.toFixed(2) || '2.00'} د.أ وللمحافظات ${settings?.delivery_fee_governorates?.toFixed(2) || '4.00'} د.أ (وتوصيل مجاني للطلبات فوق ${settings?.free_delivery_threshold?.toFixed(2) || '50.00'} د.أ).`,
                `Amman delivery is ${settings?.delivery_fee_amman?.toFixed(2) || '2.00'} JOD and governorates ${settings?.delivery_fee_governorates?.toFixed(2) || '4.00'} JOD (free over ${settings?.free_delivery_threshold?.toFixed(2) || '50.00'} JOD).`
              ),
            },
            {
              h: t('الاسترجاع والاستبدال', 'Returns & Exchanges'),
              p: t(
                'حرصاً على جودة الزيوت العطرية والعطور، يُقبل الاستبدال أو الاسترجاع في حال وجود خطأ في الطلب أو تلف العبوة بحالتها الأصلية غير المفتوحة.',
                'To preserve fragrance integrity, returns or exchanges apply to damaged or incorrect items in original unopened condition.'
              ),
            },
          ];

  return (
    <main className="min-h-screen bg-[#F7F3EA] py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <h1 className="font-display text-3xl font-bold text-[#10100F]">{title}</h1>
        <div className="bg-white rounded-2xl border border-[#10100F]/10 p-6 sm:p-8 space-y-6">
          {sections.map((s, idx) => (
            <div key={idx} className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#10100F]">{s.h}</h2>
              <p className="text-sm text-[#51392A] leading-relaxed">{s.p}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
};
