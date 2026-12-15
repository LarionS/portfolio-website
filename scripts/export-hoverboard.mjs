// Export the same model that runs on the home page for review in a 3D viewer.
import { writeFile } from 'node:fs/promises';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createDeck, materials } from '../src/studio/deck.js';
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const board = new Group();
board.name = 'Hover The Edge';
const deck = createDeck();
for (const [id, [name, color, metalness, roughness, emissive = 0]] of materials.entries()) {
  const geometry = new BufferGeometry(),
    positions = [],
    normals = [],
    lookup = new Map(),
    indices = [];
  for (const i of deck.faces) {
    if (deck.mat[i] !== id) continue;
    if (!lookup.has(i)) {
      lookup.set(i, lookup.size);
      positions.push(...deck.pos.slice(i * 3, i * 3 + 3));
      normals.push(...deck.norm.slice(i * 3, i * 3 + 3));
    }
    indices.push(lookup.get(i));
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  const material = new MeshStandardMaterial({ name, color, metalness, roughness, emissive });
  const mesh = new Mesh(geometry, material);
  mesh.name = name;
  board.add(mesh);
}
const data = await new GLTFExporter().parseAsync(board, { binary: true });
await writeFile(new URL('../public/assets/models/hover-the-edge.glb', import.meta.url), new Uint8Array(data));
