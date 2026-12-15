import { motion, useReducedMotion, type Transition } from 'motion/react';

/**
 * Success mark. Entrance choreography adapted from goodui.dev SuccessCheck
 * (MIT, https://goodui.dev/components/feedback/success-check): the ring
 * draws in 0.5s, a tinted fill springs in at 0.28s, the check draws in
 * 0.32s from 0.42s, then the mark pops to 1.08x with a one-time ring+rays
 * burst. The only looping element is a single soft halo pulse behind the
 * mark (2.8s, opacity 0 at both ends so the restart is invisible) —
 * everything else plays once, so the loop reads as calm
 * confirmation instead of competing motions. Decorative: the surrounding
 * role="status" in EnrollmentSection announces the success text.
 */
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 - Math.PI / 2 + Math.PI / 8;
  return {
    x1: 26 + Math.cos(a) * 29,
    y1: 26 + Math.sin(a) * 29,
    x2: 26 + Math.cos(a) * 34,
    y2: 26 + Math.sin(a) * 34,
  };
});

const GREEN = '#10B981';

export function SuccessCheck({ size = 80 }: { size?: number }) {
  const reduce = useReducedMotion() ?? false;

  // Round line caps paint a dot at pathLength 0, so every stroke stays
  // transparent until its own draw starts (same trick as the source).
  const t = (base: number, duration: number): Transition =>
    reduce
      ? { duration: 0 }
      : { duration, delay: base, ease: [0.77, 0, 0.175, 1], opacity: { duration: 0.01, delay: base } };
  const draw = {
    initial: { pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 },
    animate: { pathLength: 1, opacity: 1 },
  };

  return (
    <span
      aria-hidden="true"
      className="relative inline-grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      {!reduce && (
        <motion.span
          aria-hidden="true"
          animate={{ scale: [0.85, 1.1, 1.35], opacity: [0, 0.4, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut', times: [0, 0.25, 1] }}
          className="absolute inset-0 rounded-full border-2 border-[#10B981] will-change-transform"
        />
      )}
      <motion.svg
        viewBox="0 0 52 52"
        width={size}
        height={size}
        fill="none"
        className="overflow-visible"
        aria-hidden="true"
        initial={reduce ? false : { scale: 1 }}
        animate={reduce ? undefined : { scale: [1, 1.08, 1] }}
        transition={reduce ? undefined : { duration: 0.35, delay: 0.62, times: [0, 0.4, 1], ease: 'easeOut' }}
      >
        <motion.circle
          cx="26"
          cy="26"
          r="24"
          fill={GREEN}
          initial={reduce ? { opacity: 0.14, scale: 1 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 0.14, scale: 1 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', duration: 0.5, bounce: 0.2, delay: 0.28 }}
        />
        <motion.circle
          cx="26"
          cy="26"
          r="24"
          stroke={GREEN}
          strokeWidth="2.5"
          strokeLinecap="round"
          transform="rotate(-90 26 26)"
          {...draw}
          transition={t(0, 0.5)}
        />
        <motion.path
          d="M15.5 27l7 7 14-15"
          stroke={GREEN}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...draw}
          transition={t(0.42, 0.32)}
        />
        {!reduce && (
          <>
            <motion.circle
              cx="26"
              cy="26"
              r="24"
              stroke={GREEN}
              strokeWidth="1.5"
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: [0, 0.5, 0], scale: [1, 1, 1.4] }}
              transition={{ duration: 0.7, delay: 0.6, times: [0, 0.1, 1], ease: 'easeOut' }}
            />
            {RAYS.map((r, i) => (
              <motion.line
                key={i}
                {...r}
                stroke={GREEN}
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, pathOffset: 0, opacity: 0 }}
                animate={{ pathLength: [0, 0, 1, 1], pathOffset: [0, 0, 0, 1], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.5, delay: 0.62, times: [0, 0.02, 0.45, 1], ease: 'easeOut' }}
              />
            ))}
          </>
        )}
      </motion.svg>
    </span>
  );
}
