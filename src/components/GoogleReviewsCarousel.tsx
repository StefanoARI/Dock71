import React, { useEffect, useState } from 'react';
import { SOCIAL_URLS } from './SocialLinks';

interface GoogleReviewItem {
  id: string;
  author: string;
  badge: string;
  timeAgo: string;
  priceRange?: string;
  text: string;
  scores: string;
  highlights: string[];
  profileUrl: string;
}

const VERIFIED_GOOGLE_REVIEWS: GoogleReviewItem[] = [
  {
    id: 'rev-federico-pozzoli',
    author: 'Federico Pozzoli',
    badge: 'Local Guide · 19 recensioni',
    timeAgo: '1 giorno fa',
    priceRange: '€10–20',
    text: 'Locale che offre piatti di ottima qualità e con personale preparato, solare e disponibile.',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 5/5',
    highlights: ['Weekend', 'Adatto a tutti i gruppi'],
    profileUrl: 'https://www.google.com/maps/contrib/110027086129008589879/reviews?hl=it-IT',
  },
  {
    id: 'rev-arianna-pepe',
    author: 'Arianna Pepe',
    badge: '5 recensioni',
    timeAgo: '2 settimane fa',
    priceRange: '€20–30',
    text: 'Ottimo per una cena di gruppo. Antipasti, panini e pizza gustosi. Personale molto disponibile e cordiale. Ci ritorneremo sicuramente!',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 4/5',
    highlights: ['Cena di gruppo (9+ persone)', 'Weekend'],
    profileUrl: 'https://www.google.com/maps/contrib/111492057610536426329/reviews?hl=it-IT',
  },
  {
    id: 'rev-annarita-sasso',
    author: 'Annarita Sasso',
    badge: '7 recensioni',
    timeAgo: '2 settimane fa',
    text: 'Le polpette di pulled pork sono buonissime! E le migliori onion rings che abbia mangiato in Brianza. Staff molto cordiale.',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 5/5',
    highlights: ['Pulled Pork', 'Staff Cordiale'],
    profileUrl: 'https://www.google.com/maps/contrib/112568063956488095560/reviews?hl=it-IT',
  },
  {
    id: 'rev-officina-biondo',
    author: 'Officina Biondo',
    badge: '1 recensione',
    timeAgo: '2 settimane fa',
    priceRange: '€20–30',
    text: 'Location veramente particolare, cibo molto buono e personale veramente preparato e pronto ad ogni evenienza, soprattutto il manager Matteo super disponibile.',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 5/5',
    highlights: ['Weekend', 'Adatto a tutti i gruppi'],
    profileUrl: 'https://www.google.com/maps/contrib/103866876426521371917/reviews?hl=it-IT',
  },
  {
    id: 'rev-andrea-cozza',
    author: 'Andrea Cozza',
    badge: 'Local Guide · 33 recensioni',
    timeAgo: '3 settimane fa',
    priceRange: '€20–30',
    text: 'Birreria di nuova apertura con ottimo cibo e buona scelta di birre. Incrocio le dita per un futuro spazio per musica live che manca da anni a Cantù! Continuate così ragazzi 😎',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 5/5',
    highlights: ['Nessuna attesa', 'Ampio parcheggio gratuito'],
    profileUrl: 'https://www.google.com/maps/contrib/113279136967323758261/reviews?hl=it-IT',
  },
  {
    id: 'rev-gaia-peruzzetto',
    author: 'Gaia Peruzzetto',
    badge: '16 recensioni · 32 foto',
    timeAgo: '3 settimane fa',
    priceRange: '€20–30',
    text: 'Nuova apertura a Cantù, selezione ampia di birre artigianali, pizze e panini. Davvero un’ottima scoperta!!',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 5/5',
    highlights: ['Nessuna attesa', 'Ampio parcheggio'],
    profileUrl: 'https://www.google.com/maps/contrib/109560114690156395306/reviews?hl=it-IT',
  },
  {
    id: 'rev-giorgio-francolini',
    author: 'Giorgio Francolini',
    badge: '12 recensioni',
    timeAgo: '3 settimane fa',
    priceRange: '€20–30',
    text: 'Ragazzi super gentili e preparati, hamburger e pizza molto buoni! Ci torneremo sicuramente.',
    scores: 'Cibo 5/5 • Servizio 5/5 • Atmosfera 5/5',
    highlights: ['Ambiente piacevole', 'Nessuna attesa'],
    profileUrl: 'https://www.google.com/maps/contrib/104033001741131562715/reviews?hl=it-IT',
  },
];

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const GoogleReviewsCarousel: React.FC = () => {
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 768) return 2;
    return 1;
  });
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    const updateCount = () => {
      if (window.innerWidth >= 1024) setVisibleCount(3);
      else if (window.innerWidth >= 768) setVisibleCount(2);
      else setVisibleCount(1);
    };
    updateCount();
    window.addEventListener('resize', updateCount);
    return () => window.removeEventListener('resize', updateCount);
  }, []);

  const maxIndex = Math.max(0, VERIFIED_GOOGLE_REVIEWS.length - visibleCount);

  useEffect(() => {
    if (activeIndex > maxIndex) {
      setActiveIndex(maxIndex);
    }
  }, [activeIndex, maxIndex]);

  useEffect(() => {
    if (isPaused || maxIndex === 0) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused, maxIndex]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  return (
    <section
      id="recensioni"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="w-full py-20 bg-[#FFF9EB] relative border-b-4 border-[#E8E2D4] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="burst-badge px-3 py-1 bg-dock-mustard text-dock-carbon font-marker text-xs font-black uppercase">
                ★ PAROLA DEL MOLO ★
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E8E2D4] font-mono-tech text-[11px] font-bold text-[#1D1C13] shadow-xs">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                RECENSIONI GOOGLE 5 STELLE
              </span>
            </div>

            <h2 className="font-chunky text-3xl sm:text-4xl lg:text-5xl text-[#1D1C13] tracking-tight uppercase leading-tight">
              Cosa Dicono di{' '}
              <span className="text-dock-burgundy font-marker underline decoration-dock-mustard decoration-4">
                Dock 71 Cantù
              </span>
            </h2>
          </div>

          {/* Controls + Google CTA */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Recensione precedente"
                className="w-11 h-11 rounded-xl bg-white hover:bg-dock-burgundy text-[#1D1C13] hover:text-white border-2 border-dock-carbon shadow-[3px_3px_0px_#191B1A] flex items-center justify-center transition-colors cursor-pointer active:translate-y-0.5"
              >
                <span className="material-symbols-outlined notranslate text-[22px]">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Recensione successiva"
                className="w-11 h-11 rounded-xl bg-white hover:bg-dock-burgundy text-[#1D1C13] hover:text-white border-2 border-dock-carbon shadow-[3px_3px_0px_#191B1A] flex items-center justify-center transition-colors cursor-pointer active:translate-y-0.5"
              >
                <span className="material-symbols-outlined notranslate text-[22px]">chevron_right</span>
              </button>
            </div>

            <a
              href={SOCIAL_URLS.googleReviews}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dock-green hover:bg-dock-green-light text-white font-chunky text-xs uppercase tracking-wider border-2 border-dock-carbon shadow-[3px_3px_0px_#191B1A] transition-all"
            >
              Tutte le Recensioni Google
              <span className="material-symbols-outlined notranslate text-[16px]">open_in_new</span>
            </a>
          </div>
        </div>

        {/* Carousel Track */}
        <div className="overflow-hidden py-2 -mx-2 px-2">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{
              transform: `translateX(-${(activeIndex * 100) / VERIFIED_GOOGLE_REVIEWS.length}%)`,
              width: `${(VERIFIED_GOOGLE_REVIEWS.length / visibleCount) * 100}%`,
            }}
          >
            {VERIFIED_GOOGLE_REVIEWS.map((review) => (
              <div
                key={review.id}
                className="px-2.5 flex-shrink-0"
                style={{ width: `${100 / VERIFIED_GOOGLE_REVIEWS.length}%` }}
              >
                <article className="h-full bg-white rounded-2xl border-3 border-dock-carbon shadow-[6px_6px_0px_#191B1A] p-6 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1">
                  <div>
                    {/* Top Author + Stars Row */}
                    <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-[#E8E2D4]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-dock-burgundy text-dock-cream font-chunky text-sm flex items-center justify-center shrink-0 border-2 border-dock-mustard shadow-xs">
                          {getInitials(review.author)}
                        </div>
                        <div className="min-w-0">
                          <a
                            href={review.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-chunky text-sm text-[#1D1C13] hover:text-dock-burgundy uppercase truncate block transition-colors"
                          >
                            {review.author}
                          </a>
                          <span className="font-work text-[11px] text-[#7A7265] block truncate">
                            {review.badge} • {review.timeAgo}
                          </span>
                        </div>
                      </div>

                      <span
                        title="Recensione verificata Google Maps"
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF5EA] border border-[#E8E2D4] font-mono-tech text-[10px] font-bold text-[#336859]"
                      >
                        <span className="material-symbols-outlined notranslate text-[13px]">verified</span>
                        Google
                      </span>
                    </div>

                    {/* 5 Stars */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-0.5 text-amber-500" aria-label="Valutazione 5 stelle su 5">
                        {[0, 1, 2, 3, 4].map((starIdx) => (
                          <span
                            key={starIdx}
                            className="material-symbols-outlined notranslate text-[18px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                      {review.priceRange && (
                        <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded bg-[#F3EDDF] text-[#554245] font-bold">
                          {review.priceRange}
                        </span>
                      )}
                    </div>

                    {/* Review Quote */}
                    <p className="font-work text-sm text-[#3E372F] leading-relaxed mb-4">
                      “{review.text}”
                    </p>
                  </div>

                  {/* Bottom Details */}
                  <div className="pt-3 border-t border-dock-carbon/15 space-y-2">
                    <div className="font-mono-tech text-[11px] text-[#554245] font-semibold">
                      {review.scores}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {review.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-[#FAF5EA] border border-[#E8E2D4] font-marker text-[10px] text-dock-burgundy"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>

        {/* Dot Indicators */}
        <div className="flex items-center justify-center gap-2 mt-6">
          {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Vai al gruppo recensioni ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer border border-dock-carbon ${
                idx === activeIndex
                  ? 'w-8 bg-dock-burgundy'
                  : 'w-2.5 bg-white hover:bg-dock-mustard'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
