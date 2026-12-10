import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { SubjectId, ClassId } from '../game/types';
import { SUBJECTS, CLASSES } from '../game/subjects';
import { BASE_SPELLS } from '../game/spells';
import { createInitialStats } from '../game/rules';
import {
  ADMIN_EXCLUSIVE_CLASS_IDS,
  EMPTY_RACE_PROGRESS,
  evaluateAllClasses,
  evaluateAllRaces,
  STARTER_CLASS_IDS,
  STARTER_RACE_IDS,
  SUPERIOR_RACE_IDS,
  UNLOCKABLE_CLASS_IDS,
  type RaceProgressSnapshot,
} from '../game/raceProgression';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import {
  GrimoireFolio,
  GrimoireTabNav,
  PixelCornerBrackets,
  PixelGrimoireIcon,
  PixelLockIcon,
  PixelSoulVesselIcon,
  PixelSpellGlyph,
  PixelSwordIcon,
  PixelWaxSealDiamond,
  SealPrimaryButton,
  triggerUiTick,
} from './grimoire/AbyssalPrimitives';

interface CharacterSelectModalProps {
  currentSubject: SubjectId;
  currentClass: ClassId;
  isAdminAuthorizedForGod: boolean;
  raceProgress?: RaceProgressSnapshot;
  unlockedRaces?: SubjectId[];
  unlockedClasses?: ClassId[];
  unlockedAchievementIds?: readonly string[];
  onOpenClassGuide?: (classId: ClassId) => void;
  onConfirm: (subjectId: SubjectId, classId: ClassId) => void;
  onClose: () => void;
}

export const CharacterSelectModal: React.FC<CharacterSelectModalProps> = ({
  currentSubject,
  currentClass,
  isAdminAuthorizedForGod,
  raceProgress = EMPTY_RACE_PROGRESS,
  unlockedRaces = [...STARTER_RACE_IDS],
  unlockedClasses = [...STARTER_CLASS_IDS],
  unlockedAchievementIds = [],
  onOpenClassGuide,
  onConfirm,
  onClose,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(currentSubject);
  const [selectedClass, setSelectedClass] = useState<ClassId>(currentClass);
  const [activeTab, setActiveTab] = useState<'class' | 'subject'>('class');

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

  const classList = Object.values(CLASSES);
  const raceEvaluations = useMemo(
    () => evaluateAllRaces(raceProgress, unlockedAchievementIds),
    [raceProgress, unlockedAchievementIds]
  );
  const classEvaluations = useMemo(
    () => evaluateAllClasses(raceProgress, isAdminAuthorizedForGod, unlockedAchievementIds),
    [raceProgress, isAdminAuthorizedForGod, unlockedAchievementIds]
  );

  const isRaceUnlocked = (id: SubjectId): boolean => {
    if (isAdminAuthorizedForGod) return true;
    if (!SUPERIOR_RACE_IDS.includes(id)) return true;
    return unlockedRaces.includes(id) || Boolean(raceEvaluations[id]?.unlocked);
  };

  const isClassUnlocked = (id: ClassId): boolean => {
    if (isAdminAuthorizedForGod) return true;
    const def = CLASSES[id];
    if (def?.isAdminExclusive) return false;
    if ((STARTER_CLASS_IDS as readonly string[]).includes(id)) return true;
    return unlockedClasses.includes(id) || Boolean(classEvaluations[id]?.unlocked);
  };

  const chosenSubject = SUBJECTS[selectedSubject];
  const chosenClass = CLASSES[selectedClass];
  const chosenRaceEval = raceEvaluations[selectedSubject];
  const chosenClassEval = classEvaluations[selectedClass];
  const startingSpellDef = BASE_SPELLS[chosenClass.startingSpell];

  const isAdminLocked = Boolean(chosenClass.isAdminExclusive && !isAdminAuthorizedForGod);
  const isProgressionClassLocked = !chosenClass.isAdminExclusive && !isClassUnlocked(selectedClass);
  const isClassLocked = isAdminLocked || isProgressionClassLocked;
  const isSubjectLocked = !isRaceUnlocked(selectedSubject);
  const isLockedSelection = isClassLocked || isSubjectLocked;

  const liveStats = useMemo(
    () => createInitialStats(selectedSubject, selectedClass),
    [selectedSubject, selectedClass]
  );

  const renderClassCard = (id: ClassId) => {
    const c = CLASSES[id];
    if (!c) return null;
    const isSelected = c.id === selectedClass;
    const evalStatus = classEvaluations[id];
    const unlocked = isClassUnlocked(id);
    const adminLocked = Boolean(c.isAdminExclusive && !isAdminAuthorizedForGod);
    const unlockedViaAdminOverride =
      isAdminAuthorizedForGod &&
      (evalStatus?.category === 'admin' ||
        (evalStatus?.category === 'progression' && !evalStatus?.unlockedByProgress));
    const spellDef = BASE_SPELLS[c.startingSpell];

    return (
      <button
        key={c.id}
        type="button"
        data-testid={`class-card-${c.id}`}
        onClick={() => {
          triggerUiTick('select');
          setSelectedClass(c.id);
        }}
        className={`relative text-left p-3 flex flex-col gap-2 cursor-pointer transition-colors ${
          isSelected
            ? 'soul-pact-plate !border-[#f3d078]'
            : unlocked
            ? 'bg-[#110d0a] border-2 border-[#33271e] hover:bg-[#1c1510] hover:border-[#8c6626]'
            : 'bg-[#0e0a09] border-2 border-[#3d1c19] opacity-85 hover:opacity-100 hover:border-[#8f3f16]'
        }`}
        style={{
          borderLeftWidth: '5px',
          borderLeftColor: isSelected ? '#f3d078' : unlocked ? c.color : '#6e2824',
          boxShadow: isSelected
            ? 'inset 0 0 0 1px #594328, 0 3px 0 #050403'
            : '0 2px 0 #050403',
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-14 h-14 sanctum-alcove flex items-center justify-center shrink-0"
            style={{ borderColor: isSelected ? '#c89d54' : unlocked ? c.color : '#4f1412' }}
          >
            <PixelCharacterPortrait
              subject={selectedSubject}
              charClass={c.id}
              size={46}
              animated={isSelected && unlocked}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-1.5">
              <h4 className="font-pixel-ui text-xs sm:text-sm font-bold text-[#e8dcc8] leading-snug break-words">
                {c.namePt}
              </h4>
              {adminLocked ? (
                <span className="px-1.5 py-0.5 bg-[#3d110e] border border-[#c43c35] font-pixel-ui text-[9px] text-[#fca5a5] flex items-center gap-1 shrink-0">
                  <PixelLockIcon className="w-2.5 h-2.5" /> Admin
                </span>
              ) : !unlocked ? (
                <span className="px-1.5 py-0.5 bg-[#3d110e] border border-[#c43c35] font-pixel-ui text-[9px] text-[#fca5a5] flex items-center gap-1 shrink-0">
                  <PixelLockIcon className="w-2.5 h-2.5" /> Bloqueada
                </span>
              ) : unlockedViaAdminOverride ? (
                <span className="px-1.5 py-0.5 bg-[#1a2e20] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#7ac78f] shrink-0">
                  {c.isAdminExclusive ? 'Admin · Sem Ranking' : 'Admin'}
                </span>
              ) : evalStatus?.category === 'progression' ? (
                <span className="px-1.5 py-0.5 bg-[#1a2e20] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#7ac78f] shrink-0">
                  Desbloqueada
                </span>
              ) : isSelected ? (
                <PixelWaxSealDiamond className="w-3 h-3 shrink-0 mt-0.5" color="#f3d078" />
              ) : null}
            </div>

            <div
              className="font-pixel text-base leading-tight mb-0.5 flex items-center gap-1.5 min-w-0"
              style={{ color: c.color }}
            >
              <PixelSpellGlyph
                kind={spellDef?.tag || spellDef?.icon || 'arcane'}
                color={spellDef?.color}
                className="w-3.5 h-3.5 shrink-0"
              />
              <span className="truncate">
                {spellDef?.namePt || c.startingSpell.replace(/_/g, ' ')}
              </span>
            </div>
            <p className="font-pixel text-base text-[#9e8f7a] leading-snug line-clamp-2">
              {c.perkTextPt}
            </p>
            {c.activeSkill && (
              <div className="mt-1 font-pixel text-sm text-[#f3d078] truncate">
                Ativa: {c.activeSkill.namePt}
              </div>
            )}
          </div>
        </div>

        {/* Progression Class Milestone Progress */}
        {evalStatus?.category === 'progression' &&
          (evalStatus.criteria.length > 0 || evalStatus.achievementCriteria.length > 0) && (
            <div className="pt-1.5 border-t border-[#261d17] space-y-1">
              <div className="flex items-center justify-between gap-2 font-pixel-ui text-[9px]">
                <span className={unlocked ? 'text-[#7ac78f]' : 'text-[#d98a4e]'}>
                  {unlockedViaAdminOverride
                    ? 'Liberada (Modo Admin)'
                    : unlocked
                    ? 'Desbloqueada para o Pacto'
                    : 'Requisitos de Desbloqueio'}
                </span>
                <span className="text-[#f3d078] tabular-nums shrink-0">{evalStatus.overallPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#090705] border border-[#2e231b] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${evalStatus.overallPct}%`,
                    backgroundColor: unlocked ? '#7ac78f' : '#c89d54',
                  }}
                />
              </div>
              <div className="grid grid-cols-1 gap-0.5 pt-0.5">
                {evalStatus.criteria.map((cr) => (
                  <div
                    key={cr.metric}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-pixel text-sm leading-tight"
                  >
                    <span className={`${cr.completed ? 'text-[#7ac78f]' : 'text-[#c4b59e]'} min-w-0 break-words`}>
                      {cr.completed ? '✓ ' : '• '}
                      {cr.labelPt}
                    </span>
                    <span className="text-[#9e8f7a] tabular-nums shrink-0 ml-auto">
                      {Math.min(cr.current, cr.target).toLocaleString('pt-BR')}/
                      {cr.target.toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
                {evalStatus.achievementCriteria.map((ac) => (
                  <div
                    key={ac.achievementId}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-pixel text-sm leading-tight"
                  >
                    <span className={`${ac.completed ? 'text-[#7ac78f]' : 'text-[#f3d078]'} min-w-0 break-words`}>
                      {ac.completed ? '✓ ' : '★ '}
                      Conquista: {ac.namePt}
                    </span>
                    <span
                      className={`tabular-nums shrink-0 ml-auto ${
                        ac.completed ? 'text-[#7ac78f]' : 'text-[#fca5a5]'
                      }`}
                    >
                      {ac.completed ? 'Selada' : 'Pendente'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
      </button>
    );
  };

  const renderSubjectCard = (id: SubjectId) => {
    const s = SUBJECTS[id];
    const isSelected = s.id === selectedSubject;
    const evalStatus = raceEvaluations[id];
    const unlocked = isRaceUnlocked(id);
    const unlockedViaAdminOverride =
      isAdminAuthorizedForGod && evalStatus?.isSuperior && !evalStatus.unlocked;

    return (
      <button
        key={s.id}
        type="button"
        data-testid={`race-card-${s.id}`}
        onClick={() => {
          triggerUiTick('select');
          setSelectedSubject(s.id);
        }}
        className={`relative text-left p-3 flex flex-col gap-2 cursor-pointer transition-colors ${
          isSelected
            ? 'soul-pact-plate !border-[#f3d078]'
            : unlocked
            ? 'bg-[#110d0a] border-2 border-[#33271e] hover:bg-[#1c1510] hover:border-[#8c6626]'
            : 'bg-[#0e0a09] border-2 border-[#3d1c19] opacity-85 hover:opacity-100 hover:border-[#8f3f16]'
        }`}
        style={{
          borderLeftWidth: '5px',
          borderLeftColor: isSelected ? '#f3d078' : unlocked ? s.color : '#6e2824',
          boxShadow: isSelected
            ? 'inset 0 0 0 1px #594328, 0 3px 0 #050403'
            : '0 2px 0 #050403',
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="w-14 h-14 sanctum-alcove flex items-center justify-center shrink-0"
            style={{ borderColor: isSelected ? '#c89d54' : unlocked ? s.color : '#4f1412' }}
          >
            <PixelCharacterPortrait
              subject={s.id}
              charClass={selectedClass}
              size={46}
              animated={isSelected && unlocked}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <h4 className="font-pixel-ui text-xs sm:text-sm font-bold text-[#e8dcc8] leading-snug truncate">
                {s.namePt}
              </h4>
              {!unlocked ? (
                <span className="px-1.5 py-0.5 bg-[#3d110e] border border-[#c43c35] font-pixel-ui text-[9px] text-[#fca5a5] flex items-center gap-1 shrink-0">
                  <PixelLockIcon className="w-2.5 h-2.5" /> Bloqueada
                </span>
              ) : unlockedViaAdminOverride ? (
                <span className="px-1.5 py-0.5 bg-[#1a2e20] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#7ac78f] shrink-0">
                  Admin
                </span>
              ) : evalStatus?.isSuperior ? (
                <span className="px-1.5 py-0.5 bg-[#1a2e20] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#7ac78f] shrink-0">
                  Superior
                </span>
              ) : isSelected ? (
                <PixelWaxSealDiamond className="w-3 h-3 shrink-0" color="#f3d078" />
              ) : null}
            </div>

            <div className="font-pixel text-base text-[#9e8f7a] leading-tight">
              {s.name} · {evalStatus?.tierLabelPt}
            </div>
            <p className="font-pixel text-base text-[#7ac78f] leading-snug mt-0.5">
              {s.bonusTextPt}
            </p>
          </div>
        </div>

        {/* Superior Race Milestone Progress */}
        {evalStatus?.isSuperior &&
          (evalStatus.criteria.length > 0 || evalStatus.achievementCriteria.length > 0) && (
            <div className="pt-1.5 border-t border-[#261d17] space-y-1">
              <div className="flex items-center justify-between gap-2 font-pixel-ui text-[9px]">
                <span className={unlocked ? 'text-[#7ac78f]' : 'text-[#d98a4e]'}>
                  {unlockedViaAdminOverride
                    ? 'Liberada (Modo Admin)'
                    : unlocked
                    ? 'Desbloqueada para o Pacto'
                    : 'Requisitos de Desbloqueio'}
                </span>
                <span className="text-[#f3d078] tabular-nums shrink-0">{evalStatus.overallPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#090705] border border-[#2e231b] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${evalStatus.overallPct}%`,
                    backgroundColor: unlocked ? '#7ac78f' : '#c89d54',
                  }}
                />
              </div>
              <div className="grid grid-cols-1 gap-0.5 pt-0.5">
                {evalStatus.criteria.map((c) => (
                  <div
                    key={c.metric}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-pixel text-sm leading-tight"
                  >
                    <span className={`${c.completed ? 'text-[#7ac78f]' : 'text-[#c4b59e]'} min-w-0 break-words`}>
                      {c.completed ? '✓ ' : '• '}
                      {c.labelPt}
                    </span>
                    <span className="text-[#9e8f7a] tabular-nums shrink-0 ml-auto">
                      {Math.min(c.current, c.target).toLocaleString('pt-BR')}/{c.target.toLocaleString('pt-BR')}
                    </span>
                  </div>
                ))}
                {evalStatus.achievementCriteria.map((ac) => (
                  <div
                    key={ac.achievementId}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-pixel text-sm leading-tight"
                  >
                    <span className={`${ac.completed ? 'text-[#7ac78f]' : 'text-[#f3d078]'} min-w-0 break-words`}>
                      {ac.completed ? '✓ ' : '★ '}
                      Conquista: {ac.namePt}
                    </span>
                    <span
                      className={`tabular-nums shrink-0 ml-auto ${
                        ac.completed ? 'text-[#7ac78f]' : 'text-[#fca5a5]'
                      }`}
                    >
                      {ac.completed ? 'Selada' : 'Pendente'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
      </button>
    );
  };

  return (
    <GrimoireFolio
      title="Altar de Receptáculos & Classes"
      subtitle={`Vincule uma das ${classList.length} classes arcanas a um dos ${Object.keys(SUBJECTS).length} receptáculos (${STARTER_RACE_IDS.length} Base + ${SUPERIOR_RACE_IDS.length} Superiores)`}
      icon={<PixelSwordIcon className="w-6 h-6" />}
      headerRight={
        isAdminAuthorizedForGod ? (
          <span
            data-testid="admin-unrestricted-badge"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#16291c] border border-[#7ac78f] font-pixel-ui text-[10px] text-[#7ac78f]"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>MODO ADMIN — ACESSO IRRESTRITO</span>
          </span>
        ) : undefined
      }
      onClose={onClose}
      closeLabel="Close"
      maxWidthClass="max-w-5xl"
    >
      {isAdminAuthorizedForGod && (
        <div className="sm:hidden mb-2 px-2.5 py-1 bg-[#16291c] border border-[#7ac78f] font-pixel-ui text-[10px] text-[#7ac78f] flex items-center gap-1.5 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>MODO ADMIN — ACESSO IRRESTRITO</span>
        </div>
      )}

      <GrimoireTabNav<'class' | 'subject'>
        activeId={activeTab}
        onSelect={setActiveTab}
        ariaLabel="Seleção de Classe ou Receptáculo"
        items={[
          {
            id: 'class',
            label: `1. Classe (${chosenClass.namePt})`,
            icon: <PixelSwordIcon className="w-4 h-4" />,
            badge: classList.length,
          },
          {
            id: 'subject',
            label: `2. Receptáculo (${chosenSubject.namePt})`,
            icon: <PixelSoulVesselIcon className="w-4 h-4" color={chosenSubject.color} />,
            badge: Object.keys(SUBJECTS).length,
          },
        ]}
      />

      {/* Two-Column Ritual Layout: Whole-body scroll on mobile (<lg), split scrollable roster + shrine on desktop (lg+) */}
      <div
        data-testid="character-select-scroll-body"
        className="flex-1 min-h-0 overflow-y-auto touch-scroll-y lg:overflow-hidden flex flex-col lg:grid lg:grid-cols-[1fr_360px] gap-3 sm:gap-4 pr-0.5"
      >
        {/* Left Scrollable Roster */}
        <div
          data-testid="character-select-roster"
          className="overflow-visible lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:touch-scroll-y lg:pr-1"
        >
          {activeTab === 'class' && (
            <div className="space-y-4 pb-1">
              <div>
                <div className="font-pixel-ui text-[10px] font-bold text-[#7ac78f] mb-2 uppercase tracking-wider">
                  Classes Base ({STARTER_CLASS_IDS.length} Desbloqueadas)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STARTER_CLASS_IDS.map((id) => renderClassCard(id))}
                </div>
              </div>

              <div>
                <div className="font-pixel-ui text-[10px] font-bold text-[#f3d078] mb-2 uppercase tracking-wider flex items-center justify-between gap-2">
                  <span>Classes de Expansão &amp; Prestígio</span>
                  <span className="text-[#c4b59e] font-normal shrink-0 tabular-nums">
                    {UNLOCKABLE_CLASS_IDS.filter((id) => isClassUnlocked(id)).length}/
                    {UNLOCKABLE_CLASS_IDS.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {UNLOCKABLE_CLASS_IDS.map((id) => renderClassCard(id))}
                </div>
              </div>

              <div>
                <div className="font-pixel-ui text-[10px] font-bold text-[#c084fc] mb-2 uppercase tracking-wider">
                  Ascensão Exclusiva (Administração)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ADMIN_EXCLUSIVE_CLASS_IDS.map((id) => renderClassCard(id))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'subject' && (
            <div className="space-y-4 pb-1">
              <div>
                <div className="font-pixel-ui text-[10px] font-bold text-[#7ac78f] mb-2 uppercase tracking-wider">
                  Receptáculos Base ({STARTER_RACE_IDS.length} Desbloqueados)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STARTER_RACE_IDS.map((id) => renderSubjectCard(id))}
                </div>
              </div>

              <div>
                <div className="font-pixel-ui text-[10px] font-bold text-[#f3d078] mb-2 uppercase tracking-wider flex items-center justify-between gap-2">
                  <span>Raças Superiores (Progressão da Conta)</span>
                  <span className="text-[#c4b59e] font-normal shrink-0 tabular-nums">
                    {SUPERIOR_RACE_IDS.filter((id) => isRaceUnlocked(id)).length}/{SUPERIOR_RACE_IDS.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SUPERIOR_RACE_IDS.map((id) => renderSubjectCard(id))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Architectural Pact Shrine */}
        <aside className="vessel-shrine p-3.5 sm:p-5 flex flex-col justify-between gap-3 shrink-0 lg:overflow-y-auto lg:overscroll-contain min-w-0 max-w-full">
          <PixelCornerBrackets tone="gold" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between border-b-2 border-[#33271e] pb-2 mb-3 gap-1.5">
              <span className="font-pixel-ui text-xs font-bold text-[#c7b8a0]">Pacto Selecionado</span>
              <span
                className={`font-pixel-ui text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                  isLockedSelection ? 'text-[#fca5a5]' : 'text-[#7ac78f]'
                }`}
              >
                <PixelWaxSealDiamond
                  className="w-2.5 h-2.5"
                  color={isLockedSelection ? '#ef4444' : '#7ac78f'}
                />
                <span>
                  {isSubjectLocked
                    ? 'Raça Bloqueada'
                    : isAdminLocked
                    ? 'Admin'
                    : isProgressionClassLocked
                    ? 'Classe Bloqueada'
                    : chosenClass.evolvesInto
                    ? `Evolui ▸ ${CLASSES[chosenClass.evolvesInto]?.namePt.split(' ')[0]}`
                    : 'Pronto'}
                </span>
              </span>
            </div>

            {/* Arched Sanctum Pedestal + Class/Subject Identity */}
            <div className="flex items-center gap-3.5 mb-3.5 min-w-0">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 sanctum-alcove flex items-center justify-center shrink-0">
                <PixelCharacterPortrait
                  subject={selectedSubject}
                  charClass={selectedClass}
                  size={60}
                  animated={!isLockedSelection}
                />
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-1 bg-[#8c6626] border-t border-[#f3d078]"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="font-pixel-ui text-sm sm:text-base font-bold text-[#f3d078] leading-snug break-words">
                  {chosenClass.namePt}
                </div>
                <div className="font-pixel text-xl text-[#e8dcc8] leading-none mt-1 truncate flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 border border-[#090705] inline-block shrink-0"
                    style={{ backgroundColor: chosenSubject.color }}
                  />
                  <span className="truncate">{chosenSubject.namePt}</span>
                </div>
                <div className="font-pixel text-base text-[#d98a4e] leading-tight mt-1 flex items-center gap-1.5 truncate">
                  <PixelSpellGlyph
                    kind={startingSpellDef?.tag || startingSpellDef?.icon || 'arcane'}
                    color={startingSpellDef?.color}
                    className="w-4 h-4 shrink-0"
                  />
                  <span className="truncate">
                    {startingSpellDef?.namePt || chosenClass.startingSpell.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Base Stats Strip */}
            <div className="grid grid-cols-4 border-y-2 border-[#2e231b] py-2 mb-3 text-center divide-x divide-[#2e231b]">
              <div>
                <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">HP</div>
                <div className="font-pixel-ui text-xs font-bold text-[#e8dcc8] tabular-nums">
                  {Math.round(liveStats.maxHp)}
                </div>
              </div>
              <div>
                <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">ATQ</div>
                <div className="font-pixel-ui text-xs font-bold text-[#f3d078] tabular-nums">
                  {Math.round(liveStats.attack)}
                </div>
              </div>
              <div>
                <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">VEL</div>
                <div className="font-pixel-ui text-xs font-bold text-[#7ac78f] tabular-nums">
                  {Math.round(liveStats.moveSpeed)}
                </div>
              </div>
              <div>
                <div className="font-pixel-ui text-[10px] text-[#9e8f7a]">
                  {liveStats.maxShield > 0 ? 'ESC' : 'CDR'}
                </div>
                <div className="font-pixel-ui text-xs font-bold text-[#7dd3fc] tabular-nums">
                  {liveStats.maxShield > 0
                    ? Math.round(liveStats.maxShield)
                    : `${Math.round(liveStats.cooldownReduction * 100)}%`}
                </div>
              </div>
            </div>

            {/* Direct Hairline Trait Ledger */}
            <div className="space-y-2.5">
              <div className="pb-2 border-b border-[#241b15]">
                <div className="font-pixel-ui text-[11px] font-bold text-[#d98a4e] mb-0.5 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="min-w-0 break-words">
                    Habilidade Ativa [Espaço] · {chosenClass.activeSkill?.namePt}
                  </span>
                  {chosenClassEval?.category !== 'starter' && !isClassLocked && (
                    <span className="inline-flex items-center gap-1 text-[#7ac78f] shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Liberada
                    </span>
                  )}
                </div>
                <p className="font-pixel text-base text-[#e8dcc8] leading-snug">
                  {isAdminLocked
                    ? 'Bloqueado: evolução exclusiva de conta administrativa autorizada (a partir de Sky).'
                    : chosenClass.activeSkill?.descriptionPt || chosenClass.perkTextPt}
                </p>
                {isProgressionClassLocked && chosenClassEval && (
                  <p className="font-pixel text-sm text-[#fca5a5] leading-snug mt-1">
                    {chosenClassEval.unlockSummaryPt}
                  </p>
                )}
              </div>

              <div>
                <div className="font-pixel-ui text-[11px] font-bold text-[#7ac78f] mb-0.5 flex items-center justify-between gap-2">
                  <span>Afinidade do Receptáculo</span>
                  {chosenRaceEval?.isSuperior && !isSubjectLocked && (
                    <span className="inline-flex items-center gap-1 text-[#7ac78f] shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Desbloqueada
                    </span>
                  )}
                </div>
                <p className="font-pixel text-base text-[#c4b59e] leading-snug">
                  {chosenSubject.bonusTextPt}
                </p>
                {isSubjectLocked && chosenRaceEval && (
                  <p className="font-pixel text-sm text-[#fca5a5] leading-snug mt-1">
                    {chosenRaceEval.unlockSummaryPt}
                  </p>
                )}
              </div>

              {onOpenClassGuide && (
                <button
                  type="button"
                  data-testid="open-class-guide-btn"
                  onClick={() => {
                    triggerUiTick('tab');
                    onOpenClassGuide(selectedClass);
                  }}
                  className="w-full py-2 px-3 bg-[#140e0b] border border-[#4d3b2d] hover:border-[#f3d078] hover:bg-[#1f1611] font-pixel-ui text-[11px] font-bold text-[#f3d078] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <PixelGrimoireIcon className="w-4 h-4 shrink-0" />
                  <span>
                    {isAdminAuthorizedForGod
                      ? 'Guia de Habilidades & Meta'
                      : 'Guia de Habilidades & Ativas'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {isAdminLocked ? (
            <button
              type="button"
              disabled
              data-testid="confirm-pact-locked-admin"
              className="w-full py-3 bg-[#1a1210] border-2 border-[#4f1412] font-pixel-ui text-xs text-[#9e8f7a] cursor-not-allowed flex items-center justify-center gap-2"
            >
              <PixelLockIcon className="w-4 h-4 shrink-0" />
              <span>Acesso Restrito — Conta Admin</span>
            </button>
          ) : isProgressionClassLocked ? (
            <button
              type="button"
              disabled
              data-testid="confirm-pact-locked-class"
              className="w-full py-3 bg-[#1a1210] border-2 border-[#4f1412] font-pixel-ui text-xs text-[#fca5a5] cursor-not-allowed flex items-center justify-center gap-2"
            >
              <PixelLockIcon className="w-4 h-4 shrink-0" />
              <span>Classe Bloqueada — Veja Requisitos</span>
            </button>
          ) : isSubjectLocked ? (
            <button
              type="button"
              disabled
              data-testid="confirm-pact-locked"
              className="w-full py-3 bg-[#1a1210] border-2 border-[#4f1412] font-pixel-ui text-xs text-[#fca5a5] cursor-not-allowed flex items-center justify-center gap-2"
            >
              <PixelLockIcon className="w-4 h-4 shrink-0" />
              <span>Raça Superior Bloqueada</span>
            </button>
          ) : (
            <SealPrimaryButton
              onClick={() => onConfirm(selectedSubject, selectedClass)}
              className="!py-3 !px-4"
            >
              SELAR PACTO
            </SealPrimaryButton>
          )}
        </aside>
      </div>
    </GrimoireFolio>
  );
};

