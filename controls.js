export const controls = {
  moveX: 0,
  moveY: 0,
  lookDX: 0,
  lookDY: 0,
  moving: false,
  looking: false
};

export const keys = new Set();

const base = document.getElementById("joystickBase");
const stick = document.getElementById("joystickStick");

const LOOK_RADIUS = 52;
const baseMoveRadius = 52;

let movePointerId = null;
let lookPointerId = null;
let moveCenter = { x: 0, y: 0 };
let lastLook = { x: 0, y: 0 };

function setStick(dx, dy) {
  stick.style.transform = `translate(${dx}px, ${dy}px)`;
}

function resetJoystick() {
  controls.moveX = 0;
  controls.moveY = 0;
  setStick(0, 0);
}

base.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  movePointerId = e.pointerId;
  base.setPointerCapture(movePointerId);

  const rect = base.getBoundingClientRect();
  moveCenter.x = rect.left + rect.width * 0.5;
  moveCenter.y = rect.top + rect.height * 0.5;
  controls.moving = true;
}, { passive: false });

window.addEventListener("pointermove", (e) => {
  if (e.pointerId === movePointerId) {
    const dx = e.clientX - moveCenter.x;
    const dy = e.clientY - moveCenter.y;
    const len = Math.hypot(dx, dy) || 1;
    const clampLen = len > baseMoveRadius ? baseMoveRadius : len;
    const nx = dx / len;
    const ny = dy / len;
    const outX = nx * clampLen;
    const outY = ny * clampLen;
    setStick(outX, outY);
    controls.moveX = outX / baseMoveRadius;
    controls.moveY = outY / baseMoveRadius;
    e.preventDefault();
  } else if (e.pointerId === lookPointerId) {
    controls.lookDX += e.clientX - lastLook.x;
    controls.lookDY += e.clientY - lastLook.y;
    lastLook.x = e.clientX;
    lastLook.y = e.clientY;
    e.preventDefault();
  }
}, { passive: false });

function clearMove() {
  movePointerId = null;
  controls.moving = false;
  resetJoystick();
}

function clearLook() {
  lookPointerId = null;
  controls.looking = false;
}

window.addEventListener("pointerup", (e) => {
  if (e.pointerId === movePointerId) clearMove();
  if (e.pointerId === lookPointerId) clearLook();
});

window.addEventListener("pointercancel", (e) => {
  if (e.pointerId === movePointerId) clearMove();
  if (e.pointerId === lookPointerId) clearLook();
});

window.addEventListener("pointerdown", (e) => {
  if (movePointerId === null) {
    const el = e.target;
    const insideJoystick = el instanceof Element && el.closest("#joystickBase");
    if (!insideJoystick && e.clientX > window.innerWidth * 0.34) {
      lookPointerId = e.pointerId;
      lastLook.x = e.clientX;
      lastLook.y = e.clientY;
      controls.looking = true;
    }
  }
}, { passive: true });

window.addEventListener("keydown", (e) => {
  keys.add(e.key.toLowerCase());
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.key.toLowerCase());
});

export function consumeLookDeltas() {
  const dx = controls.lookDX;
  const dy = controls.lookDY;
  controls.lookDX = 0;
  controls.lookDY = 0;
  return { dx, dy };
}

export function getKeyboardMovement() {
  const right = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
  const forward = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
  return { x: right, y: forward };
}

export function getKeyboardLook() {
  const yaw = (keys.has("q") ? 1 : 0) - (keys.has("e") ? 1 : 0);
  return yaw;
}
