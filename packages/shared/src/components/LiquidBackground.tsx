import React from 'react';

/**
 * GPU-friendly full-viewport Liquid Aurora backdrop.
 * Uses pre-feathered radial gradients (avoiding heavy animated CSS filter:blur)
 * so every translucent glass surface refracts living color depth at 60fps.
 */
export const LiquidBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{ background: 'var(--bg-canvas)' }}
    >
      <div
        className="hr-orb-1 absolute -top-44 -right-32 w-[720px] h-[720px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, var(--orb-1) 0%, rgba(0,0,0,0) 62%)',
        }}
      />

      <div
        className="hr-orb-2 absolute top-[14%] -left-40 w-[680px] h-[680px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, var(--orb-2) 0%, rgba(0,0,0,0) 64%)',
        }}
      />

      <div
        className="hr-orb-3 absolute -bottom-48 left-[22%] w-[740px] h-[740px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, var(--orb-3) 0%, rgba(0,0,0,0) 64%)',
        }}
      />

      <div
        className="hr-orb-4 absolute bottom-[6%] -right-28 w-[580px] h-[580px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, var(--orb-4) 0%, rgba(0,0,0,0) 64%)',
        }}
      />
    </div>
  );
};
