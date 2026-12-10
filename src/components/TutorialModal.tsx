import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, Gamepad2, HelpCircle, Lock, Settings, Sparkles, Trophy, CheckCircle2 } from 'lucide-react';
import { TUTORIAL_CHAPTERS, type TutorialChapterId } from '../game/tutorialData';
import { GrimoireFolio, triggerUiTick } from './grimoire/AbyssalPrimitives';

interface TutorialModalProps {
  initialChapter?: TutorialChapterId;
  tutorialCompleted: boolean;
  onMarkCompleted: () => void;
  onOpenCharacterSelect?: () => void;
  onOpenAchievements?: () => void;
  onOpenSettings?: () => void;
  onClose: () => void;
}

const CHAPTER_ICONS: Record<TutorialChapterId, React.ReactNode> = {
  basics: <Sparkles className="w-3.5 h-3.5" />,
  unlocks: <Lock className="w-3.5 h-3.5" />,
  modes: <Compass className="w-3.5 h-3.5" />,
  controls: <Gamepad2 className="w-3.5 h-3.5" />,
};

export const TutorialModal: React.FC<TutorialModalProps> = ({
  initialChapter = 'basics',
  tutorialCompleted,
  onMarkCompleted,
  onOpenCharacterSelect,
  onOpenAchievements,
  onOpenSettings,
  onClose,
}) => {
  const [chapterId, setChapterId] = useState<TutorialChapterId>(initialChapter);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [onClose]);

  const activeChapter =
    TUTORIAL_CHAPTERS.find((c) => c.id === chapterId) || TUTORIAL_CHAPTERS[0];

  return (
    <GrimoireFolio
      title="GUIA DO INICIANTE • MANUAL DO ABISMO"
      subtitle="Aprenda a começar, liberar classes e raças, usar controles e salvar sua conta"
      icon={<HelpCircle className="w-5 h-5 text-[#f3d078]" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      headerRight={
        <div className="flex items-center gap-2">
          {tutorialCompleted ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#16291c] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#7ac78f]">
              <CheckCircle2 className="w-3 h-3" /> GUIA LIDO
            </span>
          ) : (
            <button
              type="button"
              data-testid="tutorial-mark-done"
              onClick={() => {
                triggerUiTick('confirm');
                onMarkCompleted();
              }}
              className="px-2.5 py-1 bg-[#1e2920] hover:bg-[#2a3b2e] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#a7f3d0] cursor-pointer"
            >
              MARCAR COMO LIDO
            </button>
          )}
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-pixel text-sm text-[#9e8f7a] min-w-0 flex-1 basis-[200px] landscape-compact-hide">
            Você pode reabrir este Guia a qualquer momento pelo Menu Principal ou Pausa.
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {!tutorialCompleted && (
              <button
                type="button"
                onClick={() => {
                  triggerUiTick('confirm');
                  onMarkCompleted();
                  onClose();
                }}
                className="px-4 py-2 pixel-btn-crimson font-pixel-title text-[9px] cursor-pointer"
              >
                ENTENDI, VAMOS JOGAR!
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                triggerUiTick('cancel');
                onClose();
              }}
              className="px-4 py-2 pixel-btn-stone font-pixel-title text-[9px] cursor-pointer"
            >
              FECHAR
            </button>
          </div>
        </div>
      }
    >
      {/* Chapter Tabs */}
      <div
        role="tablist"
        aria-label="Capítulos do Tutorial"
        className="flex flex-wrap gap-1.5 border-b-2 border-[#33271e] pb-2.5 shrink-0"
      >
        {TUTORIAL_CHAPTERS.map((chap) => {
          const active = chap.id === chapterId;
          return (
            <button
              key={chap.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`tutorial-tab-${chap.id}`}
              onClick={() => {
                triggerUiTick('tab');
                setChapterId(chap.id);
              }}
              className={`px-2.5 sm:px-3 py-2 border-2 font-pixel-title text-[8px] sm:text-[9px] flex items-center gap-1.5 cursor-pointer transition-colors max-w-full min-w-0 ${
                active
                  ? 'bg-[#4f1412] border-[#f3d078] text-[#fff8eb]'
                  : 'bg-[#120d0a] border-[#33271e] text-[#9e8f7a] hover:border-[#8c6626] hover:text-[#e8dcc8]'
              }`}
            >
              {CHAPTER_ICONS[chap.id]}
              <span className="truncate">{chap.labelPt}</span>
            </button>
          );
        })}
      </div>

      {/* Chapter Content */}
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 py-3 space-y-3">
        <div className="grimoire-recess p-3 sm:p-4 border-l-4 border-l-[#f3d078]">
          <div className="font-pixel-title text-[10px] sm:text-[11px] text-[#f3d078] tracking-wide">
            {activeChapter.headlinePt}
          </div>
          <p className="font-pixel text-lg sm:text-xl text-[#e8dcc8] leading-snug mt-1.5">
            {activeChapter.introPt}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeChapter.cards.map((card, idx) => (
            <div
              key={`${activeChapter.id}-${idx}`}
              className="grimoire-recess p-3.5 border border-[#3d2e24] flex flex-col justify-between gap-2"
            >
              <div>
                <div className="font-pixel-ui text-[9px] text-[#c89d54] tracking-wider uppercase mb-1">
                  {card.badgePt}
                </div>
                <div className="font-pixel-title text-[10px] text-[#fff5e4] leading-snug mb-1.5">
                  {card.titlePt}
                </div>
                <p className="font-pixel text-base sm:text-lg text-[#d6c9b4] leading-snug">
                  {card.bodyPt}
                </p>
              </div>
              {card.tipPt && (
                <div className="px-2.5 py-1.5 bg-[#0e0a08] border-l-2 border-[#7ac78f] font-pixel text-sm sm:text-base text-[#9de6b2] leading-snug">
                  {card.tipPt}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contextual Quick Shortcuts */}
        <div className="bg-[#120d0a] border-2 border-[#33271e] p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="font-pixel text-base text-[#c4b59e] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#f3d078] shrink-0" />
            <span>Atalhos Rápidos para Explorar Agora:</span>
          </div>
          <div className="flex flex-wrap gap-2 max-w-full">
            {onOpenCharacterSelect && (
              <button
                type="button"
                data-testid="tutorial-goto-characters"
                onClick={() => {
                  triggerUiTick('select');
                  onClose();
                  onOpenCharacterSelect();
                }}
                className="px-3 py-1.5 pixel-btn-stone font-pixel-title text-[8px] cursor-pointer flex items-center gap-1.5 max-w-full"
              >
                <Lock className="w-3 h-3 text-[#f3d078] shrink-0" />
                <span className="text-left break-words">VER RECEPTÁCULOS &amp; CLASSES</span>
              </button>
            )}
            {onOpenAchievements && (
              <button
                type="button"
                data-testid="tutorial-goto-achievements"
                onClick={() => {
                  triggerUiTick('select');
                  onClose();
                  onOpenAchievements();
                }}
                className="px-3 py-1.5 pixel-btn-stone font-pixel-title text-[8px] cursor-pointer flex items-center gap-1.5 max-w-full"
              >
                <Trophy className="w-3 h-3 text-[#f3d078] shrink-0" />
                <span className="text-left break-words">VER CONQUISTAS</span>
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                data-testid="tutorial-goto-settings"
                onClick={() => {
                  triggerUiTick('select');
                  onClose();
                  onOpenSettings();
                }}
                className="px-3 py-1.5 pixel-btn-stone font-pixel-title text-[8px] cursor-pointer flex items-center gap-1.5 max-w-full"
              >
                <Settings className="w-3 h-3 text-[#7dd3fc] shrink-0" />
                <span className="text-left break-words">OPÇÕES &amp; TAMANHO DA FONTE</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </GrimoireFolio>
  );
};
