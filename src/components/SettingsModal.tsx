import React, { useState, useEffect } from 'react';
import { sound } from '../game/audio';
import {
  ArcaneSealSwitch,
  GrimoireFolio,
  GrimoireTabNav,
  OrnamentalDivider,
  PixelAudioIcon,
  PixelGearIcon,
  PixelPadIcon,
  PixelSpellGlyph,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface SettingsModalProps {
  onClose: () => void;
  showDamageNumbers: boolean;
  onToggleDamageNumbers: () => void;
  screenShakeEnabled: boolean;
  onToggleScreenShake: () => void;
  virtualJoystickEnabled: boolean;
  onToggleVirtualJoystick: () => void;
}

type SettingsTab = 'audio' | 'hud' | 'controls';

const KEY_BINDINGS = [
  { key: 'WASD / Setas', action: 'Movimentação do Receptáculo' },
  { key: 'ESPAÇO / Q', action: 'Disparar Habilidade Ativa da Classe' },
  { key: 'K', action: 'Abrir Mercado Negro (Aprimorar / Reciclar)' },
  { key: 'B', action: 'Abrir Grimório Arcano & Laboratório' },
  { key: 'M', action: 'Alternar Áudio Mestre rapidamente' },
  { key: 'ESC / P', action: 'Pausar / Retomar Expedição' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  showDamageNumbers,
  onToggleDamageNumbers,
  screenShakeEnabled,
  onToggleScreenShake,
  virtualJoystickEnabled,
  onToggleVirtualJoystick,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [isMuted, setIsMuted] = useState(sound.getMuted());
  const [sfxEnabled, setSfxEnabled] = useState(sound.isSfxEnabled());

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleSfx = () => {
    const next = sound.toggleSfx();
    setSfxEnabled(next);
    if (next) {
      sound.playManaCollect();
    }
  };

  const audioActiveCount = (!isMuted ? 1 : 0) + (sfxEnabled ? 1 : 0);
  const hudActiveCount =
    (showDamageNumbers ? 1 : 0) +
    (screenShakeEnabled ? 1 : 0) +
    (virtualJoystickEnabled ? 1 : 0);

  return (
    <GrimoireFolio
      title="Tome of Options"
      subtitle="Calibração de Áudio, Combate, HUD e Atalhos"
      icon={<PixelGearIcon className="w-6 h-6" />}
      onClose={onClose}
      closeLabel="Close Settings"
      maxWidthClass="max-w-xl"
    >
      <GrimoireTabNav<SettingsTab>
        activeId={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Categorias do Tomo de Opções"
        items={[
          {
            id: 'audio',
            label: 'Áudio',
            icon: <PixelAudioIcon className="w-4 h-4" muted={isMuted} />,
            badge: `${audioActiveCount}/2`,
          },
          {
            id: 'hud',
            label: 'Combate & HUD',
            icon: <PixelSpellGlyph kind="arcane" className="w-4 h-4" />,
            badge: `${hudActiveCount}/3`,
          },
          {
            id: 'controls',
            label: 'Controles',
            icon: <PixelPadIcon className="w-4 h-4" />,
          },
        ]}
      />

      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3 mb-5">
        {activeTab === 'audio' && (
          <div className="space-y-3">
            <ArcaneSealSwitch
              label="Áudio Mestre"
              description="Trilha ambiente sombria e saída geral de som"
              checked={!isMuted}
              onToggle={handleToggleMute}
              activeText="Ativo"
              inactiveText="Mudo"
              accent="emerald"
              ariaLabel="Alternar Áudio Mestre"
              icon={<PixelAudioIcon className="w-5 h-5" muted={isMuted} />}
            />

            <ArcaneSealSwitch
              label="Efeitos Sonoros (SFX)"
              description="Coleta de mana, subida de nível, impactos e ativas"
              checked={sfxEnabled}
              onToggle={handleToggleSfx}
              activeText="Ligado"
              inactiveText="Deslig."
              accent="gold"
              ariaLabel="Alternar Efeitos Sonoros SFX"
              icon={
                <PixelSpellGlyph
                  kind="zap"
                  color={sfxEnabled ? '#f3d078' : '#6e5644'}
                  className="w-5 h-5"
                />
              }
            />
          </div>
        )}

        {activeTab === 'hud' && (
          <div className="space-y-3">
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
              description="Direcional de pedra entalhada ao tocar e arrastar"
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
            <div className="instrument-bar p-3.5 divide-y divide-[#241b15]">
              {KEY_BINDINGS.map((b) => (
                <div
                  key={b.key}
                  className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <span className="font-pixel text-lg text-[#e8dcc8] leading-tight">
                    {b.action}
                  </span>
                  <kbd className="engraved-keycap shrink-0">{b.key}</kbd>
                </div>
              ))}
            </div>

            <div className="instrument-bar p-3 flex items-center gap-3">
              <PixelPadIcon className="w-5 h-5 shrink-0" />
              <p className="font-pixel text-base sm:text-lg text-[#c4b59e] leading-snug">
                Suporte automático a Controle/Gamepad: Analógico ou D-Pad para mover/navegar e [A]/[B] para confirmar ou fechar menus.
              </p>
            </div>
          </div>
        )}
      </div>

      <OrnamentalDivider className="mb-3.5" />

      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <span className="font-pixel text-base sm:text-lg text-[#9e8f7a]">
          Áudio: <strong className="text-[#e8dcc8]">{!isMuted ? 'Ativo' : 'Mudo'}</strong> · SFX:{' '}
          <strong className="text-[#e8dcc8]">{sfxEnabled ? 'Ligado' : 'Desligado'}</strong>
        </span>

        <button
          onClick={() => {
            triggerUiTick('select');
            onClose();
          }}
          className="px-5 py-2.5 pixel-btn-stone font-pixel-ui text-xs font-bold text-[#e8dcc8] cursor-pointer"
        >
          Fechar Opções
        </button>
      </div>
    </GrimoireFolio>
  );
};
