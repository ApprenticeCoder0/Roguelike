import React from 'react';
import { Download, Share2, WifiOff, X } from 'lucide-react';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import { triggerUiTick } from './grimoire/AbyssalPrimitives';

export const PWAInstallButton: React.FC<{
  pwa: PWAInstallState;
  compact?: boolean;
  className?: string;
}> = ({ pwa, compact = false, className = '' }) => {
  const showButton = !pwa.isInstalled && (pwa.canInstall || pwa.isIos);
  if (!showButton) return null;

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => {
          triggerUiTick('select');
          void pwa.triggerInstall();
        }}
        title={
          pwa.isIos
            ? 'Como instalar na Tela de Início (iOS)'
            : 'Instalar Magic Survival como Aplicativo'
        }
        className={`px-2.5 py-2 bg-[#17120e] border-2 border-[#7ac78f] hover:border-[#f3d078] text-[#7ac78f] hover:text-[#f3d078] flex items-center gap-1.5 cursor-pointer transition-colors ${className}`}
        style={{ boxShadow: 'inset 0 2px 0 #1f3325, 0 3px 0 #050403' }}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="font-pixel-title text-[8px] whitespace-nowrap">
          {compact ? 'APP' : 'INSTALAR APP'}
        </span>
      </button>

      {pwa.showIosHelp && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#070504]/85"
          role="dialog"
          aria-modal="true"
          aria-label="Instalar no iPhone ou iPad"
        >
          <div className="grimoire-folio max-w-sm w-full p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#33271e] pb-2">
              <div className="font-pixel-title text-[10px] text-[#f3d078] flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-[#7ac78f]" />
                <span>INSTALAR NO IPHONE / IPAD</span>
              </div>
              <button
                type="button"
                aria-label="Fechar instruções de instalação"
                onClick={() => pwa.setShowIosHelp(false)}
                className="w-8 h-8 bg-[#4f1412] border-2 border-[#c89d54] text-[#fff8eb] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="font-pixel text-lg text-[#e8dcc8] space-y-1.5 leading-snug">
              <li>1. Toque no botão Compartilhar do Safari (ícone com seta para cima).</li>
              <li>2. Role e toque em <strong className="text-[#f3d078]">Adicionar à Tela de Início</strong>.</li>
              <li>3. Confirme em <strong className="text-[#7ac78f]">Adicionar</strong> para abrir em tela cheia.</li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ isOffline: boolean }> = ({ isOffline }) => {
  if (!isOffline) return null;
  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-[75] px-3 py-1 bg-[#2b1412]/95 border-2 border-[#c89d54] flex items-center gap-1.5 pointer-events-none"
      style={{ bottom: 'max(0.5rem, calc(var(--safe-bottom) + var(--netlify-safe-bottom)))' }}
    >
      <WifiOff className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />
      <span className="font-pixel text-sm text-[#fff5e4]">
        Modo Offline — partida salva localmente
      </span>
    </div>
  );
};
