import React, { useEffect, useRef, useState } from 'react';

interface MenuPageProps {
  onOpenBooking: () => void;
  initialCategory?: string;
}

const CANVA_MENU_VIEW_URL =
  'https://www.canva.com/design/DAHd4bBR75o/bpSyOVJbq3XWX9jA88VRRw/view';
const CANVA_MENU_EMBED_URL =
  'https://www.canva.com/design/DAHd4bBR75o/bpSyOVJbq3XWX9jA88VRRw/view?embed';
const BEVERAGE_PDF_URL = '/assets/menu/menu-bevande-2.pdf';

interface DrinkItem {
  name: string;
  price: string;
  meta?: string;
  desc?: string;
}

const DRAFT_BEERS: DrinkItem[] = [
  {
    name: 'BUD',
    meta: 'alc. 5,0% | Media (0,40 l) — € 5,00 | Piccola (0,20 l) — € 3,00',
    price: 'da € 3,00',
    desc: 'Lager chiara con note floreali e fruttate molto leggere, ridotta frizzantezza, corpo leggero e aroma sfumato di luppolo.',
  },
  {
    name: 'IPA GOOSE',
    meta: 'alc. 6,6% | Media (0,40 l) — € 6,00 | Piccola (0,20 l) — € 4,00',
    price: 'da € 4,00',
    desc: 'IPA in stile americano di colore arancione ramato con aromi fruttati di pompelmo e pesca e schiuma cremosa.',
  },
  {
    name: 'HOEGAARDEN',
    meta: 'alc. 6,6% | Media (0,50 l) — € 7,00 | Piccola (0,25 l) — € 4,00',
    price: 'da € 4,00',
    desc: 'Classica Blanche belga a base di frumento non filtrata, dal gusto fragrante e speziato con coriandolo, scorze d’arancia e fondo di miele.',
  },
  {
    name: 'LEFFE ROUGE',
    meta: 'alc. 6,6% | Formato unico (0,33 l)',
    price: '€ 6,00',
    desc: 'Autentica birra rossa d’abbazia dall’aroma intenso di malto con note di caffè tostato, agrumi canditi e finale erbaceo persistente.',
  },
  {
    name: 'MODERN BITTER',
    meta: 'Birra artigianale Rurale – alc. 4,50% | Media (0,40 l) — € 6,50 | Piccola (0,20 l) — € 4,50',
    price: 'da € 4,50',
    desc: 'Ambrata in stile inglese contemporaneo con note di biscotto e caramello bilanciate dal luppolo Crystal, secca e molto beverina.',
  },
  {
    name: 'GOLOSA (GLUTEN FREE)',
    meta: 'Birra artigianale Menaresta – alc. 5,5% | Media (0,40 l) — € 6,00 | Piccola (0,20 l) — € 4,00',
    price: 'da € 4,00',
    desc: 'Ambrata in stile American Red Ale con luppoli americani delicatamente dosati. Note floreali, frutta esotica, frutta rossa e bianca.',
  },
  {
    name: 'GUINNESS',
    meta: 'Stout irlandese | Formato unico (0,50 l)',
    price: '€ 8,50',
    desc: 'Simbolo dell’Irlanda dal colore marrone scuro, schiuma beige compatta e gusto intenso tostato con note di caffè e cacao.',
  },
];

const BOTTLED_BEERS: DrinkItem[] = [
  {
    name: '3 FONTEINEN OUDE GEUZE',
    meta: 'Belgio – 37,5 cl | 6,7% Vol.',
    price: '€ 20,00',
    desc: 'Agrumi e vaniglia. Leggera, secca e beverina. Ideale con frutti di mare, crostacei, fritti e verdure grigliate.',
  },
  {
    name: 'BAYREUTHER HELL',
    meta: 'Baviera – 50 cl | Lager | 4,9% Vol.',
    price: '€ 6,00',
    desc: 'Aroma fresco e floreale con note di miele, limone e cereale. Ottima per aperitivi, pizze, insalatone e pollo arrosto.',
  },
  {
    name: 'CDM BELLE GOSE',
    meta: 'Italia – 33 cl | 4,8% Vol.',
    price: '€ 9,00',
    desc: 'Spesso chiamata "Che Bel Gose". Aroma floreale, sapidità bilanciata dal malto e tocco acidulo finale che pulisce il palato. Ideale per antipasti e insalatone.',
  },
  {
    name: 'CDM PIEDI NERI',
    meta: 'Italia – 33 cl | 7,8% Vol.',
    price: '€ 10,00',
    desc: 'Ispirata alle Imperial Stout/Porter, con un profilo aromatico caratterizzato da castagne e riso. Ottima con carni grigliate e brasate.',
  },
  {
    name: 'CDM TEMPORIS',
    meta: 'Italia – 22 cl | Saison Artigianale | 6,4–6,8% Vol.',
    price: '€ 9,00',
    desc: 'Note fruttate e agrumate al naso con sfumature erbacee e speziate date da luppoli, erbe e spezie selezionate. Si abbina a pizza e carni alla brace; ideale anche da gustare con calma.',
  },
  {
    name: 'GRIGNA – BIRRIFICIO LARIANO',
    meta: 'Italia – 33 cl | Pils Chiara | 4,6% Vol.',
    price: '€ 7,00',
    desc: 'Bassa fermentazione, ricco aroma di malto e bouquet erbaceo da luppoli cechi e tedeschi, con amaro moderato. Ottima con pizze classiche e insalate.',
  },
  {
    name: 'RAILROAD ARISTOTELES',
    meta: 'Italia – 33 cl | IPA | 4,0% Vol.',
    price: '€ 8,00',
    desc: 'Note agrumate di pompelmo che evolvono in sentori esotici di litchi e uva bianca, con un delicato profumo erbaceo. Perfetta con cibi piccanti e carni bianche alla griglia.',
  },
  {
    name: 'RAILROAD RAUCH AGAINST THE MACINE',
    meta: 'Italia – 33 cl | Rauch/Smoked | 5,0% Vol.',
    price: '€ 8,00',
    desc: 'Birra affumicata realizzata con spezie, erbe aromatiche e l’aggiunta di biscotti nella ricetta, che donano morbidezza al profilo aromatico. Consigliata con pizze affumicate.',
  },
  {
    name: 'RAILROAD ZLATAN',
    meta: 'Italia – 33 cl | IPA Artigianale Ambrata | 8,3% Vol.',
    price: '€ 8,00',
    desc: 'Aroma intenso di luppoli americani e del Pacifico con note tropicali di mango e maracuja. Secca, profumata e dall’amaro deciso ma privo di astringenza. Consigliata con cibi piccanti.',
  },
  {
    name: 'RODENBACH GRAND CRU',
    meta: 'Belgio – 33 cl | Rossa | 6,0% Vol.',
    price: '€ 7,00',
    desc: 'Profumi vinosi di ciliegia rossa matura, frutta secca, scorza d’agrumi, vaniglia e caramello. Al palato è dolce e aspra allo stesso tempo. Consigliata per aperitivi e amanti delle note acide.',
  },
  {
    name: 'RURALE ORANGE BOCK',
    meta: 'Italia – 33 cl | Bock Ambrata',
    price: '€ 8,00',
    desc: 'Le note complesse di caramello, pane tostato e frutta secca incontrano la freschezza della buccia d’arancia. Ideale con carni brasate, formaggi stagionati e dolci speziati.',
  },
  {
    name: 'RURALE RESET',
    meta: 'Italia – 33 cl | American Amber Ale | 5,6% Vol.',
    price: '€ 8,00',
    desc: 'Ambrata dal gusto e profumo intensi con vibranti note agrumate e tropicali. Ideale con pizze, carne rossa alla brace e cucina americana.',
  },
  {
    name: 'VETRA PALE',
    meta: 'Italia – 33 cl | Pils | 5,4% Vol. | Gluten Free',
    price: '€ 8,00',
    desc: 'Aroma fresco e profumi esotici. Ottima con fritture e hamburger.',
  },
  {
    name: 'FRANZISKANER WEISS',
    meta: 'Baviera – 50 cl | Weisse | 5,0% Vol.',
    price: '€ 6,00',
    desc: 'Gusto piacevolmente amarognolo dall’aroma fruttato e agrumato. Ideale con le carni bianche.',
  },
  {
    name: 'MAISEL URBAN IPA',
    meta: 'Germania – 33 cl in lattina | 5,6% Vol.',
    price: '€ 6,00',
    desc: 'Carattere di agrumi e frutta tropicale con una leggera nota speziata e finale secco e amaro. Consigliata con pizze e insalate.',
  },
  {
    name: 'CORONA EXTRA',
    meta: 'Messico – 33 cl | 4,5% Vol.',
    price: '€ 5,00',
    desc: 'Struttura snella con lievi note luppolate, floreali ed erbacee. Consigliata con pizze e carni grigliate.',
  },
];

const ZERO_ALCOHOL_BEERS: DrinkItem[] = [
  { name: 'MAISEL URBAN IPA ANALCOLICA', meta: 'Germania – 33 cl | 0,0% Vol.', price: '€ 6,00' },
  { name: 'MAISEL WEISSE ANALCOLICA', meta: 'Germania – 50 cl | 0,0% Vol.', price: '€ 6,00' },
  {
    name: 'CORONA ZERO 0.0',
    meta: 'Messico – 33 cl | 0,0% Vol.',
    price: '€ 5,00',
    desc: 'Leggera, rinfrescante e versatile, dal profilo aromatico delicato.',
  },
];

const SOFT_DRINKS: DrinkItem[] = [
  { name: 'Acqua (0,70 l)', price: '€ 2,00' },
  { name: 'Soft drink alla spina (0,50 l)', meta: 'Pepsi, Pepsi Zero Zuccheri, 7Up, Schweppes Orange', price: '€ 3,50' },
  { name: 'Lipton Ice Tea', meta: 'Lattina 0,33 l – Limone/Pesca', price: '€ 3,50' },
  { name: 'Red Bull', meta: 'Lattina 0,25 l', price: '€ 4,00' },
];

const COCKTAILS_AND_WINES: DrinkItem[] = [
  {
    name: 'Cocktail',
    meta: 'Vodka Red Bull, Gin Tonic, Gin Lemon, Aperol Spritz, Campari Spritz, Negroni, Negroni Sbagliato, Americano',
    price: '€ 8,00',
  },
  {
    name: 'Calici di vino',
    meta: 'Chiedi la proposta delle bottiglie al nostro personale',
    price: '€ 7,00',
  },
];

const COFFEE_AND_AFTER_DINNER: DrinkItem[] = [
  { name: 'Caffè / Decaffeinato / Macchiato', price: '€ 2,00' },
  { name: 'Caffè corretto', price: '€ 2,50' },
  { name: 'Amari e grappe', price: 'a partire da € 4,00' },
  { name: 'Distillati premium, Whisky e Rum', meta: 'Chiedi la selezione al nostro personale', price: 'a partire da € 10,00' },
];

export const MenuPage: React.FC<MenuPageProps> = ({ onOpenBooking, initialCategory = 'all' }) => {
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'cucina' | 'bevande'>(
    initialCategory === 'birre' ? 'bevande' : 'cucina'
  );

  useEffect(() => {
    setActiveTab(initialCategory === 'birre' ? 'bevande' : 'cucina');
  }, [initialCategory]);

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
                Sfoglia il menù interattivo completo direttamente da smartphone, tablet o PC scorrendo da sinistra a destra: cucina, pizze, panini del Docklands, griglia, oltre 10 tipologie di birre tra spine fresche e artigianali, più il Menù Pranzo a partire da 10€ (con pizza da 12€) dal martedì al venerdì.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              {activeTab === 'cucina' ? (
                <button
                  onClick={handleFullscreen}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#F3EDDF] text-[#1D1C13] border-2 border-[#E2D8C9] hover:border-dock-burgundy font-chunky text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined notranslate text-[18px] text-dock-burgundy">
                    fullscreen
                  </span>
                  Schermo Intero
                </button>
              ) : (
                <a
                  href={BEVERAGE_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-dock-burgundy hover:bg-dock-burgundy-dark text-white font-chunky text-xs uppercase tracking-wider shadow-sm transition-all"
                >
                  <span className="material-symbols-outlined notranslate text-[18px] text-dock-mustard">
                    picture_as_pdf
                  </span>
                  Apri Menù Bevande (PDF)
                </a>
              )}
            </div>
          </div>

          {/* Menu Section Tabs */}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('cucina')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-chunky text-xs uppercase tracking-wider border-2 transition-all cursor-pointer ${activeTab === 'cucina'
                ? 'bg-dock-burgundy text-white border-dock-carbon shadow-[3px_3px_0px_#191B1A]'
                : 'bg-white text-[#1D1C13] border-[#E2D8C9] hover:border-dock-burgundy'
                }`}
            >
              <span className="material-symbols-outlined notranslate text-[18px]">restaurant_menu</span>
              Menù Cucina &amp; Pizze
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bevande')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-chunky text-xs uppercase tracking-wider border-2 transition-all cursor-pointer ${activeTab === 'bevande'
                ? 'bg-dock-burgundy text-white border-dock-carbon shadow-[3px_3px_0px_#191B1A]'
                : 'bg-white text-[#1D1C13] border-[#E2D8C9] hover:border-dock-burgundy'
                }`}
            >
              <span className="material-symbols-outlined notranslate text-[18px]">sports_bar</span>
              Menù Bevande &amp; Birre (PDF)
            </button>
          </div>
        </div>
      </section>

      {/* Content Area */}
      <section className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
        {activeTab === 'cucina' ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-[#E5DDD0] shadow-[0_12px_36px_rgba(44,37,35,0.08)] p-2 sm:p-4 lg:p-6">
            {/* Viewer Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3 mb-3 border-b border-[#EFE8DC]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-dock-burgundy"></span>
                <span className="font-marker text-xs uppercase tracking-wider text-[#1D1C13] font-bold">
                  Menù Cucina &amp; Pizze Interattivo Dock 71
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#554245] font-work font-medium">
                <span className="material-symbols-outlined notranslate text-[16px] text-dock-burgundy">
                  swap_horiz
                </span>
                <span>Scorri da sinistra a destra o usa le frecce del visualizzatore per sfogliare le pagine</span>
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
        ) : (
          <div className="space-y-6">
            {/* Official PDF Viewer Card */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-[#E5DDD0] shadow-[0_12px_36px_rgba(44,37,35,0.08)] p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#EFE8DC]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-dock-green"></span>
                  <span className="font-marker text-xs uppercase tracking-wider text-[#1D1C13] font-bold">
                    Carta Birre &amp; Bevande Ufficiale (PDF)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={BEVERAGE_PDF_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#F2ECE1] border border-[#E2D8C9] text-[#1D1C13] font-chunky text-[11px] uppercase tracking-wider transition-colors"
                  >
                    <span className="material-symbols-outlined notranslate text-[16px] text-dock-burgundy">
                      open_in_new
                    </span>
                    Apri PDF
                  </a>
                  <a
                    href={BEVERAGE_PDF_URL}
                    download="Menu_Bevande_2_Dock71.pdf"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dock-burgundy hover:bg-dock-burgundy-dark text-white font-chunky text-[11px] uppercase tracking-wider transition-colors shadow-sm"
                  >
                    <span className="material-symbols-outlined notranslate text-[16px] text-dock-mustard">
                      download
                    </span>
                    Scarica PDF
                  </a>
                </div>
              </div>

              {/* Instant Structured Carta Birre & Bevande */}
              <div className="space-y-6">
                {/* Birre alla Spina */}
                <div className="rounded-2xl bg-[#FFF9EB] border-2 border-[#E8E2D4] p-5">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E8E2D4]">
                    <h2 className="font-chunky text-lg sm:text-xl text-dock-burgundy uppercase">
                      Birre alla Spina
                    </h2>
                    <span className="font-marker text-[11px] uppercase text-[#336859] font-bold">
                      Spillatura Fresca
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {DRAFT_BEERS.map((item) => (
                      <div
                        key={item.name}
                        className="bg-white rounded-xl p-4 border border-[#E8E2D4] flex flex-col justify-between gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-chunky text-sm text-[#1D1C13]">{item.name}</span>
                          <span className="font-mono-tech text-xs font-bold text-dock-burgundy shrink-0">
                            {item.price}
                          </span>
                        </div>
                        {item.meta && (
                          <div className="font-mono-tech text-[11px] text-[#336859] font-semibold">
                            {item.meta}
                          </div>
                        )}
                        {item.desc && (
                          <p className="font-work text-xs text-[#554245] leading-relaxed">{item.desc}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Birre in Bottiglia & Lattina */}
                <div className="rounded-2xl bg-[#FFF9EB] border-2 border-[#E8E2D4] p-5">
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E8E2D4]">
                    <h2 className="font-chunky text-lg sm:text-xl text-dock-burgundy uppercase">
                      Birre in Bottiglia e Lattina
                    </h2>
                    <span className="font-marker text-[11px] uppercase text-[#336859] font-bold">
                      Selezione Artigianale &amp; Specialità
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BOTTLED_BEERS.map((item) => (
                      <div
                        key={item.name}
                        className="bg-white rounded-xl p-4 border border-[#E8E2D4] flex flex-col justify-between gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-chunky text-sm text-[#1D1C13]">{item.name}</span>
                          <span className="font-mono-tech text-xs font-bold text-dock-burgundy shrink-0">
                            {item.price}
                          </span>
                        </div>
                        {item.meta && (
                          <div className="font-mono-tech text-[11px] text-[#336859] font-semibold">
                            {item.meta}
                          </div>
                        )}
                        {item.desc && (
                          <p className="font-work text-xs text-[#554245] leading-relaxed">{item.desc}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Analcoliche 0.0% */}
                <div className="rounded-2xl bg-[#FFF9EB] border-2 border-[#E8E2D4] p-5">
                  <h2 className="font-chunky text-base sm:text-lg text-[#1D1C13] uppercase pb-2 mb-3 border-b border-[#E8E2D4]">
                    Birre Analcoliche (0,0% Vol.)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {ZERO_ALCOHOL_BEERS.map((item) => (
                      <div
                        key={item.name}
                        className="bg-white rounded-xl p-3.5 border border-[#E8E2D4] space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-chunky text-xs text-[#1D1C13]">{item.name}</span>
                          <span className="font-mono-tech text-xs font-bold text-dock-burgundy shrink-0">
                            {item.price}
                          </span>
                        </div>
                        {item.meta && <div className="font-work text-[11px] text-[#554245]">{item.meta}</div>}
                        {item.desc && <p className="font-work text-[11px] text-[#706764]">{item.desc}</p>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Soft Drink, Cocktail & Vini, Caffetteria */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-[#FFF9EB] border-2 border-[#E8E2D4] p-5 space-y-3">
                    <h2 className="font-chunky text-base text-dock-burgundy uppercase pb-2 border-b border-[#E8E2D4]">
                      Bevande e Soft Drink
                    </h2>
                    {SOFT_DRINKS.map((item) => (
                      <div key={item.name} className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#1D1C13]">{item.name}</div>
                          {item.meta && <div className="text-[#554245] text-[11px]">{item.meta}</div>}
                        </div>
                        <span className="font-mono-tech font-bold text-dock-burgundy shrink-0">
                          {item.price}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-[#FFF9EB] border-2 border-[#E8E2D4] p-5 space-y-3">
                    <h2 className="font-chunky text-base text-dock-burgundy uppercase pb-2 border-b border-[#E8E2D4]">
                      Cocktail &amp; Vini
                    </h2>
                    {COCKTAILS_AND_WINES.map((item) => (
                      <div key={item.name} className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#1D1C13]">{item.name}</div>
                          {item.meta && <div className="text-[#554245] text-[11px]">{item.meta}</div>}
                        </div>
                        <span className="font-mono-tech font-bold text-dock-burgundy shrink-0">
                          {item.price}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-[#FFF9EB] border-2 border-[#E8E2D4] p-5 space-y-3">
                    <h2 className="font-chunky text-base text-dock-burgundy uppercase pb-2 border-b border-[#E8E2D4]">
                      Caffetteria e Dopocena
                    </h2>
                    {COFFEE_AND_AFTER_DINNER.map((item) => (
                      <div key={item.name} className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#1D1C13]">{item.name}</div>
                          {item.meta && <div className="text-[#554245] text-[11px]">{item.meta}</div>}
                        </div>
                        <span className="font-mono-tech font-bold text-dock-burgundy shrink-0">
                          {item.price}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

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
                  Il nostro staff è formato per gestire ogni tua esigenza nutrizionale. Sono disponibili opzioni senza glutine (birre certificate Gluten Free come Golosa Menaresta alla spina e Vetra Pale in bottiglia, oltre a piatti dedicati) e proposte analcoliche e vegetariane. Richiedi la tabella dettagliata degli allergeni in sala.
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
