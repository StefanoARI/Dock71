import React from 'react';
import { AppView } from '../App';

interface LegalPagesProps {
  mode: 'privacy' | 'cookie';
  onNavigate: (view: AppView) => void;
}

const COMPANY_DATA = {
  brand: 'Dock 71 Cantù',
  companyName: "Sviluppo Attività S.r.l.",
  legalAddress: 'Via Lambro 50, 20846 Macherio (MB)',
  operationalAddress: 'Via Milano 71, 22063 Cantù (CO)',
  vatAndTaxCode: '09130940969',
  reaNumber: 'MB - 1902438 (Registro Imprese di Milano Monza Brianza Lodi)',
  representative: 'Luigi Meoni Cavalli (Amministratore Unico)',
  pec: 'sviluppoattivitasrl@legalmail.it',
  email: 'info@dock71birreria.it',
  phone: '031 4487120',
  website: 'https://www.dock71birreria.it',
  lastUpdated: '16 Dicembre 2026',
};

export const LegalPages: React.FC<LegalPagesProps> = ({ mode, onNavigate }) => {
  const isPrivacy = mode === 'privacy';

  const handleOpenCookiePreferences = () => {
    window.dispatchEvent(new CustomEvent('reopen_cookie_preferences'));
  };

  return (
    <div className="w-full bg-[#FFF9EB] text-[#1D1C13] pb-20">
      {/* Header Banner */}
      <section className="w-full bg-[#FAF5EA] border-b-4 border-dock-burgundy py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="burst-badge px-3 py-1 bg-dock-burgundy text-white font-marker text-xs uppercase tracking-wider">
              {isPrivacy ? 'GDPR • REG. UE 2016/679' : 'EPRIVACY & GARANTE PRIVACY'}
            </span>
            <span className="font-mono-tech text-xs text-[#7A7265]">
              Ultimo aggiornamento: {COMPANY_DATA.lastUpdated}
            </span>
          </div>

          <h1 className="font-chunky text-3xl sm:text-5xl text-[#1D1C13] uppercase tracking-tight mb-4">
            {isPrivacy ? 'Privacy Policy' : 'Cookie Policy'}
          </h1>

          <p className="font-work text-sm sm:text-base text-[#554245] max-w-3xl leading-relaxed mb-6">
            {isPrivacy
              ? `Informativa sul trattamento dei dati personali resa ai sensi degli artt. 13 e 14 del Regolamento (UE) 2016/679 (GDPR) e del D.Lgs. 196/2003 (come modificato dal D.Lgs. 101/2018) agli utenti del sito ${COMPANY_DATA.website}.`
              : `Informativa estesa sull’utilizzo dei cookie e di altri strumenti di tracciamento ai sensi dell’art. 122 del D.Lgs. 196/2003, delle Linee Guida del Garante per la protezione dei dati personali (10 giugno 2021) e del Regolamento (UE) 2016/679.`}
          </p>

          {/* Switch tabs between Privacy & Cookie */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('privacy-policy')}
              className={`px-4 py-2.5 rounded-xl font-epilogue font-bold text-xs uppercase tracking-wider border-2 transition-all cursor-pointer ${
                isPrivacy
                  ? 'bg-dock-burgundy text-white border-dock-burgundy shadow-md'
                  : 'bg-white text-[#1D1C13] border-[#E8E2D4] hover:border-dock-burgundy'
              }`}
            >
              Privacy Policy
            </button>
            <button
              onClick={() => onNavigate('cookie-policy')}
              className={`px-4 py-2.5 rounded-xl font-epilogue font-bold text-xs uppercase tracking-wider border-2 transition-all cursor-pointer ${
                !isPrivacy
                  ? 'bg-dock-burgundy text-white border-dock-burgundy shadow-md'
                  : 'bg-white text-[#1D1C13] border-[#E8E2D4] hover:border-dock-burgundy'
              }`}
            >
              Cookie Policy
            </button>
            <button
              onClick={handleOpenCookiePreferences}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-dock-green hover:bg-dock-green-light text-white font-epilogue font-bold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined notranslate text-[16px]">tune</span>
              Gestisci Preferenze Cookie
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 space-y-8 font-work text-sm sm:text-[15px] leading-relaxed text-[#3E372F]">
        {/* Dati Titolare Card */}
        <div className="bg-white rounded-2xl border-2 border-dock-carbon shadow-[5px_5px_0px_#191B1A] p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined notranslate text-dock-burgundy">verified_user</span>
            <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
              1. Titolare del Trattamento
            </h2>
          </div>
          <p className="mb-4">
            Il Titolare del trattamento dei dati personali raccolti tramite il sito{' '}
            <strong>{COMPANY_DATA.website}</strong> e presso la sede operativa{' '}
            <strong>{COMPANY_DATA.brand}</strong> è:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAF5EA] border border-[#E8E2D4] rounded-xl p-5 text-xs sm:text-sm">
            <div className="space-y-1.5">
              <p>
                <strong>Ragione Sociale:</strong> {COMPANY_DATA.companyName}
              </p>
              <p>
                <strong>Insegna / Sede Operativa:</strong> {COMPANY_DATA.brand} – {COMPANY_DATA.operationalAddress}
              </p>
              <p>
                <strong>Sede Legale:</strong> {COMPANY_DATA.legalAddress}
              </p>
              <p>
                <strong>Legale Rappresentante:</strong> {COMPANY_DATA.representative}
              </p>
            </div>
            <div className="space-y-1.5">
              <p>
                <strong>C.F. / Partita IVA:</strong> {COMPANY_DATA.vatAndTaxCode}
              </p>
              <p>
                <strong>Iscrizione REA:</strong> {COMPANY_DATA.reaNumber}
              </p>
              <p>
                <strong>Email Contatti Sito:</strong>{' '}
                <a href={`mailto:${COMPANY_DATA.email}`} className="text-dock-burgundy font-bold underline">
                  {COMPANY_DATA.email}
                </a>
              </p>
              <p>
                <strong>PEC:</strong>{' '}
                <a href={`mailto:${COMPANY_DATA.pec}`} className="text-dock-burgundy font-bold underline">
                  {COMPANY_DATA.pec}
                </a>
              </p>
              <p>
                <strong>Telefono &amp; WhatsApp:</strong>{' '}
                <a href="tel:0314487120" className="text-dock-burgundy font-bold underline">
                  {COMPANY_DATA.phone}
                </a>
              </p>
            </div>
          </div>
        </div>

        {isPrivacy ? (
          <>
            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-4">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                2. Tipologie di Dati Trattati
              </h2>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Dati identificativi e di contatto forniti volontariamente dall’utente:</strong>{' '}
                  nome, cognome, indirizzo email, numero di telefono / WhatsApp e contenuto del messaggio
                  inseriti nei moduli di prenotazione tavoli, richiesta informazioni, eventi privati o
                  inviati tramite email, telefono e canali WhatsApp indicati sul sito.
                </li>
                <li>
                  <strong>Dati relativi alla prenotazione:</strong> data, fascia oraria, numero di coperti,
                  eventuale zona o sala preferita, occasione (es. festa, cena aziendale, evento sportivo)
                  e note volontarie (incluse eventuali preferenze o segnalazioni alimentari/allergeni).
                </li>
                <li>
                  <strong>Dati di navigazione e tecnici:</strong> indirizzi IP, log di sistema, tipo di
                  browser e parametri tecnici necessari al funzionamento e alla sicurezza del sito web.
                </li>
                <li>
                  <strong>Dati statistici e di tracciamento marketing (solo previo consenso):</strong>{' '}
                  identificativi cookie o eventi di interazione raccolti tramite Google Tag Manager /
                  Analytics, Meta Pixel / Conversions API e TikTok Pixel solo in caso di accettazione
                  esplicita tramite il banner cookie.
                </li>
              </ul>
            </article>

            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-4">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                3. Finalità, Base Giuridica e Tempi di Conservazione
              </h2>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4]">
                  <h3 className="font-epilogue font-bold text-[#1D1C13] mb-1">
                    A. Gestione prenotazioni tavoli, richieste di contatto ed eventi privati
                  </h3>
                  <p className="text-xs sm:text-sm text-[#554245]">
                    <strong>Base giuridica:</strong> esecuzione di misure precontrattuali adottate su richiesta
                    dell’interessato e/o esecuzione del servizio richiesto (art. 6, par. 1, lett. b GDPR).
                    <br />
                    <strong>Conservazione:</strong> per il tempo strettamente necessario a evadere la
                    richiesta o gestire la prenotazione, e comunque non oltre 12 mesi dalla conclusione del
                    servizio, salvo obblighi contabili o fiscali di legge.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4]">
                  <h3 className="font-epilogue font-bold text-[#1D1C13] mb-1">
                    B. Adempimento di obblighi legali, fiscali e sicurezza del sito
                  </h3>
                  <p className="text-xs sm:text-sm text-[#554245]">
                    <strong>Base giuridica:</strong> adempimento di obblighi legali (art. 6, par. 1, lett. c
                    GDPR) e legittimo interesse del Titolare alla sicurezza informatica e alla prevenzione di
                    abusi o spam (art. 6, par. 1, lett. f GDPR).
                    <br />
                    <strong>Conservazione:</strong> log tecnici fino a 12 mesi; documentazione amministrativa
                    fino a 10 anni come previsto dalla normativa vigente.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4]">
                  <h3 className="font-epilogue font-bold text-[#1D1C13] mb-1">
                    C. Analisi statistica del traffico e misurazione campagne promozionali
                  </h3>
                  <p className="text-xs sm:text-sm text-[#554245]">
                    <strong>Base giuridica:</strong> consenso espresso e granulare dell’utente tramite il banner
                    di gestione cookie (art. 6, par. 1, lett. a GDPR), liberamente revocabile in ogni momento.
                    <br />
                    <strong>Conservazione:</strong> secondo i termini indicati nella Cookie Policy o fino a
                    revoca del consenso.
                  </p>
                </div>
              </div>
            </article>

            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-3">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                4. Modalità del Trattamento, Destinatari e Trasferimenti Extra-UE
              </h2>
              <p>
                Il trattamento avviene mediante strumenti informatici e telematici con misure di sicurezza
                tecniche e organizzative adeguate a prevenire accessi non autorizzati, perdita o diffusione
                indebita dei dati.
              </p>
              <p>
                I dati possono essere trattati da personale interno autorizzato di{' '}
                <strong>{COMPANY_DATA.companyName}</strong> e da fornitori esterni nominati Responsabili
                del trattamento ai sensi dell’art. 28 GDPR (fornitore di hosting/email, manutenzione web e
                agenzia di comunicazione). Alcuni fornitori di terze parti attivati solo su consenso (es.
                Google, Meta, TikTok) o su azione dell’utente (es. WhatsApp / Canva / Google Maps) possono
                operare con server situati al di fuori dello Spazio Economico Europeo sulla base di decisioni
                di adeguatezza (es. EU-U.S. Data Privacy Framework) o Clausole Contrattuali Standard (SCC).
              </p>
              <p>
                I dati personali non saranno in nessun caso oggetto di diffusione indiscriminata.
              </p>
            </article>

            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-3">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                5. Diritti dell’Interessato e Reclamo al Garante
              </h2>
              <p>
                In ogni momento l’utente può esercitare i diritti previsti dagli artt. 15–22 del GDPR:
                accesso ai propri dati, rettifica, cancellazione (“diritto all’oblio”), limitazione del
                trattamento, portabilità dei dati, opposizione al trattamento e revoca del consenso senza
                pregiudicare la liceità del trattamento basata sul consenso prima della revoca.
              </p>
              <p>
                Le richieste possono essere inviate al Titolare all’indirizzo email{' '}
                <a href={`mailto:${COMPANY_DATA.email}`} className="text-dock-burgundy font-bold underline">
                  {COMPANY_DATA.email}
                </a>{' '}
                o tramite PEC a{' '}
                <a href={`mailto:${COMPANY_DATA.pec}`} className="text-dock-burgundy font-bold underline">
                  {COMPANY_DATA.pec}
                </a>
                . È inoltre sempre possibile proporre reclamo all’Autorità Garante per la protezione dei
                dati personali (www.garanteprivacy.it).
              </p>
            </article>
          </>
        ) : (
          <>
            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-3">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                2. Cosa sono i Cookie e come li gestiamo
              </h2>
              <p>
                I cookie e gli strumenti di archiviazione locale (es. localStorage) sono piccoli file di
                testo memorizzati dal browser quando visiti un sito web. Il sito{' '}
                <strong>{COMPANY_DATA.website}</strong> adotta un meccanismo di blocco preventivo tramite il
                banner dedicato: al primo accesso sono attivi esclusivamente i cookie tecnici indispensabili,
                mentre gli strumenti analitici e di marketing vengono attivati solo previo tuo esplicito
                consenso granulare.
              </p>
            </article>

            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-4">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                3. Categorie di Cookie e Strumenti di Tracciamento Utilizzati
              </h2>

              <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4] space-y-1.5">
                <h3 className="font-epilogue font-bold text-[#1D1C13]">
                  A. Cookie Tecnici e Funzionali (Sempre Attivi – Non richiedono consenso)
                </h3>
                <p className="text-xs sm:text-sm text-[#554245]">
                  Garantiscono la corretta navigazione tra le pagine, la sicurezza delle richieste di
                  prenotazione/contatto e la memorizzazione delle preferenze espresse dall’utente.
                </p>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-[#554245] space-y-1">
                  <li>
                    <code>dock71_cookie_consent</code> (localStorage): salva lo stato delle preferenze cookie
                    selezionate dall’utente (fino a modifica manuale o pulizia browser).
                  </li>
                  <li>
                    <code>googtrans</code> (cookie tecnico opzionale): attivato esclusivamente quando
                    l’utente seleziona una lingua diversa dall’italiano tramite il selettore lingua.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4] space-y-1.5">
                <h3 className="font-epilogue font-bold text-[#1D1C13]">
                  B. Cookie Analitici e Statistici (Previo Consenso)
                </h3>
                <p className="text-xs sm:text-sm text-[#554245]">
                  Ci aiutano a comprendere quali sezioni del sito (es. Menù, Prenota Ora, Contatti) sono
                  più consultate al fine di migliorare l’esperienza utente.
                </p>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-[#554245] space-y-1">
                  <li>
                    <strong>Google Tag Manager / Google Analytics 4</strong> (Container{' '}
                    <code>GTM-TTW2F6RB</code> – Google Ireland Ltd.): raccolta di statistiche di visita
                    subordinata a Google Consent Mode (<code>analytics_storage</code>).
                  </li>
                  <li>
                    <strong>Microsoft Clarity</strong> (ID <code>ztxm6lj7aa</code> – Microsoft Corporation):
                    analisi statistica aggregata dell’esperienza di navigazione (heatmap e sessioni)
                    subordinata al consenso analitico.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4] space-y-1.5">
                <h3 className="font-epilogue font-bold text-[#1D1C13]">
                  C. Cookie e Tracciamento Marketing / Conversioni (Previo Consenso)
                </h3>
                <p className="text-xs sm:text-sm text-[#554245]">
                  Utilizzati solo se autorizzati per misurare l’efficacia delle campagne promozionali su
                  social media (prenotazioni tavolo, richieste di contatto, click verso indicazioni o
                  telefono).
                </p>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-[#554245] space-y-1">
                  <li>
                    <strong>Google Ads / Google Tag</strong> (Container{' '}
                    <code>GTM-5W3M35DB</code> / ID <code>AW-18584689338</code> – Google Ireland Ltd.):
                    misurazione delle conversioni telefoniche e delle campagne Google Ads subordinata al
                    consenso marketing (Google Consent Mode).
                  </li>
                  <li>
                    <strong>Meta Pixel &amp; Meta Conversions API</strong> (ID{' '}
                    <code>1091351930345742</code> – Meta Platforms Ireland Ltd., cookie{' '}
                    <code>_fbp</code> / <code>_fbc</code>): misurazione eventi di navigazione e
                    conversione con deduplicazione lato client/server tramite <code>event_id</code>.
                  </li>
                  <li>
                    <strong>TikTok Pixel</strong> (eventuale attivazione previa autorizzazione marketing):
                    misurazione delle conversioni provenienti da inserzioni TikTok.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5EA] border border-[#E8E2D4] space-y-1.5">
                <h3 className="font-epilogue font-bold text-[#1D1C13]">
                  D. Contenuti Incorporati e Servizi di Terze Parti
                </h3>
                <p className="text-xs sm:text-sm text-[#554245]">
                  La sezione <strong>Menù &amp; Birre</strong> incorpora tramite iframe il menù interattivo
                  ospitato su <strong>Canva</strong>; le sezioni mappa e caratteri utilizzano{' '}
                  <strong>Google Maps</strong> e <strong>Google Fonts</strong>. Tali terze parti possono
                  trattare dati tecnici di visualizzazione secondo le rispettive informative privacy.
                </p>
              </div>
            </article>

            <article className="bg-white rounded-2xl border-2 border-[#E8E2D4] p-6 sm:p-8 space-y-4">
              <h2 className="font-chunky text-xl text-[#1D1C13] uppercase">
                4. Come Modificare o Revocare il Consenso
              </h2>
              <p>
                Puoi modificare o revocare in qualsiasi momento le tue scelte sui cookie cliccando sul
                pulsante qui sotto oppure sul link <strong>“Gestisci Preferenze Cookie”</strong> presente nel
                footer di tutte le pagine. Puoi inoltre gestire o cancellare i cookie direttamente dalle
                impostazioni del tuo browser (Chrome, Safari, Firefox, Edge).
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  onClick={handleOpenCookiePreferences}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-dock-burgundy hover:bg-dock-burgundy-dark text-white font-chunky text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined notranslate text-[18px]">cookie</span>
                  Apri Pannello Preferenze Cookie
                </button>
                <button
                  onClick={() => onNavigate('privacy-policy')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FAF5EA] hover:bg-[#F3EDDF] text-[#1D1C13] border-2 border-[#E8E2D4] font-chunky text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Leggi la Privacy Policy
                </button>
              </div>
            </article>
          </>
        )}

        {/* Footer action */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E8E2D4]">
          <button
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F3EDDF] text-[#1D1C13] border-2 border-dock-carbon font-chunky text-xs uppercase tracking-wider shadow-[3px_3px_0px_#191B1A] transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined notranslate text-[18px]">arrow_back</span>
            Torna alla Home
          </button>
          <button
            onClick={() => onNavigate('contatti')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-dock-green hover:bg-dock-green-light text-white font-chunky text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined notranslate text-[18px]">mail</span>
            Contatta il Titolare
          </button>
        </div>
      </section>
    </div>
  );
};
