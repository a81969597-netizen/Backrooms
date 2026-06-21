import { CELL_SIZE } from "./world.js";

export const player = {
  x: 0,
  z: 0,
  y: 1.68,
  yaw: 0,
  pitch: 0,
  vx: 0,
  vz: 0,
  radius: 0.8,
  moveSpeed: 5.4,
  accel: 18.0,
  friction: 8.2,
  bobPhase: 0,
  rolling: 0,
  walking: false
};

export function setSpawn(cellX, cellZ) {
  player.x = (cellX + 0.5) * CELL_SIZE;
  player.z = (cellZ + 0.5) * CELL_SIZE;
}
