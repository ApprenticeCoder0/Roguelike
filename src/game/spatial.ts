/**
 * High-performance 2D Spatial Hash Grid for Horde Roguelike Collision Detection
 * Decouples collision checks from O(N*M) down to O(1) local cell queries.
 */

export class SpatialHash<T extends { x: number; y: number; radius: number; id: number }> {
  private cellSize: number;
  private grid = new Map<number, T[]>();

  constructor(cellSize: number = 128) {
    this.cellSize = cellSize;
  }

  private hash(cx: number, cy: number): number {
    // 32-bit integer spatial hash
    return ((cx * 73856093) ^ (cy * 19349663)) | 0;
  }

  public clear(): void {
    this.grid.clear();
  }

  public insert(entity: T): void {
    const minCx = Math.floor((entity.x - entity.radius) / this.cellSize);
    const maxCx = Math.floor((entity.x + entity.radius) / this.cellSize);
    const minCy = Math.floor((entity.y - entity.radius) / this.cellSize);
    const maxCy = Math.floor((entity.y + entity.radius) / this.cellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this.hash(cx, cy);
        let list = this.grid.get(key);
        if (!list) {
          list = [];
          this.grid.set(key, list);
        }
        list.push(entity);
      }
    }
  }

  public queryRadius(x: number, y: number, radius: number, onFound: (entity: T) => boolean | void): void {
    const minCx = Math.floor((x - radius) / this.cellSize);
    const maxCx = Math.floor((x + radius) / this.cellSize);
    const minCy = Math.floor((y - radius) / this.cellSize);
    const maxCy = Math.floor((y + radius) / this.cellSize);

    const visitedIds = new Set<number>();
    const radSq = radius * radius;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this.hash(cx, cy);
        const list = this.grid.get(key);
        if (!list) continue;

        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (visitedIds.has(item.id)) continue;
          visitedIds.add(item.id);

          const totalR = radius + item.radius;
          const dx = item.x - x;
          const dy = item.y - y;
          if (dx * dx + dy * dy <= totalR * totalR) {
            const stop = onFound(item);
            if (stop === true) return;
          }
        }
      }
    }
  }
}
