"use client";

import { useEffect, useState } from "react";

const DEFAULT_FEATURES = [
  "Job-Work Challans",
  "OCR Lot Capture",
  "Wastage Holds",
  "GST ITC-04 Sync",
] as const;

export function FeatureFlipText({
  items = DEFAULT_FEATURES,
  intervalMs = 2600,
  className = "",
}: {
  items?: readonly string[];
  intervalMs?: number;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (items.length <= 1) return;

    let timeoutId: number | undefined;
    const intervalId = window.setInterval(() => {
      setVisible(false);
      timeoutId = window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % items.length);
        setVisible(true);
      }, 220);
    }, intervalMs);

    return () => {
      window.clearInterval(intervalId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [items.length, intervalMs]);

  const current = items[index] ?? "";

  return (
    <span
      aria-live="polite"
      style={{ perspective: "900px" }}
      className={`inline-grid align-bottom ${className}`}
    >
      <span
        key={`${index}-${current}`}
        style={{
          transformStyle: "preserve-3d",
          transformOrigin: "50% 100%",
          transform: visible
            ? "rotateX(0deg) translateY(0px)"
            : "rotateX(-75deg) translateY(8px)",
          opacity: visible ? 1 : 0,
          transition:
            "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease",
        }}
        className="text-liquid-gradient inline-block whitespace-nowrap"
      >
        {current}
      </span>
    </span>
  );
}
