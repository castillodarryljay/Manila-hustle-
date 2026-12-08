import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { hasNewerBuildId, VersionManifest } from '../game/updateCheck';

export { hasNewerBuildId };
export type { VersionManifest };

export const APP_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
export const APP_BUILD_ID =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev-local';
export const APP_BUILD_TIME =
  typeof __APP_BUILD_TIME__ !== 'undefined' ? __APP_BUILD_TIME__ : '';

export interface AppUpdateState {
  currentVersion: string;
  currentBuildId: string;
  remoteBuildId: string | null;
  updateAvailable: boolean;
  offlineReady: boolean;
  checking: boolean;
  dismissed: boolean;
  lastCheckMessage: string | null;
  checkForUpdates: () => Promise<boolean>;
  dismissBanner: () => void;
  applyUpdateSafely: (onBeforeReload?: () => void) => Promise<void>;
}

const POLL_INTERVAL_MS = 3 * 60 * 1000;

export function useAppUpdate(): AppUpdateState {
  const [swNeedsRefresh, setSwNeedsRefresh] = useState(false);
  const [remoteBuildId, setRemoteBuildId] = useState<string | null>(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [checking, setChecking] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [lastCheckMessage, setLastCheckMessage] = useState<string | null>(null);

  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  const checkVersionManifest = useCallback(async (manual = false): Promise<boolean> => {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return false;
    }
    if (!navigator.onLine) {
      if (manual) {
        setLastCheckMessage('Offline right now — connect to internet to check for updates.');
      }
      return false;
    }

    setChecking(true);
    try {
      // Also nudge any registered service worker to check for new assets
      if (swRegRef.current) {
        swRegRef.current.update().catch(() => {});
      }

      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        },
      });
      if (!res.ok) {
        if (manual) {
          setLastCheckMessage('Could not reach update server. Try again in a moment.');
        }
        return false;
      }

      const data = (await res.json()) as Partial<VersionManifest>;
      if (hasNewerBuildId(APP_BUILD_ID, data.buildId)) {
        setRemoteBuildId(String(data.buildId));
        setDismissed(false);
        setLastCheckMessage(`New build ${data.buildId} is ready to install!`);
        return true;
      }

      if (manual) {
        setLastCheckMessage(`You are up to date (v${APP_VERSION} · ${APP_BUILD_ID}).`);
      }
      return false;
    } catch {
      if (manual) {
        setLastCheckMessage('Update check failed — still playable offline.');
      }
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register prompt-mode PWA service worker so updates wait for safe player save & reload
    try {
      updateSwFnRef.current = registerSW({
        immediate: true,
        onNeedRefresh() {
          setSwNeedsRefresh(true);
          setDismissed(false);
        },
        onOfflineReady() {
          setOfflineReady(true);
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            swRegRef.current = registration;
          }
        },
      });
    } catch {
      // Safe fallback in environments without SW support
    }

    // Check /version.json shortly after mount, on tab focus, and every 3 minutes
    const initialTimer = window.setTimeout(() => {
      void checkVersionManifest(false);
    }, 3500);

    const intervalId = window.setInterval(() => {
      void checkVersionManifest(false);
    }, POLL_INTERVAL_MS);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkVersionManifest(false);
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [checkVersionManifest]);

  const updateAvailable =
    swNeedsRefresh || hasNewerBuildId(APP_BUILD_ID, remoteBuildId);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
  }, []);

  const applyUpdateSafely = useCallback(
    async (onBeforeReload?: () => void) => {
      // 1. Always flush live progress & settings to localStorage FIRST!
      try {
        onBeforeReload?.();
      } catch {
        // Continue update even if callback throws
      }

      // 2. Activate waiting PWA service worker if available
      if (swNeedsRefresh && updateSwFnRef.current) {
        try {
          await updateSwFnRef.current(true);
          return;
        } catch {
          // Fall through to hard reload
        }
      }

      // 3. Clear stale non-essential caches? Wait — Workbox handles precache cleanup on SW update,
      // and reloading cleanly fetches the new index.html + JS chunks while localStorage stays 100% intact!
      window.location.reload();
    },
    [swNeedsRefresh]
  );

  return {
    currentVersion: APP_VERSION,
    currentBuildId: APP_BUILD_ID,
    remoteBuildId,
    updateAvailable,
    offlineReady,
    checking,
    dismissed,
    lastCheckMessage,
    checkForUpdates: () => checkVersionManifest(true),
    dismissBanner,
    applyUpdateSafely,
  };
}
