import React, { useEffect, useState } from 'react';
import { Swords, Compass, Shield, Lock, ShieldCheck, FastForward } from 'lucide-react';
import {
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonPermanentSave,
  DungeonRegionId,
  DungeonSessionMode,
} from '../../game/dungeon/types';
import { CLASS_EVOLUTIONS, DUNGEON_ARCHETYPE_LIST, DUNGEON_ARCHETYPES } from '../../game/dungeon/archetypes';
import { DUNGEON_REGION_LIST, DUNGEON_REGIONS } from '../../game/dungeon/regions';
import {
  CLASS_UNLOCK_REQUIREMENTS,
  EMPTY_RACE_PROGRESS,
  evaluateClassUnlock,
  STARTER_CLASS_IDS,
  STARTER_RACE_IDS,
  type RaceProgressSnapshot,
} from '../../game/raceProgression';
import { SUBJECTS } from '../../game/subjects';
import type { ClassId, GameSpeed, SubjectId } from '../../game/types';
import { GrimoireFolio, triggerUiTick } from '../grimoire/AbyssalPrimitives';

interface DungeonSetupModalProps {
  initialSubject: SubjectId;
  unlockedRaces?: SubjectId[];
  unlockedClasses?: ClassId[];
  raceProgress?: RaceProgressSnapshot;
  unlockedAchievementIds?: readonly string[];
  isAdminAuthorized?: boolean;
  dungeonSave: DungeonPermanentSave;
  sessionMode?: DungeonSessionMode;
  selectedGameSpeed?: GameSpeed;
  onSelectGameSpeed?: (speed: GameSpeed) => void;
  onStartSolo: (config: {
    playerName: string;
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
    regionId: DungeonRegionId;
    difficulty: DungeonDifficultyId;
    gameSpeed: GameSpeed;
  }) => void;
  onClose: () => void;
}

const DIFFICULTIES: Array<{ id: DungeonDifficultyId; labelPt: string; descPt: string }> = [
  { id: 'normal', labelPt: 'Normal', descPt: 'Curva padrão equilibrada.' },
  { id: 'veteran', labelPt: 'Veterano', descPt: '+42% HP · Requer sinergias.' },
  { id: 'nightmare', labelPt: 'Pesadelo', descPt: '+86% HP · Alta pressão.' },
  { id: 'abyssal', labelPt: 'Abissal', descPt: '+128% HP · Escudo & fúria Fase 2.' },
];

const WEAPON_CATEGORY_PT: Record<string, string> = {
  sword: 'Espadas',
  axe: 'Machados',
  spear: 'Lanças',
  dagger: 'Adagas',
  bow: 'Arcos',
  crossbow: 'Bestas',
  staff: 'Cajados',
  tome: 'Tomos',
  holy_artifact: 'Artefatos Sagrados',
};

export const DungeonSetupModal: React.FC<DungeonSetupModalProps> = ({
  initialSubject,
  unlockedRaces = [...STARTER_RACE_IDS],
  unlockedClasses = [...STARTER_CLASS_IDS],
  raceProgress = EMPTY_RACE_PROGRESS,
  unlockedAchievementIds = [],
  isAdminAuthorized = false,
  dungeonSave,
  sessionMode = 'solo',
  selectedGameSpeed = 1,
  onSelectGameSpeed,
  onStartSolo,
  onClose,
}) => {
  const effectiveUnlockedRaces: SubjectId[] = isAdminAuthorized
    ? (Object.keys(SUBJECTS) as SubjectId[])
    : unlockedRaces;
  const effectiveUnlockedClasses: ClassId[] = isAdminAuthorized
    ? (DUNGEON_ARCHETYPE_LIST.map((a) => a.id) as ClassId[])
    : unlockedClasses;

  const effectiveInitialSubject: SubjectId = effectiveUnlockedRaces.includes(initialSubject)
    ? initialSubject
    : 'human';

  const [archetypeId, setArchetypeId] = useState<DungeonArchetypeId>('wizard');
  const [playerName, setPlayerName] = useState<string>(
    () => DUNGEON_ARCHETYPES['wizard'].namePt
  );
  const [nameCustomized, setNameCustomized] = useState<boolean>(false);
  const [subjectId, setSubjectId] = useState<SubjectId>(effectiveInitialSubject);
  const [regionId, setRegionId] = useState<DungeonRegionId>('buried_catacombs');
  const [difficulty, setDifficulty] = useState<DungeonDifficultyId>('normal');
  const [localSpeed, setLocalSpeed] = useState<GameSpeed>(selectedGameSpeed);
  const activeSpeed: GameSpeed = sessionMode === 'coop' ? 1 : (onSelectGameSpeed ? selectedGameSpeed : localSpeed);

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

  const activeArch = DUNGEON_ARCHETYPES[archetypeId];
  const activeRegion = DUNGEON_REGIONS[regionId];
  const lockedClassEval = evaluateClassUnlock(
    archetypeId as ClassId,
    raceProgress,
    isAdminAuthorized,
    unlockedAchievementIds
  );
  const isChosenRaceUnlocked = effectiveUnlockedRaces.includes(subjectId);
  const isChosenClassUnlocked =
    effectiveUnlockedClasses.includes(archetypeId as ClassId) || lockedClassEval.unlocked;
  const canStartSolo = isChosenRaceUnlocked && isChosenClassUnlocked;
  const lockedClassRule = CLASS_UNLOCK_REQUIREMENTS[archetypeId as ClassId];

  return (
    <GrimoireFolio
      title="EXPEDIÇÃO DE MASMORRA SOLO"
      subtitle={`Salas ramificadas, ${DUNGEON_ARCHETYPE_LIST.length} classes de combate, sinergias e ascensão`}
      icon={<Compass className="w-5 h-5 text-[#f3d078]" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      headerRight={
        <div className="flex items-center gap-2">
          {isAdminAuthorized && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 bg-[#16291c] border border-[#7ac78f] font-pixel-ui text-[9px] text-[#7ac78f]">
              <ShieldCheck className="w-3 h-3" /> ADMIN
            </span>
          )}
          <div className="font-pixel text-base text-[#c4b59e] hidden sm:block">
            Concluídas: <span className="text-[#f3d078] tabular-nums">{dungeonSave.expeditionsCompleted}</span>
          </div>
        </div>
      }
      footer={
        <div className="flex flex-wrap justify-end gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 sm:py-2.5 pixel-btn-stone font-pixel-title text-[9px] cursor-pointer"
          >
            VOLTAR
          </button>
          <button
            type="button"
            data-testid="start-solo-dungeon"
            disabled={!canStartSolo}
            onClick={() => {
              if (!canStartSolo) return;
              triggerUiTick('select');
              onStartSolo({
                playerName: playerName.trim() || activeArch.namePt,
                subjectId,
                archetypeId,
                regionId,
                difficulty,
                gameSpeed: activeSpeed,
              });
            }}
            className="px-4 sm:px-6 py-2 sm:py-2.5 pixel-btn-crimson font-pixel-title text-[9px] sm:text-[10px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {!canStartSolo && <Lock className="w-3.5 h-3.5 shrink-0" />}
            <span>
              {!isChosenRaceUnlocked
                ? 'RAÇA BLOQUEADA'
                : !isChosenClassUnlocked
                ? 'CLASSE BLOQUEADA'
                : 'INICIAR EXPEDIÇÃO SOLO'}
            </span>
          </button>
        </div>
      }
    >
      <div className="flex-1 min-h-0 overflow-y-auto touch-scroll-y pr-1 space-y-3">
        {/* Player Name & Vessel Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="grimoire-recess p-3">
            <label className="block font-pixel-title text-[8px] text-[#c89d54] mb-1.5">
              NOME DO EXPEDICIONÁRIO
            </label>
            <input
              type="text"
              data-testid="dungeon-player-name-input"
              maxLength={18}
              value={playerName}
              onChange={(e) => {
                const val = e.target.value;
                setPlayerName(val);
                setNameCustomized(val.trim().length > 0);
              }}
              className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl focus:border-[#f3d078]"
              placeholder={activeArch.namePt}
            />
          </div>

          <div className="grimoire-recess p-3">
            <label className="block font-pixel-title text-[8px] text-[#c89d54] mb-1.5">
              RECEPTÁCULO / RAÇA ({effectiveUnlockedRaces.length}/{Object.keys(SUBJECTS).length} DESBLOQUEADAS)
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as SubjectId)}
              className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl focus:border-[#f3d078]"
            >
              {Object.values(SUBJECTS).map((s) => {
                const unlocked = effectiveUnlockedRaces.includes(s.id);
                return (
                  <option key={s.id} value={s.id} disabled={!unlocked}>
                    {unlocked ? `${s.namePt} — ${s.bonusTextPt}` : `[BLOQUEADA] ${s.namePt} — Desbloqueie na Progressão`}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* All Public Classes from Subjects */}
        <div>
          <div className="font-pixel-title text-[9px] text-[#f3d078] mb-2 flex items-center justify-between gap-2 flex-wrap">
            <span className="flex items-center gap-2">
              <Swords className="w-3.5 h-3.5 text-[#c89d54]" />
              <span>CLASSE DA EXPEDIÇÃO ({DUNGEON_ARCHETYPE_LIST.length} CLASSES · {DUNGEON_ARCHETYPE_LIST.length * 2} ASCENSÕES)</span>
            </span>
            <span className="font-pixel text-sm text-[#c4b59e]">
              {DUNGEON_ARCHETYPE_LIST.filter((a) => effectiveUnlockedClasses.includes(a.id as ClassId)).length}/
              {DUNGEON_ARCHETYPE_LIST.length} liberadas
            </span>
          </div>
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
            {DUNGEON_ARCHETYPE_LIST.map((arch) => {
              const selected = arch.id === archetypeId;
              const unlocked = effectiveUnlockedClasses.includes(arch.id as ClassId);
              return (
                <button
                  key={arch.id}
                  type="button"
                  data-testid={`dungeon-class-${arch.id}`}
                  onClick={() => {
                    triggerUiTick('select');
                    setArchetypeId(arch.id);
                    if (!nameCustomized) {
                      setPlayerName(arch.namePt);
                    }
                  }}
                  className={`p-2 border-2 text-left cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#361614] border-[#f3d078]'
                      : unlocked
                      ? 'bg-[#15100d] border-[#3d2e24] hover:border-[#8c6626]'
                      : 'bg-[#0e0a09] border-[#3d1c19] opacity-80 hover:opacity-100 hover:border-[#8f3f16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span
                      className="w-2.5 h-2.5 border border-[#090705] shrink-0"
                      style={{ backgroundColor: arch.color }}
                    />
                    {unlocked ? (
                      <span className="font-pixel text-xs text-[#9e8f7a] truncate">{arch.resourceLabelPt}</span>
                    ) : (
                      <span className="font-pixel-ui text-[9px] text-[#fca5a5] flex items-center gap-0.5 shrink-0">
                        <Lock className="w-2.5 h-2.5" /> Bloq.
                      </span>
                    )}
                  </div>
                  <div className="font-pixel-title text-[8px] text-[#f3d078] leading-tight truncate">
                    {arch.namePt}
                  </div>
                  <div className="font-pixel text-sm text-[#c4b59e] leading-tight mt-0.5 truncate">
                    {arch.rolePt}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grimoire-recess p-3 mt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="font-pixel-title text-[8px] text-[#c89d54]">
                {activeArch.namePt} · ATIVA: {activeArch.activeSkill.namePt}
              </div>
              <p className="font-pixel text-lg text-[#e8dcc8] leading-snug mt-1">
                {activeArch.descriptionPt}
              </p>
              {!isChosenClassUnlocked && lockedClassRule && (
                <div className="mt-1 space-y-0.5">
                  <p className="font-pixel text-base text-[#fca5a5] leading-snug">
                    Bloqueada: {lockedClassRule.unlockSummaryPt}
                  </p>
                  {lockedClassEval.achievementCriteria.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {lockedClassEval.achievementCriteria.map((ac) => (
                        <span
                          key={ac.achievementId}
                          className={`px-1.5 py-0.5 border font-pixel text-xs ${
                            ac.completed
                              ? 'bg-[#1a2e20] border-[#7ac78f] text-[#7ac78f]'
                              : 'bg-[#2b1210] border-[#c43c35] text-[#f3d078]'
                          }`}
                        >
                          {ac.completed ? '✓ ' : '★ '}
                          {ac.namePt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="font-pixel text-base text-[#7ac78f] mt-1">
                Armas compatíveis: {activeArch.compatibleWeapons.map((w) => WEAPON_CATEGORY_PT[w] || w).join(', ')}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="font-pixel-title text-[8px] text-[#f3d078]">
                ASCENSÕES DISPONÍVEIS (VIA TRIBUTO + SACRIFÍCIO)
              </div>
              {activeArch.evolutions.map((evoId) => {
                const evo = CLASS_EVOLUTIONS[evoId];
                const seen = dungeonSave.discoveredEvolutions.includes(evoId);
                return (
                  <div key={evoId} className="bg-[#120d0a] border border-[#33271e] px-2.5 py-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel-title text-[8px]" style={{ color: evo.color }}>
                        {evo.namePt}
                      </span>
                      <span className="font-pixel text-sm text-[#9e8f7a] shrink-0">
                        {seen ? 'Descoberta' : `Nv.${evo.minLevel}+`}
                      </span>
                    </div>
                    <div className="font-pixel text-base text-[#c4b59e] leading-tight">
                      {evo.identityPt}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Region & Difficulty */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2">
            <div className="font-pixel-title text-[9px] text-[#f3d078] mb-2">
              REGIÃO DA EXPEDIÇÃO (BIOMA, FACÇÃO E CHEFE)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DUNGEON_REGION_LIST.map((reg) => {
                const selected = reg.id === regionId;
                const cleared = dungeonSave.regionsCleared.includes(reg.id);
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => {
                      triggerUiTick('select');
                      setRegionId(reg.id);
                    }}
                    className={`p-3 border-2 text-left cursor-pointer ${
                      selected
                        ? 'bg-[#211914] border-[#f3d078]'
                        : 'bg-[#120d0a] border-[#3d2e24] hover:border-[#8c6626]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span
                        className="w-2.5 h-2.5 shrink-0"
                        style={{ backgroundColor: reg.accentColor }}
                      />
                      <span className="font-pixel text-sm text-[#7ac78f]">
                        {cleared ? 'Concluída' : `Nv.${reg.recommendedLevel}+`}
                      </span>
                    </div>
                    <div className="font-pixel-title text-[8px] text-[#f3d078] leading-snug">
                      {reg.namePt}
                    </div>
                    <div className="font-pixel text-base text-[#c4b59e] leading-tight mt-1">
                      Chefe: {reg.bossNamePt}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="font-pixel text-base text-[#9e8f7a] mt-1.5">
              {activeRegion.descriptionPt}
            </div>
          </div>

          <div>
            <div className="font-pixel-title text-[9px] text-[#f3d078] mb-2 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#c89d54]" />
              <span>DIFICULDADE</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DIFFICULTIES.map((d) => {
                const selected = d.id === difficulty;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      triggerUiTick('select');
                      setDifficulty(d.id);
                    }}
                    className={`p-2 border-2 text-left cursor-pointer ${
                      selected
                        ? 'bg-[#4f1412] border-[#f3d078] text-[#fff8eb]'
                        : 'bg-[#120d0a] border-[#3d2e24] text-[#c4b59e] hover:border-[#8c6626]'
                    }`}
                  >
                    <div className="font-pixel-title text-[8px]">{d.labelPt}</div>
                    <div className="font-pixel text-sm text-[#c4b59e] leading-tight mt-0.5">
                      {d.descPt}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 grimoire-recess p-2.5" data-testid="dungeon-speed-selector">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-pixel-title text-[8px] text-[#f3d078] flex items-center gap-1">
                  <FastForward className="w-3 h-3 text-[#c89d54]" />
                  <span>VELOCIDADE</span>
                </span>
                <span className="font-pixel text-xs text-[#9e8f7a] inline-flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5" />
                  {sessionMode === 'coop' ? 'Co-op fixado em 1x' : 'Fixa na partida (Co-op: 1x)'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as GameSpeed[]).map((spd) => {
                  const isLockedCoop = sessionMode === 'coop';
                  const active = activeSpeed === spd;
                  return (
                    <button
                      key={spd}
                      type="button"
                      data-testid={`dungeon-speed-${spd}x`}
                      disabled={isLockedCoop && spd !== 1}
                      onClick={() => {
                        if (isLockedCoop) return;
                        triggerUiTick('select');
                        setLocalSpeed(spd);
                        onSelectGameSpeed?.(spd);
                      }}
                      className={`py-1.5 border-2 font-pixel-title text-[8px] transition-colors ${
                        isLockedCoop && spd !== 1
                          ? 'bg-[#0b0806] border-[#261d17] text-[#6b5d4d] cursor-not-allowed opacity-50'
                          : active
                          ? 'bg-[#4f1412] border-[#f3d078] text-[#fff8eb] cursor-pointer'
                          : 'bg-[#120d0a] border-[#3d2e24] text-[#c4b59e] hover:border-[#8c6626] cursor-pointer'
                      }`}
                    >
                      {spd}X
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </GrimoireFolio>
  );
};

