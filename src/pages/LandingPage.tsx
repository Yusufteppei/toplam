import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  BrainCircuit,
  Check,
  ChevronRight,
  Database,
  FileSpreadsheet,
  Fingerprint,
  HeartPulse,
  Layers3,
  Landmark,
  Languages,
  LockKeyhole,
  MapPinned,
  Network,
  PlayCircle,
  Presentation,
  ScanLine,
  ShieldCheck,
  Siren,
  Stethoscope,
  WifiOff,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';

interface LandingPageProps {
  onNavigate: (path: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const pipeline = [
  {
    number: '01',
    title: 'Record without forcing a code',
    body: 'Clinicians use familiar local terms—malaria fever, high BP, TB or a phone photo of an existing register.',
    icon: Stethoscope,
  },
  {
    number: '02',
    title: 'Normalise to ICD-11',
    body: 'Exact synonyms, abbreviations and reviewed fuzzy matches unify every diagnosis into a consistent clinical vocabulary.',
    icon: Layers3,
  },
  {
    number: '03',
    title: 'Aggregate at the boundary',
    body: 'Names, hospital numbers and dates of birth stay at the facility. Only month, age band, sex, LGA and ICD-11 counts cross over.',
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'Publish safely',
    body: 'Government dashboards and exports suppress every cell below k=5, so rare combinations do not become identifying clues.',
    icon: BarChart3,
  },
];

const platformFeatures = [
  {
    icon: MapPinned,
    title: 'Nigerian geography, baked in',
    body: 'Searchable state and LGA selectors cover all 36 states and the FCT, using a bundled offline reference list.',
  },
  {
    icon: FileSpreadsheet,
    title: 'A real Excel schema',
    body: 'Download a structured workbook with patient, location, disease, encounter and prescription fields, plus location, ICD-11 and medicine reference sheets.',
  },
  {
    icon: ScanLine,
    title: 'OCR for printed registers',
    body: 'Photograph or upload a printed Excel sheet. Local table reconstruction reads columns and rows directly in the browser.',
  },
  {
    icon: WifiOff,
    title: 'Offline-first submissions',
    body: 'Disconnected facilities keep working. Records queue in IndexedDB with stable submission IDs and sync without double counting.',
  },
  {
    icon: Database,
    title: 'Two isolated data planes',
    body: 'Facility records and government aggregates live in separate SQLite databases, not just separate views or hidden fields.',
  },
  {
    icon: Fingerprint,
    title: 'Purpose-limited releases',
    body: 'The admin interface can only query aggregate cells. Exports contain no facility, patient or encounter identifiers.',
  },
];

const icd11Costs = [
  {
    icon: Languages,
    title: 'Burden disappears in inconsistent wording',
    body: '“Malaria fever”, “MP” and “P. falciparum malaria” become three different strings. Government loses the true denominator and undercounts the diseases that matter most.',
  },
  {
    icon: Banknote,
    title: 'Budgets follow anecdotes, not burden',
    body: 'Without comparable disease counts by state, LGA, age and sex, medicines, staff and outreach are allocated from the loudest reports instead of the greatest need.',
  },
  {
    icon: Siren,
    title: 'Outbreaks stay local until they are large',
    body: 'Inconsistent labels make clusters hard to compare across facilities and states. Early signals cannot be trusted, modelled or acted on with confidence.',
  },
];

const governmentBenefits = [
  {
    icon: Network,
    title: 'One clinical language from PHC to tertiary care',
    body: 'Every facility records in familiar wording; Toplam normalises it to one WHO ICD-11 code so Lagos, Kano and Yola can be compared directly.',
  },
  {
    icon: BarChart3,
    title: 'Budgets and services tied to real burden',
    body: 'See disease popularity, geography, age, sex and observed prescription patterns together. Move vaccines, medicines, screening teams and beds where the data shows need.',
  },
  {
    icon: Landmark,
    title: 'A defensible national surveillance asset',
    body: 'Purpose-limited, de-identified aggregates with explicit privacy thresholds give ministries and agencies numbers they can explain and audit.',
  },
  {
    icon: BrainCircuit,
    title: 'A real foundation for health AI and research',
    body: 'Consistent coded outcomes, stable feature definitions and release metadata make aggregate datasets usable for epidemiology and machine learning.',
  },
];

export function LandingPage({
  onNavigate,
  theme,
  onToggleTheme,
}: LandingPageProps) {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <Brand onClick={() => onNavigate('/')} />
          <nav className="landing-links" aria-label="Primary navigation">
            <a href="#films">Films</a>
            <a href="#why-icd11">Why ICD-11</a>
            <a href="#workflow">Workflow</a>
            <a href="#privacy">Privacy</a>
            <a href="#context">Context</a>
            <a href="#platform">Platform</a>
          </nav>
          <div className="landing-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('/admin')}
            >
              Government view
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigate('/facility')}
            >
              Facility portal
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-grid-pattern" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow-pill">
                <span className="pulse-dot" />
                Privacy-preserving health surveillance for Nigeria
              </div>
              <h1>
                Every case counted.
                <span> No one exposed.</span>
              </h1>
              <p className="hero-lead">
                Nigeria cannot plan hospitals, medicines or outbreak response from ten
                different names for the same disease. Toplam turns everyday clinical
                wording into WHO’s ICD-11 standard, keeps patient identity inside the
                hospital, and gives government a de-identified national picture—even
                when facilities go offline.
              </p>
              <div className="hero-ctas">
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => onNavigate('/admin')}
                >
                  Open government dashboard
                  <ArrowRight size={18} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => onNavigate('/facility')}
                >
                  Enter facility portal
                </button>
              </div>
              <div className="hero-proof">
                <span><Check size={15} /> WHO ICD-11 standard</span>
                <span><Check size={15} /> Minimum cell size k=5</span>
                <span><Check size={15} /> Sensitive context k=10</span>
                <span><Check size={15} /> Offline-capable</span>
              </div>
            </div>

            <div className="hero-visual" aria-label="Product preview">
              <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
              <div className="hero-orbit hero-orbit-two" aria-hidden="true" />

              <div className="snapshot-card">
                <div className="snapshot-top">
                  <div>
                    <span className="micro-label">National surveillance</span>
                    <h3>Disease picture</h3>
                  </div>
                  <div className="snapshot-badges">
                    <span className="soft-badge soft-badge--green">
                      <span className="pulse-dot pulse-dot--small" />
                      Aggregate
                    </span>
                    <span className="soft-badge">k ≥ 5</span>
                  </div>
                </div>

                <div className="snapshot-stats">
                  <div>
                    <span>Published cases</span>
                    <strong>2,418</strong>
                    <small>Last 12 months</small>
                  </div>
                  <div>
                    <span>Reporting sites</span>
                    <strong>9</strong>
                    <small>Across 9 states</small>
                  </div>
                </div>

                <div className="snapshot-chart">
                  <div className="snapshot-chart-head">
                    <span>Most reported conditions</span>
                    <span>Share</span>
                  </div>
                  {[
                    ['Malaria', 34, '1F40'],
                    ['Hypertension', 23, 'BA00'],
                    ['Typhoid fever', 12, '1A07'],
                    ['Type 2 diabetes', 10, '5A11'],
                  ].map(([name, width, code], index) => (
                    <div className="snapshot-bar-row" key={String(code)}>
                      <span className="snapshot-rank">{index + 1}</span>
                      <div className="snapshot-bar-label">
                        <span>{name}</span>
                        <code>{code}</code>
                      </div>
                      <div className="snapshot-track">
                        <span style={{ width: `${width}%` }} />
                      </div>
                      <strong>{width}%</strong>
                    </div>
                  ))}
                </div>

                <div className="snapshot-footer">
                  <ShieldCheck size={15} />
                  No names, hospital numbers or dates of birth in this view.
                </div>
              </div>

              <div className="floating-card scan-card">
                <div className="floating-icon">
                  <ScanLine size={19} />
                </div>
                <div>
                  <strong>Printed register</strong>
                  <span>OCR → structured rows → ICD-11</span>
                </div>
                <span className="floating-status">On device</span>
              </div>

              <div className="floating-card queue-card">
                <div className="floating-icon floating-icon--sand">
                  <WifiOff size={18} />
                </div>
                <div>
                  <strong>12 records queued</strong>
                  <span>Connection lost · safe locally</span>
                </div>
                <ChevronRight size={17} />
              </div>
            </div>
          </div>

          <div className="container">
            <div className="proof-strip">
              <div>
                <strong>36 + FCT</strong>
                <span>Nigerian states</span>
              </div>
              <div>
                <strong>774</strong>
                <span>Searchable LGAs</span>
              </div>
              <div>
                <strong>22</strong>
                <span>Priority ICD-11 terms</span>
              </div>
              <div>
                <strong>2</strong>
                <span>Isolated data planes</span>
              </div>
            </div>
          </div>
        </section>

        <section className="section film-section" id="films">
          <div className="container">
            <div className="section-heading film-heading">
              <span className="eyebrow">Toplam in motion</span>
              <h2>See the problem. See the workflow.</h2>
              <p>
                Two short films show why Nigeria needs one shared clinical
                language—and how a single encounter becomes a privacy-safe
                national signal.
              </p>
            </div>

            <div className="film-grid">
              <article className="film-card">
                <div className="film-frame">
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster="/media/toplam-promo-yarngpt-poster.jpg"
                    aria-labelledby="promo-film-title"
                  >
                    <source
                      src="/media/toplam-promo-yarngpt-emma.mp4"
                      type="video/mp4"
                    />
                    <track
                      kind="captions"
                      src="/media/toplam-promo-yarngpt-emma.vtt"
                      srcLang="en"
                      label="English captions"
                    />
                    Your browser does not support HTML video.
                  </video>
                </div>
                <div className="film-body">
                  <div className="film-meta">
                    <span className="film-kicker">Promotional film · 37 sec</span>
                    <span className="film-voice">
                      <PlayCircle size={13} />
                      YarnGPT · Emma
                    </span>
                  </div>
                  <h3 id="promo-film-title">Every case counted. No one exposed.</h3>
                  <p>
                    See why ten names for one disease hide the national
                    burden—and how Toplam turns everyday clinical wording into
                    an ICD-11 picture government can plan from.
                  </p>
                </div>
              </article>

              <article className="film-card">
                <div className="film-frame">
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster="/media/toplam-workflow-yarngpt-poster.jpg"
                    aria-labelledby="workflow-film-title"
                  >
                    <source
                      src="/media/toplam-workflow-yarngpt-jude.mp4"
                      type="video/mp4"
                    />
                    <track
                      kind="captions"
                      src="/media/toplam-workflow-yarngpt-jude.vtt"
                      srcLang="en"
                      label="English captions"
                    />
                    Your browser does not support HTML video.
                  </video>
                </div>
                <div className="film-body">
                  <div className="film-meta">
                    <span className="film-kicker">Workflow guide · 70 sec</span>
                    <span className="film-voice">
                      <PlayCircle size={13} />
                      YarnGPT · Jude
                    </span>
                  </div>
                  <h3 id="workflow-film-title">One patient. One record.</h3>
                  <p>
                    Follow one encounter through searchable locations, ICD-11
                    mapping, consent-based context, offline saving, OCR and the
                    de-identified national dashboard.
                  </p>
                </div>
              </article>
            </div>

            <div className="film-footer-row">
              <div className="film-footnote">
                <ShieldCheck size={15} />
                <span>
                  Both films use the real Toplam product flow and synthetic
                  demonstration data.
                </span>
              </div>
              <a className="btn btn-secondary btn-md film-deck-link" href="/pitch-deck">
                <Presentation size={16} />
                Open pitch deck
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </section>

        <section className="section icd11-section" id="why-icd11">
          <div className="container">
            <div className="icd11-intro">
              <div>
                <span className="eyebrow">Why ICD-11 is now necessary</span>
                <h2>
                  A country cannot plan from a thousand different names for the
                  same disease.
                </h2>
              </div>
              <div className="icd11-intro-side">
                <p>
                  ICD-11 is the World Health Organization’s current International
                  Classification of Diseases: adopted by the World Health Assembly
                  in 2019 and in force from 1 January 2022. It is designed as a
                  digital classification that can express more clinical detail and
                  support modern health information systems.
                </p>
                <span className="icd11-standard-pill">
                  <ShieldCheck size={15} />
                  WHO ICD-11 · annual updates · designed for digital health
                </span>
              </div>
            </div>

            <div className="icd11-cost-grid">
              {icd11Costs.map((cost) => {
                const Icon = cost.icon;
                return (
                  <article className="icd11-cost-card" key={cost.title}>
                    <span className="icd11-cost-icon"><Icon size={20} /></span>
                    <h3>{cost.title}</h3>
                    <p>{cost.body}</p>
                  </article>
                );
              })}
            </div>

            <div className="icd11-benefit-board">
              <div className="icd11-benefit-copy">
                <span className="eyebrow eyebrow--light">What Nigeria gains</span>
                <h2>From inconsistent registers to a governable national system.</h2>
                <div className="icd11-benefit-list">
                  {governmentBenefits.map((benefit) => {
                    const Icon = benefit.icon;
                    return (
                      <div className="icd11-benefit-row" key={benefit.title}>
                        <span className="icd11-benefit-icon"><Icon size={18} /></span>
                        <div>
                          <h3>{benefit.title}</h3>
                          <p>{benefit.body}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="government-mandate-card">
                <div className="mandate-head">
                  <span className="mandate-icon"><Landmark size={20} /></span>
                  <div>
                    <span className="micro-label">Government decision loop</span>
                    <h3>From clinic register to cabinet decision</h3>
                  </div>
                </div>
                <div className="mandate-flow">
                  <span>Facility records</span>
                  <i><ArrowRight size={14} /></i>
                  <span>ICD-11 normalisation</span>
                  <i><ArrowRight size={14} /></i>
                  <span>Suppressed aggregate</span>
                  <i><ArrowRight size={14} /></i>
                  <span>National action</span>
                </div>
                <div className="mandate-decisions">
                  <strong>Decisions the data can support</strong>
                  <span><Check size={14} /> Where to deploy outbreak response teams</span>
                  <span><Check size={14} /> Which medicines and vaccines to procure</span>
                  <span><Check size={14} /> Which LGAs and age groups need screening</span>
                  <span><Check size={14} /> Whether programmes are changing disease burden</span>
                </div>
                <div className="mandate-footer">
                  <LockKeyhole size={15} />
                  No patient identifiers enter the government plane
                </div>
              </div>
            </div>

            <div className="icd11-evidence-foot">
              <p>
                This deployment ships with 22 high-priority conditions mapped to
                ICD-11 and an architecture that can be extended to the full WHO
                ICD-11 MMS and Foundation catalogue. ICD-11 adoption is a national
                standardisation decision; Toplam is the workflow that makes it
                practical at facility level.
              </p>
              <a
                href="https://www.who.int/standards/classifications/classification-of-diseases"
                target="_blank"
                rel="noreferrer"
              >
                WHO ICD-11 reference <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </section>

        <section className="section workflow-section" id="workflow">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">How the record moves</span>
              <h2>
                Built for a busy clinic to record,
                <br />
                and a ministry to trust the picture.
              </h2>
              <p>
                Toplam keeps the clinical workflow simple and makes the privacy
                boundary explicit at every step.
              </p>
            </div>
            <div className="pipeline-grid">
              {pipeline.map((step, index) => {
                const Icon = step.icon;
                return (
                  <article className="pipeline-card" key={step.number}>
                    <div className="pipeline-card-top">
                      <span className="pipeline-number">{step.number}</span>
                      <span className="pipeline-icon">
                        <Icon size={20} />
                      </span>
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                    {index < pipeline.length - 1 && (
                      <span className="pipeline-connector" aria-hidden="true">
                        <ArrowRight size={16} />
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section privacy-section" id="privacy">
          <div className="container privacy-grid">
            <div className="privacy-copy">
              <span className="eyebrow">Privacy is the architecture</span>
              <h2>Health data principles, enforced by design.</h2>
              <p>
                Aggregation is not a spreadsheet trick. Direct identifiers are
                kept in the facility plane, while the government plane only ever
                receives counts that meet a minimum cell threshold. The design
                follows NDPA 2023 principles of purpose limitation, minimum
                necessary data, confidentiality and storage limitation.
              </p>

              <div className="principle-list">
                <div className="principle-item">
                  <span className="principle-icon"><LockKeyhole size={18} /></span>
                  <div>
                    <h3>Data minimisation by shape</h3>
                    <p>
                      Government queries cannot select names, hospital numbers,
                      dates of birth, phone numbers or exact encounter dates.
                    </p>
                  </div>
                </div>
                <div className="principle-item">
                  <span className="principle-icon"><ShieldCheck size={18} /></span>
                  <div>
                    <h3>Small-cell suppression</h3>
                    <p>
                      Any published cell below k=5 is withheld before charts and
                      exports are built, including rare disease-by-LGA combinations.
                    </p>
                  </div>
                </div>
                <div className="principle-item">
                  <span className="principle-icon"><Fingerprint size={18} /></span>
                  <div>
                    <h3>Purpose limitation & traceability</h3>
                    <p>
                      Aggregates are released for surveillance and planning.
                      Stable ICD-11 codes and consistent dimensions keep provenance clear.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="data-plane-diagram">
              <div className="plane plane-facility">
                <div className="plane-head">
                  <span className="plane-label">Facility plane</span>
                  <span className="plane-tag">Patient-level</span>
                </div>
                <div className="plane-record">
                  <div className="avatar-placeholder">AO</div>
                  <div>
                    <strong>Patient record</strong>
                    <span>Name · hospital no. · DOB · phone</span>
                  </div>
                </div>
                <div className="plane-fields">
                  <span>Encounter date</span>
                  <span>Diagnosis text</span>
                  <span>Ward</span>
                  <span>Outcome</span>
                </div>
              </div>

              <div className="plane-gate">
                <div className="gate-line" aria-hidden="true" />
                <div className="gate-chip">
                  <Layers3 size={16} />
                  Normalise + aggregate + suppress
                </div>
                <div className="gate-rules">
                  <span>month</span>
                  <span>age band</span>
                  <span>sex</span>
                  <span>LGA</span>
                  <span>ICD-11</span>
                </div>
              </div>

              <div className="plane plane-government">
                <div className="plane-head">
                  <span className="plane-label">Government plane</span>
                  <span className="plane-tag plane-tag--green">Aggregate only</span>
                </div>
                <div className="aggregate-cell">
                  <span>Lagos · Mushin · 30–44 · Female</span>
                  <strong>1F40 <small>Malaria</small> · 27 cases</strong>
                </div>
                <div className="aggregate-cell">
                  <span>Kano · Tarauni · 45–59 · Male</span>
                  <strong>BA00 <small>Hypertension</small> · 18 cases</strong>
                </div>
                <div className="suppressed-cell">
                  <span>Rare combination</span>
                  <strong>Withheld · &lt; 5</strong>
                </div>
                <div className="plane-footer">
                  <Check size={15} />
                  Zero direct identifiers
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section context-landing-section" id="context">
          <div className="container context-landing-grid">
            <div className="context-landing-copy">
              <span className="eyebrow">Beyond diagnosis codes</span>
              <h2>See what is shaping disease. Never who is living with it.</h2>
              <p>
                A diagnosis tells government what is happening. Consented context
                helps explain why. Doctors can record recent habits, last exercise
                or sport, sleep and—for consenting adults—recent sexual-health
                context using structured, searchable answers.
              </p>
              <ul className="context-landing-list">
                <li><Check size={16} /> <strong>Recent habits:</strong> tobacco and alcohol use</li>
                <li><Check size={16} /> <strong>Physical activity:</strong> last exercise or sport</li>
                <li><Check size={16} /> <strong>Rest:</strong> usual hours of sleep</li>
                <li><Check size={16} /> <strong>Adult sexual health:</strong> last intercourse and recent new partner, 18+ only</li>
              </ul>
              <p className="context-landing-warning">
                Observed associations are descriptive and unadjusted—not causal.
                Sensitive context is never geotagged and is published only as
                national quarterly aggregates at <strong>k≥10</strong>.
              </p>
            </div>

            <div className="context-landing-panel">
              <div className="context-panel-head">
                <span className="context-panel-icon"><HeartPulse size={20} /></span>
                <div>
                  <strong>Consented context</strong>
                  <span>Enumerated answers only · no free text</span>
                </div>
                <span className="soft-badge soft-badge--green">National · k≥10</span>
              </div>
              <div className="context-panel-rows">
                <div className="context-panel-row">
                  <span className="context-panel-dot" />
                  <div>
                    <strong>Tobacco & alcohol use</strong>
                    <span>Recent habits across the selected diagnosis</span>
                  </div>
                  <span className="context-panel-tag">Routine</span>
                </div>
                <div className="context-panel-row">
                  <span className="context-panel-dot context-panel-dot--clay" />
                  <div>
                    <strong>Last exercise or sport</strong>
                    <span>Activity in the last day, week, month or longer</span>
                  </div>
                  <span className="context-panel-tag">Routine</span>
                </div>
                <div className="context-panel-row">
                  <span className="context-panel-dot context-panel-dot--blue" />
                  <div>
                    <strong>Usual sleep hours</strong>
                    <span>Under 5, 5–6, 7–8 or 9+ hours</span>
                  </div>
                  <span className="context-panel-tag">Routine</span>
                </div>
                <div className="context-panel-row context-panel-row--locked">
                  <span className="context-panel-dot context-panel-dot--red" />
                  <div>
                    <strong>Last sexual intercourse</strong>
                    <span>Adult 18+ · explicit consent · no geography</span>
                  </div>
                  <span className="context-panel-tag context-panel-tag--sensitive">
                    <LockKeyhole size={11} /> Sensitive
                  </span>
                </div>
                <div className="context-panel-row context-panel-row--locked">
                  <span className="context-panel-dot context-panel-dot--red" />
                  <div>
                    <strong>New sexual partner</strong>
                    <span>Adult 18+ · explicit consent · national only</span>
                  </div>
                  <span className="context-panel-tag context-panel-tag--sensitive">
                    <LockKeyhole size={11} /> Sensitive
                  </span>
                </div>
              </div>
              <div className="context-panel-foot">
                <ShieldCheck size={16} />
                Government sees counts and associations—not individuals, facilities
                or LGAs.
              </div>
            </div>
          </div>
        </section>

        <section className="section platform-section" id="platform">
          <div className="container">
            <div className="section-heading section-heading--left">
              <span className="eyebrow">Built for real Nigerian workflows</span>
              <h2>From paper registers to consistent national signals.</h2>
            </div>
            <div className="feature-grid">
              {platformFeatures.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article className="feature-card" key={feature.title}>
                    <span className="feature-icon"><Icon size={21} /></span>
                    <h3>{feature.title}</h3>
                    <p>{feature.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section data-section" id="data">
          <div className="container data-readiness">
            <div className="data-readiness-copy">
              <span className="eyebrow eyebrow--light">Structured for analysis</span>
              <h2>A clean foundation for epidemiological modelling.</h2>
              <p>
                Toplam does not dress up exports as “AI”. It produces the
                unglamorous thing models actually need: consistent coded outcomes,
                stable feature definitions, documented suppression and clear provenance.
              </p>
              <ul className="check-list">
                <li><Check size={16} /> One vocabulary: ICD-11 codes across every facility</li>
                <li><Check size={16} /> Stable features: month, age band, sex, LGA, disease and medicine</li>
                <li><Check size={16} /> Explicit privacy threshold recorded with every release</li>
                <li><Check size={16} /> CSV and JSON exports suitable for statistical analysis</li>
              </ul>
            </div>
            <div className="export-preview">
              <div className="export-window-head">
                <span className="window-dots"><i /><i /><i /></span>
                <span>model-ready-aggregate.csv</span>
                <span className="export-badge">k = 5</span>
              </div>
              <pre>
                <code>{`period_month,state,disease_code,disease_title,cases
2026-11,Lagos,1F40,Malaria due to Plasmodium falciparum,67
2026-11,Lagos,BA00,Essential hypertension,41
2026-11,Kano,5A11,Type 2 diabetes mellitus,18
2026-11,Oyo,1A07,Typhoid fever,9`}</code>
              </pre>
              <div className="export-preview-foot">
                <span><ShieldCheck size={15} /> Suppressed cells omitted</span>
                <span>Threshold stored in metadata</span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-cta-section">
          <div className="container">
            <div className="landing-cta">
              <div>
                <span className="eyebrow eyebrow--light">See both sides of the system</span>
                <h2>A national view for government.<br />A practical workspace for every hospital.</h2>
              </div>
              <div className="landing-cta-actions">
                <button
                  type="button"
                  className="btn btn-cream btn-lg"
                  onClick={() => onNavigate('/admin')}
                >
                  Government dashboard
                  <ArrowRight size={18} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline-light btn-lg"
                  onClick={() => onNavigate('/facility')}
                >
                  Facility portal
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="container landing-footer-inner">
          <Brand />
          <p>
            Privacy-preserving disease surveillance for Nigerian health institutions.
            Demonstration data is synthetic.
          </p>
          <div className="footer-links">
            <button type="button" onClick={() => onNavigate('/admin')}>Government</button>
            <button type="button" onClick={() => onNavigate('/facility')}>Facilities</button>
            <a href="#privacy">Privacy model</a>
            <a href="/pitch-deck">Pitch deck</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
