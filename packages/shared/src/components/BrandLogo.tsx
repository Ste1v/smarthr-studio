import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, inverted = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{
          background: inverted
            ? 'linear-gradient(135deg, var(--brand-accent), #34d399)'
            : 'linear-gradient(135deg, var(--brand-primary), var(--brand-accent))',
          boxShadow: '0 4px 12px rgba(46, 42, 133, 0.22)',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 7.5C5 6.11929 6.11929 5 7.5 5H11.5C12.8807 5 14 6.11929 14 7.5V16.5C14 17.8807 12.8807 19 11.5 19H7.5C6.11929 19 5 17.8807 5 16.5V7.5Z"
            fill="white"
            fillOpacity="0.95"
          />
          <circle cx="17.5" cy="8" r="2.5" fill="white" fillOpacity="0.88" />
          <path
            d="M15 15.5C15 13.8431 16.3431 12.5 18 12.5H18.5C19.3284 12.5 20 13.1716 20 14V17.5C20 18.3284 19.3284 19 18.5 19H15V15.5Z"
            fill="white"
            fillOpacity="0.72"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight" dir="ltr">
          <span
            className="font-semibold text-[15px] tracking-tight"
            style={{ color: inverted ? '#FFFFFF' : 'var(--text-primary)' }}
          >
            SmartHR <span style={{ color: 'var(--brand-accent)' }}>Studio</span>
          </span>
        </div>
      )}
    </div>
  );
};
