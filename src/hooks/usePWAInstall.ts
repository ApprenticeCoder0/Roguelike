import { useCallback, useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const matchStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return Boolean(matchStandalone || iosStandalone);
}

function checkIsIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua);
}

export interface PWAInstallState {
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  isOffline: boolean;
  showIosHelp: boolean;
  setShowIosHelp: (open: boolean) => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'ios' | 'unavailable'>;
}

export function usePWAInstall(): PWAInstallState {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => checkIsStandalone());
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [showIosHelp, setShowIosHelp] = useState(false);
  const isIos = checkIsIos();

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      promptRef.current = e as BeforeInstallPromptEvent;
      setCanInstall(true);
    };

    const onAppInstalled = () => {
      promptRef.current = null;
      setCanInstall(false);
      setIsInstalled(true);
      setShowIosHelp(false);
    };

    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return 'unavailable' as const;
    const deferred = promptRef.current;
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === 'accepted') {
        promptRef.current = null;
        setCanInstall(false);
      }
      return choice.outcome;
    }
    if (isIos) {
      setShowIosHelp(true);
      return 'ios' as const;
    }
    return 'unavailable' as const;
  }, [isInstalled, isIos]);

  return {
    canInstall,
    isInstalled,
    isIos,
    isOffline,
    showIosHelp,
    setShowIosHelp,
    triggerInstall,
  };
}
