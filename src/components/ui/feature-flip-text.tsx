"use client";

import { useEffect, useState } from "react";

interface FeatureFlipTextProps {
  items: readonly string[];
  intervalMs?: number;
  className?: string;
}

export function FeatureFlipText({
  items,
  intervalMs = 2600,
  className = "",
}: FeatureFlipTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!items.length) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [items, intervalMs]);

  if (!items.length) return null;

  return (
    <span
      key={index}
      className={`inline-block animate-feature-flip text-sky-300 ${className}`}
    >
      {items[index]}
    </span>
  );
}
