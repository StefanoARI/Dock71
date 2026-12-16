import React, { useEffect, useRef, useState } from 'react';

interface MenuPageProps {
  onOpenBooking: () => void;
  initialCategory?: string;
}

const CANVA_MENU_VIEW_URL =
  'https://www.canva.com/design/DAHd4bBR75o/bpSyOVJbq3XWX9jA88VRRw/view';
const CANVA_MENU_EMBED_URL =
  'https://www.canva.com/design/DAHd4bBR75o/bpSyOVJbq3XWX9jA88VRRw/view?embed';

export const MenuPage: React.FC<MenuPageProps> = ({ onOpenBooking }) => {
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFullscreen = () => {
    const el = viewerRef.current;
    if (el && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        window.open(CANVA_MENU_VIEW_URL, '_blank', 'noopener,noreferrer');
      });
      return;
    }
    window.open(CANVA_MENU_VIEW_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="w-full bg-[#FAF7F2] font-work text-[#1D1C13]">
      {/* Top Anchor Banner & Dockyard Heritage Lead-in */}
      <section className="relative w-full overflow-hidden bg-gradient-to-b from-[#F2ECE1] to-[#FAF7F2] border-b border-[#E8E1D5] py-10 sm:py-12 lg:py-14">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-dock-burgundy/5 blur-3xl pointer-events-none"></div>
        <div className="absolute -left-20 bottom-0 w-80 h-80 rounded-full bg-[#E0A93B]/10 blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
          {/* Breadcrumb & Badge */}
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2D8C9] text-dock-burgundy font-mono-tech text-xs uppercase tracking-widest shadow-sm font-bold">
              <span className="material-symbols-outlined notranslate text-dock-burgundy text-[16px]">
                menu_book
              </span>
              Menù Ufficiale Dock 71
            </span>
            <span className="text-[#A89D91] text-xs">•</span>
            <span className="font-mono-tech text-xs uppercase tracking-widest text-[#706764] font-semibold">
              Cantù (CO) • Via Milano 71
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 flex flex-col gap-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl text-[#1D1C13] leading-[1.15] font-chunky uppercase tracking-tight">
                Il Menù Del Molo:{' '}
                <span className="text-dock-burgundy italic">Cucina, Pizze</span> &amp; Birre
              </h1>
              <p className="font-work text-sm sm:text-base lg:text-lg text-[#554245] max-w-2xl leading-relaxed">
                Sfoglia il nostro menù interattivo completo direttamente da smartphone, tablet o PC. Tutte le proposte di cucina, pizze, panini del Docklands, griglia, tartare e birre alla spina e artigianali sempre aggiornate.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <button
                onClick={handleFullscreen}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#F3EDDF] text-[#1D1C13] border-2 border-[#E2D8C9] hover:border-dock-burgundy font-chunky text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined notranslate text-[18px] text-dock-burgundy">
                  fullscreen
                </span>
                Schermo Intero
              </button>
              <a
                href={CANVA_MENU_VIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-dock-burgundy hover:bg-dock-burgundy-dark text-white font-chunky text-xs uppercase tracking-wider shadow-md transition-all"
              >
                <span className="material-symbols-outlined notranslate text-[18px] text-dock-mustard">
                  open_in_new
                </span>
                Apri su Canva
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Responsive Canva Menu Embed */}
      <section className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-[#E5DDD0] shadow-[0_12px_36px_rgba(44,37,35,0.08)] p-2 sm:p-4 lg:p-6">
          {/* Viewer Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3 mb-3 border-b border-[#EFE8DC]">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-dock-burgundy"></span>
              <span className="font-marker text-xs uppercase tracking-wider text-[#1D1C13] font-bold">
                Menù Digitale Interattivo Dock 71
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#706764] font-work">
              <span className="hidden sm:inline">Scorri o usa le frecce del visualizzatore per sfogliare le pagine</span>
              <a
                href={CANVA_MENU_VIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-dock-burgundy font-bold hover:underline"
              >
                Vista diretta
                <span className="material-symbols-outlined notranslate text-[15px]">arrow_outward</span>
              </a>
            </div>
          </div>

          {/* Responsive Canva Iframe Container (A4 ratio 1 : 1.414286) */}
          <div
            ref={viewerRef}
            className="relative w-full mx-auto max-w-4xl bg-[#F5EFE6] rounded-xl overflow-hidden shadow-inner"
            style={{
              paddingTop: '141.4286%',
              boxShadow: '0 2px 8px 0 rgba(63,69,81,0.16)',
              willChange: 'transform',
            }}
          >
            {!isLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#554245] p-6 text-center pointer-events-none">
                <span className="material-symbols-outlined notranslate text-4xl text-dock-burgundy animate-pulse">
                  menu_book
                </span>
                <span className="font-chunky text-sm uppercase tracking-wider text-[#1D1C13]">
                  Caricamento Menù Interattivo Dock 71...
                </span>
              </div>
            )}
            <iframe
              loading="lazy"
              title="Menù Ufficiale Dock 71 Cantù"
              onLoad={() => setIsLoaded(true)}
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                top: 0,
                left: 0,
                border: 'none',
                padding: 0,
                margin: 0,
              }}
              src={CANVA_MENU_EMBED_URL}
              allowFullScreen
              allow="fullscreen"
            />
          </div>
        </div>

        {/* Bottom Allergens & Booking CTA Banner */}
        <div className="w-full rounded-3xl bg-white border border-[#E5DDD0] p-6 sm:p-8 lg:p-10 shadow-sm relative overflow-hidden">
          <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-dock-burgundy/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8 relative z-10">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-12 h-12 rounded-2xl bg-[#F6F1E7] border border-[#E5DDD0] flex items-center justify-center shrink-0 text-dock-burgundy">
                <span className="material-symbols-outlined notranslate text-[26px]">medical_services</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-chunky text-lg text-[#1D1C13]">
                  Intolleranze alimentari, Celiachia &amp; Allergeni
                </h2>
                <p className="font-work text-xs sm:text-sm text-[#554245] leading-relaxed">
                  Il nostro staff è formato per gestire ogni tua esigenza nutrizionale. Sono disponibili opzioni senza glutine (birre certificate Gluten Free come Golosa Menaresta e Vetra Pale, oltre a piatti dedicati) e proposte vegetariane. Richiedi la tabella dettagliata degli allergeni in sala.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto shrink-0">
              <a
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#FAF7F2] border border-[#E2D8C9] hover:bg-[#F0EBE1] text-[#1D1C13] font-chunky text-xs uppercase tracking-wider transition-all shadow-sm"
                href="tel:0314487120"
              >
                <span className="material-symbols-outlined notranslate text-dock-burgundy text-[20px]">call</span>
                031 4487120
              </a>
              <button
                onClick={onOpenBooking}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-dock-burgundy hover:bg-dock-burgundy-dark text-white font-chunky text-xs uppercase tracking-widest shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <span>Prenota per Stasera</span>
                <span className="material-symbols-outlined notranslate text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
