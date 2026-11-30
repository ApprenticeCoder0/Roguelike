/**
 * Procedural World & Horde Chunking Manager for Magic Survival
 * Handles procedural map Mana Orb generation and annular horde monster streaming.
 * Prevents memory bloat, lag spikes, and infinite entity accumulation.
 */

import { ManaOrb, OrbType } from './types';

export class ProceduralWorldManager {
  public static readonly CHUNK_SIZE = 500;
  private visitedChunks = new Set<string>();
  private harvestedOrbKeys = new Set<string>();
  private nextOrbId = 10000;

  // Simple deterministic hash for procedural chunk generation
  private hashChunk(cx: number, cy: number, seed: number = 42): number {
    let h = (cx * 374761393 + cy * 668265263 + seed) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  public clear(): void {
    this.visitedChunks.clear();
    this.harvestedOrbKeys.clear();
  }

  public markOrbHarvested(chunkKey: string, orbIndex: number): void {
    this.harvestedOrbKeys.add(`${chunkKey}_${orbIndex}`);
  }

  /**
   * Generates procedural ambient Mana Orbs in chunks surrounding the player.
   * Exactly like Magic Survival, exploring the map rewards the player with natural XP fields.
   */
  public updateAmbientOrbs(
    playerX: number,
    playerY: number,
    existingOrbs: ManaOrb[]
  ): ManaOrb[] {
    const curCx = Math.floor(playerX / ProceduralWorldManager.CHUNK_SIZE);
    const curCy = Math.floor(playerY / ProceduralWorldManager.CHUNK_SIZE);
    const newOrbs: ManaOrb[] = [];

    // Check 3x3 chunks around player (radius 1 chunk)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cx = curCx + dx;
        const cy = curCy + dy;
        const chunkKey = `${cx},${cy}`;

        if (!this.visitedChunks.has(chunkKey)) {
          this.visitedChunks.add(chunkKey);

          // Procedural generation of orbs in this chunk
          const chunkRand = this.hashChunk(cx, cy, 101);
          // 85% chance a chunk contains ambient mana orbs
          if (chunkRand < 0.85) {
            const count = 3 + Math.floor(this.hashChunk(cx, cy, 202) * 4); // 3 to 6 orbs per chunk
            for (let i = 0; i < count; i++) {
              const orbKey = `${chunkKey}_${i}`;
              if (this.harvestedOrbKeys.has(orbKey)) continue;

              const ox = cx * ProceduralWorldManager.CHUNK_SIZE + this.hashChunk(cx, cy, 300 + i * 2) * (ProceduralWorldManager.CHUNK_SIZE - 60) + 30;
              const oy = cy * ProceduralWorldManager.CHUNK_SIZE + this.hashChunk(cx, cy, 400 + i * 2) * (ProceduralWorldManager.CHUNK_SIZE - 60) + 30;

              // Roll orb tier
              const tierRoll = this.hashChunk(cx, cy, 500 + i);
              let type: OrbType = 'mana_small';
              let value = 1;
              let glow = '#38bdf8';
              let chestTier: 'common' | 'rare' | undefined;

              if (tierRoll < 0.045) {
                // Rare ambient health orb
                type = 'health';
                value = 25;
                glow = '#ef4444';
              } else if (tierRoll < 0.0495) {
                // Rare exploration chest (0.45% chance, also gated by ChestSpawnDirector)
                const chestRoll = this.hashChunk(cx, cy, 550 + i);
                type = 'chest';
                value = 1;
                chestTier = chestRoll < 0.25 ? 'rare' : 'common';
                glow = chestTier === 'rare' ? '#38bdf8' : '#d9a441';
              } else if (tierRoll < 0.115) {
                // Abyssal Shard currency for Black Market & Elementalist contracts
                type = 'shard';
                value = 4 + Math.floor(this.hashChunk(cx, cy, 580 + i) * 6);
                glow = '#34d399';
              } else if (tierRoll < 0.25) {
                // Medium mana crystal
                type = 'mana_medium';
                value = 5;
                glow = '#818cf8';
              } else if (tierRoll < 0.295) {
                // Rare ambient utility rune (strictly NO berserk rune!)
                const runeRoll = this.hashChunk(cx, cy, 600 + i);
                if (runeRoll < 0.50) {
                  type = 'rune_magnet';
                  glow = '#38bdf8';
                } else {
                  type = 'rune_destruction';
                  glow = '#ef4444';
                }
              }

              newOrbs.push({
                id: this.nextOrbId++,
                x: ox,
                y: oy,
                type,
                value,
                isHealth: type === 'health',
                isChest: type === 'chest',
                chestTier,
                isWorldChunkChest: type === 'chest',
                isShard: type === 'shard',
                isRune: type.startsWith('rune_'),
                runeType: type === 'rune_magnet' ? 'magnet' : type === 'rune_destruction' ? 'destruction' : undefined,
                glow,
                pulseTimer: Math.random() * Math.PI * 2,
              });
            }
          }
        }
      }
    }

    return newOrbs;
  }

  /**
   * Culls entities that have drifted too far from the player to prevent memory leaks and lag.
   */
  public cullDistantOrbs(playerX: number, playerY: number, orbs: ManaOrb[]): ManaOrb[] {
    const maxDistSq = 1400 * 1400;
    return orbs.filter((orb) => {
      // Never cull chests, active runes, or abyssal shards
      if (orb.isChest || orb.isRune || orb.isShard) return true;
      const dx = orb.x - playerX;
      const dy = orb.y - playerY;
      return dx * dx + dy * dy < maxDistSq;
    });
  }
}
