import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  BookOpen,
  Maximize2,
  Minimize2,
  Sparkles,
  Smartphone,
  Sliders,
} from 'lucide-react';
import { sound, type AudioChannel, type AudioSettingsState } from '../game/audio';
import { gamepad } from '../game/gamepad';
import { FONT_SCALE_OPTIONS, type FontScalePreset } from '../game/uiSettings';
import {
  CAMERA_ZOOM_MAX,
  CAMERA_ZOOM_MIN,
  CAMERA_ZOOM_PRESETS,
  DEFAULT_UX_SETTINGS,
  sanitizeCameraZoom,
  type GraphicsQuality,
  type UserUxSettings,
} from '../game/uxSettings';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import { PWAInstallButton } from './PWAInstallButton';
import {
  ArcaneSealSwitch,
  GrimoireFolio,
  GrimoireTabNav,
  PixelAudioIcon,
  PixelGearIcon,
  PixelPadIcon,
  PixelSpellGlyph,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';
import { MusicNowPlaying } from './MusicNowPlaying';

interface SettingsModalProps {
  onClose: () => void;
  showDamageNumbers: boolean;
  onToggleDamageNumbers: () => void;
  screenShakeEnabled: boolean;
  onToggleScreenShake: () => void;
  virtualJoystickEnabled: boolean;
  onToggleVirtualJoystick: () => void;
  fontScale: FontScalePreset;
  onChangeFontScale: (next: FontScalePreset) => void;
  uxSettings?: UserUxSettings;
  onChangeUxSettings?: (next: UserUxSettings) => void;
  fullscreenSupported?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  pwa?: PWAInstallState;
  onOpenTutorial?: () => void;
}

type SettingsTab = 'audio' | 'hud' | 'controls';

const KEY_BINDINGS = [
  { key: 'WASD / Setas', action: 'Movimentação do Receptáculo' },
  { key: 'ESPAÇO / Q', action: 'Disparar Habilidade Ativa da Classe' },
  { key: 'K', action: 'Abrir Mercado Negro (Aprimorar / Reciclar)' },
  { key: 'B', action: 'Abrir Grimório Arcano & Laboratório' },
  { key: 'V (Elementalista)', action: 'Contratos Espirituais' },
  { key: 'E / 1 / 2 (Masmorra)', action: 'Interagir com Baús/Portais e Poções' },
  { key: 'M', action: 'Alternar Áudio Mestre rapidamente' },
  { key: 'ESC / P', action: 'Pausar / Retomar Expedição' },
];

const GAMEPAD_BINDINGS = [
  { ps: 'Analógico Esq. / D-Pad', xbox: 'LS / D-Pad', action: 'Mover Personagem / Navegar Menus' },
  { ps: 'Analógico Direito', xbox: 'RS', action: 'Mirar na Masmorra / Rolar Listas nos Menus' },
  { ps: '✕ (Cruz)', xbox: 'A', action: 'Confirmar Carta / Interagir / Avançar' },
  { ps: '○ (Círculo)', xbox: 'B', action: 'Voltar / Fechar Modal / Cancelar' },
  { ps: '△ (Triângulo) ou R2', xbox: 'Y ou RT', action: 'Disparar Habilidade Ativa da Classe' },
  { ps: '□ (Quadrado)', xbox: 'X', action: 'Atacar na Masmorra / Contratos Espirituais' },
  { ps: 'L1 / R1', xbox: 'LB / RB', action: 'Mercado / Grimório (Masmorra: Poções 1-2 · Menus: Abas)' },
  { ps: 'Options', xbox: 'Menu / Start', action: 'Pausar / Retomar Partida' },
];

interface AudioMixerChannelRowProps {
  id: 'master' | AudioChannel;
  label: string;
  description: string;
  enabled: boolean;
  volume: number;
  accent: 'emerald' | 'gold' | 'crimson';
  mutedMaster?: boolean;
  icon: React.ReactNode;
  onToggle: () => void;
  onChangeVolume: (next: number) => void;
  onPreview: () => void;
}

const AudioMixerChannelRow: React.FC<AudioMixerChannelRowProps> = ({
  id,
  label,
  description,
  enabled,
  volume,
  accent,
  mutedMaster = false,
  icon,
  onToggle,
  onChangeVolume,
  onPreview,
}) => {
  const pct = Math.round(volume * 100);
  const accentColor =
    accent === 'gold' ? '#f3d078' : accent === 'crimson' ? '#c43c35' : '#7ac78f';
  const effectiveActive = enabled && !mutedMaster;

  return (
    <div className="instrument-bar px-3 py-2 space-y-1.5">
      <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[180px]">
          <div
            className="w-8 h-8 bg-[#0a0807] border-2 flex items-center justify-center shrink-0"
            style={{ borderColor: effectiveActive ? accentColor : '#3d2e24' }}
          >
            {icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-pixel-ui text-xs sm:text-sm text-[#e8dcc8] leading-tight break-words">
              {label}
            </div>
            <div className="font-pixel text-sm sm:text-base text-[#9e8f7a] leading-tight break-words">
              {description}
            </div>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={`Alternar ${label}`}
          data-testid={`toggle-audio-${id}`}
          onClick={() => {
            triggerUiTick('toggle');
            onToggle();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 border-2 cursor-pointer shrink-0 ml-auto sm:ml-0 transition-colors"
          style={{
            backgroundColor: enabled
              ? accent === 'gold'
                ? '#3d2e16'
                : accent === 'crimson'
                ? '#4f1412'
                : '#143320'
              : '#120d0a',
            borderColor: enabled ? accentColor : '#4d3b2d',
            boxShadow: 'inset 0 2px 0 rgba(0,0,0,0.45), 0 3px 0 #050403',
          }}
        >
          <span
            aria-hidden="true"
            className="w-8 h-4 bg-[#090705] border border-[#4d3b2d] relative flex items-center px-0.5"
          >
            <span
              className="w-3 h-2.5 transition-transform duration-100"
              style={{
                backgroundColor: enabled ? accentColor : '#6e5644',
                transform: enabled ? 'translateX(14px)' : 'translateX(0px)',
              }}
            />
          </span>
          <span
            className="font-pixel-ui text-[11px] min-w-[52px] text-center"
            style={{ color: enabled ? accentColor : '#9e8f7a' }}
          >
            {enabled ? 'Ativo' : 'Mudo'}
          </span>
        </button>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            const next = Math.max(0, Math.round((volume - 0.1) * 100) / 100);
            onChangeVolume(next);
            sound.playUiTick('slider');
          }}
          disabled={!effectiveActive || pct <= 0}
          aria-label={`Diminuir volume de ${label}`}
          className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          -
        </button>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={pct}
          disabled={!effectiveActive}
          aria-label={`Volume de ${label}`}
          data-testid={`slider-audio-${id}`}
          onChange={(e) => {
            const next = Number(e.target.value) / 100;
            onChangeVolume(next);
            sound.playUiTick('slider');
          }}
          className="pixel-slider flex-1 min-w-[96px]"
        />

        <button
          type="button"
          onClick={() => {
            const next = Math.min(1, Math.round((volume + 0.1) * 100) / 100);
            onChangeVolume(next);
            sound.playUiTick('slider');
          }}
          disabled={!effectiveActive || pct >= 100}
          aria-label={`Aumentar volume de ${label}`}
          className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          +
        </button>

        <span
          data-testid={`value-audio-${id}`}
          className="font-pixel-ui text-xs font-bold tabular-nums min-w-[40px] text-right shrink-0"
          style={{ color: effectiveActive ? accentColor : '#6e5644' }}
        >
          {pct}%
        </span>

        <button
          type="button"
          onClick={onPreview}
          disabled={!effectiveActive || pct <= 0}
          aria-label={`Testar som de ${label}`}
          data-testid={`test-audio-${id}`}
          className="px-2.5 py-1 pixel-btn-stone font-pixel-ui text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 ml-auto sm:ml-0"
        >
          {effectiveActive && pct > 0 ? (
            <Volume2 className="w-3 h-3 text-[#f3d078]" />
          ) : (
            <VolumeX className="w-3 h-3 text-[#6e5644]" />
          )}
          <span>Ouvir</span>
        </button>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  showDamageNumbers,
  onToggleDamageNumbers,
  screenShakeEnabled,
  onToggleScreenShake,
  virtualJoystickEnabled,
  onToggleVirtualJoystick,
  fontScale,
  onChangeFontScale,
  uxSettings = DEFAULT_UX_SETTINGS,
  onChangeUxSettings,
  fullscreenSupported = false,
  isFullscreen = false,
  onToggleFullscreen,
  pwa,
  onOpenTutorial,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [audioSettings, setAudioSettings] = useState<AudioSettingsState>(() =>
    sound.getSettings()
  );
  const [padStatus, setPadStatus] = useState(() => gamepad.poll(0));

  useEffect(() => {
    const unsub = sound.subscribeSettings((next) => setAudioSettings(next));
    const padInterval = window.setInterval(() => {
      setPadStatus(gamepad.poll(0));
    }, 350);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        triggerUiTick('cancel');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => {
      unsub();
      window.clearInterval(padInterval);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [onClose]);

  const updateUx = (updater: (prev: UserUxSettings) => UserUxSettings) => {
    if (!onChangeUxSettings) return;
    onChangeUxSettings(updater(uxSettings));
  };

  const activeChannelsCount =
    (!audioSettings.isMuted ? 1 : 0) +
    (audioSettings.ambientEnabled ? 1 : 0) +
    (audioSettings.natureEnabled ? 1 : 0) +
    (audioSettings.sfxEnabled ? 1 : 0) +
    (audioSettings.uiEnabled ? 1 : 0);

  const hudActiveCount =
    (showDamageNumbers ? 1 : 0) +
    (screenShakeEnabled ? 1 : 0) +
    (virtualJoystickEnabled ? 1 : 0) +
    (uxSettings.compactHud ? 1 : 0) +
    (uxSettings.reducedMotion ? 1 : 0);

  const touchSizePct = Math.round(uxSettings.touchControls.size * 100);
  const touchOpacityPct = Math.round(uxSettings.touchControls.opacity * 100);
  const touchDeadzonePct = Math.round(uxSettings.touchControls.deadzone * 100);
  const cameraZoomPct = Math.round(sanitizeCameraZoom(uxSettings.cameraZoom) * 100);
  const padDeadzonePct = Math.round(uxSettings.gamepadSettings.deadzone * 100);
  const padSensLabel = `${uxSettings.gamepadSettings.stickSensitivity.toFixed(2)}x`;

  const footerContent = (
    <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
      <span className="font-pixel text-sm sm:text-lg text-[#9e8f7a] tabular-nums">
        Geral:{' '}
        <strong className="text-[#e8dcc8]">
          {audioSettings.isMuted ? 'Mudo' : `${Math.round(audioSettings.masterVolume * 100)}%`}
        </strong>{' '}
        · Zoom:{' '}
        <strong className="text-[#7ac78f]">{cameraZoomPct}%</strong>{' '}
        · Qualidade:{' '}
        <strong className="text-[#f3d078]">
          {uxSettings.graphicsQuality === 'low'
            ? 'Baixa'
            : uxSettings.graphicsQuality === 'medium'
            ? 'Média'
            : 'Alta'}
        </strong>
      </span>

      <div className="flex flex-wrap items-center gap-2 ml-auto">
        {activeTab === 'audio' && (
          <button
            type="button"
            data-testid="reset-audio-defaults"
            onClick={() => {
              sound.resetSettings();
              triggerUiTick('confirm');
            }}
            className="px-3.5 py-2 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#c7b8a0] hover:text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrões</span>
          </button>
        )}

        {activeTab !== 'audio' && onChangeUxSettings && (
          <button
            type="button"
            data-testid="reset-ux-defaults"
            onClick={() => {
              onChangeUxSettings(DEFAULT_UX_SETTINGS);
              triggerUiTick('confirm');
            }}
            className="px-3.5 py-2 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#c7b8a0] hover:text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Padrões</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            triggerUiTick('cancel');
            onClose();
          }}
          className="px-5 py-2 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
        >
          Fechar Opções
        </button>
      </div>
    </div>
  );

  return (
    <GrimoireFolio
      title="Tomo de Opções"
      subtitle="Calibração de Áudio, Natureza, Interface, Combate e Atalhos"
      icon={<PixelGearIcon className="w-6 h-6" />}
      onClose={onClose}
      closeLabel="Fechar Opções"
      maxWidthClass="max-w-2xl"
      zIndexClass="z-[60]"
      footer={footerContent}
    >
      <GrimoireTabNav<SettingsTab>
        activeId={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Categorias do Tomo de Opções"
        items={[
          {
            id: 'audio',
            label: 'Áudio',
            icon: <PixelAudioIcon className="w-4 h-4" muted={audioSettings.isMuted} />,
            badge: `${activeChannelsCount}/5`,
          },
          {
            id: 'hud',
            label: 'Combate & HUD',
            icon: <PixelSpellGlyph kind="arcane" className="w-4 h-4" />,
            badge: `${hudActiveCount}/5`,
          },
          {
            id: 'controls',
            label: 'Controles',
            icon: <PixelPadIcon className="w-4 h-4" />,
          },
        ]}
      />

      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 space-y-2">
        {activeTab === 'audio' && (
          <div className="space-y-2">
            <AudioMixerChannelRow
              id="master"
              label="Volume Geral (Mestre)"
              description="Controla a saída global de todos os canais do jogo"
              enabled={!audioSettings.isMuted}
              volume={audioSettings.masterVolume}
              accent="emerald"
              icon={<PixelAudioIcon className="w-5 h-5" muted={audioSettings.isMuted} />}
              onToggle={() => sound.toggleMute()}
              onChangeVolume={(v) => sound.setMasterVolume(v)}
              onPreview={() => sound.playPreviewSample('master')}
            />

            <AudioMixerChannelRow
              id="ambient"
              label="Música de Fundo (Trilha)"
              description="Trilha sonora épica com rodízio automático entre todas as faixas"
              enabled={audioSettings.ambientEnabled}
              volume={audioSettings.ambientVolume}
              accent="gold"
              mutedMaster={audioSettings.isMuted}
              icon={
                <PixelSpellGlyph
                  kind="arcane"
                  color={
                    audioSettings.ambientEnabled && !audioSettings.isMuted
                      ? '#f3d078'
                      : '#6e5644'
                  }
                  className="w-5 h-5"
                />
              }
              onToggle={() => sound.toggleAmbient()}
              onChangeVolume={(v) => sound.setAmbientVolume(v)}
              onPreview={() => sound.playPreviewSample('ambient')}
            />

            <MusicNowPlaying
              variant="panel"
              testId="settings-music-now-playing"
            />

            <AudioMixerChannelRow
              id="nature"
              label="Sons Naturais & Clima"
              description="Vento, gotas de caverna, brasas, folhas e fauna noturna"
              enabled={audioSettings.natureEnabled}
              volume={audioSettings.natureVolume}
              accent="emerald"
              mutedMaster={audioSettings.isMuted}
              icon={
                <PixelSpellGlyph
                  kind="frost"
                  color={
                    audioSettings.natureEnabled && !audioSettings.isMuted
                      ? '#7ac78f'
                      : '#6e5644'
                  }
                  className="w-5 h-5"
                />
              }
              onToggle={() => sound.toggleNature()}
              onChangeVolume={(v) => sound.setNatureVolume(v)}
              onPreview={() => sound.playPreviewSample('nature')}
            />

            <AudioMixerChannelRow
              id="sfx"
              label="Efeitos de Combate (SFX)"
              description="Magias, passos, impactos críticos, chefes e coletas"
              enabled={audioSettings.sfxEnabled}
              volume={audioSettings.sfxVolume}
              accent="crimson"
              mutedMaster={audioSettings.isMuted}
              icon={
                <PixelSpellGlyph
                  kind="zap"
                  color={
                    audioSettings.sfxEnabled && !audioSettings.isMuted
                      ? '#e05b54'
                      : '#6e5644'
                  }
                  className="w-5 h-5"
                />
              }
              onToggle={() => {
                const next = sound.toggleSfx();
                if (next) sound.playManaCollect();
              }}
              onChangeVolume={(v) => sound.setSfxVolume(v)}
              onPreview={() => sound.playPreviewSample('sfx')}
            />

            <AudioMixerChannelRow
              id="ui"
              label="Cliques & Interface (UI)"
              description="Cliques de botões, troca de abas, compras e conquistas"
              enabled={audioSettings.uiEnabled}
              volume={audioSettings.uiVolume}
              accent="gold"
              mutedMaster={audioSettings.isMuted}
              icon={<PixelGearIcon className="w-5 h-5" />}
              onToggle={() => sound.toggleUi()}
              onChangeVolume={(v) => sound.setUiVolume(v)}
              onPreview={() => sound.playPreviewSample('ui')}
            />
          </div>
        )}

        {activeTab === 'hud' && (
          <div className="space-y-3">
            {/* Fullscreen & PWA App Actions */}
            {(fullscreenSupported || (pwa && !pwa.isInstalled && (pwa.canInstall || pwa.isIos))) && (
              <div className="instrument-bar p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-pixel-ui text-xs text-[#f3d078]">
                    Tela Cheia &amp; Aplicativo
                  </div>
                  <div className="font-pixel text-sm sm:text-base text-[#9e8f7a] leading-tight">
                    Otimize a visualização em paisagem no celular ou instale como App
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {fullscreenSupported && onToggleFullscreen && (
                    <button
                      type="button"
                      data-testid="settings-fullscreen-btn"
                      onClick={() => {
                        triggerUiTick('select');
                        onToggleFullscreen();
                      }}
                      className="px-3 py-2 pixel-btn-stone font-pixel-ui text-[10px] font-bold text-[#f3d078] flex items-center gap-1.5 cursor-pointer"
                    >
                      {isFullscreen ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Sair da Tela Cheia</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Tela Cheia</span>
                        </>
                      )}
                    </button>
                  )}
                  {pwa && <PWAInstallButton pwa={pwa} />}
                </div>
              </div>
            )}

            {/* Camera Zoom & Field of View (25% - 148%) */}
            <div className="instrument-bar p-3 sm:p-3.5 space-y-2.5" data-testid="camera-zoom-section">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-pixel-ui text-xs sm:text-sm text-[#f3d078] break-words">
                    Zoom da Câmera (Visão da Partida)
                  </div>
                  <div className="font-pixel text-sm sm:text-base text-[#9e8f7a] leading-tight break-words">
                    De 25% a 148%. Porcentagens menores (25%–75%) ampliam a visão no celular como no PC
                  </div>
                </div>
                <span
                  data-testid="camera-zoom-value"
                  className="font-pixel-title text-[10px] text-[#7ac78f] tabular-nums shrink-0"
                >
                  {cameraZoomPct}%
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="camera-zoom-dec"
                  onClick={() => {
                    triggerUiTick('select');
                    updateUx((prev) => ({
                      ...prev,
                      cameraZoom: sanitizeCameraZoom(prev.cameraZoom - 0.05),
                    }));
                  }}
                  aria-label="Diminuir zoom da câmera"
                  className="w-8 h-8 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  data-testid="camera-zoom-slider"
                  min={Math.round(CAMERA_ZOOM_MIN * 100)}
                  max={Math.round(CAMERA_ZOOM_MAX * 100)}
                  step={1}
                  value={cameraZoomPct}
                  aria-label="Zoom da câmera em porcentagem"
                  onChange={(e) =>
                    updateUx((prev) => ({
                      ...prev,
                      cameraZoom: sanitizeCameraZoom(Number(e.target.value) / 100),
                    }))
                  }
                  className="pixel-slider flex-1 min-w-[120px]"
                />
                <button
                  type="button"
                  data-testid="camera-zoom-inc"
                  onClick={() => {
                    triggerUiTick('select');
                    updateUx((prev) => ({
                      ...prev,
                      cameraZoom: sanitizeCameraZoom(prev.cameraZoom + 0.05),
                    }));
                  }}
                  aria-label="Aumentar zoom da câmera"
                  className="w-8 h-8 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {CAMERA_ZOOM_PRESETS.map((preset) => {
                  const pct = Math.round(preset * 100);
                  const active = cameraZoomPct === pct;
                  const subLabel =
                    pct === 25
                      ? 'Ampla'
                      : pct === 50
                      ? 'Mobile'
                      : pct === 130
                      ? 'Padrão'
                      : pct === 148
                      ? 'Máximo'
                      : 'Visão';
                  return (
                    <button
                      key={pct}
                      type="button"
                      data-testid={`camera-zoom-preset-${pct}`}
                      aria-pressed={active}
                      onClick={() => {
                        triggerUiTick('select');
                        updateUx((prev) => ({
                          ...prev,
                          cameraZoom: preset,
                        }));
                      }}
                      className={`px-2 py-1.5 border-2 text-center cursor-pointer transition-colors min-w-0 ${
                        active
                          ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                          : 'bg-[#120d0a] border-[#3d2e24] text-[#c7b8a0] hover:border-[#8c6626] hover:text-[#e8dcc8]'
                      }`}
                    >
                      <div className="font-pixel-ui text-xs font-bold tabular-nums">{pct}%</div>
                      <div className="font-pixel text-[11px] text-[#9e8f7a] leading-none mt-0.5 truncate">
                        {subLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accessibility: Font Size Scaling */}
            <div className="instrument-bar p-3 sm:p-3.5 space-y-2.5" data-testid="font-scale-section">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-pixel-ui text-xs sm:text-sm text-[#f3d078] break-words">
                    Tamanho das Letras (Acessibilidade)
                  </div>
                  <div className="font-pixel text-sm sm:text-base text-[#9e8f7a] leading-tight break-words">
                    Ajusta textos de menus, cartas, conquistas e descrições (salvo na sua conta)
                  </div>
                </div>
                <span className="font-pixel-title text-[9px] text-[#7ac78f] shrink-0">
                  {FONT_SCALE_OPTIONS.find((o) => o.id === fontScale)?.multiplierLabel || '100%'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FONT_SCALE_OPTIONS.map((opt) => {
                  const active = opt.id === fontScale;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`font-scale-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        triggerUiTick('select');
                        onChangeFontScale(opt.id);
                      }}
                      className={`px-2 sm:px-2.5 py-2 border-2 text-left cursor-pointer transition-colors min-w-0 ${
                        active
                          ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                          : 'bg-[#120d0a] border-[#3d2e24] text-[#c7b8a0] hover:border-[#8c6626] hover:text-[#e8dcc8]'
                      }`}
                    >
                      <div className="font-pixel-ui text-xs font-bold flex flex-wrap items-center justify-between gap-1">
                        <span className="truncate">{opt.labelPt}</span>
                        <span className="text-[10px] opacity-80 shrink-0">{opt.multiplierLabel}</span>
                      </div>
                      <div className="font-pixel text-sm text-[#9e8f7a] leading-tight mt-0.5 break-words">
                        {opt.previewPt}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Graphics Quality Selector */}
            <div className="instrument-bar p-3 sm:p-3.5 space-y-2" data-testid="graphics-quality-section">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-pixel-ui text-xs sm:text-sm text-[#f3d078]">
                    Qualidade Gráfica &amp; Nitidez
                  </div>
                  <div className="font-pixel text-sm sm:text-base text-[#9e8f7a] leading-tight">
                    Controla resolução (DPR) e orçamento de partículas para manter FPS estável no celular
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'low', label: 'Baixa', desc: 'Máx. FPS · DPR 1x' },
                    { id: 'medium', label: 'Média', desc: 'Equilibrado · DPR 1.5x' },
                    { id: 'high', label: 'Alta', desc: 'Nítido · DPR 2x' },
                  ] as Array<{ id: GraphicsQuality; label: string; desc: string }>
                ).map((q) => {
                  const active = uxSettings.graphicsQuality === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      data-testid={`graphics-quality-${q.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        triggerUiTick('select');
                        updateUx((prev) => ({ ...prev, graphicsQuality: q.id }));
                      }}
                      className={`px-2 py-2 border-2 text-left cursor-pointer transition-colors min-w-0 ${
                        active
                          ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                          : 'bg-[#120d0a] border-[#3d2e24] text-[#c7b8a0] hover:border-[#8c6626] hover:text-[#e8dcc8]'
                      }`}
                    >
                      <div className="font-pixel-ui text-xs font-bold">{q.label}</div>
                      <div className="font-pixel text-xs sm:text-sm text-[#9e8f7a] leading-tight mt-0.5">
                        {q.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <ArcaneSealSwitch
              label="HUD Compacto em Combate"
              description="Reduz largura dos painéis no topo para liberar mais espaço da arena"
              checked={uxSettings.compactHud}
              onToggle={() =>
                updateUx((prev) => ({ ...prev, compactHud: !prev.compactHud }))
              }
              activeText="Compacto"
              inactiveText="Padrão"
              accent="gold"
              ariaLabel="Alternar HUD Compacto em Combate"
              icon={
                <Sliders
                  className="w-5 h-5"
                  style={{ color: uxSettings.compactHud ? '#f3d078' : '#6e5644' }}
                />
              }
            />

            <ArcaneSealSwitch
              label="Movimento Reduzido"
              description="Suaviza flashes e animações de interface para conforto visual"
              checked={uxSettings.reducedMotion}
              onToggle={() =>
                updateUx((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }))
              }
              activeText="Reduzido"
              inactiveText="Normal"
              accent="emerald"
              ariaLabel="Alternar Movimento Reduzido"
              icon={
                <Sparkles
                  className="w-5 h-5"
                  style={{ color: uxSettings.reducedMotion ? '#7ac78f' : '#6e5644' }}
                />
              }
            />

            <ArcaneSealSwitch
              label="Números de Dano"
              description="Exibe valores flutuantes de dano e acertos críticos"
              checked={showDamageNumbers}
              onToggle={onToggleDamageNumbers}
              activeText="Visível"
              inactiveText="Oculto"
              accent="gold"
              ariaLabel="Alternar Números de Dano"
              icon={
                <PixelSpellGlyph
                  kind="arcane"
                  color={showDamageNumbers ? '#f3d078' : '#6e5644'}
                  className="w-5 h-5"
                />
              }
            />

            <ArcaneSealSwitch
              label="Tremor de Câmera"
              description="Tremor tátil em explosões, fusões e golpes de chefes"
              checked={screenShakeEnabled}
              onToggle={onToggleScreenShake}
              activeText="Ativo"
              inactiveText="Inativo"
              accent="crimson"
              ariaLabel="Alternar Tremor de Câmera"
              icon={
                <PixelSpellGlyph
                  kind="fire"
                  color={screenShakeEnabled ? '#c43c35' : '#6e5644'}
                  className="w-5 h-5"
                />
              }
            />

            <ArcaneSealSwitch
              label="Joystick Tátil Virtual"
              description="Controles virtuais de movimento e habilidade ao tocar na tela"
              checked={virtualJoystickEnabled}
              onToggle={onToggleVirtualJoystick}
              activeText="Ativo"
              inactiveText="Inativo"
              accent="emerald"
              ariaLabel="Alternar Joystick Tátil Virtual"
              icon={
                <PixelPadIcon
                  className="w-5 h-5"
                  color={virtualJoystickEnabled ? '#7ac78f' : '#6e5644'}
                />
              }
            />
          </div>
        )}

        {activeTab === 'controls' && (
          <div className="space-y-3">
            {/* Live Gamepad Detection Card */}
            <div className="instrument-bar p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[200px]">
                <PixelPadIcon
                  className="w-5 h-5 shrink-0"
                  color={padStatus.connected ? '#7ac78f' : '#9e8f7a'}
                />
                <div className="min-w-0 flex-1">
                  <div className="font-pixel-ui text-xs text-[#f3d078] break-words">
                    {padStatus.connected
                      ? `Controle Conectado: ${padStatus.name}`
                      : 'Nenhum Controle Conectado Agora'}
                  </div>
                  <div className="font-pixel text-sm sm:text-base text-[#c4b59e] leading-tight break-words">
                    Compatível com Xbox, PlayStation (PS4/PS5 DualSense), Nintendo Switch e controles USB/Bluetooth.
                  </div>
                </div>
              </div>
              {onOpenTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    triggerUiTick('select');
                    onOpenTutorial();
                  }}
                  className="px-2.5 py-1.5 pixel-btn-stone font-pixel-ui text-[10px] font-bold text-[#f3d078] flex items-center gap-1.5 shrink-0 ml-auto sm:ml-0 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Tutorial</span>
                </button>
              )}
            </div>

            {/* Touch Controls Customization */}
            <div className="instrument-bar p-3 sm:p-3.5 space-y-2.5" data-testid="touch-customization-section">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#f3d078] shrink-0" />
                  <span className="font-pixel-title text-[9px] text-[#f3d078] uppercase">
                    Controles de Toque (Mobile / Tablet)
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {(['right', 'left'] as const).map((hand) => {
                    const active = uxSettings.touchControls.handedness === hand;
                    return (
                      <button
                        key={hand}
                        type="button"
                        data-testid={`touch-handedness-${hand}`}
                        onClick={() => {
                          triggerUiTick('select');
                          updateUx((prev) => ({
                            ...prev,
                            touchControls: { ...prev.touchControls, handedness: hand },
                          }));
                        }}
                        className={`px-2 py-1 border-2 font-pixel-ui text-[10px] cursor-pointer ${
                          active
                            ? 'bg-[#2b1f13] border-[#f3d078] text-[#f3d078]'
                            : 'bg-[#120d0a] border-[#3d2e24] text-[#9e8f7a]'
                        }`}
                      >
                        {hand === 'right' ? 'Destro (Esq/Dir)' : 'Canhoto (Dir/Esq)'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Touch Size */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-ui text-xs text-[#e8dcc8] min-w-[115px]">
                  Tamanho ({touchSizePct}%)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        size: Math.max(0.75, Math.round((prev.touchControls.size - 0.05) * 100) / 100),
                      },
                    }))
                  }
                  aria-label="Diminuir tamanho dos controles de toque"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  min={75}
                  max={140}
                  step={5}
                  value={touchSizePct}
                  aria-label="Tamanho dos controles de toque"
                  onChange={(e) =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        size: Number(e.target.value) / 100,
                      },
                    }))
                  }
                  className="pixel-slider flex-1 min-w-[100px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        size: Math.min(1.4, Math.round((prev.touchControls.size + 0.05) * 100) / 100),
                      },
                    }))
                  }
                  aria-label="Aumentar tamanho dos controles de toque"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Touch Opacity */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-ui text-xs text-[#e8dcc8] min-w-[115px]">
                  Opacidade ({touchOpacityPct}%)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        opacity: Math.max(0.25, Math.round((prev.touchControls.opacity - 0.05) * 100) / 100),
                      },
                    }))
                  }
                  aria-label="Diminuir opacidade dos controles de toque"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  min={25}
                  max={95}
                  step={5}
                  value={touchOpacityPct}
                  aria-label="Opacidade dos controles de toque"
                  onChange={(e) =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        opacity: Number(e.target.value) / 100,
                      },
                    }))
                  }
                  className="pixel-slider flex-1 min-w-[100px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        opacity: Math.min(0.95, Math.round((prev.touchControls.opacity + 0.05) * 100) / 100),
                      },
                    }))
                  }
                  aria-label="Aumentar opacidade dos controles de toque"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              {/* Touch Deadzone */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-ui text-xs text-[#e8dcc8] min-w-[115px]">
                  Zona Morta ({touchDeadzonePct}%)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        deadzone: Math.max(0.05, Math.round((prev.touchControls.deadzone - 0.02) * 100) / 100),
                      },
                    }))
                  }
                  aria-label="Diminuir zona morta do joystick tátil"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={touchDeadzonePct}
                  aria-label="Zona morta do joystick tátil"
                  onChange={(e) =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        deadzone: Number(e.target.value) / 100,
                      },
                    }))
                  }
                  className="pixel-slider flex-1 min-w-[100px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        deadzone: Math.min(0.3, Math.round((prev.touchControls.deadzone + 0.02) * 100) / 100),
                      },
                    }))
                  }
                  aria-label="Aumentar zona morta do joystick tátil"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              <div className="space-y-2 pt-1">
                <ArcaneSealSwitch
                  label="Vibração Tátil (Toque)"
                  description="Pulso curto ao disparar habilidade ou interagir"
                  checked={uxSettings.touchControls.vibration}
                  onToggle={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        vibration: !prev.touchControls.vibration,
                      },
                    }))
                  }
                  activeText="Ativo"
                  inactiveText="Mudo"
                  accent="emerald"
                  ariaLabel="Alternar Vibração Tátil"
                  icon={
                    <Smartphone
                      className="w-5 h-5"
                      style={{ color: uxSettings.touchControls.vibration ? '#7ac78f' : '#6e5644' }}
                    />
                  }
                />
                <ArcaneSealSwitch
                  label="Ocultar Toque com Controle"
                  description="Esconde controles na tela automaticamente quando um controle Xbox/PS está conectado"
                  checked={uxSettings.touchControls.autoHideWithGamepad}
                  onToggle={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        autoHideWithGamepad: !prev.touchControls.autoHideWithGamepad,
                      },
                    }))
                  }
                  activeText="Automático"
                  inactiveText="Manter"
                  accent="gold"
                  ariaLabel="Alternar ocultação automática dos controles virtuais com controle conectado"
                  icon={
                    <PixelPadIcon
                      className="w-5 h-5"
                      color={uxSettings.touchControls.autoHideWithGamepad ? '#f3d078' : '#6e5644'}
                    />
                  }
                />
                <ArcaneSealSwitch
                  label="Sempre Exibir Controles Virtuais"
                  description="Mostra joystick e botões virtuais mesmo em telas sem toque ou com controle"
                  checked={uxSettings.touchControls.forceVisible}
                  onToggle={() =>
                    updateUx((prev) => ({
                      ...prev,
                      touchControls: {
                        ...prev.touchControls,
                        forceVisible: !prev.touchControls.forceVisible,
                      },
                    }))
                  }
                  activeText="Forçado"
                  inactiveText="Auto"
                  accent="gold"
                  ariaLabel="Alternar exibição forçada dos controles virtuais"
                  icon={
                    <Smartphone
                      className="w-5 h-5"
                      style={{ color: uxSettings.touchControls.forceVisible ? '#f3d078' : '#6e5644' }}
                    />
                  }
                />
              </div>
            </div>

            {/* Gamepad Calibration Card */}
            <div className="instrument-bar p-3 sm:p-3.5 space-y-2.5" data-testid="gamepad-calibration-section">
              <div className="font-pixel-title text-[9px] text-[#7ac78f] uppercase">
                Calibração do Controle (Xbox / PlayStation / Switch)
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-ui text-xs text-[#e8dcc8] min-w-[135px]">
                  Sensibilidade ({padSensLabel})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      gamepadSettings: {
                        ...prev.gamepadSettings,
                        stickSensitivity: Math.max(
                          0.5,
                          Math.round((prev.gamepadSettings.stickSensitivity - 0.1) * 100) / 100
                        ),
                      },
                    }))
                  }
                  aria-label="Diminuir sensibilidade do analógico"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  min={50}
                  max={200}
                  step={5}
                  value={Math.round(uxSettings.gamepadSettings.stickSensitivity * 100)}
                  aria-label="Sensibilidade do analógico"
                  onChange={(e) =>
                    updateUx((prev) => ({
                      ...prev,
                      gamepadSettings: {
                        ...prev.gamepadSettings,
                        stickSensitivity: Number(e.target.value) / 100,
                      },
                    }))
                  }
                  className="pixel-slider flex-1 min-w-[100px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      gamepadSettings: {
                        ...prev.gamepadSettings,
                        stickSensitivity: Math.min(
                          2.0,
                          Math.round((prev.gamepadSettings.stickSensitivity + 0.1) * 100) / 100
                        ),
                      },
                    }))
                  }
                  aria-label="Aumentar sensibilidade do analógico"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel-ui text-xs text-[#e8dcc8] min-w-[135px]">
                  Zona Morta ({padDeadzonePct}%)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      gamepadSettings: {
                        ...prev.gamepadSettings,
                        deadzone: Math.max(
                          0.08,
                          Math.round((prev.gamepadSettings.deadzone - 0.02) * 100) / 100
                        ),
                      },
                    }))
                  }
                  aria-label="Diminuir zona morta do controle"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  -
                </button>
                <input
                  type="range"
                  min={8}
                  max={35}
                  step={1}
                  value={padDeadzonePct}
                  aria-label="Zona morta do controle"
                  onChange={(e) =>
                    updateUx((prev) => ({
                      ...prev,
                      gamepadSettings: {
                        ...prev.gamepadSettings,
                        deadzone: Number(e.target.value) / 100,
                      },
                    }))
                  }
                  className="pixel-slider flex-1 min-w-[100px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateUx((prev) => ({
                      ...prev,
                      gamepadSettings: {
                        ...prev.gamepadSettings,
                        deadzone: Math.min(
                          0.35,
                          Math.round((prev.gamepadSettings.deadzone + 0.02) * 100) / 100
                        ),
                      },
                    }))
                  }
                  aria-label="Aumentar zona morta do controle"
                  className="w-7 h-7 pixel-btn-stone font-pixel-ui text-xs font-bold flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              <ArcaneSealSwitch
                label="Vibração do Controle"
                description="Permite feedback háptico em impactos fortes quando suportado"
                checked={uxSettings.gamepadSettings.vibration}
                onToggle={() =>
                  updateUx((prev) => ({
                    ...prev,
                    gamepadSettings: {
                      ...prev.gamepadSettings,
                      vibration: !prev.gamepadSettings.vibration,
                    },
                  }))
                }
                activeText="Ativa"
                inactiveText="Desligada"
                accent="emerald"
                ariaLabel="Alternar vibração do controle"
                icon={
                  <PixelPadIcon
                    className="w-5 h-5"
                    color={uxSettings.gamepadSettings.vibration ? '#7ac78f' : '#6e5644'}
                  />
                }
              />
            </div>

            <div className="instrument-bar p-3 sm:p-3.5 divide-y divide-[#241b15]">
              <div className="font-pixel-title text-[9px] text-[#f3d078] pb-2 uppercase">
                Atalhos de Teclado
              </div>
              {KEY_BINDINGS.map((b) => (
                <div
                  key={b.key}
                  className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 py-1.5"
                >
                  <span className="font-pixel text-base sm:text-lg text-[#e8dcc8] leading-tight min-w-0">
                    {b.action}
                  </span>
                  <kbd className="engraved-keycap shrink-0 max-w-full ml-auto">{b.key}</kbd>
                </div>
              ))}
            </div>

            <div className="instrument-bar p-3 sm:p-3.5 divide-y divide-[#241b15]">
              <div className="font-pixel-title text-[9px] text-[#7ac78f] pb-2 uppercase">
                Controles Xbox &amp; PlayStation (PS4 / PS5)
              </div>
              {GAMEPAD_BINDINGS.map((g) => (
                <div
                  key={g.action}
                  className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 py-1.5"
                >
                  <span className="font-pixel text-base sm:text-lg text-[#e8dcc8] leading-tight min-w-0">
                    {g.action}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 max-w-full ml-auto">
                    <kbd className="engraved-keycap text-[#7dd3fc]">PS: {g.ps}</kbd>
                    <kbd className="engraved-keycap text-[#7ac78f]">Xbox: {g.xbox}</kbd>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </GrimoireFolio>
  );
};
