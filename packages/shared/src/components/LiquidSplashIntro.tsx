import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { useI18n } from '../i18n/I18nProvider';

const INTRO_SESSION_KEY = 'smarthr_intro_seen';

/**
 * Cinematic first-visit Liquid Glass splash intro.
 * Runs once per browser session (~1.5s), respects prefers-reduced-motion,
 * and can be dismissed immediately on click.
 */
export const LiquidSplashIntro: React.FC = () => {
  const { t, dir } = useI18n();
  const isRtl = dir === 'rtl';
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return false;
      }
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage restrictions
    }

    const exitTimer = window.setTimeout(() => setExiting(true), 1150);
    const hideTimer = window.setTimeout(() => setVisible(false), 1580);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  const dismissNow = () => {
    setExiting(true);
    window.setTimeout(() => setVisible(false), 260);
  };

  return (
    <div
      role="presentation"
      onClick={dismissNow}
      className="fixed inset-0 z-[120] flex items-center justify-center cursor-pointer select-none"
      style={{
        background: 'var(--bg-app)',
        backdropFilter: 'blur(32px) saturate(190%)',
        WebkitBackdropFilter: 'blur(32px) saturate(190%)',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.035)' : 'scale(1)',
        transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Subtle behind-emblem ambient halos */}
      <div
        aria-hidden="true"
        className="absolute w-[380px] h-[380px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, var(--orb-1) 0%, transparent 66%)',
          filter: 'blur(38px)',
          transform: 'translate(-22%, -18%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute w-[340px] h-[340px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, var(--orb-2) 0%, transparent 66%)',
          filter: 'blur(38px)',
          transform: 'translate(24%, 20%)',
        }}
      />

      {/* Frosted Liquid Glass capsule */}
      <div
        className="relative overflow-hidden px-9 py-7 flex flex-col items-center text-center max-w-sm mx-4"
        style={{
          borderRadius: '28px',
          background: 'var(--glass-bg-strong)',
          backdropFilter: 'blur(26px) saturate(190%)',
          WebkitBackdropFilter: 'blur(26px) saturate(190%)',
          border: '1px solid var(--glass-border)',
          boxShadow: 'var(--glass-highlight), 0 24px 60px rgba(15, 23, 42, 0.14), 0 0 0 1px var(--glass-outer-ring)',
          animation: 'hrIntroScaleIn 620ms cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        {/* Specular liquid light sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2"
          style={{
            background:
              'linear-gradient(105deg, transparent 15%, rgba(255, 255, 255, 0.65) 50%, transparent 85%)',
            animation: 'hrIntroSweep 1100ms cubic-bezier(0.22, 1, 0.36, 1) 180ms both',
          }}
        />

        <div className="relative z-10 scale-110 mb-3">
          <BrandLogo />
        </div>

        <p
          className="relative z-10 text-xs font-medium max-w-[260px] leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          {t.brand.tagline}
        </p>

        {/* Minimal liquid sheen bar */}
        <div
          className="relative z-10 mt-5 w-28 h-1 rounded-full overflow-hidden"
          style={{ background: 'rgba(15, 23, 42, 0.08)' }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: '100%',
              background: 'linear-gradient(90deg, var(--brand-primary), var(--brand-accent))',
              transformOrigin: isRtl ? 'right center' : 'left center',
              animation: 'hrIntroScaleIn 900ms cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          />
        </div>
      </div>
    </div>
  );
};
