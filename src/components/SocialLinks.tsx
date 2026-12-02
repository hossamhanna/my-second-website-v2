import React from 'react';
import { useStore } from '../context/StoreContext.tsx';

function isSafeExternalUrl(url?: string): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const OfficialFacebookLogo: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6 sm:w-7 sm:h-7',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.05.28-1.73 1.76-1.73Z" />
  </svg>
);

export const OfficialInstagramLogo: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6 sm:w-7 sm:h-7',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
    <circle cx="12" cy="12" r="4.25" />
    <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

interface SocialLinksProps {
  className?: string;
  align?: 'start' | 'center';
  ringOffsetClass?: string;
  showLabels?: boolean;
  labelTone?: 'light' | 'dark';
}

export const SocialLinks: React.FC<SocialLinksProps> = ({
  className = '',
  align = 'start',
  ringOffsetClass = 'focus-visible:ring-offset-[#F7F3EA]',
  showLabels = false,
  labelTone = 'dark',
}) => {
  const { settings, t } = useStore();

  const facebookActive =
    settings?.facebook_enabled !== false && isSafeExternalUrl(settings?.facebook_url);
  const instagramActive =
    settings?.instagram_enabled !== false && isSafeExternalUrl(settings?.instagram_url);

  if (!facebookActive && !instagramActive) {
    return null;
  }

  const labelTextClass =
    labelTone === 'light'
      ? 'text-xs font-medium text-white/85 group-hover:text-[#DFC58C] transition-colors'
      : 'text-xs font-medium text-[#51392A] group-hover:text-[#10100F] transition-colors';

  return (
    <div
      className={`flex flex-wrap items-center gap-4 ${
        align === 'center' ? 'justify-center' : 'justify-start'
      } ${className}`}
    >
      {facebookActive && settings?.facebook_url && (
        <a
          href={settings.facebook_url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('زيارة صفحة الحلواني على فيسبوك (يفتح في تبويب جديد)', 'Visit Al Halawani on Facebook (opens in new tab)')}
          title={t('فيسبوك — الحلواني للزيوت العطرية', 'Facebook — Al Halawani')}
          className="group inline-flex items-center gap-3 focus:outline-none"
        >
          <span
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-[50%] bg-[#1877F2] text-white inline-flex items-center justify-center shrink-0 ring-1 ring-[#C5A15B]/30 shadow-sm transition-[transform,box-shadow] duration-200 ease-out group-hover:scale-[1.08] group-hover:shadow-[0_10px_24px_rgba(24,119,242,0.38)] group-focus-visible:ring-2 group-focus-visible:ring-[#C5A15B] group-focus-visible:ring-offset-2 ${ringOffsetClass}`}
          >
            <OfficialFacebookLogo />
          </span>
          {showLabels && (
            <span className={labelTextClass}>
              {t('فيسبوك', 'Facebook')}
            </span>
          )}
        </a>
      )}

      {instagramActive && settings?.instagram_url && (
        <a
          href={settings.instagram_url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('زيارة حساب الحلواني على إنستغرام (يفتح في تبويب جديد)', 'Visit Al Halawani on Instagram (opens in new tab)')}
          title={t('إنستغرام — الحلواني للزيوت العطرية', 'Instagram — Al Halawani')}
          className="group inline-flex items-center gap-3 focus:outline-none"
        >
          <span
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-[50%] bg-[linear-gradient(45deg,#F58529_0%,#DD2A7B_50%,#8134AF_80%,#515BD4_100%)] text-white inline-flex items-center justify-center shrink-0 ring-1 ring-[#C5A15B]/30 shadow-sm transition-[transform,box-shadow] duration-200 ease-out group-hover:scale-[1.08] group-hover:shadow-[0_10px_24px_rgba(221,42,123,0.38)] group-focus-visible:ring-2 group-focus-visible:ring-[#C5A15B] group-focus-visible:ring-offset-2 ${ringOffsetClass}`}
          >
            <OfficialInstagramLogo />
          </span>
          {showLabels && (
            <span className={labelTextClass}>
              {t('إنستغرام', 'Instagram')}
            </span>
          )}
        </a>
      )}
    </div>
  );
};
