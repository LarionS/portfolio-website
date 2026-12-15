// The gallery painting is the UV reference, in its original 1839 × 855 coordinates.
// Only the head is articulated. The neck meets the still body at the red collar.
const outline = `
  M 1206 299 C 1182 269 1176 217 1207 183 Q 1220 166 1236 156
  Q 1240 145 1256 124 Q 1300 34 1321 37
  C 1350 36 1337 107 1355 139 Q 1382 157 1416 176
  C 1456 169 1527 143 1516 183 C 1511 204 1480 233 1463 245
  Q 1448 268 1437 275 Q 1429 307 1417 319
  Q 1390 352 1358 364 L 1242 365 Q 1200 328 1206 299 Z`;

// A soft silhouette keeps the fine backlit hairs. Use a separate channel for
// long whiskers, which extend well beyond either side of the fur.
function makeMatte() {
  const mask = document.createElement('canvas');
  mask.width = 512;
  mask.height = 400;
  const pen = mask.getContext('2d');
  // Opaque black keeps the antialiased colour channels independent.
  pen.fillRect(0, 0, 512, 400);
  pen.translate(-1040, 0);
  pen.filter = 'blur(2px)';
  pen.fillStyle = 'red';
  pen.fill(new Path2D(outline));
  pen.globalCompositeOperation = 'lighter';
  pen.filter = 'blur(7px)';
  pen.strokeStyle = 'blue';
  pen.lineWidth = 22;
  pen.stroke(new Path2D(outline));
  pen.filter = 'blur(1.6px)';
  pen.strokeStyle = 'lime';
  pen.lineWidth = 10;
  pen.stroke(
    new Path2D(`
    M1104 233 Q1137 208 1204 232 M1142 215 Q1167 215 1199 226
    M1105 265 Q1130 233 1207 242 M1107 287 Q1132 248 1206 251
    M1119 320 Q1131 278 1200 262 M1147 324 Q1158 280 1207 269
    M1174 311 Q1182 284 1214 274 M1158 192 L1201 213
    M1217 97 Q1250 101 1274 119 M1205 112 Q1247 113 1262 129
  `),
  );
  return mask;
}

// The skull, muzzle and ears have distinct depths. Pivot at the atlas joint,
// with a smaller turn towards the visitor and a little follow-through at the tips.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 position;
uniform vec2 pose;
uniform bool head;
out vec2 uv;
mat2 spin(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}
float dome(vec2 p) { return exp(-1.10*dot(p,p)); }
void main() {
  uv = position;
  vec2 screen = position;
  if(head) {
    vec2 d = position - vec2(1303.,264.);
    vec2 face = spin(-.52) * (position - vec2(1316.,242.));
    float skull = dome(face/vec2(140.,124.));
    float nose = dome((face-vec2(-9.,29.))/vec2(53.,43.));
    float depth = 84.*skull + 34.*nose;
    float ear = smoothstep(65.,176.,-face.y);
    vec3 p = vec3(d,depth-20.*ear);
    p.xy = spin(pose.y*ear)*p.xy;
    p.xz = spin(-.21*pose.x)*p.xz;
    p.yz = spin(.11*pose.x)*p.yz;
    p.xy = spin(pose.x)*p.xy;
    // The chin moves with the face. Fade the joint weight into the ruff.
    float collar = 360. - .0038*d.x*d.x;
    float neck = 1.-smoothstep(collar-91.,collar,position.y);
    float joint = smoothstep(1180.,1216.,position.x)*(1.-smoothstep(1405.,1450.,position.x));
    float weight = mix(1.,neck,joint);
    screen += weight*(p.xy-d);
  }
  gl_Position = vec4(screen/vec2(1839.,855.)*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D painting, matte;
uniform vec2 pose;
uniform bool head;
in vec2 uv;
out vec4 color;
vec3 art(vec2 p) { return texture(painting,p/vec2(1839.,855.)).rgb; }
void main() {
  vec3 base = art(uv);
  if(head) {
    vec2 mask = texture(matte,(uv-vec2(1040.,0.))/vec2(512.,400.)).rg;
    float fur = smoothstep(.12,.93,mask.r);
    float rim = smoothstep(.63,.98,base.r)*smoothstep(.001,.15,mask.r);
    float hair = smoothstep(.28,.89,base.r)*mask.g;
    if(uv.x>1190. && uv.y<150.) hair = smoothstep(.52,.97,base.r)*mask.g;
    hair *= 1. - smoothstep(118.,125.,uv.y) * (1.-smoothstep(160.,176.,uv.y));
    color = vec4(base,max(max(rim,fur),hair));
    return;
  }
  // Extend the dark wall panels, the warm pool of light and the gilt frame
  // into the narrow strips revealed by the turning ears and whiskers.
  color = vec4(base,1.);
  if (uv.x < 1092. || uv.x > 1544. || uv.y > 324.) return;
  float x = uv.x, y = uv.y;
  vec3 shape = texture(matte,(uv-vec2(1040.,0.))/vec2(512.,400.)).rgb;
  float cover = smoothstep(.01,.79,max(shape.b,shape.r))*(1.-smoothstep(281.,311.,y));
  float side = (1.-smoothstep(1180.,1200.,x))*smoothstep(1094.,1106.,x);
  cover = max(cover,side*smoothstep(184.,209.,y)*(1.-smoothstep(317.,325.,y)));
  cover = max(cover,shape.g*(1.-smoothstep(111.,118.,y)));
  cover *= 1.-smoothstep(1440.,1490.,x)*(1.-smoothstep(143.,153.,y));
  // The panels run vertically behind the spotlight on the left.
  vec3 wall = art(vec2(x,19.)) + vec3(.053,.026,.01)*smoothstep(25.,154.,y);
  vec3 panels = mix(art(vec2(x,187.)),art(vec2(x,323.)),smoothstep(180.,303.,y));
  wall = mix(wall,panels,1.-smoothstep(1168.,1189.,x));
  vec2 light = (uv-vec2(1210.,167.))/vec2(17.,43.);
  wall += vec3(.95,.46,.12)*exp(-dot(light,light));
  vec2 bulb = (uv-vec2(1214.,123.))/vec2(9.,6.);
  wall += vec3(.97,.59,.24)*exp(-dot(bulb,bulb));
  float frameX = max(x,1448.+abs(x-1448.)*.38);
  vec3 frame = mix(art(vec2(frameX,148.-(y-153.)*.29)),art(vec2(frameX,284.+.28*(y-230.))),smoothstep(143.,231.,y));
  wall = mix(wall,frame,smoothstep(1421.,1450.,x));
  color.rgb = mix(base,wall,cover*smoothstep(.0004,.006,abs(pose.x)));
}`;

function makeRenderer(canvas, image) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  function bindImage(unit, name, source) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    return texture;
  }
  const painting = bindImage(0, 'painting', image);
  let src = image.currentSrc;
  bindImage(1, 'matte', makeMatte());

  const points = [0, 0, 1839, 0, 0, 855, 1839, 855],
    indices = [0, 1, 2, 2, 1, 3];
  const columns = 128,
    rows = 100;
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= columns; x++) {
      const i = points.length / 2,
        j = i + columns + 1;
      points.push(1040 + 4 * x, 4 * y);
      if (x < columns && y < rows) indices.push(i, i + 1, j, j, i + 1, j + 1);
    }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const pose = gl.getUniformLocation(program, 'pose'),
    head = gl.getUniformLocation(program, 'head');
  return (angle, ears) => {
    if (src !== image.currentSrc) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, painting);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      src = image.currentSrc;
    }
    gl.uniform2f(pose, angle, ears);
    gl.disable(gl.BLEND);
    gl.uniform1i(head, 0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.BLEND);
    gl.uniform1i(head, 1);
    gl.drawElements(gl.TRIANGLES, indices.length - 6, gl.UNSIGNED_SHORT, 12);
  };
}

// Ease into the original pose as the work section arrives. A critically damped
// joint smooths wheel steps and anchor jumps without changing native scrolling.
export function createHeadMotion() {
  const upright = -0.33;
  let angle = upright,
    ears = upright,
    velocity = 0;
  return (progress, dt) => {
    const t = Math.max(0, Math.min(1, (progress - 0.4) / 0.6));
    const goal = upright * (1 - t * t * (3 - 2 * t));
    const rate = 14,
      decay = Math.exp(-rate * dt);
    const error = angle - goal;
    const shift = (velocity + rate * error) * dt;
    angle = goal + (error + shift) * decay;
    velocity = (velocity - rate * shift) * decay;
    ears += (angle - ears) * (1 - Math.exp(-dt * 11));
    return { angle, follow: (ears - angle) * 0.22 };
  };
}

export function createMiso(image) {
  const move = createHeadMotion();
  const surface = document.createElement('canvas');
  surface.width = 1839;
  surface.height = 855;
  surface.className = 'miso-motion';
  surface.setAttribute('aria-hidden', 'true');
  surface.hidden = true;
  image.before(surface);
  let render, lastAngle, lastFollow;
  image.addEventListener('load', () => {
    lastAngle = undefined;
  });
  surface.addEventListener('webglcontextlost', () => {
    surface.hidden = true;
    render = null;
  });
  return (progress, dt) => {
    // The original image is also the reduced-motion and no-WebGL experience.
    if (render === null || !image.complete || !image.naturalWidth) return;
    const { angle, follow } = move(progress, dt);
    if (Math.abs(angle) < 0.0004 && Math.abs(follow) < 0.0003) {
      if (!surface.hidden) surface.hidden = true;
      return;
    }
    if (!surface.hidden && Math.abs(lastAngle - angle) < 0.0003 && Math.abs(lastFollow - follow) < 0.0003)
      return;
    try {
      if (!render) render = makeRenderer(surface, image);
      if (!render) return;
      render(angle, follow);
      lastAngle = angle;
      lastFollow = follow;
      if (surface.hidden) surface.hidden = false;
    } catch {
      // A browser can reject texture uploads (e.g. under GPU memory pressure).
      surface.hidden = true;
      render = null;
    }
  };
}
