import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { SpatialHash } from './spatial';
import { ParticleSystem } from './particles';

test('SpatialHash pooled query matches radius accurately with high entity throughput', () => {
  const grid = new SpatialHash<{ id: number; x: number; y: number; radius: number }>(120);
  const entities: { id: number; x: number; y: number; radius: number }[] = [];

  for (let i = 0; i < 600; i++) {
    entities.push({
      id: i,
      x: ((i * 73) % 2400) - 1200,
      y: ((i * 137) % 2400) - 1200,
      radius: 12,
    });
  }

  let totalHits = 0;
  const start = performance.now();
  for (let frame = 0; frame < 60; frame++) {
    grid.clear();
    for (let i = 0; i < entities.length; i++) {
      grid.insert(entities[i]);
    }
    for (let q = 0; q < 20; q++) {
      const qx = ((q * 193) % 1600) - 800;
      const qy = ((q * 251) % 1600) - 800;
      grid.queryRadius(qx, qy, 180, (ent) => {
        const dx = ent.x - qx;
        const dy = ent.y - qy;
        if (dx * dx + dy * dy <= (180 + ent.radius) * (180 + ent.radius)) {
          totalHits++;
        }
      });
    }
  }
  const elapsedMs = performance.now() - start;

  assert.ok(totalHits > 0, 'SpatialHash benchmark should match entities');
  assert.ok(elapsedMs < 1500, `SpatialHash 60-frame stress test took too long: ${elapsedMs.toFixed(2)}ms`);
});

test('ParticleSystem stress simulation recycles 1600 slots cleanly without exceptions', () => {
  const ps = new ParticleSystem(1600);
  const start = performance.now();

  for (let tick = 0; tick < 240; tick++) {
    for (let b = 0; b < 6; b++) {
      ps.emit(
        (b - 3) * 80,
        (tick % 10) * 20,
        ((b * 47) % 120) - 60,
        ((tick * 19) % 120) - 60,
        4,
        '#e11d48',
        0.35,
        b % 2 === 0 ? 'spark' : 'void_mote'
      );
    }
    ps.update(0.016);
  }
  const elapsedMs = performance.now() - start;

  assert.ok(ps.getActiveCount() <= 1600);
  assert.ok(elapsedMs < 1500, `ParticleSystem 240-tick simulation took too long: ${elapsedMs.toFixed(2)}ms`);
});
