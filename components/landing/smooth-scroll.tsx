"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "framer-motion";

/**
 * Lenis smooth scrolling for marketing pages. Anchor links (#products, #circle…)
 * glide to their section, offset so the sticky nav doesn't cover the heading.
 *
 * Reduced motion: wheel smoothing is off and anchor jumps are instant; Framer keeps
 * fades but skips movement. The component tree stays the same either way, so the
 * server render and the first client render always match.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduce = Boolean(useReducedMotion());

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        smoothWheel: !reduce,
        anchors: { offset: -96, immediate: reduce },
      }}
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ReactLenis>
  );
}
