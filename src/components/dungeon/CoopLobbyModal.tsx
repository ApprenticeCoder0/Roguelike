import React, { useState } from 'react';
import { Copy, Check, Crown, Users } from 'lucide-react';
import {
  CoopLobbyRoomState,
  DungeonArchetypeId,
  DungeonDifficultyId,
  DungeonRegionId,
} from '../../game/dungeon/types';
import { DUNGEON_ARCHETYPE_LIST, DUNGEON_ARCHETYPES } from '../../game/dungeon/archetypes';
import { DUNGEON_REGION_LIST } from '../../game/dungeon/regions';
import { SUBJECTS } from '../../game/subjects';
import type { SubjectId } from '../../game/types';
import { GrimoireFolio, triggerUiTick } from '../grimoire/AbyssalPrimitives';

interface CoopLobbyModalProps {
  lobby: CoopLobbyRoomState;
  localPlayerId: string;
  onUpdateMember: (patch: {
    archetypeId?: DungeonArchetypeId;
    subjectId?: SubjectId;
    ready?: boolean;
  }) => void;
  onUpdateRoomConfig: (regionId: DungeonRegionId, difficulty: DungeonDifficultyId) => void;
  onStartExpedition: () => void;
  onLeave: () => void;
}

export const CoopLobbyModal: React.FC<CoopLobbyModalProps> = ({
  lobby,
  localPlayerId,
  onUpdateMember,
  onUpdateRoomConfig,
  onStartExpedition,
  onLeave,
}) => {
  const [copied, setCopied] = useState(false);
  const me = lobby.members.find((m) => m.playerId === localPlayerId);
  const isHost = lobby.hostId === localPlayerId;
  const allReady = lobby.members.length >= 1 && lobby.members.every((m) => m.ready || m.isHost);

  const handleCopy = () => {
    navigator.clipboard?.writeText(lobby.roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <GrimoireFolio
      title={`SALA CO-OP · ${lobby.roomCode}`}
      subtitle="Multijogador online sincronizado em tempo real (até 4 jogadores)"
      icon={<Users className="w-5 h-5 text-[#f3d078]" />}
      onClose={onLeave}
      closeLabel="Sair da Sala"
      maxWidthClass="max-w-4xl"
      headerRight={
        <button
          type="button"
          onClick={handleCopy}
          className="px-3 py-1.5 pixel-btn-stone font-pixel-title text-[8px] flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#7ac78f]" /> : <Copy className="w-3.5 h-3.5" />}
          <span data-testid="coop-room-code">{lobby.roomCode}</span>
        </button>
      }
    >
      <div className="space-y-4 overflow-y-auto pr-1">
        {/* Party Roster */}
        <div>
          <div className="font-pixel-title text-[9px] text-[#c89d54] mb-2">
            GRUPO ({lobby.members.length}/4)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {lobby.members.map((member) => {
              const arch = DUNGEON_ARCHETYPES[member.archetypeId];
              const subj = SUBJECTS[member.subjectId];
              const isMe = member.playerId === localPlayerId;
              return (
                <div
                  key={member.playerId}
                  className={`p-3 border-2 flex items-center justify-between gap-3 ${
                    isMe ? 'bg-[#211914] border-[#f3d078]' : 'bg-[#120d0a] border-[#3d2e24]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-pixel-title text-[9px] text-[#f3d078]">
                      {member.isHost && <Crown className="w-3.5 h-3.5 text-[#f3d078] shrink-0" />}
                      <span className="truncate">{member.name}</span>
                      {isMe && <span className="text-[#7ac78f]">(VOCÊ)</span>}
                    </div>
                    <div className="font-pixel text-lg text-[#e8dcc8] leading-tight mt-0.5">
                      {arch?.namePt} · {subj?.namePt}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 border font-pixel-title text-[8px] shrink-0 ${
                      member.ready || member.isHost
                        ? 'bg-[#143320] border-[#7ac78f] text-[#7ac78f]'
                        : 'bg-[#1a130f] border-[#4d3b2d] text-[#9e8f7a]'
                    }`}
                  >
                    {member.isHost ? 'ANFITRIÃO' : member.ready ? 'PRONTO' : 'AGUARDANDO'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Local Player Class/Vessel Controls */}
        {me && (
          <div className="grimoire-recess p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-pixel-title text-[8px] text-[#c89d54] mb-1">
                SUA CLASSE NA SALA
              </label>
              <select
                value={me.archetypeId}
                onChange={(e) =>
                  onUpdateMember({ archetypeId: e.target.value as DungeonArchetypeId })
                }
                className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl"
              >
                {DUNGEON_ARCHETYPE_LIST.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.namePt} ({a.rolePt})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-pixel-title text-[8px] text-[#c89d54] mb-1">
                SEU RECEPTÁCULO
              </label>
              <select
                value={me.subjectId}
                onChange={(e) => onUpdateMember({ subjectId: e.target.value as SubjectId })}
                className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl"
              >
                {Object.values(SUBJECTS).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.namePt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Host Region & Difficulty Controls */}
        <div className="grimoire-recess p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="font-pixel-title text-[8px] text-[#c89d54] mb-1">REGIÃO</div>
            <select
              disabled={!isHost}
              value={lobby.regionId}
              onChange={(e) =>
                onUpdateRoomConfig(e.target.value as DungeonRegionId, lobby.difficulty)
              }
              className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl disabled:opacity-60"
            >
              {DUNGEON_REGION_LIST.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.namePt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="font-pixel-title text-[8px] text-[#c89d54] mb-1">DIFICULDADE</div>
            <select
              disabled={!isHost}
              value={lobby.difficulty}
              onChange={(e) =>
                onUpdateRoomConfig(lobby.regionId, e.target.value as DungeonDifficultyId)
              }
              className="w-full px-3 py-2 bg-[#090705] border-2 border-[#4d3b2d] text-[#e8dcc8] font-pixel text-xl disabled:opacity-60"
            >
              <option value="normal">Normal</option>
              <option value="veteran">Veterano</option>
              <option value="nightmare">Pesadelo</option>
              <option value="abyssal">Abissal</option>
            </select>
          </div>
        </div>

        {/* Lobby Actions */}
        <div className="pt-2 border-t-2 border-[#33271e] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onLeave}
            className="px-4 py-2 pixel-btn-stone font-pixel-title text-[9px] cursor-pointer"
          >
            SAIR DA SALA
          </button>

          <div className="flex items-center gap-2">
            {!isHost && me && (
              <button
                type="button"
                data-testid="coop-toggle-ready"
                onClick={() => {
                  triggerUiTick('toggle');
                  onUpdateMember({ ready: !me.ready });
                }}
                className={`px-5 py-2.5 border-2 font-pixel-title text-[9px] cursor-pointer ${
                  me.ready
                    ? 'bg-[#143320] border-[#7ac78f] text-[#7ac78f]'
                    : 'pixel-btn-stone text-[#f3d078]'
                }`}
              >
                {me.ready ? 'PRONTO!' : 'MARCAR PRONTO'}
              </button>
            )}

            {isHost && (
              <button
                type="button"
                data-testid="coop-start-btn"
                disabled={!allReady}
                onClick={() => {
                  triggerUiTick('select');
                  onStartExpedition();
                }}
                className="px-6 py-2.5 pixel-btn-crimson font-pixel-title text-[10px] cursor-pointer disabled:opacity-40"
              >
                INICIAR EXPEDIÇÃO ({lobby.members.length}P)
              </button>
            )}
          </div>
        </div>
      </div>
    </GrimoireFolio>
  );
};
