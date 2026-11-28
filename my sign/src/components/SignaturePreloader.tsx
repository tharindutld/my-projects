import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  SignatureSvg,
  computeSignatureSchedule,
  type PreloaderTheme,
} from './SignatureSvg';
import type { SignatureStyleId } from '../data/signaturePaths';

export interface SignaturePreloaderProps {
  /** Controls whether the preloader is currently active */
  isOpen: boolean;
  /** Called right when the curtain begins lifting so the underlying portfolio can glide in */
  onExitStart?: () => void;
  /** Called once the curtain exit finishes and the portfolio is fully visible */
  onComplete: () => void;
  /** Optional external portfolio URL to navigate to after the signature completes */
  redirectUrl?: string;
  /** Visual calligraphy style for the signature */
  signatureStyle?: SignatureStyleId;
  /** Color theme for the splash screen */
  theme?: PreloaderTheme;
  /** Subtle editorial subtitle displayed beneath the signature */
  subtitle?: string;
  /** Allow visitors to skip immediately via button or Escape key */
  allowSkip?: boolean;
  /** Extra poise hold (ms) after the signature finishes writing before curtain lifts */
  holdAfterWriteMs?: number;
}

export function SignaturePreloader({
  isOpen,
  onExitStart,
  onComplete,
  redirectUrl,
  signatureStyle = 'executive',
  theme = 'obsidian',
  subtitle = 'PORTFOLIO',
  allowSkip = true,
  holdAfterWriteMs = 480,
}: SignaturePreloaderProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [phase, setPhase] = useState<'writing' | 'exiting'>('writing');
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [progress, setProgress] = useState(0);
  const completedRef = useRef(false);

  // Synchronously reset state when preloader re-opens (zero-flicker replay)
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setPhase('writing');
      setProgress(0);
    }
  }

  const schedule = useMemo(
    () => computeSignatureSchedule(signatureStyle),
    [signatureStyle]
  );

  // Total time before starting curtain exit (in ms)
  const exitTriggerMs = useMemo(() => {
    if (prefersReducedMotion) return 1100;
    return Math.round(schedule.writeCompleteAt * 1000) + holdAfterWriteMs;
  }, [prefersReducedMotion, schedule.writeCompleteAt, holdAfterWriteMs]);

  const finishPreloader = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    if (redirectUrl) {
      window.location.assign(redirectUrl);
      return;
    }
    onComplete();
  }, [onComplete, redirectUrl]);

  const triggerExit = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'exiting') return prev;
      onExitStart?.();
      return 'exiting';
    });
  }, [onExitStart]);

  // Reset internal state whenever preloader opens
  useEffect(() => {
    if (!isOpen) return;
    completedRef.current = false;
    setPhase('writing');
    setProgress(0);
  }, [isOpen, signatureStyle]);

  // Lock page scroll while splash curtain is visible
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Smooth RAF counter synchronized with writing duration
  useEffect(() => {
    if (!isOpen) return;

    const totalMs = Math.max(600, exitTriggerMs - 160);
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / totalMs);
      // Smooth ease-out-cubic progression
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, exitTriggerMs, signatureStyle]);

  // Auto-trigger curtain exit once signature writing & poise hold finish
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      triggerExit();
    }, exitTriggerMs);

    return () => window.clearTimeout(timer);
  }, [isOpen, exitTriggerMs, triggerExit, signatureStyle]);

  // Keyboard Escape support for instant skip
  useEffect(() => {
    if (!isOpen || !allowSkip) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, allowSkip, triggerExit]);

  const formattedProgress = String(progress).padStart(2, '0');
  const currentYear = new Date().getFullYear();

  return (
    <AnimatePresence onExitComplete={finishPreloader}>
      {isOpen && phase !== 'exiting' ? (
        <motion.div
          key={`preloader-${signatureStyle}-${theme}`}
          className={`preloader-root ${theme}`}
          role="dialog"
          aria-modal="true"
          aria-label="Loading Tharindu Dissanayake portfolio"
          initial={{ y: '0%' }}
          animate={{ y: '0%' }}
          exit={{
            y: '-100%',
            transition: {
              duration: prefersReducedMotion ? 0.35 : 0.88,
              ease: [0.76, 0, 0.24, 1],
              delay: prefersReducedMotion ? 0 : 0.14,
            },
          }}
        >
          {/* Ambient Studio Spotlight */}
          <div className="preloader-spotlight" aria-hidden="true" />

          {/* Subtle gold trailing edge along the bottom of the lifting curtain */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '1px',
              background:
                theme === 'obsidian'
                  ? 'linear-gradient(90deg, transparent 5%, rgba(214, 185, 130, 0.45) 50%, transparent 95%)'
                  : 'linear-gradient(90deg, transparent 5%, rgba(143, 107, 46, 0.38) 50%, transparent 95%)',
            }}
          />

          {/* Editorial Corner Framing */}
          <motion.div
            className="preloader-chrome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              y: -12,
              transition: { duration: 0.32, ease: 'easeInOut' },
            }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          >
            <div className="preloader-chrome-row">
              <span>TD &mdash; {currentYear}</span>
              <span>AUTHENTICATED FOLIO</span>
            </div>

            <div className="preloader-chrome-row">
              <span>{formattedProgress}%</span>
              {allowSkip ? (
                <button
                  type="button"
                  className="preloader-skip-btn"
                  onClick={triggerExit}
                >
                  <span>Skip</span>
                  <ArrowRight size={12} strokeWidth={1.75} />
                </button>
              ) : (
                <span />
              )}
            </div>
          </motion.div>

          {/* Center Signature Stage */}
          <motion.div
            className="preloader-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: -26,
              scale: 0.985,
              transition: { duration: 0.42, ease: [0.4, 0, 0.2, 1] },
            }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="signature-stage">
              <SignatureSvg
                styleId={signatureStyle}
                theme={theme}
                animated
                reducedMotion={prefersReducedMotion}
              />
            </div>

            <div className="preloader-caption">
              <motion.span
                className="preloader-subtitle"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: prefersReducedMotion ? 0.1 : schedule.flourishStart * 0.72,
                  duration: 0.6,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {subtitle}
              </motion.span>

              <div className="preloader-progress-track" aria-hidden="true">
                <motion.div
                  className="preloader-progress-bar"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: Math.max(0.5, (exitTriggerMs - 180) / 1000),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
