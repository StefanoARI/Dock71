export interface MenuItem {
  id: string;
  name: string;
  category: 'pizze' | 'burger' | 'griglia' | 'birre' | 'sfizi' | 'dolci' | 'pranzo' | 'lunch';
  price: string;
  description: string;
  tags?: string[];
  specs?: string;
  image?: string;
  abv?: string;
  ibu?: string;
  beerStyle?: string;
  beerOrigin?: string;
}

export interface MatchEvent {
  id: string;
  date: string;
  time: string;
  competition: string;
  match: string;
  teams: [string, string];
  screen: string;
  description?: string;
  status: 'recommended' | 'filling_fast' | 'available';
  sport: 'calcio' | 'rugby' | 'basket' | 'motori';
}

export interface GalleryImage {
  id: string;
  url: string;
  title: string;
  category: 'cucina' | 'birre' | 'locale' | 'terrazza';
  badge: string;
  caption: string;
}

export const PUB_IMAGES = {
  logo: '/logo-dock71.png',
  craneHero: '/assets/photos/1web.jpg',
  pizza: '/assets/photos/59web.jpg',
  burger: '/assets/photos/p-62web.jpg',
  beerGlass: '/assets/photos/p-19web.jpg',
  salaGru: '/assets/photos/p-2web.jpg',
  bancone: '/assets/photos/15web.jpg',
  salaVetrate: '/assets/photos/8web.jpg',
  tartare: '/assets/photos/p-35web.jpg',
  brindisi: '/assets/photos/51web.jpg',
  salaPrincipale: '/assets/photos/4web.jpg',
  angoloOfficina: '/assets/photos/6web.jpg',
  map: '/assets/photos/mappa-cantu.png',
};

export const BEER_TAPS: MenuItem[] = [
  {
    id: 'tap-01',
    name: 'Bud (Spina)',
    category: 'birre',
    price: '€ 5.00',
    description: 'Lager chiara leggera e dissetante. Note floreali e fruttate molto leggere, aroma sfumato di luppolo e finale pulito.',
    specs: 'SPINA • LAGER (0.40L / 0.20L €3)',
    abv: '5.0%',
    ibu: '12',
    beerStyle: 'American Lager',
    beerOrigin: 'USA',
    tags: ['Leggera', 'Dissetante']
  },
  {
    id: 'tap-02',
    name: 'Goose IPA (Spina)',
    category: 'birre',
    price: '€ 6.00',
    description: 'Interpretazione americana di un classico inglese. Sentori luppolati e fruttati di pompelmo e pesca con schiuma bianca cremosa e duratura.',
    specs: 'SPINA • IPA (0.40L / 0.20L €4)',
    abv: '6.6%',
    ibu: '55',
    beerStyle: 'American IPA',
    beerOrigin: 'USA',
    tags: ['Luppolata', 'Iconica']
  },
  {
    id: 'tap-03',
    name: 'Hoegaarden (Spina)',
    category: 'birre',
    price: '€ 7.00',
    description: 'Classica Blanche belga non filtrata a base di frumento con coriandolo e scorze d’arancia. Fresca, speziata e con un delicato sfondo di miele.',
    specs: 'SPINA • BLANCHE (0.50L / 0.25L €4)',
    abv: '4.9%',
    ibu: '15',
    beerStyle: 'Belgian Witbier',
    beerOrigin: 'Belgio',
    tags: ['Agrumata', 'Non Filtrata']
  },
  {
    id: 'tap-04',
    name: 'Leffe Rouge (Spina)',
    category: 'birre',
    price: '€ 6.00',
    description: 'Autentica birra rossa d’abbazia dall’aroma intenso di malto con note di caffè tostato, agrumi canditi e un retrogusto erbaceo fresco.',
    specs: 'SPINA • ABBEY RED (0.33L)',
    abv: '6.6%',
    ibu: '22',
    beerStyle: 'Belgian Abbey Ale',
    beerOrigin: 'Belgio',
    tags: ['Maltata', 'D’Abbazia']
  },
  {
    id: 'tap-05',
    name: 'Modern Bitter – Birrificio Rurale (Spina)',
    category: 'birre',
    price: '€ 6.50',
    description: 'Birra artigianale ambrata in stile inglese contemporaneo: note di biscotto e caramello bilanciate dal luppolo Crystal. Secca e molto beverina.',
    specs: 'SPINA ARTIGIANALE • BITTER (0.40L / 0.20L €4.50)',
    abv: '4.5%',
    ibu: '28',
    beerStyle: 'English Bitter',
    beerOrigin: 'Birrificio Rurale (Italia)',
    tags: ['Artigianale', 'Best Seller']
  },
  {
    id: 'tap-06',
    name: 'Golosa – Birrificio Menaresta (Spina)',
    category: 'birre',
    price: '€ 6.00',
    description: 'Birra artigianale Gluten Free in stile American Red Ale con luppoli americani delicatamente dosati, note floreali e frutta esotica.',
    specs: 'SPINA ARTIGIANALE • GLUTEN FREE (0.40L / 0.20L €4)',
    abv: '5.5%',
    ibu: '30',
    beerStyle: 'American Red Ale',
    beerOrigin: 'Birrificio Menaresta (Italia)',
    tags: ['Gluten Free', 'Artigianale']
  },
  {
    id: 'tap-07',
    name: 'Guinness (Spina)',
    category: 'birre',
    price: '€ 8.50',
    description: 'Emblema delle Stout irlandesi: colore scuro intenso, schiuma compatta color crema e gusto tostato con note di caffè e cacao.',
    specs: 'SPINA • DRY STOUT (0.50L)',
    abv: '4.2%',
    ibu: '45',
    beerStyle: 'Irish Dry Stout',
    beerOrigin: 'Irlanda',
    tags: ['Corposa', 'Tostata']
  },
  {
    id: 'tap-08',
    name: 'Grigna – Birrificio Lariano (Bottiglia)',
    category: 'birre',
    price: '€ 7.00',
    description: 'Pils chiara artigianale a bassa fermentazione, bouquet erbaceo da luppoli cechi e tedeschi con amaro moderato e pulito.',
    specs: 'BOTTIGLIA 33CL • PILS ARTIGIANALE',
    abv: '4.6%',
    ibu: '28',
    beerStyle: 'Pilsner',
    beerOrigin: 'Birrificio Lariano (Italia)',
    tags: ['Artigianale', 'Locale']
  },
  {
    id: 'tap-09',
    name: 'Railroad Zlatan (Bottiglia)',
    category: 'birre',
    price: '€ 8.00',
    description: 'IPA artigianale ambrata dai luppoli americani e del Pacifico con note tropicali di mango e maracuja, secca e decisa.',
    specs: 'BOTTIGLIA 33CL • DOUBLE IPA',
    abv: '8.3%',
    ibu: '65',
    beerStyle: 'Imperial / Double IPA',
    beerOrigin: 'Railroad Brewing (Italia)',
    tags: ['Artigianale', 'Intensa']
  },
  {
    id: 'tap-10',
    name: 'Vetra Pale (Bottiglia)',
    category: 'birre',
    price: '€ 8.00',
    description: 'Pils fresca e profumata dai sentori esotici, certificata Gluten Free. Perfetta in abbinamento con burger e fritture.',
    specs: 'BOTTIGLIA 33CL • GLUTEN FREE',
    abv: '5.4%',
    ibu: '25',
    beerStyle: 'Pale Pils',
    beerOrigin: 'Vetra (Italia)',
    tags: ['Gluten Free', 'Artigianale']
  },
  {
    id: 'tap-11',
    name: 'Rurale Reset (Bottiglia)',
    category: 'birre',
    price: '€ 8.00',
    description: 'American Amber Ale dal gusto e profumo intensi con vibranti note agrumate e tropicali, ideale con pizze e carni alla brace.',
    specs: 'BOTTIGLIA 33CL • AMBER ALE',
    abv: '5.6%',
    ibu: '35',
    beerStyle: 'American Amber Ale',
    beerOrigin: 'Birrificio Rurale (Italia)',
    tags: ['Artigianale', 'Maltata']
  },
  {
    id: 'tap-12',
    name: 'Bayreuther Hell (Bottiglia)',
    category: 'birre',
    price: '€ 6.00',
    description: 'Classica Helles bavarese dall’aroma fresco e floreale con note di miele, limone e cereale. Facile beva e grande equilibrio.',
    specs: 'BOTTIGLIA 50CL • BAVARIAN HELLES',
    abv: '4.9%',
    ibu: '18',
    beerStyle: 'Munich Helles',
    beerOrigin: 'Baviera',
    tags: ['Tradizionale', 'Dissetante']
  },
  {
    id: 'tap-13',
    name: 'Rodenbach Grand Cru (Bottiglia)',
    category: 'birre',
    price: '€ 7.00',
    description: 'Rossa fiamminga complessa con profumi vinosi di ciliegia matura, caramello e vaniglia, dall’equilibrio agrodolce unico.',
    specs: 'BOTTIGLIA 33CL • FLANDERS RED',
    abv: '6.0%',
    ibu: '12',
    beerStyle: 'Flanders Red Ale',
    beerOrigin: 'Belgio',
    tags: ['Gourmet', 'Acida']
  },
  {
    id: 'tap-14',
    name: 'Maisel Urban IPA Analcolica',
    category: 'birre',
    price: '€ 6.00',
    description: 'Tutto il carattere luppolato e agrumato di una IPA artigianale tedesca in versione 0.0% alcool.',
    specs: 'LATTINA 33CL • ANALCOLICA 0.0%',
    abv: '0.0%',
    ibu: '30',
    beerStyle: 'Non-Alcoholic IPA',
    beerOrigin: 'Germania',
    tags: ['Analcolica 0.0%', 'Luppolata']
  }
];

export const FOOD_MENU: MenuItem[] = [
  // PIZZE CLASSICHE & SPECIALI DEL PORTO
  {
    id: 'pz-01',
    name: 'Margherita',
    category: 'pizze',
    price: '€ 7.00',
    description: 'Pomodoro Frulloro, mozzarella fior di latte e basilico fresco.',
    specs: 'PIZZA CLASSICA',
    tags: ['Classico', 'Vegetariano']
  },
  {
    id: 'pz-02',
    name: 'Diavola',
    category: 'pizze',
    price: '€ 9.00',
    description: 'Pomodoro Frulloro, mozzarella fior di latte e spianata calabra.',
    specs: 'PIZZA CLASSICA',
    tags: ['Piccante']
  },
  {
    id: 'pz-03',
    name: 'Salsiccia e Friarielli',
    category: 'pizze',
    price: '€ 12.00',
    description: 'Mozzarella fior di latte, salsiccia sgranata e friarielli.',
    specs: 'PIZZA CLASSICA',
    tags: ['Tradizionale']
  },
  {
    id: 'pz-04',
    name: 'Dock71 (Speciale del Porto)',
    category: 'pizze',
    price: '€ 15.00',
    description: 'Pomodoro Frulloro, mozzarella fior di latte, melanzane, funghi, carciofi, acciughe e olive.',
    specs: 'SPECIALE DEL PORTO',
    tags: ['Specialità della Casa', 'Best Seller']
  },
  {
    id: 'pz-05',
    name: 'Cazza la Randa',
    category: 'pizze',
    price: '€ 14.00',
    description: 'Pomodoro Frulloro, mozzarella fior di latte, salame piccante, gorgonzola DOP e cipolla caramellata.',
    specs: 'SPECIALE DEL PORTO',
    tags: ['Piccante']
  },
  {
    id: 'pz-06',
    name: 'Fumo di Stiva',
    category: 'pizze',
    price: '€ 16.00',
    description: 'Mozzarella fior di latte, scamorza affumicata, pasta di salame, patate al forno profumate al rosmarino e riduzione di birra IPA.',
    specs: 'SPECIALE DEL PORTO',
    tags: ['Gourmet']
  },
  {
    id: 'pz-07',
    name: 'Fiume in Piena',
    category: 'pizze',
    price: '€ 13.00',
    description: 'Pomodoro Frulloro, mozzarella fior di latte, melanzane, salsiccia, basilico e ricotta salata.',
    specs: 'SPECIALE DEL PORTO',
    tags: ['Saporita']
  },
  {
    id: 'pz-08',
    name: 'Porchettara',
    category: 'pizze',
    price: '€ 13.00',
    description: 'Mozzarella fior di latte, scamorza affumicata, porchetta e patate al forno.',
    specs: 'SPECIALE DEL PORTO',
    tags: ['Corposa']
  },

  // PANINI DEL DOCKLANDS (SERVITI CON PATATE DEL MOZZO E SALSA DOCK)
  {
    id: 'bg-01',
    name: 'Il 71 (Smash Burger 180g)',
    category: 'burger',
    price: '€ 14.50',
    description: 'Pane "potato roll", smash burger di manzo 180g, cheddar fuso, bacon croccante, cipolla caramellata, maionese e salsa BBQ. Servito con patate del mozzo e salsa Dock.',
    specs: 'PANINI DEL DOCKLANDS',
    tags: ['Best Seller', 'Con Patate']
  },
  {
    id: 'bg-02',
    name: 'Il Rimorchiatore (Crispy Chicken)',
    category: 'burger',
    price: '€ 12.00',
    description: 'Pane "potato roll", petto di pollo crispy, bacon croccante, pomodoro, lattuga e maionese. Servito con patate del mozzo e salsa Dock.',
    specs: 'PANINI DEL DOCKLANDS',
    tags: ['Crispy', 'Con Patate']
  },
  {
    id: 'bg-03',
    name: 'Armatore dei Docks',
    category: 'burger',
    price: '€ 15.00',
    description: 'Pane "potato roll", scottona 200g, gorgonzola piccante, pere saltate e noci. Servito con patate del mozzo e salsa Dock.',
    specs: 'PANINI DEL DOCKLANDS',
    tags: ['Gourmet', 'Con Patate']
  },
  {
    id: 'bg-04',
    name: 'Il Panino del Capitano',
    category: 'burger',
    price: '€ 13.50',
    description: 'Pane "potato roll", porchetta alla piastra, patate al forno, scamorza e maionese. Servito con patate del mozzo e salsa Dock.',
    specs: 'PANINI DEL DOCKLANDS',
    tags: ['Con Patate']
  },
  {
    id: 'bg-05',
    name: 'Stiva Piena (Pulled Pork)',
    category: 'burger',
    price: '€ 12.00',
    description: 'Pane "gourmet potato roll", pulled pork sfilacciato e coleslaw fresco. Servito con patate del mozzo e salsa Dock.',
    specs: 'PANINI DEL DOCKLANDS',
    tags: ['Affumicato', 'Con Patate']
  },
  {
    id: 'bg-06',
    name: 'La Nebbia sul Dock (Veg)',
    category: 'burger',
    price: '€ 10.00',
    description: 'Pane "potato roll", burger di patate e melanzane, pomodoro ramato, salsa al basilico, insalata e cetriolo. Servito con patate del mozzo e salsa Dock.',
    specs: 'PANINI DEL DOCKLANDS',
    tags: ['Vegetariano', 'Con Patate']
  },

  // DAI FUOCHI... ALLA GRIGLIA, TARTARE & TOP SELLER
  {
    id: 'gr-01',
    name: 'Tagliata di Manzo (250g)',
    category: 'griglia',
    price: '€ 18.00',
    description: '250g di tagliata di manzo alla griglia servita con rucola fresca e pomodorini.',
    specs: 'ALLA GRIGLIA',
    tags: ['Top Quality']
  },
  {
    id: 'gr-02',
    name: 'Ribs di Maiale BBQ',
    category: 'griglia',
    price: '€ 19.00',
    description: 'Costine di maiale cotte a bassa temperatura con salsa BBQ e crauti.',
    specs: 'COTTURA LENTA',
    tags: ['BBQ']
  },
  {
    id: 'gr-03',
    name: 'Gran Grigliata del Porto',
    category: 'griglia',
    price: '€ 25.00',
    description: 'Tagliata di manzo, alette di pollo, arrosticini e salsiccia arrotolata, servita con verdure grigliate e patate del mozzo.',
    specs: 'GRIGLIATA MISTA',
    tags: ['Best Seller']
  },
  {
    id: 'gr-04',
    name: 'Tartare del Primo Ufficiale',
    category: 'griglia',
    price: '€ 12.00',
    description: '120g di Scottona battuta condita con frutto del cappero, trito di acciughe, senape in grani e tuorlo d’uovo cbt. Servita con crostini caserecci.',
    specs: 'TARTARE DEL MOLO',
    tags: ['Battuta al Coltello']
  },
  {
    id: 'gr-05',
    name: 'Il Fish and Chips del Vecchio Molo',
    category: 'griglia',
    price: '€ 21.00',
    description: 'Filetto generoso di merluzzo bianco fresco in pastella croccante alla birra Ale bionda ghiacciata, con patate del mozzo e salsa tartara.',
    specs: 'DOCK TOP SELLER',
    tags: ['Best Seller']
  },
  {
    id: 'gr-06',
    name: 'London Beef Pie',
    category: 'griglia',
    price: '€ 18.00',
    description: 'Pasticcio di carne di manzo cotto lentamente alla birra scura sotto crosta di pasta sfoglia dorata, servito con purè e salsa gravy.',
    specs: 'DOCK TOP SELLER',
    tags: ['Tradizionale UK']
  },

  // STUZZICHERIE
  {
    id: 'sf-01',
    name: 'Polpette di Pulled Pork Sfilacciato (6pz)',
    category: 'sfizi',
    price: '€ 7.00',
    description: 'Cotte a bassa temperatura con cuore fondente di scamorza affumicata (6 pz).',
    specs: 'STUZZICHERIE',
    tags: ['Best Seller']
  },
  {
    id: 'sf-02',
    name: 'Patate del Mozzo',
    category: 'sfizi',
    price: '€ 4.50',
    description: 'Patate fritte croccanti a buccia spessa.',
    specs: 'STUZZICHERIE',
    tags: ['Vegetariano']
  },
  {
    id: 'sf-03',
    name: 'Anelli di Cipolla alla IPA',
    category: 'sfizi',
    price: '€ 7.00',
    description: 'In pastella alla birra IPA, croccanti e dorati, serviti con salsa tartara.',
    specs: 'STUZZICHERIE',
    tags: ['Vegetariano']
  },
  {
    id: 'sf-04',
    name: 'Tagliere del Porto',
    category: 'sfizi',
    price: '€ 15.00',
    description: 'Prosciutto crudo, salame filzetta, coppa e gnocco fritto caldo.',
    specs: 'DA CONDIVIDERE',
    tags: ['Sharing']
  },

  // I DOLCI FIRMATI DOCK71
  {
    id: 'dl-01',
    name: 'Birramisù',
    category: 'dolci',
    price: '€ 6.00',
    description: 'Il nostro tiramisù artigianale firmato Dock 71 con note di birra scura.',
    specs: 'DOLCI DOCK 71',
    tags: ['Fatto in Casa']
  },
  {
    id: 'dl-02',
    name: 'Panna Cotta con Topping',
    category: 'dolci',
    price: '€ 6.00',
    description: 'Panna cotta artigianale servita con topping a scelta.',
    specs: 'DOLCI DOCK 71',
    tags: ['Fatto in Casa']
  },

  // MENÙ LUNCH (PRANZO MAR-VEN 12:00-14:30)
  {
    id: 'pr-01',
    name: 'Formula Lunch Pizza & Bevanda',
    category: 'lunch',
    price: '€ 12.00',
    description: 'Pizza classica o speciale del giorno a scelta + bevanda (o birra piccola alla spina) + acqua + caffè espresso + coperto incluso.',
    specs: 'MENÙ LUNCH • MAR-VEN 12:00-14:30',
    tags: ['Tutto Incluso', 'Servizio Rapido']
  },
  {
    id: 'pr-02',
    name: 'Formula Lunch Panino o Griglia',
    category: 'lunch',
    price: '€ 14.00',
    description: 'Panino del Docklands con patate del mozzo o piatto alla griglia del giorno + bibita/birra piccola + acqua + caffè + coperto.',
    specs: 'MENÙ LUNCH • MAR-VEN 12:00-14:30',
    tags: ['Piatto Unico', 'Completo']
  },
  {
    id: 'pr-03',
    name: 'Formula Lunch Primo & Secondo',
    category: 'lunch',
    price: '€ 13.00',
    description: 'Primo piatto espresso della cucina + secondo del giorno con contorno fresco di stagione + pane artigianale, acqua e caffè.',
    specs: 'MENÙ LUNCH • MAR-VEN 12:00-14:30',
    tags: ['Cucina Espressa', 'Equilibrato']
  }
];

export const MATCHES_SCHEDULE: MatchEvent[] = [
  {
    id: 'match-1',
    date: 'Mercoledì 11 Novembre',
    time: '21:00',
    competition: 'UEFA Champions League',
    match: 'Inter vs Arsenal',
    teams: ['Inter', 'Arsenal'],
    screen: 'Big Match europeo in diretta su Maxischermo con cucina e birreria attive',
    description: 'Big Match europeo in diretta su Maxischermo con cucina e birreria attive',
    status: 'filling_fast',
    sport: 'calcio'
  },
  {
    id: 'match-2',
    date: 'Giovedì 12 Novembre',
    time: '20:30',
    competition: 'Eurolega Basket',
    match: 'Olimpia Milano vs Real Madrid',
    teams: ['Olimpia Milano', 'Real Madrid'],
    screen: 'Sfida di Eurolega in diretta integrale accompagnata dalle nostre birre artigianali',
    description: 'Sfida di Eurolega in diretta integrale accompagnata dalle nostre birre artigianali',
    status: 'available',
    sport: 'basket'
  },
  {
    id: 'match-3',
    date: 'Domenica 15 Novembre',
    time: '20:45',
    competition: 'Serie A TIM',
    match: 'Juventus vs Milan',
    teams: ['Juventus', 'Milan'],
    screen: 'Posticipo di Serie A in diretta con burger gourmet e pizze a lunga lievitazione',
    description: 'Posticipo di Serie A in diretta con burger gourmet e pizze a lunga lievitazione',
    status: 'recommended',
    sport: 'calcio'
  },
  {
    id: 'match-4',
    date: 'Sabato 21 Novembre',
    time: '15:15',
    competition: 'Autumn Nations Series Rugby',
    match: 'Italia vs Nuova Zelanda (All Blacks)',
    teams: ['Italia', 'All Blacks'],
    screen: 'Grande pomeriggio di Rugby internazionale e Terzo Tempo al Dock 71',
    description: 'Grande pomeriggio di Rugby internazionale e Terzo Tempo al Dock 71',
    status: 'filling_fast',
    sport: 'rugby'
  }
];

export const GALLERY_ITEMS: GalleryImage[] = [
  {
    id: 'gal-1',
    url: PUB_IMAGES.tartare,
    title: 'Tartare del Primo Ufficiale & Birra alla Spina',
    category: 'cucina',
    badge: 'VIENI DI GUSTO!',
    caption: 'Scottona battuta condita con capperi, acciughe, senape in grani e tuorlo d’uovo cbt, abbinata a una pinta spillata al momento.'
  },
  {
    id: 'gal-2',
    url: PUB_IMAGES.pizza,
    title: 'Pizza Diavola & Impasto a Lenta Lievitazione',
    category: 'cucina',
    badge: 'IL PIACERE È TUTTO VOSTRO',
    caption: 'Pomodoro Frulloro, fior di latte e spianata calabra su impasto ad alta digeribilità.'
  },
  {
    id: 'gal-3',
    url: PUB_IMAGES.burger,
    title: 'Panino Il 71 (Smash Burger)',
    category: 'cucina',
    badge: 'NON TI BASTA MAI!',
    caption: 'Potato roll, smash burger di manzo 180g, cheddar fuso, bacon croccante, cipolla caramellata, maionese e salsa BBQ.'
  },
  {
    id: 'gal-4',
    url: PUB_IMAGES.beerGlass,
    title: 'Birra alla Spina & Selezione Craft',
    category: 'birre',
    badge: 'NON È PER TUTTI!',
    caption: 'Spine selezionate tra classici internazionali, Birrificio Rurale e Menaresta (anche Gluten Free), oltre alle bottiglie artigianali.'
  },
  {
    id: 'gal-5',
    url: PUB_IMAGES.salaGru,
    title: 'La Monumentale Gru del 1912',
    category: 'locale',
    badge: 'PATRIMONIO CANTÙ',
    caption: 'Cene indimenticabili sotto l’imponente gigante d’acciaio e ferro rivettato.'
  },
  {
    id: 'gal-6',
    url: PUB_IMAGES.bancone,
    title: 'Il Grande Bancone del Molo',
    category: 'birre',
    badge: 'SPINE & CRAFT',
    caption: 'Atmosfera autentica da pub industriale con le nostre spine a vista e comode sedute per la degustazione.'
  },
  {
    id: 'gal-7',
    url: PUB_IMAGES.salaVetrate,
    title: 'La Sala delle Vetrate & Capriate',
    category: 'locale',
    badge: 'DESIGN INDUSTRIAL',
    caption: 'Ampia sala luminosa con vetrate colorate, luci calde vintage e tavoli per ogni compagnia.'
  },
  {
    id: 'gal-8',
    url: PUB_IMAGES.brindisi,
    title: 'Brindisi e Serate Conviviali',
    category: 'locale',
    badge: 'ROCK & ROLL',
    caption: 'Compleanni, cene tra colleghi e serate speciali: il molo di Cantù è festa viva.'
  },
  {
    id: 'gal-9',
    url: PUB_IMAGES.salaPrincipale,
    title: 'La Sala Principale & Tavoli del Molo',
    category: 'locale',
    badge: 'VIA MILANO 71',
    caption: 'Spazi ampi e accoglienti con parcheggio privato gratuito di fronte al locale.'
  }
];

export const PUB_ROOMS = [
  {
    id: 'sala-gru',
    name: 'La Sala Gru',
    tag: 'BAY 01 • 100 POSTI',
    featureBadge: 'GRU ACCIAIO',
    icon: 'precision_manufacturing',
    description: 'Il cuore pulsante del locale, dominato dalla maestosa gru originaria in ferro battuto del 1912. Lo spazio ideale per cene con amici, comitive numerose, compleanni e per godersi le partite di cartello su maxischermo.',
    spec1: 'Maxischermo HD Centrale 120"',
    spec2: 'Tavoli Grandi per Gruppi',
    image: PUB_IMAGES.salaGru
  },
  {
    id: 'bancone',
    name: 'Il Grande Bancone',
    tag: 'BAY 02 • 30 SEDUTE',
    featureBadge: 'SPINE & CRAFT',
    icon: 'sports_bar',
    description: 'Autentica atmosfera pub industriale. Sgabelli comodi, dialogo continuo con i nostri spillatori, birre alla spina e selezioni artigianali di Rurale, Menaresta, Lariano e Railroad.',
    spec1: 'Spine & Birre Artigianali',
    spec2: 'Beer Tasting & Chiacchiera',
    image: PUB_IMAGES.bancone
  },
  {
    id: 'sala-vetrate',
    name: 'La Sala Vetrate & Tavoli',
    tag: 'BAY 03 • ZONA CONVIVIALE',
    featureBadge: 'LUCI & DESIGN',
    icon: 'restaurant',
    description: 'Un ambiente caldo e spazioso caratterizzato da grandi vetrate colorate e illuminazione industriale vintage, perfetto per cene di gruppo, famiglie e serate in compagnia (con dehors estivo attivo nella bella stagione).',
    spec1: 'Tavoli Comodi & Ampi Spazi',
    spec2: 'Atmosfera Industrial Chic',
    image: PUB_IMAGES.salaVetrate
  }
];
