import React, { useEffect, useState } from 'react';

export const SplashScreen: React.FC = () => {
  const [fading, setFading] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const [scaled, setScaled] = useState(false);

  useEffect(() => {
    // Trigger gentle emblem scale-up on first animation frame
    const raf = requestAnimationFrame(() => {
      setScaled(true);
    });

    // Stay visible for 2.0 seconds (2000ms), then fade out over 0.3 seconds
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 2000);

    const unmountTimer = window.setTimeout(() => {
      setUnmounted(true);
    }, 2350);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (unmounted) return null;

  return (
    <div
      aria-hidden={fading}
      className={`fixed inset-0 z-[100] bg-[#0A0D12] flex flex-col items-center justify-center px-6 text-center transition-opacity duration-300 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Glowing Emerald Poker-Lens Emblem */}
      <div
        className={`relative mb-6 transition-transform duration-[1800ms] ease-out motion-reduce:transition-none ${
          scaled ? 'scale-100' : 'scale-90'
        }`}
      >
        <div
          className="absolute -inset-4 rounded-full bg-emerald-500/20 blur-2xl pointer-events-none"
          aria-hidden="true"
        />
        <img
          src="/icon.svg"
          alt="Hold 'Em Lens Emblem"
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[26px] shadow-2xl border border-emerald-500/25"
        />
      </div>

      {/* Title, Subtitle & Creator Credit */}
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-100">
        Hold &apos;Em Lens
      </h1>
      <p className="text-sm font-medium text-slate-400 mt-1.5">
        Know When to Fold &apos;Em
      </p>
      <p className="text-sm font-semibold text-emerald-400 mt-1">
        By: Ethan&apos;s Edits
      </p>
    </div>
  );
};
