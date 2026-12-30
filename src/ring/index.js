import { AmbientLight, Color, DirectionalLight, MathUtils, Matrix4, Mesh, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Logo } from './logo.js';
import { HEIGHT, Plates, WIDTH } from './plates.js';
import { frame, look } from './views.js';

const SLOTS = 40;            // frames in the ring
const COPIES = 9;            // frames in a clip
const RADIUS = 4;
const HEAD = MathUtils.degToRad(-60); // where new frames come in
const TURN = Math.PI * 2 * 0.93;      // the rest is the gap between newest and oldest
const RATE = 1.4;            // frames per second, slow enough to watch
const UP = new Vector3(0, 1, 0);
const DARK = new Color('#34353c'), GOLD = new Color('#ffd34d');

const { smoothstep, lerp } = MathUtils;
const spot = new Vector3(), turn = new Quaternion(), size = new Vector3(), matrix = new Matrix4();
const goal = new Vector3(), straight = new Quaternion(), tint = new Color();

/** Place of a frame in the ring. `age` 0 = just arrived, SLOTS = about to drop out. */
function seat(age) {
  const angle = HEAD - age / SLOTS * TURN;
  spot.set(Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS);
  turn.setFromAxisAngle(UP, angle + Math.PI / 2);
}

export function startRing(canvas, scenes) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  const scene = new Scene(), camera = new PerspectiveCamera(32, 1, 0.1, 60);
  // The glass shows what is behind it, so the page color has to be part of the scene.
  scene.background = new Color(getComputedStyle(canvas.closest('.story')).backgroundColor);
  const generator = new PMREMGenerator(renderer);
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.03).texture;
  generator.dispose();
  scene.environmentIntensity = 0.7;
  const sun = new DirectionalLight('#fff3d6', 2.2); sun.position.set(-4, 8, 6);
  scene.add(sun, new AmbientLight('#ffffff', 0.25));

  const plates = new Plates(SLOTS + COPIES), hub = new Logo(2.7);
  hub.position.y = 0.55;
  const shade = new Mesh(new PlaneGeometry(14, 14), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; void main() { float d = length(at); float ring = exp(-pow((d - ${RADIUS.toFixed(1)}) / 1.0, 2.0)); float mid = exp(-pow(length(at * vec2(1.0, 2.6)) / 1.7, 2.0)); gl_FragColor = vec4(0.16, 0.07, 0.0, 0.3 * max(ring, mid)); }`,
  }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -0.75; shade.renderOrder = -1;
  scene.add(shade, plates, hub);

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  hub.load(!calm.matches).then(() => { if (visible) draw(performance.now()); }).catch(error => console.warn('The ring runs without its logo.', error));
  const pointer = { x: 0, y: 0 }, sway = { x: 0, y: 0 };
  let recorded = SLOTS + 20;  // frames since the start
  let clipFrom = recorded, clip = 0, pressed = -Infinity, before = 0, visible = false;
  let slow = false, frames = 0, spent = 0; // a graphics card that cannot keep up gets fewer pixels

  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointer.x = event.clientX / innerWidth * 2 - 1; pointer.y = event.clientY / innerHeight * 2 - 1;
  }, { passive: true });

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    // Finer than the screen, because three.js softens what is behind glass.
    renderer.setPixelRatio(slow ? 1 : MathUtils.clamp(devicePixelRatio, 1.5, 2));
    renderer.setSize(width, height, false);
    frame(camera, width, height);
  }

  /** 0 while the first scene is centered, 1 at the second, and so on. */
  function progress() {
    const middle = innerHeight / 2, centers = scenes.map(element => { const box = element.getBoundingClientRect(); return box.top + box.height / 2; });
    for (let i = 1; i < centers.length; i++) if (centers[i] > middle) return MathUtils.clamp(i - 1 + (middle - centers[i - 1]) / (centers[i] - centers[i - 1]), 0, 3);
    return centers.length - 1;
  }

  function watch(passed) {
    if (slow || passed > 250) return; // a pause, not a slow frame
    spent += passed;
    if (++frames < 60) return;
    if (spent / frames > 45) { slow = true; resize(); }
    frames = spent = 0;
  }

  function draw(time) {
    const step = Math.min((time - before) / 1000, 0.1), at = progress(); before = time;
    if (!calm.matches) {
      recorded += step * RATE;
      const ease = 1 - Math.exp(-step * 4);
      sway.x += (pointer.x - sway.x) * ease; sway.y += (pointer.y - sway.y) * ease;
    }

    // The clip comes out by scrolling to the last scene, or for a moment by pressing the button.
    const since = (time - pressed) / 1000;
    const shown = smoothstep(since, 0, 0.7) * (1 - smoothstep(since, 2.6, 3.4));
    const wanted = Math.max(smoothstep(at, 2.35, 2.95), shown);
    if (clip === 0 && wanted > 0) clipFrom = Math.floor(recorded);
    clip = wanted;
    const held = at > 2 ? 1 : 0;

    for (let i = 0; i < SLOTS; i++) {
      const newest = Math.floor(recorded), born = newest - ((newest - i) % SLOTS), age = recorded - born;
      seat(age);
      const grow = smoothstep(age, 0, 0.8) * (1 - smoothstep(age, SLOTS - 1, SLOTS));
      spot.y = (1 - smoothstep(age, 0, 0.8)) * 0.9;
      size.setScalar(Math.max(grow, 0.0001));
      plates.set(i, matrix.compose(spot, turn, size), tint.copy(GOLD).lerp(DARK, smoothstep(age, 0.6, 2.2)), born * 1.7);
    }

    for (let i = 0; i < COPIES; i++) {
      const born = clipFrom - i, own = smoothstep(clip, i * 0.045, 0.6 + i * 0.045);
      seat(recorded - born);
      if (held) goal.set((1 - (i % 3)) * (WIDTH + 0.22), 1.5 + (Math.floor(i / 3) - 1) * (HEIGHT + 0.22), 5);
      else goal.copy(spot).multiplyScalar(1.02).setY(1.35);
      spot.lerp(goal, own); if (held) turn.slerp(straight, own);
      size.setScalar(clip > 0 ? lerp(1.002, held ? 1 : 1.02, own) : 0.0001);
      plates.set(SLOTS + i, matrix.compose(spot, turn, size), tint.copy(DARK).lerp(GOLD, own), born * 1.7);
    }
    plates.commit();
    hub.update(step);
    hub.rotation.y = 0.3 + sway.x * 0.35;
    look(camera, at, sway);
    renderer.render(scene, camera);
  }

  new ResizeObserver(() => { resize(); if (visible) draw(before); }).observe(canvas);
  // Nothing to see, nothing to do: the loop stops as soon as the ring is off screen.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting; before = performance.now();
    renderer.setAnimationLoop(visible ? time => { watch(time - before); draw(time); } : null);
  }).observe(canvas);

  return { save() { pressed = performance.now(); clip = 0; } };
}
