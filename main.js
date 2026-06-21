import * as THREE from "three";
import { generateLevel, buildWorld, CELL_SIZE, WALL_HEIGHT, isWallWorld } from "./world.js";
import { createWallpaperTexture, createCarpetTexture, createCeilingTexture, createLampTexture } from "./proceduralTextures.js";
import { player, setSpawn } from "./player.js";
import { movePlayer, nearWall } from "./collision.js";
import { controls, consumeLookDeltas, getKeyboardMovement, getKeyboardLook } from "./controls.js";
import { startAudio, setHum } from "./audio.js";
import { initNoiseCanvas, drawNoise } from "./effects.js";

const startOverlay = document.getElementById("startOverlay");
const hint = document.getElementById("hint");
const noiseCanvas = document.getElementById("noise");
const noiseCtx = noiseCanvas.getContext("2d");

const level = generateLevel("BACKROOMS_LEVEL0_COMPETITION_2026");
setSpawn(level.spawnCell.x, level.spawnCell.z);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcdbb82);
scene.fog = new THREE.FogExp2(0xcbb77b, 0.0205);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 240);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.domElement.style.position = "absolute";
renderer.domElement.style.inset = "0";
document.getElementById("app").prepend(renderer.domElement);

initNoiseCanvas(noiseCanvas);

const textures = {
  wallMat: new THREE.MeshLambertMaterial({ map: createWallpaperTexture(), color: 0xffffff }),
  floorMat: new THREE.MeshLambertMaterial({ map: createCarpetTexture(), color: 0xffffff }),
  ceilingMat: new THREE.MeshLambertMaterial({ map: createCeilingTexture(), color: 0xffffff }),
  lampMat: new THREE.MeshBasicMaterial({ map: createLampTexture(), transparent: true, opacity: 0.97 })
};

textures.wallMat.map.repeat.set(4.5, 2.2);
textures.floorMat.map.repeat.set(18, 18);
textures.ceilingMat.map.repeat.set(5.5, 5.5);

const world = buildWorld(scene, level, textures);

const ambient = new THREE.AmbientLight(0xfff0c9, 0.72);
scene.add(ambient);

const hemi = new THREE.HemisphereLight(0xfff6d8, 0xae8a4d, 0.50);
scene.add(hemi);

const playerLight = new THREE.PointLight(0xffefc7, 0.28, 10.0, 2.0);
camera.add(playerLight);
scene.add(camera);

const cameraGlare = new THREE.PointLight(0xffe9b5, 0.18, 6.5, 2.0);
camera.add(cameraGlare);

function unlockAudio() {
  startAudio().catch(() => {});
  hint.classList.add("fade");
  startOverlay.classList.add("hidden");
  window.removeEventListener("pointerdown", unlockAudio);
  window.removeEventListener("touchstart", unlockAudio);
}

startOverlay.addEventListener("pointerdown", unlockAudio, { passive: true });
window.addEventListener("pointerdown", unlockAudio, { passive: true, once: true });
window.addEventListener("touchstart", unlockAudio, { passive: true, once: true });

window.addEventListener("contextmenu", (e) => e.preventDefault());
window.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

let last = performance.now();
let frame = 0;
let bobPhase = 0;
let cameraShake = 0;
let runningYaw = 0;
let runningPitch = 0;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function updatePlayer(dt) {
  const touchMove = {
    x: controls.moveX,
    y: controls.moveY
  };
  const keyMove = getKeyboardMovement();

  let moveX = clamp(touchMove.x + keyMove.x, -1, 1);
  let moveY = clamp(touchMove.y + keyMove.y, -1, 1);

  const mag = Math.hypot(moveX, moveY);
  if (mag > 1) {
    moveX /= mag;
    moveY /= mag;
  }

  const keyboardYaw = getKeyboardLook();
  const look = consumeLookDeltas();
  const lookScale = 0.0038;

  player.yaw -= look.dx * lookScale;
  player.pitch -= look.dy * 0.0032;
  player.yaw += keyboardYaw * 1.6 * dt;

  player.pitch = clamp(player.pitch, -1.16, 1.1);

  const forward = -moveY;
  const strafe = moveX;

  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);

  const dirX = sin * forward + cos * strafe;
  const dirZ = cos * forward - sin * strafe;

  const desiredSpeed = player.moveSpeed * (controls.moving || mag > 0.02 ? 1 : 0);
  const targetVX = dirX * desiredSpeed;
  const targetVZ = dirZ * desiredSpeed;

  const accel = player.accel * dt;
  player.vx += (targetVX - player.vx) * Math.min(1, accel);
  player.vz += (targetVZ - player.vz) * Math.min(1, accel);

  if (mag < 0.02 && !controls.moving) {
    const f = Math.max(0, 1 - player.friction * dt);
    player.vx *= f;
    player.vz *= f;
  }

  const dx = player.vx * dt;
  const dz = player.vz * dt;

  movePlayer(level, player, dx, dz);

  const moving = Math.hypot(player.vx, player.vz) > 0.05;
  player.walking = moving;

  const speedFactor = Math.min(1, Math.hypot(player.vx, player.vz) / player.moveSpeed);
  if (moving) {
    bobPhase += dt * (8.4 + speedFactor * 4.2);
  } else {
    bobPhase += dt * 1.6;
  }

  const bob = moving ? Math.sin(bobPhase) * 0.055 + Math.sin(bobPhase * 2.1) * 0.014 : 0;
  const sway = moving ? Math.cos(bobPhase * 0.55) * 0.015 : 0;
  const roll = moving ? Math.sin(bobPhase) * 0.012 : 0;

  const camX = player.x;
  const camZ = player.z;
  camera.position.set(camX, player.y + bob, camZ);
  camera.rotation.set(player.pitch, player.yaw, roll + sway);

  // Subtle handheld wobble when moving.
  cameraShake = moving ? (cameraShake * 0.9 + 0.1 * (Math.sin(frame * 0.17) * 0.002)) : cameraShake * 0.93;

  const humAmount = Math.min(1, 0.28 + speedFactor * 0.5 + (nearWall(level, player.x, player.z, player.radius) ? 0.22 : 0));
  setHum(humAmount);
}

function updateLights(time) {
  for (const item of world.lampLights) {
    const flutter = 0.88 + Math.sin(time * item.freq + item.phase) * 0.05 + Math.sin(time * 11.0 + item.phase) * 0.02;
    item.light.intensity = item.base * flutter;
  }

  playerLight.intensity = 0.18 + Math.min(1, Math.hypot(player.vx, player.vz) / player.moveSpeed) * 0.18;
  cameraGlare.intensity = 0.12 + Math.max(0, Math.sin(time * 1.7) * 0.03);
}

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  frame++;

  updatePlayer(dt);
  updateLights(now * 0.001);

  if (frame % 2 === 0) {
    drawNoise(noiseCtx, noiseCanvas.width, noiseCanvas.height, frame);
  }

  // Dynamic fog breathing, very subtle so it feels alive.
  scene.fog.density = 0.0198 + Math.sin(now * 0.00016) * 0.0006;

  renderer.render(scene, camera);
}

animate(last);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
}, { passive: true });

// Extra protection against accidental browser gestures on mobile.
document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gesturechange", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gestureend", (e) => e.preventDefault(), { passive: false });
