// Reconstructed from the game's Steam capsule and library artwork. Coordinates
// are metres, Y up, longitudinal axis Z. The site and GLB share this geometry.
export const materials = [
  ['Carbon weave', 0x122432, 0.35, 0.33],
  ['Obsidian', 0x0a1622, 0.4, 0.36],
  ['Traction surface', 0x141b23, 0.15, 0.67],
  ['Smoked titanium', 0x395467, 0.76, 0.26],
  ['Light guide', 0x80ffff, 0, 0.18, 0x47f5ff],
  ['Lens', 0x81faff, 0.1, 0.18, 0x43dfff],
  ['Induction ring', 0x175775, 0.65, 0.32],
];
export const hubs = [-0.465, 0.465];
export const lift = (z) => 0.105 * (Math.max(0, Math.abs(z) - 0.715) / 0.285) ** 2;
const slope = (z) => ((0.21 * Math.max(0, Math.abs(z) - 0.715)) / 0.285 ** 2) * Math.sign(z);
const circle = (i, n) => (2 * Math.PI * i) / n;
const unit = (x, y, z) => {
  const d = Math.hypot(x, y, z);
  return [x / d, y / d, z / d];
};
export function createDeck() {
  const pos = [],
    norm = [],
    mat = [],
    faces = [];
  function vertex(p, n, m) {
    pos.push(...p);
    norm.push(...n);
    return mat.push(m) - 1;
  }
  // Select winding from the supplied surface normals. Both the GL renderer and
  // the fallback use backface culling and need the same outward-facing triangles.
  function tri(a, b, c) {
    const i = 3 * a,
      j = 3 * b,
      k = 3 * c;
    const ax = pos[j] - pos[i],
      ay = pos[j + 1] - pos[i + 1],
      az = pos[j + 2] - pos[i + 2];
    const bx = pos[k] - pos[i],
      by = pos[k + 1] - pos[i + 1],
      bz = pos[k + 2] - pos[i + 2];
    const dot =
      (ay * bz - az * by) * norm[i] + (az * bx - ax * bz) * norm[i + 1] + (ax * by - ay * bx) * norm[i + 2];
    if (Math.abs(dot) > 1e-12) faces.push(a, dot > 0 ? b : c, dot > 0 ? c : b);
  }
  function join(a, b, closed = true) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      tri(a[i], a[j], b[i]);
      tri(b[i], a[j], b[j]);
    }
  }
  // Tangent quarter arcs on all four corners, with more stations on the kicks.
  const half = 0.278,
    radius = 0.129,
    stations = [];
  for (let i = 10; i > 0; i--) stations.push(-(1 - radius + radius * Math.sin((i * Math.PI) / 20)));
  for (let i = 0; i < 7; i++) stations.push(-1 + radius + (i * (0.285 - radius)) / 7);
  stations.push(-0.715, 0, 0.715);
  stations.push(
    ...stations
      .slice(0, -3)
      .reverse()
      .map((z) => -z),
  );
  const edge = stations.map((z) => {
    const s = Math.max(0, Math.abs(z) - (1 - radius)) / radius;
    const c = Math.sqrt(Math.max(0, 1 - s * s));
    return [half - radius + radius * c, z, c, s * Math.sign(z)];
  });
  const outline = [
    ...edge,
    ...edge
      .slice()
      .reverse()
      .map(([x, z, nx, nz]) => [-x, z, -nx, nz]),
  ];
  const band = (m, offset, h, tilt) =>
    outline.map(([x, z, nx, nz]) => {
      const y = h + lift(z);
      return vertex([x + nx * offset, y, z + nz * offset], unit(nx, tilt, nz - tilt * slope(z)), m);
    });
  const side = (material, a, b) => join(band(material, ...a), band(material, ...b));
  side(1, [-0.016, -0.032, -2], [-0.003, -0.025, -0.35]);
  side(1, [-0.003, -0.025, -0.35], [0, -0.01, 0]);
  side(4, [0, -0.01, -0.25], [0.001, 0.008, 0.15]);
  side(1, [0.001, 0.008, 0.15], [-0.006, 0.021, 0.8]);
  side(2, [-0.006, 0.021, 0.8], [-0.016, 0.025, 3]);
  for (const sign of [-1, 1]) {
    const top = sign > 0;
    let prev;
    for (const [x, z, nx, nz] of edge) {
      const row = [-1, 1].map((dir) =>
        vertex(
          [dir * (x - nx * 0.016), lift(z) + (top ? 0.025 : -0.032), z - nz * 0.016],
          unit(0, sign, -sign * slope(z)),
          top ? 2 : 0,
        ),
      );
      if (prev) join(prev, row, false);
      prev = row;
    }
  }
  for (const hub of hubs) {
    const ring = (r, h, m, lean = 0) =>
      Array.from({ length: 64 }, (_, i) => {
        const a = circle(i, 64),
          x = Math.cos(a),
          z = Math.sin(a);
        return vertex([x * r, h, hub + z * r], unit(x * lean, -1, z * lean), m);
      });
    const lip = (m, r1, h1, r2, h2, angle = 0) => join(ring(r1, h1, m, angle), ring(r2, h2, m, angle));
    lip(1, 0.206, -0.03, 0.195, -0.043, 1.1);
    lip(3, 0.195, -0.043, 0.187, -0.046, 0.4);
    lip(1, 0.187, -0.046, 0.169, -0.046);
    lip(6, 0.169, -0.046, 0.166, -0.046);
    lip(1, 0.166, -0.046, 0.153, -0.045);
    lip(3, 0.153, -0.045, 0.141, -0.051, 0.5);
    lip(1, 0.141, -0.051, 0.113, -0.051);
    lip(6, 0.113, -0.051, 0.105, -0.045, -0.6);
    lip(5, 0.105, -0.045, 0, -0.051);
    for (let n = 0; n < 12; n++) {
      const a = circle(n, 12),
        x = Math.cos(a),
        z = Math.sin(a);
      const rivet = (r, q) => vertex([x * r + z * q, -0.0516, hub + z * r - x * q], [0, -1, 0], 3);
      const l = rivet(0.125, -0.004),
        r = rivet(0.125, 0.004),
        s = rivet(0.133, -0.004),
        t = rivet(0.133, 0.004);
      tri(l, r, t);
      tri(l, t, s);
    }
  }
  return { pos, norm, mat, faces };
}
