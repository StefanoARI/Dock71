import React from 'react';

export const SOCIAL_URLS = {
  instagram: 'https://www.instagram.com/dock71birreria/',
  facebook: 'https://www.facebook.com/profile.php?id=61595455016442',
  tiktok: 'https://www.tiktok.com/@dock71birreria',
  googleReviews:
    'https://www.google.com/search?sca_esv=41ca7d4a7665077c&sxsrf=AKL5yDiWnb0huNYcO0oHkIH2fqtY9jwnVA:1797413586821&q=dock+71&si=AE1YtOqiKPb2pdLXAi8quZ9vbH4aVq_aX8-3H9iFBLpRNK95c4COHVwlgES5eIEMD3jRdWdni1GP6TDqV8hf-xv3gSy_6tacMAI6F6i9FSyxpU5E31Ov3bA%3D&uds=AE2AFgZkyk2yfRM5UFQtxhIFagPepc_EW_-VC5vIPHx9YPVuH1Te3Do1fJ_LVJ8F6f6Fndf-bl0QEf01SBxVQyuLEMr0wsk24Ktj6xNYk-WkXAwz7rUIAT8&sa=X&ved=2ahUKEwiPh-2yz9eYAxXCo_0HHaRkJkMQ3PALegQIGRAF&biw=1534&bih=903&dpr=1',
} as const;

interface SocialLinksProps {
  showGoogleReviews?: boolean;
  showLabels?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Reusable social icon links for Dock 71 (@dock71birreria) on Instagram, Facebook, TikTok, and Google Reviews.
 */
export const SocialLinks: React.FC<SocialLinksProps> = ({
  showGoogleReviews = false,
  showLabels = false,
  size = 'md',
  className = '',
}) => {
  const boxSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  const baseClass = showLabels
    ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E8E2D4] hover:border-dock-burgundy text-[#1D1C13] hover:text-dock-burgundy font-epilogue font-bold text-xs transition-colors shadow-sm'
    : `${boxSize} rounded-lg bg-white border border-[#E8E2D4] hover:border-dock-burgundy text-[#1D1C13] hover:text-dock-burgundy flex items-center justify-center transition-colors shadow-sm`;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <a
        href={SOCIAL_URLS.instagram}
        target="_blank"
        rel="noopener noreferrer"
        title="Instagram @dock71birreria"
        aria-label="Instagram @dock71birreria"
        className={baseClass}
      >
        <svg className={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
        {showLabels && <span>Instagram</span>}
      </a>

      <a
        href={SOCIAL_URLS.facebook}
        target="_blank"
        rel="noopener noreferrer"
        title="Facebook Dock 71 Birreria"
        aria-label="Facebook Dock 71 Birreria"
        className={baseClass}
      >
        <svg className={iconSize} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
        {showLabels && <span>Facebook</span>}
      </a>

      <a
        href={SOCIAL_URLS.tiktok}
        target="_blank"
        rel="noopener noreferrer"
        title="TikTok @dock71birreria"
        aria-label="TikTok @dock71birreria"
        className={baseClass}
      >
        <svg className={iconSize} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.7a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.13z" />
        </svg>
        {showLabels && <span>TikTok</span>}
      </a>

      {showGoogleReviews && (
        <a
          href={SOCIAL_URLS.googleReviews}
          target="_blank"
          rel="noopener noreferrer"
          title="Recensioni Google Dock 71"
          aria-label="Recensioni Google Dock 71"
          className={baseClass}
        >
          <span className="material-symbols-outlined notranslate text-[18px]">reviews</span>
          {showLabels && <span>Recensioni Google</span>}
        </a>
      )}
    </div>
  );
};
