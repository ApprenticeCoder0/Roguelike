import React, { useState, useEffect, useMemo } from 'react';
import { SubjectId, ClassId } from '../game/types';
import { SUBJECTS, CLASSES } from '../game/subjects';
import { BASE_SPELLS } from '../game/spells';
import { createInitialStats } from '../game/rules';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import {
  GrimoireFolio,
  GrimoireTabNav,
  PixelCornerBrackets,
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
  onConfirm: (subjectId: SubjectId, classId: ClassId) => void;
  onClose: () => void;
}

export const CharacterSelectModal: React.FC<CharacterSelectModalProps> = ({
  currentSubject,
  currentClass,
  isAdminAuthorizedForGod,
  onConfirm,
  onClose,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>(currentSubject);
  const [selectedClass, setSelectedClass] = useState<ClassId>(currentClass);
  const [activeTab, setActiveTab] = useState<'class' | 'subject'>('class');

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

  const subjectList = Object.values(SUBJECTS);
  const classList = Object.values(CLASSES);

  const chosenSubject = SUBJECTS[selectedSubject];
  const chosenClass = CLASSES[selectedClass];
  const startingSpellDef = BASE_SPELLS[chosenClass.startingSpell];
  const isLockedSelection = Boolean(chosenClass.isAdminExclusive && !isAdminAuthorizedForGod);

  const liveStats = useMemo(
    () => createInitialStats(selectedSubject, selectedClass),
    [selectedSubject, selectedClass]
  );

  return (
    <GrimoireFolio
      title="Altar de Receptáculos & Classes"
      subtitle={`Vincule uma das ${classList.length} classes arcanas a um dos ${subjectList.length} receptáculos`}
      icon={<PixelSwordIcon className="w-6 h-6" />}
      onClose={onClose}
      closeLabel="Close"
      maxWidthClass="max-w-5xl"
    >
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
            badge: subjectList.length,
          },
        ]}
      />

      {/* Two-Column Ritual Layout: Scrollable Roster + Architectural Shrine Dossier */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[1fr_360px] gap-4">
        {/* Left Scrollable Roster */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          {activeTab === 'class' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {classList.map((c) => {
                const isSelected = c.id === selectedClass;
                const isAdminLocked = Boolean(c.isAdminExclusive && !isAdminAuthorizedForGod);
                const spellDef = BASE_SPELLS[c.startingSpell];
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      triggerUiTick('select');
                      setSelectedClass(c.id);
                    }}
                    className={`relative text-left p-3 flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'soul-pact-plate !border-[#f3d078]'
                        : isAdminLocked
                        ? 'bg-[#100b0a] border-2 border-[#4f1412] opacity-80 hover:opacity-100'
                        : 'bg-[#110d0a] border-2 border-[#33271e] hover:bg-[#1c1510] hover:border-[#8c6626]'
                    }`}
                    style={{
                      borderLeftWidth: '5px',
                      borderLeftColor: isSelected ? '#f3d078' : c.color,
                      boxShadow: isSelected
                        ? 'inset 0 0 0 1px #594328, 0 3px 0 #050403'
                        : '0 2px 0 #050403',
                    }}
                  >
                    {isAdminLocked ? (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 bg-[#3d110e] border border-[#c43c35] font-pixel-ui text-[10px] text-[#fca5a5] flex items-center gap-1">
                        <PixelLockIcon className="w-3 h-3" /> Admin
                      </span>
                    ) : isSelected ? (
                      <span className="absolute top-2.5 right-2.5">
                        <PixelWaxSealDiamond className="w-3 h-3" color="#f3d078" />
                      </span>
                    ) : null}

                    <div
                      className="w-14 h-14 sanctum-alcove flex items-center justify-center shrink-0"
                      style={{ borderColor: isSelected ? '#c89d54' : '#3d2e24' }}
                    >
                      <PixelCharacterPortrait
                        subject={selectedSubject}
                        charClass={c.id}
                        size={46}
                        animated={isSelected}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4
                        className={`font-pixel-ui text-xs sm:text-sm font-bold text-[#e8dcc8] mb-0.5 leading-snug ${
                          isAdminLocked ? 'pr-16' : 'pr-6'
                        }`}
                      >
                        {c.namePt}
                      </h4>
                      <div
                        className="font-pixel text-base leading-tight mb-0.5 flex items-center gap-1.5 truncate"
                        style={{ color: c.color }}
                      >
                        <PixelSpellGlyph
                          kind={spellDef?.tag || spellDef?.icon || 'arcane'}
                          color={spellDef?.color}
                          className="w-3.5 h-3.5"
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
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'subject' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {subjectList.map((s) => {
                const isSelected = s.id === selectedSubject;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      triggerUiTick('select');
                      setSelectedSubject(s.id);
                    }}
                    className={`relative text-left p-3 flex items-center gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'soul-pact-plate !border-[#f3d078]'
                        : 'bg-[#110d0a] border-2 border-[#33271e] hover:bg-[#1c1510] hover:border-[#8c6626]'
                    }`}
                    style={{
                      borderLeftWidth: '5px',
                      borderLeftColor: isSelected ? '#f3d078' : s.color,
                      boxShadow: isSelected
                        ? 'inset 0 0 0 1px #594328, 0 3px 0 #050403'
                        : '0 2px 0 #050403',
                    }}
                  >
                    {isSelected && (
                      <span className="absolute top-2.5 right-2.5">
                        <PixelWaxSealDiamond className="w-3 h-3" color="#f3d078" />
                      </span>
                    )}

                    <div
                      className="w-14 h-14 sanctum-alcove flex items-center justify-center shrink-0"
                      style={{ borderColor: isSelected ? '#c89d54' : s.color }}
                    >
                      <PixelCharacterPortrait
                        subject={s.id}
                        charClass={selectedClass}
                        size={46}
                        animated={isSelected}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-pixel-ui text-xs sm:text-sm font-bold text-[#e8dcc8] mb-0.5 leading-snug pr-6">
                        {s.namePt}
                      </h4>
                      <div className="font-pixel text-base text-[#9e8f7a] leading-tight">
                        {s.name}
                      </div>
                      <p className="font-pixel text-base text-[#7ac78f] leading-snug mt-0.5">
                        {s.bonusTextPt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Architectural Pact Shrine (Matches Bound Vessel Language, Zero Nested Boxes) */}
        <aside className="vessel-shrine p-4 sm:p-5 flex flex-col justify-between gap-3 shrink-0">
          <PixelCornerBrackets tone="gold" />

          <div>
            <div className="flex items-center justify-between border-b-2 border-[#33271e] pb-2 mb-3">
              <span className="font-pixel-ui text-xs font-bold text-[#c7b8a0]">Pacto Selecionado</span>
              <span className="font-pixel-ui text-xs font-semibold text-[#7ac78f] flex items-center gap-1.5">
                <PixelWaxSealDiamond className="w-2.5 h-2.5" color="#7ac78f" />
                <span>
                  {chosenClass.evolvesInto
                    ? `Evolui ▸ ${CLASSES[chosenClass.evolvesInto]?.namePt.split(' ')[0]}`
                    : chosenClass.isAdminExclusive
                    ? 'Admin'
                    : 'Pronto'}
                </span>
              </span>
            </div>

            {/* Arched Sanctum Pedestal + Class/Subject Identity */}
            <div className="flex items-center gap-3.5 mb-3.5">
              <div className="relative w-20 h-20 sanctum-alcove flex items-center justify-center shrink-0">
                <PixelCharacterPortrait
                  subject={selectedSubject}
                  charClass={selectedClass}
                  size={64}
                  animated={true}
                />
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-1 bg-[#8c6626] border-t border-[#f3d078]"
                />
              </div>

              <div className="min-w-0">
                <div className="font-pixel-ui text-sm sm:text-base font-bold text-[#f3d078] leading-snug">
                  {chosenClass.namePt}
                </div>
                <div className="font-pixel text-xl text-[#e8dcc8] leading-none mt-1 truncate flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 border border-[#090705] inline-block shrink-0"
                    style={{ backgroundColor: chosenSubject.color }}
                  />
                  <span>{chosenSubject.namePt}</span>
                </div>
                <div className="font-pixel text-base text-[#d98a4e] leading-tight mt-1 flex items-center gap-1.5 truncate">
                  <PixelSpellGlyph
                    kind={startingSpellDef?.tag || startingSpellDef?.icon || 'arcane'}
                    color={startingSpellDef?.color}
                    className="w-4 h-4"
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
                <div className="font-pixel-ui text-[11px] font-bold text-[#d98a4e] mb-0.5">
                  Habilidade Ativa [Espaço] · {chosenClass.activeSkill?.namePt}
                </div>
                <p className="font-pixel text-base text-[#e8dcc8] leading-snug">
                  {isLockedSelection
                    ? 'Bloqueado: evolução exclusiva de conta administrativa autorizada (a partir de Sky).'
                    : chosenClass.activeSkill?.descriptionPt || chosenClass.perkTextPt}
                </p>
              </div>

              <div>
                <div className="font-pixel-ui text-[11px] font-bold text-[#7ac78f] mb-0.5">
                  Afinidade do Receptáculo
                </div>
                <p className="font-pixel text-base text-[#c4b59e] leading-snug">
                  {chosenSubject.bonusTextPt}
                </p>
              </div>
            </div>
          </div>

          {isLockedSelection ? (
            <button
              disabled
              className="w-full py-3 bg-[#1a1210] border-2 border-[#4f1412] font-pixel-ui text-xs text-[#9e8f7a] cursor-not-allowed flex items-center justify-center gap-2"
            >
              <PixelLockIcon className="w-4 h-4" />
              <span>Acesso Restrito — Conta Admin</span>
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
