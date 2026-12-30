import { MathUtils, Vector3 } from 'three';

// One camera position per scene of the story: where it stands and what it looks at.
const VIEWS = [
  { from: [1.2, 5.4, 14.6], to: [0, 0.1, 0] },      // the whole ring
  { from: [-2.5, 1.5, 7.6], to: [-3.1, 0.0, 2.0] }, // the newest frame, up close
  { from: [0, 17.5, 4.6], to: [0, 0, 0.2] },        // from above, like a clock
  { from: [0, 3.0, 17.6], to: [0, 1.1, 5] },        // the clip in front of the ring
].map(view => ({ from: new Vector3(...view.from), to: new Vector3(...view.to) }));

const target = new Vector3();

/** Moves the camera to `progress` (0 = first scene, 3 = last scene). It rests at every scene. */
export function look(camera, progress, sway) {
  const index = Math.min(Math.floor(progress), VIEWS.length - 2);
  const blend = MathUtils.smoothstep(progress - index, 0.2, 0.8);
  camera.position.lerpVectors(VIEWS[index].from, VIEWS[index + 1].from, blend);
  target.lerpVectors(VIEWS[index].to, VIEWS[index + 1].to, blend);
  camera.position.x += sway.x * 0.5;
  camera.position.y -= sway.y * 0.35;
  camera.lookAt(target);
}

/** Leaves room for the text: ring on the right on wide screens, in the upper half on narrow ones. */
export function frame(camera, width, height) {
  const wide = width > 896;
  camera.aspect = width / height;
  camera.fov = MathUtils.clamp(wide ? 32 * 1.65 * height / width : 26 * height / width, 28, 68);
  camera.setViewOffset(width, height, wide ? -width * 0.24 : 0, wide ? 0 : height * 0.245, width, height);
}
