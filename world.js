import * as THREE from "three";

export const MAP_SIZE = 50;
export const CELL_SIZE = 4.5;
export const WALL_HEIGHT = 3.15;
export const WALL_THICKNESS = 0.18;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function randInt(rng, min, max) {
  return Math.floor(min + rng() * (max - min + 1));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function generateLevel(seedText = "BACKROOMS_LEVEL_0_MOBILE") {
  const rng = mulberry32(hashString(seedText));

  const map = Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(1));
  const openCells = new Set();
  const openList = [];

  const cellKey = (x, z) => `${x},${z}`;

  function markOpen(x, z) {
    if (x <= 0 || z <= 0 || x >= MAP_SIZE - 1 || z >= MAP_SIZE - 1) return;
    map[z][x] = 0;
    const key = cellKey(x, z);
    if (!openCells.has(key)) {
      openCells.add(key);
      openList.push({ x, z });
    }
  }

  function carveRect(x, z, w, h) {
    for (let zz = 0; zz < h; zz++) {
      for (let xx = 0; xx < w; xx++) {
        markOpen(x + xx, z + zz);
      }
    }
  }

  function carveCircle(cx, cz, r) {
    for (let z = -r; z <= r; z++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + z * z <= r * r) {
          markOpen(cx + x, cz + z);
        }
      }
    }
  }

  function carveHall(x1, z1, x2, z2, width = 2) {
    const bendFirst = rng() < 0.5;
    let x = x1;
    let z = z1;

    const digAt = (cx, cz) => {
      carveRect(cx - width, cz - width, width * 2 + 1, width * 2 + 1);
    };

    if (bendFirst) {
      while (x !== x2) {
        digAt(x, z);
        x += Math.sign(x2 - x);
        if (x <= 1 || x >= MAP_SIZE - 2) break;
      }
      while (z !== z2) {
        digAt(x, z);
        z += Math.sign(z2 - z);
        if (z <= 1 || z >= MAP_SIZE - 2) break;
      }
    } else {
      while (z !== z2) {
        digAt(x, z);
        z += Math.sign(z2 - z);
        if (z <= 1 || z >= MAP_SIZE - 2) break;
      }
      while (x !== x2) {
        digAt(x, z);
        x += Math.sign(x2 - x);
        if (x <= 1 || x >= MAP_SIZE - 2) break;
      }
    }

    digAt(x, z);
  }

  // Spawn room.
  carveRect(2, 2, 6, 6);
  const spawnCell = { x: 4, z: 4 };

  // Rooms and anchor points.
  const rooms = [];
  for (let i = 0; i < 22; i++) {
    const w = randInt(rng, 4, 10);
    const h = randInt(rng, 4, 10);
    const x = randInt(rng, 2, MAP_SIZE - w - 3);
    const z = randInt(rng, 2, MAP_SIZE - h - 3);
    carveRect(x, z, w, h);
    rooms.push({ x: x + (w >> 1), z: z + (h >> 1), w, h });
  }

  // Intersections and major halls.
  const anchors = [spawnCell, ...rooms.map(r => ({ x: r.x, z: r.z }))];

  for (let i = 0; i < 28; i++) {
    const a = anchors[randInt(rng, 0, anchors.length - 1)];
    const b = anchors[randInt(rng, 0, anchors.length - 1)];
    carveHall(a.x, a.z, b.x, b.z, rng() < 0.25 ? 3 : 2);
  }

  // Ensure connectivity by chaining rooms.
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1];
    const b = rooms[i];
    carveHall(a.x, a.z, b.x, b.z, 2 + (rng() < 0.2 ? 1 : 0));
  }

  // Creepy dead-end branches.
  for (let i = 0; i < 14; i++) {
    const base = anchors[randInt(rng, 0, anchors.length - 1)];
    let x = base.x;
    let z = base.z;
    const dir = randInt(rng, 0, 3);
    const len = randInt(rng, 4, 11);

    for (let s = 0; s < len; s++) {
      carveCircle(x, z, 1);
      if (dir === 0) x += 1;
      if (dir === 1) x -= 1;
      if (dir === 2) z += 1;
      if (dir === 3) z -= 1;
      x = clamp(x, 2, MAP_SIZE - 3);
      z = clamp(z, 2, MAP_SIZE - 3);
    }
    carveCircle(x, z, 2);
  }

  // A few wider empty spaces.
  for (let i = 0; i < 6; i++) {
    const cx = randInt(rng, 6, MAP_SIZE - 7);
    const cz = randInt(rng, 6, MAP_SIZE - 7);
    carveRect(cx - 2, cz - 2, 5, 5);
    carveCircle(cx, cz, 4);
  }

  // Borders remain walls.
  for (let i = 0; i < MAP_SIZE; i++) {
    map[0][i] = 1;
    map[MAP_SIZE - 1][i] = 1;
    map[i][0] = 1;
    map[i][MAP_SIZE - 1] = 1;
  }

  // Guarantee spawn is open.
  carveRect(spawnCell.x - 1, spawnCell.z - 1, 3, 3);

  const lampCells = [];
  for (const cell of openList) {
    const x = cell.x;
    const z = cell.z;
    const n =
      (map[z - 1]?.[x] === 0 ? 1 : 0) +
      (map[z + 1]?.[x] === 0 ? 1 : 0) +
      (map[z]?.[x - 1] === 0 ? 1 : 0) +
      (map[z]?.[x + 1] === 0 ? 1 : 0);

    const isGoodLampSpot =
      n >= 2 &&
      x > 2 && z > 2 && x < MAP_SIZE - 3 && z < MAP_SIZE - 3 &&
      (x + z) % 3 === 0;

    if (isGoodLampSpot) lampCells.push({ x, z });
  }

  // Sample a curated set of lamps so mobile stays fast.
  const lamps = [];
  const targetLampCount = 28;
  const picks = lampCells.sort(() => rng() - 0.5);

  for (let i = 0; i < picks.length && lamps.length < targetLampCount; i++) {
    const c = picks[i];
    lamps.push({
      x: (c.x + 0.5) * CELL_SIZE,
      z: (c.z + 0.5) * CELL_SIZE,
      phase: rng() * Math.PI * 2,
      freq: 0.9 + rng() * 0.9,
      base: 0.82 + rng() * 0.35
    });
  }

  return {
    map,
    spawnCell,
    lamps
  };
}

export function isWallCell(level, cx, cz) {
  if (cx < 0 || cz < 0 || cx >= MAP_SIZE || cz >= MAP_SIZE) return true;
  return level.map[cz][cx] === 1;
}

export function worldToCell(value) {
  return Math.floor(value / CELL_SIZE);
}

export function isWallWorld(level, x, z) {
  return isWallCell(level, worldToCell(x), worldToCell(z));
}

export function buildWorld(scene, level, textures) {
  const root = new THREE.Group();
  scene.add(root);

  const sizeWorld = MAP_SIZE * CELL_SIZE;
  const halfWorld = sizeWorld * 0.5;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(sizeWorld, sizeWorld),
    textures.floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(halfWorld, 0, halfWorld);
  root.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(sizeWorld, sizeWorld),
    textures.ceilingMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(halfWorld, WALL_HEIGHT, halfWorld);
  root.add(ceiling);

  const segments = [];
  for (let z = 0; z < MAP_SIZE; z++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      if (level.map[z][x] !== 1) continue;

      const leftOpen = x > 0 && level.map[z][x - 1] === 0;
      const rightOpen = x < MAP_SIZE - 1 && level.map[z][x + 1] === 0;
      const upOpen = z > 0 && level.map[z - 1][x] === 0;
      const downOpen = z < MAP_SIZE - 1 && level.map[z + 1][x] === 0;

      if (leftOpen) segments.push({ x: x * CELL_SIZE, z: (z + 0.5) * CELL_SIZE, sx: WALL_THICKNESS, sz: CELL_SIZE });
      if (rightOpen) segments.push({ x: (x + 1) * CELL_SIZE, z: (z + 0.5) * CELL_SIZE, sx: WALL_THICKNESS, sz: CELL_SIZE });
      if (upOpen) segments.push({ x: (x + 0.5) * CELL_SIZE, z: z * CELL_SIZE, sx: CELL_SIZE, sz: WALL_THICKNESS });
      if (downOpen) segments.push({ x: (x + 0.5) * CELL_SIZE, z: (z + 1) * CELL_SIZE, sx: CELL_SIZE, sz: WALL_THICKNESS });

      // Border walls.
      if (x === 0) segments.push({ x: x * CELL_SIZE, z: (z + 0.5) * CELL_SIZE, sx: WALL_THICKNESS, sz: CELL_SIZE });
      if (x === MAP_SIZE - 1) segments.push({ x: (x + 1) * CELL_SIZE, z: (z + 0.5) * CELL_SIZE, sx: WALL_THICKNESS, sz: CELL_SIZE });
      if (z === 0) segments.push({ x: (x + 0.5) * CELL_SIZE, z: z * CELL_SIZE, sx: CELL_SIZE, sz: WALL_THICKNESS });
      if (z === MAP_SIZE - 1) segments.push({ x: (x + 0.5) * CELL_SIZE, z: (z + 1) * CELL_SIZE, sx: CELL_SIZE, sz: WALL_THICKNESS });
    }
  }

  const wallGeometry = new THREE.BoxGeometry(1, 1, 1);
  const wallMesh = new THREE.InstancedMesh(wallGeometry, textures.wallMat, segments.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    m.compose(
      new THREE.Vector3(seg.x, WALL_HEIGHT * 0.5, seg.z),
      q,
      s.set(seg.sx, WALL_HEIGHT, seg.sz)
    );
    wallMesh.setMatrixAt(i, m);
  }

  wallMesh.instanceMatrix.needsUpdate = true;
  wallMesh.frustumCulled = false;
  root.add(wallMesh);

  // Ceiling lamps (mesh + light), intentionally limited for mobile performance.
  const lampMeshes = [];
  const lampLights = [];

  const lampGeo = new THREE.BoxGeometry(2.85, 0.10, 0.26);
  const lampMat = textures.lampMat;

  for (const lamp of level.lamps) {
    const tube = new THREE.Mesh(lampGeo, lampMat);
    tube.position.set(lamp.x, WALL_HEIGHT - 0.08, lamp.z);
    tube.rotation.y = Math.PI * 0.5;
    root.add(tube);

    const point = new THREE.PointLight(0xfff0ca, lamp.base, 15.5, 2.0);
    point.position.set(lamp.x, WALL_HEIGHT - 0.12, lamp.z);
    root.add(point);

    lampMeshes.push(tube);
    lampLights.push({ light: point, phase: lamp.phase, freq: lamp.freq, base: lamp.base });
  }

  return {
    root,
    wallMesh,
    floor,
    ceiling,
    lampMeshes,
    lampLights
  };
}
