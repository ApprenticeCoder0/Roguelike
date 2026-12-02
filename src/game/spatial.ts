/**
 * High-performance 2D Spatial Hash Grid for Horde Roguelike Collision Detection
 * Decouples collision checks from O(N*M) down to O(1) local cell queries
 * with zero per-frame bucket allocations or per-query Set allocations.
 */

const STAMP_ARRAY_CAP = 16384;

export class SpatialHash<T extends { x: number; y: number; radius: number; id: number }> {
  private cellSize: number;
  private invCellSize: number;
  private grid = new Map<number, T[]>();
  private activeBuckets: T[][] = [];
  private bucketPool: T[][] = [];
  private stampArray = new Int32Array(STAMP_ARRAY_CAP);
  private fallbackStamp = new Map<number, number>();
  private querySeq = 0;

  constructor(cellSize: number = 128) {
    this.cellSize = Math.max(16, cellSize);
    this.invCellSize = 1 / this.cellSize;
  }

  private hash(cx: number, cy: number): number {
    // 32-bit integer spatial hash
    return ((cx * 73856093) ^ (cy * 19349663)) | 0;
  }

  public clear(): void {
    for (let i = 0; i < this.activeBuckets.length; i++) {
      const bucket = this.activeBuckets[i];
      bucket.length = 0;
      this.bucketPool.push(bucket);
    }
    this.activeBuckets.length = 0;
    this.grid.clear();
  }

  public insert(entity: T): void {
    const minCx = Math.floor((entity.x - entity.radius) * this.invCellSize);
    const maxCx = Math.floor((entity.x + entity.radius) * this.invCellSize);
    const minCy = Math.floor((entity.y - entity.radius) * this.invCellSize);
    const maxCy = Math.floor((entity.y + entity.radius) * this.invCellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this.hash(cx, cy);
        let list = this.grid.get(key);
        if (!list) {
          list = this.bucketPool.length > 0 ? this.bucketPool.pop()! : [];
          this.grid.set(key, list);
          this.activeBuckets.push(list);
        }
        list.push(entity);
      }
    }
  }

  public queryRadius(x: number, y: number, radius: number, onFound: (entity: T) => boolean | void): void {
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCy = Math.floor((y - radius) * this.invCellSize);
    const maxCy = Math.floor((y + radius) * this.invCellSize);

    if (this.querySeq >= 0x7ffffff0) {
      this.stampArray.fill(0);
      this.fallbackStamp.clear();
      this.querySeq = 0;
    }
    const stamp = ++this.querySeq;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const key = this.hash(cx, cy);
        const list: T[] | undefined = this.grid.get(key);
        if (!list) continue;

        for (let i = 0; i < list.length; i++) {
          const item: T = list[i];
          const id: number = item.id;
          if (id >= 0 && id < STAMP_ARRAY_CAP) {
            if (this.stampArray[id] === stamp) continue;
            this.stampArray[id] = stamp;
          } else {
            if (this.fallbackStamp.get(id) === stamp) continue;
            this.fallbackStamp.set(id, stamp);
          }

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
