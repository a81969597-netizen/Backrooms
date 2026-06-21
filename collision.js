import { CELL_SIZE } from "./world.js";

function worldToCell(value) {
  return Math.floor(value / CELL_SIZE);
}

export function isBlocked(level, x, z) {
  const cx = worldToCell(x);
  const cz = worldToCell(z);

  if (cx < 0 || cz < 0 || cx >= level.map[0].length || cz >= level.map.length) {
    return true;
  }

  return level.map[cz][cx] === 1;
}

function canStand(level, x, z, radius) {
  const samples = [
    [0, 0],
    [ radius, 0],
    [-radius, 0],
    [0,  radius],
    [0, -radius],
    [ radius * 0.707, radius * 0.707],
    [-radius * 0.707, radius * 0.707],
    [ radius * 0.707, -radius * 0.707],
    [-radius * 0.707, -radius * 0.707]
  ];

  for (const [ox, oz] of samples) {
    if (isBlocked(level, x + ox, z + oz)) return false;
  }
  return true;
}

export function movePlayer(level, player, dx, dz) {
  const radius = player.radius;
  let nextX = player.x + dx;
  let nextZ = player.z + dz;

  if (!canStand(level, nextX, player.z, radius)) {
    // Slide by canceling X motion when blocked.
    nextX = player.x;
    player.vx = 0;
  }

  if (!canStand(level, nextX, nextZ, radius)) {
    // Slide by canceling Z motion when blocked.
    nextZ = player.z;
    player.vz = 0;
  }

  player.x = nextX;
  player.z = nextZ;
}

export function nearWall(level, x, z, radius) {
  return !canStand(level, x, z, radius * 1.2);
}
