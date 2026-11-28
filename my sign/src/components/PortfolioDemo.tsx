import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { SignatureSvg, type PreloaderTheme } from './SignatureSvg';
import {
  SIGNATURE_VARIANTS,
  type SignatureStyleId,
} from '../data/signaturePaths';

interface PortfolioDemoProps {
  isRevealed: boolean;
  theme: PreloaderTheme;
  signatureStyle: SignatureStyleId;
  onToggleTheme: () => void;
  onReplaySignature: () => void;
  onSelectSignatureStyle: (style: SignatureStyleId) => void;
}

const STYLE_OPTIONS: { id: SignatureStyleId; shortLabel: string }[] = [
  { id: 'executive', shortLabel: 'Executive' },
  { id: 'editorial', shortLabel: 'Editorial' },
  { id: 'minimal', shortLabel: 'Minimal' },
];

const FEATURED_WORK = [
  {
    index: '01',
    year: '2026',
    title: 'Aether Design System',
    summary:
      'Multi-brand React component architecture engineered for sub-50ms interactions, strict accessibility, and visual consistency across web apps.',
    tags: ['React', 'TypeScript', 'Design Tokens'],
  },
  {
    index: '02',
    year: '2025',
    title: 'Chronicle Analytics',
    summary:
      'Real-time telemetry workspace translating complex financial pipelines into calm, high-contrast executive dashboards.',
    tags: ['Next.js', 'WebSockets', 'Data Viz'],
  },
  {
    index: '03',
    year: '2025',
    title: 'Vespera Studio Web',
    summary:
      'Editorial brand showcase featuring fluid WebGL transitions, bespoke typography, and a custom signature loading sequence.',
    tags: ['Framer Motion', 'SVG Craft', 'Performance'],
  },
];

export function PortfolioDemo({
  isRevealed,
  theme,
  signatureStyle,
  onToggleTheme,
  onReplaySignature,
  onSelectSignatureStyle,
}: PortfolioDemoProps) {
  return (
    <motion.div
      className={`portfolio-shell ${theme}`}
      initial={false}
      animate={{
        opacity: isRevealed ? 1 : 0.4,
        scale: isRevealed ? 1 : 1.018,
      }}
      transition={{
        duration: 0.9,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <div className="portfolio-ambient" aria-hidden="true" />

      {/* Top Navigation */}
      <header className="nav-header">
        <div className="container nav-inner">
          <a href="#top" className="brand-mark">
            <span className="brand-monogram">TD</span>
            <span className="brand-name">Tharindu Dissanayake</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            <a href="#work">Selected Work</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn-replay"
              onClick={onReplaySignature}
            >
              <RotateCcw size={13} strokeWidth={2} />
              <span>Replay Signature</span>
            </button>

            <button
              type="button"
              className="btn-icon"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'obsidian' ? 'Alabaster light' : 'Obsidian dark'} theme`}
              title={`Switch to ${theme === 'obsidian' ? 'Alabaster light' : 'Obsidian dark'} theme`}
            >
              {theme === 'obsidian' ? (
                <Sun size={15} strokeWidth={1.75} />
              ) : (
                <Moon size={15} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="hero-section">
          <div className="container hero-grid">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
              transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="status-pill">
                <span className="status-dot" aria-hidden="true" />
                <span>Portfolio Entry Verified</span>
              </div>

              <h1 className="hero-title">
                Engineering digital craft with{' '}
                <em>precision &amp; poise.</em>
              </h1>

              <p className="hero-desc">
                I&apos;m <strong>Tharindu Dissanayake</strong> — building refined
                web applications, scalable front-end systems, and memorable
                interactive experiences. Every visit begins with a signature
                introduction before stepping seamlessly into the work.
              </p>

              <div className="hero-cta-row">
                <a href="#work" className="btn-primary">
                  <span>Explore Selected Work</span>
                  <ArrowUpRight size={15} strokeWidth={2} />
                </a>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onReplaySignature}
                >
                  <Sparkles size={14} strokeWidth={1.75} />
                  <span>Preview Refresh Intro</span>
                </button>
              </div>
            </motion.div>

            {/* Signature Studio Preview Card */}
            <motion.aside
              className="identity-card"
              aria-label="Signature preloader style selector"
              initial={{ opacity: 0, y: 28 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
              transition={{ duration: 0.8, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="identity-card-label">
                <span>Signature Mark</span>
                <span>{SIGNATURE_VARIANTS[signatureStyle].label}</span>
              </div>

              <div className="identity-sig-preview">
                <SignatureSvg
                  styleId={signatureStyle}
                  theme={theme}
                  animated={false}
                />
              </div>

              <div className="style-switcher-group">
                <p className="style-switcher-caption">
                  Select a calligraphy style to replay the refresh screen:
                </p>
                <div className="style-pills" role="group" aria-label="Calligraphy style">
                  {STYLE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`style-pill ${
                        signatureStyle === option.id ? 'active' : ''
                      }`}
                      onClick={() => onSelectSignatureStyle(option.id)}
                    >
                      {option.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            </motion.aside>
          </div>
        </section>

        {/* Selected Work */}
        <section id="work" className="section-block">
          <div className="container">
            <div className="section-header">
              <div>
                <p className="section-kicker">Selected Work</p>
                <h2 className="section-heading">Featured Projects</h2>
              </div>
            </div>

            <div className="projects-grid">
              {FEATURED_WORK.map((project) => (
                <article key={project.index} className="project-card">
                  <div>
                    <div className="project-meta">
                      <span>{project.index}</span>
                      <span>{project.year}</span>
                    </div>
                    <h3 className="project-title">{project.title}</h3>
                    <p className="project-summary">{project.summary}</p>
                  </div>

                  <div className="project-tags">
                    {project.tags.map((tag) => (
                      <span key={tag} className="project-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* About / Integration Note */}
        <section id="about" className="section-block">
          <div className="container" style={{ maxWidth: '760px', marginLeft: 'auto', marginRight: 'auto' }}>
            <p className="section-kicker">About</p>
            <h2 className="section-heading" style={{ marginBottom: '18px' }}>
              Designed to drop straight into your portfolio.
            </h2>
            <p className="hero-desc" style={{ maxWidth: '100%', marginBottom: 0 }}>
              The <code>SignaturePreloader</code> component uses pre-extracted
              vector calligraphy paths for zero font-loading flicker on refresh,
              supports an optional <code>redirectUrl</code> prop if you host it
              as a standalone entry link, respects reduced-motion accessibility,
              and transitions directly into your live portfolio with a smooth
              curtain reveal.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="portfolio-footer">
        <div className="container footer-inner">
          <span>&copy; {new Date().getFullYear()} Tharindu Dissanayake. All rights reserved.</span>
          <div className="footer-links">
            <a href="#top" onClick={(e) => { e.preventDefault(); onReplaySignature(); }}>
              Replay Intro
            </a>
            <a href="mailto:hello@tharindudissanayake.dev">Email</a>
            <a href="#work">Work</a>
          </div>
        </div>
      </footer>
    </motion.div>
  );
}
