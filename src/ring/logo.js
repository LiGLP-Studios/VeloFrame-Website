import { AnimationMixer, Group, LoopOnce } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import file from './velo_logo.glb?url';

/** The glass logo in the middle of the ring. It comes in as soon as it has loaded and puts itself together once. */
export class Logo extends Group {
  constructor(size) {
    super();
    this.scale.setScalar(size);
  }

  async load(assemble) {
    const { scene, animations: [clip] } = await new GLTFLoader().loadAsync(file);
    this.mixer = new AnimationMixer(scene);
    const action = this.mixer.clipAction(clip).setLoop(LoopOnce);
    action.clampWhenFinished = true;
    action.play();
    if (!assemble) this.mixer.update(clip.duration);
    this.add(scene);
  }

  update(step) { this.mixer?.update(step); }
}
