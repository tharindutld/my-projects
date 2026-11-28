import { useId, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  SIGNATURE_VARIANTS,
  type SignatureStyleId,
} from '../data/signaturePaths';

export type PreloaderTheme = 'obsidian' | 'alabaster';

interface SignatureSvgProps {
  styleId?: SignatureStyleId;
  theme?: PreloaderTheme;
  animated?: boolean;
  reducedMotion?: boolean;
  className?: string;
}

interface GlyphTiming {
  delay: number;
  strokeDuration: number;
  fillDelay: number;
  fillDuration: number;
}

export function computeSignatureSchedule(styleId: SignatureStyleId) {
  const variant = SIGNATURE_VARIANTS[styleId];
  const initialDelay = 0.16;
  const wordGapPause = 0.15;

  let cursor = initialDelay;
  let prevWordIndex = 0;

  const glyphTimings: GlyphTiming[] = variant.glyphs.map((glyph, idx) => {
    if (glyph.wordIndex !== prevWordIndex) {
      cursor += wordGapPause;
      prevWordIndex = glyph.wordIndex;
    }

    const isCapital = glyph.char === glyph.char.toUpperCase();
    const delay = cursor;
    const strokeDuration = isCapital ? 0.42 : 0.28;
    const fillDelay = delay + (isCapital ? 0.14 : 0.09);
    const fillDuration = isCapital ? 0.34 : 0.24;

    // Natural cursive cadence: capitals sweep wider, lowercase flows briskly
    const stepAdvance = isCapital ? 0.16 : 0.068;
    if (idx < variant.glyphs.length - 1) {
      cursor += stepAdvance;
    } else {
      cursor += strokeDuration;
    }

    return { delay, strokeDuration, fillDelay, fillDuration };
  });

  const flourishStart = cursor - 0.06;
  const flourishDuration = 0.46;
  const returnFlourishStart = flourishStart + 0.22;
  const returnFlourishDuration = 0.34;
  const shimmerStart = flourishStart + 0.32;
  const writeCompleteAt = returnFlourishStart + returnFlourishDuration;

  return {
    glyphTimings,
    flourishStart,
    flourishDuration,
    returnFlourishStart,
    returnFlourishDuration,
    shimmerStart,
    writeCompleteAt,
  };
}

export function SignatureSvg({
  styleId = 'executive',
  theme = 'obsidian',
  animated = true,
  reducedMotion = false,
  className = 'signature-svg',
}: SignatureSvgProps) {
  const uid = useId().replace(/:/g, '');
  const variant = SIGNATURE_VARIANTS[styleId];

  const schedule = useMemo(() => computeSignatureSchedule(styleId), [styleId]);

  const palette =
    theme === 'obsidian'
      ? {
          inkStart: '#FAF7F0',
          inkMid: '#EFE7D6',
          inkEnd: '#DFD2B8',
          strokeColor: '#F5EFE2',
          accentStart: '#B89558',
          accentMid: '#F0D9AD',
          accentEnd: '#C6A365',
          glowColor: 'rgba(218, 188, 130, 0.28)',
        }
      : {
          inkStart: '#16161A',
          inkMid: '#212026',
          inkEnd: '#141417',
          strokeColor: '#1B1A1F',
          accentStart: '#8C6A2E',
          accentMid: '#B9924A',
          accentEnd: '#7B5B24',
          glowColor: 'rgba(140, 106, 46, 0.16)',
        };

  const shouldAnimate = animated && !reducedMotion;

  return (
    <svg
      viewBox={variant.viewBox}
      className={className}
      role="img"
      aria-label="Tharindu Dissanayake signature"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Warm rich fountain-pen ink gradient */}
        <linearGradient id={`ink-${uid}`} x1="0%" y1="0%" x2="100%" y2="12%">
          <stop offset="0%" stopColor={palette.inkStart} />
          <stop offset="55%" stopColor={palette.inkMid} />
          <stop offset="100%" stopColor={palette.inkEnd} />
        </linearGradient>

        {/* Champagne-gold accent gradient for the signature flourish */}
        <linearGradient id={`flourish-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={palette.accentStart} stopOpacity="0.25" />
          <stop offset="28%" stopColor={palette.accentMid} stopOpacity="0.95" />
          <stop offset="76%" stopColor={palette.accentEnd} stopOpacity="0.92" />
          <stop offset="100%" stopColor={palette.accentStart} stopOpacity="0.2" />
        </linearGradient>

        {/* Subtle warm ambient glow behind signature strokes */}
        <filter id={`glow-${uid}`} x="-8%" y="-15%" width="116%" height="130%">
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="3.5"
            floodColor={palette.glowColor}
          />
        </filter>

        {/* Finishing subtle sheen mask */}
        <linearGradient id={`sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="46%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#fff6e0" stopOpacity="0.55" />
          <stop offset="54%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Primary Calligraphic Glyphs */}
      <g filter={`url(#glow-${uid})`}>
        {variant.glyphs.map((glyph, idx) => {
          const timing = schedule.glyphTimings[idx];

          if (!shouldAnimate) {
            return (
              <path
                key={`${styleId}-${idx}`}
                d={glyph.d}
                fill={`url(#ink-${uid})`}
                stroke={palette.strokeColor}
                strokeWidth="0.35"
                strokeOpacity="0.25"
              />
            );
          }

          return (
            <motion.path
              key={`${styleId}-${idx}`}
              d={glyph.d}
              pathLength={1}
              fill={`url(#ink-${uid})`}
              stroke={palette.strokeColor}
              strokeWidth={1.15}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1.02"
              initial={{
                strokeDashoffset: 1.02,
                strokeOpacity: 0,
                fillOpacity: 0,
              }}
              animate={{
                strokeDashoffset: 0,
                strokeOpacity: [0, 0.95, 0.85, 0.2],
                fillOpacity: 1,
              }}
              transition={{
                strokeDashoffset: {
                  delay: timing.delay,
                  duration: timing.strokeDuration,
                  ease: [0.35, 0.04, 0.25, 1],
                },
                strokeOpacity: {
                  delay: timing.delay,
                  duration: timing.strokeDuration + 0.22,
                  times: [0, 0.08, 0.68, 1],
                  ease: 'easeOut',
                },
                fillOpacity: {
                  delay: timing.fillDelay,
                  duration: timing.fillDuration,
                  ease: [0.22, 1, 0.36, 1],
                },
              }}
            />
          );
        })}
      </g>

      {/* Bespoke Calligraphic Underline Flourish */}
      {shouldAnimate ? (
        <>
          <motion.path
            d={variant.flourishPath}
            pathLength={1}
            stroke={`url(#flourish-${uid})`}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeDasharray="1.02"
            fill="none"
            initial={{ strokeDashoffset: 1.02, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{
              strokeDashoffset: {
                delay: schedule.flourishStart,
                duration: schedule.flourishDuration,
                ease: [0.22, 1, 0.36, 1],
              },
              opacity: {
                delay: schedule.flourishStart,
                duration: 0.08,
              },
            }}
          />
          <motion.path
            d={variant.flourishReturnPath}
            pathLength={1}
            stroke={`url(#flourish-${uid})`}
            strokeWidth={1.25}
            strokeLinecap="round"
            strokeDasharray="1.02"
            fill="none"
            initial={{ strokeDashoffset: 1.02, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 0.72 }}
            transition={{
              strokeDashoffset: {
                delay: schedule.returnFlourishStart,
                duration: schedule.returnFlourishDuration,
                ease: [0.25, 1, 0.5, 1],
              },
              opacity: {
                delay: schedule.returnFlourishStart,
                duration: 0.08,
              },
            }}
          />
        </>
      ) : (
        <>
          <path
            d={variant.flourishPath}
            stroke={`url(#flourish-${uid})`}
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={variant.flourishReturnPath}
            stroke={`url(#flourish-${uid})`}
            strokeWidth={1.25}
            strokeLinecap="round"
            strokeOpacity={0.72}
            fill="none"
          />
        </>
      )}

      {/* Subtle Finishing Metallic Sheen Sweep across completed signature */}
      {shouldAnimate && theme === 'obsidian' && (
        <motion.rect
          x={0}
          y={0}
          width={variant.width}
          height={variant.height}
          fill={`url(#sheen-${uid})`}
          style={{ mixBlendMode: 'overlay', pointerEvents: 'none' }}
          initial={{ x: -variant.width * 0.65, opacity: 0 }}
          animate={{ x: variant.width * 0.65, opacity: [0, 0.85, 0] }}
          transition={{
            delay: schedule.shimmerStart,
            duration: 0.65,
            ease: [0.4, 0, 0.2, 1],
          }}
        />
      )}
    </svg>
  );
}
