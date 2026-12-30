import { ExtrudeGeometry, Mesh, MeshStandardMaterial, Path, Shape } from 'three';

// Same measures as the logo: x, y, width, height on a 32 x 32 grid.
const PARTS = [[10, 8, 12, 12, [14, 12, 4, 4]], [6, 20, 4, 4], [22, 20, 4, 4]];
const box = (target, [x, y, w, h]) => target.moveTo(x - 16, 16 - y).lineTo(x + w - 16, 16 - y).lineTo(x + w - 16, 16 - y - h).lineTo(x - 16, 16 - y - h).closePath();

/** The VeloFrame logo as a solid body, `size` wide. */
export function logo(size) {
  const shapes = PARTS.map(([x, y, w, h, hole]) => {
    const shape = box(new Shape(), [x, y, w, h]);
    if (hole) shape.holes.push(box(new Path(), hole));
    return shape;
  });
  const geometry = new ExtrudeGeometry(shapes, { depth: 3.4, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }).center();
  geometry.scale(size / 20, size / 20, size / 20);
  return new Mesh(geometry, new MeshStandardMaterial({ color: '#2a2b31', metalness: 0.8, roughness: 0.3 }));
}
