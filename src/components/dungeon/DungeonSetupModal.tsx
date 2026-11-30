import React, { useState } from 'react';
import { Swords, Users, User as UserIcon, Compass, Shield } from 'lucide-react';
import {
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonPermanentSave,
  DungeonRegionId,
} from '../../game/dungeon/types';
import { CLASS_EVOLUTIONS, DUNGEON_ARCHETYPE_LIST, DUNGEON_ARCHETYPES } from '../../game/dungeon/archetypes';
import { DUNGEON_REGION_LIST, DUNGEON_REGIONS } from '../../game/dungeon/regions';
import { SUBJECTS } from '../../game/subjects';
import type { SubjectId } from '../../game/types';
import { GrimoireFolio, GrimoireTabNav, triggerUiTick } from '../grimoire/AbyssalPrimitives';

interface DungeonSetupModalProps {
  initialSubject: SubjectId;
  dungeonSave: DungeonPermanentSave;
  onStartSolo: (config: {
    playerName: string;
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
    regionId: DungeonRegionId;
    difficulty: DungeonDifficultyId;
  }) => void;
  onCreateCoopRoom: (config: {
    playerName: string;
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
    regionId: DungeonRegionId;
    difficulty: DungeonDifficultyId;
  }) => void;
  onJoinCoopRoom: (config: {
    roomCode: string;
    playerName: string;
    subjectId: SubjectId;
    archetypeId: DungeonArchetypeId;
  }) => void;
  onClose: () => void;
}

const DIFFICULTIES: Array<{ id: DungeonDifficultyId; labelPt: string; descPt: string }> = [
  { id: 'normal', labelPt: 'Normal', descPt: 'Curva padrão equilibrada.' },
  { id: 'veteran', labelPt: 'Veterano', descPt: '+28% HP · Mais Elites.' },
  { id: 'nightmare', labelPt: 'Pesadelo', descPt: '+62% HP · Alta pressão.' },
  { id: 'abyssal', labelPt: 'Abissal', descPt: '+105% HP · Desafio máximo.' },
];

export const DungeonSetupModal: React.FC<DungeonSetupModalProps> = ({
  initialSubject,
  dungeonSave,
  onStartSolo,
  onCreateCoopRoom,
  onJoinCoopRoom,
  onClose,
}) => {
  const [tab, setTab] = useState<'solo' | 'coop'>('solo');
  const [playerName, setPlayerName] = useState<string>('Viajante');
  const [subjectId, setSubjectId] = useState<SubjectId>(initialSubject);
  const [archetypeId, setArchetypeId] = useState<DungeonArchetypeId>('warrior');
  const [regionId, setRegionId] = useState<DungeonRegionId>('buried_catacombs');
  const [difficulty, setDifficulty] = useState<DungeonDifficultyId>('normal');
  const [joinCode, setJoinCode] = useState<string>('');

  const activeArch = DUNGEON_ARCHETYPES[archetypeId];
  const activeRegion = DUNGEON_REGIONS[regionId];

  return (
    <GrimoireFolio
      title="EXPEDIÇÃO DE MASMORRA"
      subtitle="Salas ramificadas, classes de combate, sinergias, ascensão e Co-op Online"
      icon={<Compass className="w-5 h-5 text-[#f3d078]" />}
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      headerRight={
        <div className="font-pixel text-base text-[#c4b59e] hidden sm:block">
          Concluídas: <span className="text-[#f3d078] tabular-nums">{dungeonSave.expeditionsCompleted}</span>
        </div>
      }
    >
      <GrimoireTabNav
        activeId={tab}
        onSelect={setTab}
        items={[
          { id: 'solo', label: 'EXPEDIÇÃO SOLO', icon: <UserIcon className="w-3.5 h-3.5" /> },
          { id: 'coop', label: 'CO-OP ONLINE (2-4)', icon: <Users className="w-3.5 h-3.5" /> },
        ]}
      />

      <div className="overflow-y-auto pr-1 space-y-4">
        {/* Player Name & Vessel Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="grimoire-recess p-3">
            <label className="block font-pixel-title text-[8px] text-[#c89d54] mb-1.5">
              NOME DO EXPEDICIONÁRIO
            </label>
            <input
              type="text"
              maxLength={18}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl focus:border-[#f3d078]"
              placeholder="Seu nome na masmorra"
            />
          </div>

          <div className="grimoire-recess p-3">
            <label className="block font-pixel-title text-[8px] text-[#c89d54] mb-1.5">
              RECEPTÁCULO / RAÇA (PASSIVA RACIAL)
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as SubjectId)}
              className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl focus:border-[#f3d078]"
            >
              {Object.values(SUBJECTS).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.namePt} — {s.bonusTextPt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 5 Combat Archetypes */}
        <div>
          <div className="font-pixel-title text-[9px] text-[#f3d078] mb-2 flex items-center gap-2">
            <Swords className="w-3.5 h-3.5 text-[#c89d54]" />
            <span>ARQUÉTIPO DE CLASSE (5 CLASSES · 10 EVOLUÇÕES)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {DUNGEON_ARCHETYPE_LIST.map((arch) => {
              const selected = arch.id === archetypeId;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => {
                    triggerUiTick('select');
                    setArchetypeId(arch.id);
                  }}
                  className={`p-2.5 border-2 text-left cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#361614] border-[#f3d078]'
                      : 'bg-[#15100d] border-[#3d2e24] hover:border-[#8c6626]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className="w-3 h-3 border border-[#090705] shrink-0"
                      style={{ backgroundColor: arch.color }}
                    />
                    <span className="font-pixel text-sm text-[#9e8f7a]">{arch.resourceLabelPt}</span>
                  </div>
                  <div className="font-pixel-title text-[8px] sm:text-[9px] text-[#f3d078] leading-tight">
                    {arch.namePt}
                  </div>
                  <div className="font-pixel text-base text-[#c4b59e] leading-tight mt-1">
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
              <div className="font-pixel text-base text-[#7ac78f] mt-1">
                Armas compatíveis: {activeArch.compatibleWeapons.join(', ')}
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
                    <div className="flex items-center justify-between">
                      <span className="font-pixel-title text-[8px]" style={{ color: evo.color }}>
                        {evo.namePt}
                      </span>
                      <span className="font-pixel text-sm text-[#9e8f7a]">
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
          </div>
        </div>
      </div>

      {/* Pinned Action Bar */}
      {tab === 'solo' ? (
        <div className="pt-3 mt-3 border-t-2 border-[#33271e] flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 pixel-btn-stone font-pixel-title text-[9px] cursor-pointer"
          >
            VOLTAR
          </button>
          <button
            type="button"
            data-testid="start-solo-dungeon"
            onClick={() => {
              triggerUiTick('select');
              onStartSolo({ playerName, subjectId, archetypeId, regionId, difficulty });
            }}
            className="px-6 py-2.5 pixel-btn-crimson font-pixel-title text-[10px] cursor-pointer"
          >
            INICIAR EXPEDIÇÃO SOLO
          </button>
        </div>
      ) : (
        <div className="pt-3 mt-3 border-t-2 border-[#33271e] grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
          <div className="grimoire-recess p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="font-pixel-title text-[9px] text-[#f3d078]">
                CRIAR SALA CO-OP
              </div>
              <div className="font-pixel text-base text-[#c4b59e]">
                Abre sala online autoritativa com código de convite (até 4 jogadores).
              </div>
            </div>
            <button
              type="button"
              data-testid="create-coop-room"
              onClick={() => {
                triggerUiTick('select');
                onCreateCoopRoom({ playerName, subjectId, archetypeId, regionId, difficulty });
              }}
              className="w-full py-2.5 pixel-btn-crimson font-pixel-title text-[9px] cursor-pointer"
            >
              CRIAR SALA ONLINE
            </button>
          </div>

          <div className="grimoire-recess p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="font-pixel-title text-[9px] text-[#7ac78f]">
                ENTRAR POR CÓDIGO DE CONVITE
              </div>
              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="EX: A7K9P2"
                data-testid="coop-join-code-input"
                className="w-full mt-1.5 px-3 py-1.5 bg-[#090705] border-2 border-[#4d3b2d] text-[#f3d078] font-pixel-title text-xs uppercase tracking-widest"
              />
            </div>
            <button
              type="button"
              data-testid="join-coop-room"
              disabled={joinCode.trim().length < 4}
              onClick={() => {
                triggerUiTick('select');
                onJoinCoopRoom({
                  roomCode: joinCode.trim().toUpperCase(),
                  playerName,
                  subjectId,
                  archetypeId,
                });
              }}
              className="w-full py-2.5 pixel-btn-stone border-[#7ac78f] text-[#7ac78f] font-pixel-title text-[9px] cursor-pointer disabled:opacity-40"
            >
              ENTRAR NA SALA
            </button>
          </div>
        </div>
      )}
    </GrimoireFolio>
  );
};
