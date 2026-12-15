// A depth-tested metallic surface for the project GLB. The 2D projection remains
// available when a GPU is absent or the browser loses its WebGL context.
export function makeDeckRenderer(deck) {
  const buffer = document.createElement('canvas');
  const gl = buffer.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const shader = (type, source) => {
    const unit = gl.createShader(type);
    gl.shaderSource(unit, source);
    gl.compileShader(unit);
    if (!gl.getShaderParameter(unit, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(unit));
    gl.attachShader(program, unit);
  };
  shader(
    gl.VERTEX_SHADER,
    `#version 300 es
  precision highp float;
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  layout(location=2) in float material;
  uniform mat3 rotation;
  uniform vec2 scale,center;
  out vec3 normalV,positionV,objectP;
  flat out int surface;
  void main() {
    positionV=position*rotation;
    normalV=normal*rotation;
    objectP=position;
    surface=int(material);
    float w=1.-positionV.z/4.2;
    gl_Position=vec4(positionV.xy*scale+center*w,-positionV.z*.38,w);
  }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `#version 300 es
  precision highp float;
  in vec3 normalV,positionV,objectP;
  flat in int surface;
  out vec4 color;
  float phong(vec3 v,vec3 axis,float exponent){
    return pow(max(0.,dot(v,normalize(axis))),exponent);
  }
  void main(){
    vec3 N=normalize(normalV);
    vec3 V=normalize(vec3(0.,0.,4.2)-positionV);
    vec3 R=reflect(-V,N);
    float edge=pow(1.-abs(dot(N,V)),3.);
    vec3 sun=vec3(1.,.87,.61);
    vec3 sea=vec3(.11,.83,1.);
    if(surface==4){color=vec4(.62,1.,1.,1.);return;}
    float offsetZ=abs(objectP.z)-.465;
    float r=length(vec2(objectP.x,offsetZ));
    if(surface==5){
      color=vec4(vec3(.89,1.,1.)-smoothstep(.025,.105,r)*vec3(.66,.1,.005),1.);
      return;
    }
    float sky=.5+.5*N.y;
    vec3 base=mix(vec3(.025,.042,.064),vec3(.13,.186,.218),sky);
    if(surface==1)base*=.6;
    if(surface==3)base=vec3(.13,.21,.27);
    if(surface==6)base=vec3(.012,.25,.39);
    vec3 reflected=sun*phong(R,vec3(.62,.56,-.6),21.)*.65;
    reflected+=sea*phong(R,vec3(-.44,.72,-.5),20.)*.69;
    reflected+=vec3(.85,.92,1.)*phong(R,vec3(-.32,.49,.84),38.);
    reflected+=sea*.21*pow(max(0.,1.-abs(R.y+.43)),15.);
    reflected+=sea*edge*.47+sun*edge*max(0.,positionV.x)*.39;
    vec3 rgb=base+reflected*(surface==2?.22:surface==3?1.:.47);
    if(surface==0 || surface==2){
      vec2 p=vec2(objectP.x+objectP.z,objectP.z-objectP.x)*85.;
      float weave=sin(p.x*3.14159)*cos(p.y*3.14159);
      rgb+=vec3(.023,.044,.047)*weave*(1.-smoothstep(.22,1.,length(fwidth(p))));
      rgb+=vec3(.0,.08,.105)*(.52+.48*sin(8.*positionV.x-4.*positionV.y));
    }
    if(objectP.y<.01 && surface!=2){
      rgb+=sea*(.24*exp(-abs(r-.104)*24.)+.065*exp(-r*3.1));
    }
    if(surface==0){
      rgb+=sea*.16*exp(-abs(abs(objectP.x)-.274)*64.);
    }
    color=vec4(rgb,1.);
  }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  for (const [index, src] of [deck.pos, deck.norm, deck.mat].entries()) {
    const attrib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, attrib);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(src), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, index === 2 ? 1 : 3, gl.FLOAT, false, 0, 0);
  }
  const ids = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ids);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(deck.faces), gl.STATIC_DRAW);
  const u = ['scale', 'center', 'rotation'].map((name) => gl.getUniformLocation(program, name));
  gl.enable(gl.DEPTH_TEST);
  return (ctx, w, h, rot, scl, x0, y0) => {
    if (gl.isContextLost()) return false;
    if (ctx.canvas.width !== buffer.width || ctx.canvas.height !== buffer.height) {
      buffer.width = ctx.canvas.width;
      buffer.height = ctx.canvas.height;
      gl.viewport(0, 0, buffer.width, buffer.height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(u[0], (scl * 2) / w, (scl * 2) / h);
    gl.uniform2f(u[1], (x0 * 2) / w - 1, 1 - (y0 * 2) / h);
    gl.uniformMatrix3fv(u[2], false, rot);
    gl.drawElements(gl.TRIANGLES, deck.faces.length, gl.UNSIGNED_SHORT, 0);
    ctx.drawImage(buffer, 0, 0, w, h);
    return true;
  };
}
