import React, { useEffect, useState } from 'react';
import { Download, ShieldAlert, Sparkles, X } from 'lucide-react';
import { useI18n } from '@smarthr/shared';

const GRACE_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const WIN_FALLBACK_URL =
  'https://github.com/Ste1v/smarthr-studio/releases/latest/download/SmartHR-Studio-Setup.exe';
const MAC_ARM64_FALLBACK_URL =
  'https://github.com/Ste1v/smarthr-studio/releases/latest/download/SmartHR-Studio-arm64.dmg';
const MAC_X64_FALLBACK_URL =
  'https://github.com/Ste1v/smarthr-studio/releases/latest/download/SmartHR-Studio-x64.dmg';

function isTrustedReleaseUrl(raw?: string): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    return (
      (parsed.hostname === 'github.com' && parsed.pathname.startsWith('/Ste1v/smarthr-studio/')) ||
      parsed.hostname === 'objects.githubusercontent.com'
    );
  } catch {
    return false;
  }
}

function parseSemver(raw: string): [number, number, number] {
  const clean = raw.replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(latest: string, current: string): boolean {
  const [la, lb, lc] = parseSemver(latest);
  const [ca, cb, cc] = parseSemver(current);
  if (la !== ca) return la > ca;
  if (lb !== cb) return lb > cb;
  return lc > cc;
}

function isSecurityOrMandatoryRelease(name: string, body: string): boolean {
  const text = `${name}\n${body}`;
  return /(\[SECURITY\]|\[MANDATORY\]|\[REQUIRED\]|security\s+(fix|patch|update)|vulnerability|CVE-\d{4}|ثغرة|تحديث\s*أمني|إجباري)/i.test(
    text
  );
}

interface UpdateInfo {
  tag: string;
  downloadUrl: string;
  mandatory: boolean;
  isSecurity: boolean;
  daysLeft: number;
}

export const UpdateNotifier: React.FC = () => {
  const { t } = useI18n();
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const desktopMeta = typeof window !== 'undefined' ? window.smartHRDesktop : undefined;
    // Desktop Electron runtime sets window.smartHRDesktop; pure browser /app updates automatically
    if (!desktopMeta?.version) return;

    const currentVersion = desktopMeta.version;
    const isMac = desktopMeta.platform === 'darwin';
    const isIntelMac = isMac && desktopMeta.arch === 'x64';
    let mounted = true;

    fetch('https://api.github.com/repos/Ste1v/smarthr-studio/releases/latest')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            tag_name?: string;
            name?: string;
            body?: string;
            html_url?: string;
            assets?: Array<{ name?: string; browser_download_url?: string }>;
          } | null
        ) => {
          if (!mounted || !data?.tag_name) return;
          if (!isNewerVersion(data.tag_name, currentVersion)) return;

          const storageKey = `smarthr_update_first_seen_${data.tag_name}`;
          let firstSeen = Number(localStorage.getItem(storageKey) || 0);
          if (!firstSeen) {
            firstSeen = Date.now();
            localStorage.setItem(storageKey, String(firstSeen));
          }

          const elapsedMs = Date.now() - firstSeen;
          const expiredGrace = elapsedMs >= GRACE_DAYS_MS;
          const daysLeft = Math.max(1, Math.ceil((GRACE_DAYS_MS - elapsedMs) / (24 * 60 * 60 * 1000)));
          const isSecurity = isSecurityOrMandatoryRelease(data.name || '', data.body || '');

          const assets = data.assets || [];
          const preferredAsset = isMac
            ? assets.find((a) => a.name?.endsWith(isIntelMac ? 'x64.dmg' : 'arm64.dmg')) ||
              assets.find((a) => a.name?.endsWith('.dmg'))
            : assets.find((a) => a.name?.endsWith('.exe'));

          const macFallback = isIntelMac ? MAC_X64_FALLBACK_URL : MAC_ARM64_FALLBACK_URL;
          const candidateDownloadUrl = isTrustedReleaseUrl(preferredAsset?.browser_download_url)
            ? preferredAsset!.browser_download_url
            : isTrustedReleaseUrl(data.html_url)
              ? data.html_url
              : isMac
                ? macFallback
                : WIN_FALLBACK_URL;

          setUpdateInfo({
            tag: data.tag_name,
            downloadUrl: candidateDownloadUrl,
            mandatory: isSecurity || expiredGrace,
            isSecurity,
            daysLeft,
          });
        }
      )
      .catch(() => {
        // Offline or GitHub API unreachable — do not block startup
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (!updateInfo) return null;

  if (updateInfo.mandatory) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div className="hr-card w-full max-w-md p-6 sm:p-7 space-y-5 text-start">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--status-danger-bg)',
                color: 'var(--status-danger-text)',
              }}
            >
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.desktop.updateMandatoryTitle}
              </h2>
              <p dir="ltr" className="text-xs font-semibold rtl:text-right" style={{ color: 'var(--brand-primary)' }}>
                {updateInfo.tag}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {updateInfo.isSecurity
              ? t.desktop.updateMandatorySecurityDesc
              : t.desktop.updateMandatoryExpiredDesc}
          </p>

          <a
            href={updateInfo.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hr-btn-primary w-full py-3 text-sm inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>
              {t.desktop.updateDownloadBtn} ({updateInfo.tag})
            </span>
          </a>
        </div>
      </div>
    );
  }

  if (dismissed) return null;

  return (
    <div
      className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-3 text-xs"
      style={{
        backgroundColor: 'var(--brand-primary-soft)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-primary)' }} />
        <span className="font-semibold">
          {t.desktop.updateAvailableTitle} ({updateInfo.tag})
        </span>
        <span className="hidden sm:inline" style={{ color: 'var(--text-secondary)' }}>
          — {t.desktop.updateAvailableDesc} ({t.desktop.updateGraceRemaining} {updateInfo.daysLeft}{' '}
          {t.desktop.daysUnit})
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          href={updateInfo.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hr-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t.desktop.updateDownloadBtn}</span>
        </a>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t.desktop.updateLaterBtn}
          className="hr-btn-secondary p-1.5 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
