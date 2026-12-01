import type { RoomBounds, RoomObstacle } from '../types/game';

/**
 * Resolves 2D circle-vs-AABB and circle-vs-circle collisions on the XZ plane
 * with smooth sliding response so the player never passes through walls or furniture
 * and slides cleanly around corners.
 */
export function resolveMovementCollisions(
  targetX: number,
  targetZ: number,
  playerRadius: number,
  bounds: RoomBounds,
  obstacles: RoomObstacle[]
): { x: number; z: number } {
  let x = targetX;
  let z = targetZ;

  // Iterative resolution handles corners where pushing out of one obstacle
  // touches another wall or piece of furniture.
  for (let pass = 0; pass < 3; pass++) {
    // 1. Clamp to enclosed room walls
    if (x < bounds.minX + playerRadius) x = bounds.minX + playerRadius;
    if (x > bounds.maxX - playerRadius) x = bounds.maxX - playerRadius;
    if (z < bounds.minZ + playerRadius) z = bounds.minZ + playerRadius;
    if (z > bounds.maxZ - playerRadius) z = bounds.maxZ - playerRadius;

    // 2. Push out of each obstacle
    for (const obs of obstacles) {
      if (obs.kind === 'box') {
        const closestX = Math.max(obs.minX, Math.min(x, obs.maxX));
        const closestZ = Math.max(obs.minZ, Math.min(z, obs.maxZ));

        const dx = x - closestX;
        const dz = z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < playerRadius * playerRadius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const overlap = playerRadius - dist;
            x += (dx / dist) * overlap;
            z += (dz / dist) * overlap;
          } else {
            // Center is inside the box: push out along nearest edge
            const leftPen = Math.abs(x - obs.minX);
            const rightPen = Math.abs(obs.maxX - x);
            const topPen = Math.abs(z - obs.minZ);
            const bottomPen = Math.abs(obs.maxZ - z);
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

            if (minPen === leftPen) x = obs.minX - playerRadius;
            else if (minPen === rightPen) x = obs.maxX + playerRadius;
            else if (minPen === topPen) z = obs.minZ - playerRadius;
            else z = obs.maxZ + playerRadius;
          }
        }
      } else if (obs.kind === 'circle') {
        const minDist = obs.radius + playerRadius;
        const dx = x - obs.x;
        const dz = z - obs.z;
        const distSq = dx * dx + dz * dz;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 1e-6) {
            const overlap = minDist - dist;
            x += (dx / dist) * overlap;
            z += (dz / dist) * overlap;
          } else {
            z += minDist;
          }
        }
      }
    }
  }

  // Final wall clamp guarantee
  x = Math.max(bounds.minX + playerRadius, Math.min(bounds.maxX - playerRadius, x));
  z = Math.max(bounds.minZ + playerRadius, Math.min(bounds.maxZ - playerRadius, z));

  return { x, z };
}
