import { Color, DoubleSide, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, Path, PlaneGeometry, ShaderMaterial, Shape } from 'three';

export const WIDTH = 1.6, HEIGHT = 0.9;

function rounded(target, w, h, r) {
  const x = w / 2, y = h / 2;
  target.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r)
    .lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r)
    .lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return target;
}

/** The metal frame around every picture. */
function rimGeometry() {
  const shape = rounded(new Shape(), WIDTH + 0.12, HEIGHT + 0.12, 0.09);
  shape.holes.push(rounded(new Path(), WIDTH, HEIGHT, 0.04));
  const geometry = new ExtrudeGeometry(shape, { depth: 0.04, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 5 });
  return geometry.translate(0, 0, -0.02);
}

// A tiny pixel landscape. `moment` moves it on, so neighbouring frames show neighbouring moments of one film.
const picture = {
  vertexShader: /* glsl */`
    attribute float moment;
    varying vec2 spot;
    varying float now;
    void main() {
      spot = uv; now = moment;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`
    varying vec2 spot;
    varying float now;
    void main() {
      vec2 cell = floor(spot * vec2(48.0, 27.0));
      vec3 color = mix(vec3(0.052, 0.054, 0.066), vec3(0.018, 0.019, 0.024), cell.y / 27.0);
      if (length(cell - vec2(36.0, 19.0)) < 4.3) color = vec3(1.0, 0.65, 0.075);
      float far = cell.x + floor(now * 0.8);
      if (cell.y < 9.0 + floor(3.0 * sin(far * 0.19) + 2.0 * sin(far * 0.071))) color = vec3(0.13, 0.105, 0.06);
      float near = cell.x + floor(now * 2.0);
      if (cell.y < 5.0 + floor(2.2 * sin(near * 0.23) + 1.4 * sin(near * 0.6))) color = vec3(0.42, 0.25, 0.035);
      if (cell.y < 3.0) color = vec3(0.88, 0.48, 0.035);
      vec2 runner = vec2(13.0, 3.0 + floor(9.0 * abs(sin(now * 0.33))));
      if (all(greaterThanEqual(cell, runner)) && all(lessThan(cell, runner + 4.0))) color = vec3(1.0);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }`,
};

/** `count` frames in two draw calls. */
export class Plates extends Group {
  constructor(count) {
    super();
    const screen = new PlaneGeometry(WIDTH, HEIGHT);
    this.moments = new InstancedBufferAttribute(new Float32Array(count), 1);
    screen.setAttribute('moment', this.moments);
    this.rims = new InstancedMesh(rimGeometry(), new MeshStandardMaterial({ metalness: 0.85, roughness: 0.32 }), count);
    this.screens = new InstancedMesh(screen, new ShaderMaterial({ ...picture, side: DoubleSide }), count);
    this.rims.frustumCulled = this.screens.frustumCulled = false;
    this.rims.setColorAt(0, new Color());
    this.add(this.rims, this.screens);
  }

  set(index, matrix, color, moment) {
    this.rims.setMatrixAt(index, matrix);
    this.screens.setMatrixAt(index, matrix);
    this.rims.setColorAt(index, color);
    this.moments.setX(index, moment);
  }

  commit() {
    for (const part of [this.rims.instanceMatrix, this.rims.instanceColor, this.screens.instanceMatrix, this.moments]) part.needsUpdate = true;
  }
}
