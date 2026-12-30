import { AnimationMixer, Box3, Color, DirectionalLight, LoopOnce, MathUtils, NeutralToneMapping, PMREMGenerator, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import chip from './chip.glb?url';
import gauge from './gauge.glb?url';
import plug from './plug.glb?url';

// Turn of each model, and how much of the picture it fills.
const MODELS = {
  chip: { file: chip, turn: -0.42, tilt: 0.16, fill: 0.86 },
  gauge: { file: gauge, turn: 0.38, tilt: 0.08, fill: 0.9 },
  plug: { file: plug, turn: 0.45, tilt: 0.2, fill: 1 },
};
const FOV = 24;

/**
 * Small 3D models between the text. One renderer draws all of them, each canvas gets a copy of the picture.
 * A model moves once when it comes into view and again under the mouse, the rest of the time nothing is drawn.
 */
export function startPieces(canvases) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.transmissionResolutionScale = 1.5; // three.js softens what is behind glass, more pixels keep it sharp
  const generator = new PMREMGenerator(renderer);
  const light = generator.fromScene(new RoomEnvironment(), 0.02).texture;
  generator.dispose();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const loader = new GLTFLoader();

  async function piece(canvas) {
    const { file, turn, tilt, fill } = MODELS[canvas.dataset.piece];
    const { scene: model, animations: [clip] } = await loader.loadAsync(file);
    const paper = canvas.getContext('2d'), scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 0.1, 20);
    scene.background = new Color(getComputedStyle(canvas.closest('section')).backgroundColor);
    // Tone mapping leaves the background alone, so it meets the page without an edge.
    scene.environment = light; scene.environmentIntensity = 0.9;
    const sun = new DirectionalLight('#fff3d6', 1.6); sun.position.set(-3, 4, 5);
    scene.add(model, sun);

    const mixer = new AnimationMixer(model), action = mixer.clipAction(clip).setLoop(LoopOnce);
    action.clampWhenFinished = true; action.play();
    // Room for both ends of the movement.
    mixer.update(0);
    const box = new Box3().setFromObject(model);
    mixer.update(clip.duration); box.union(new Box3().setFromObject(model));
    const size = box.getSize(new Vector3()), center = box.getCenter(new Vector3());
    if (!calm.matches) { action.reset(); mixer.update(0); }

    const goal = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
    let left = 0, before = 0, frame = 0;

    function draw() {
      const ratio = MathUtils.clamp(devicePixelRatio, 2, 3), width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return;
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      renderer.setSize(width, height, false);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      const half = Math.max(size.y, size.x / camera.aspect) / 2 / fill;
      const distance = half / Math.tan(MathUtils.degToRad(FOV / 2)) + size.z / 2, yaw = turn + lean.x * 0.35, pitch = tilt + lean.y * 0.2;
      camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(center);
      camera.lookAt(center);
      renderer.render(scene, camera);
      paper.drawImage(renderer.domElement, 0, 0);
    }

    function step(time) {
      const passed = Math.min((time - before) / 1000, 0.05), ease = 1 - Math.exp(-passed * 7); before = time;
      left -= passed; mixer.update(passed);
      lean.x += (goal.x - lean.x) * ease; lean.y += (goal.y - lean.y) * ease;
      draw();
      const busy = left > 0 || Math.abs(goal.x - lean.x) + Math.abs(goal.y - lean.y) > 0.002;
      frame = busy ? requestAnimationFrame(step) : 0;
    }
    const wake = () => { if (!frame) { before = performance.now(); frame = requestAnimationFrame(step); } };
    const play = () => { action.reset(); left = clip.duration + 0.1; wake(); };

    draw();
    canvas.classList.add('is-ready');
    new ResizeObserver(draw).observe(canvas);
    if (calm.matches) return;
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { seen.disconnect(); play(); } }, { threshold: 0.7 });
    seen.observe(canvas);
    canvas.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && left <= 0) play(); });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      goal.x = event.offsetX / canvas.clientWidth * 2 - 1; goal.y = event.offsetY / canvas.clientHeight * 2 - 1; wake();
    });
    canvas.addEventListener('pointerleave', () => { goal.x = goal.y = 0; wake(); });
  }

  for (const canvas of canvases) piece(canvas).catch(error => console.warn('A model is missing, the text works without it.', error));
}
