import { palette } from "./spectrum.js";

// A periodic mesh, with the seam duplicated at one full turn. Delays
// are evaluated at the displaced radius, avoiding a rigid iris scale.
const vertex = `#version 300 es
precision highp float;
uniform float time,age;
uniform vec3 pointer;
uniform vec2 grid;
out vec4 deep;
out vec4 fine;
out vec3 lighting;
const float tau=6.28318530718;
float sq(float x){return x*x;}
float shock(float t){
  t=max(0.,t);
  return (1.-exp(-17.*t))*exp(-2.8*t)*(1.+.24*sin(9.*t));
}
void main(){
  float i=float(gl_VertexID);
  vec2 uv=vec2(mod(i,grid.x+1.),floor(i/(grid.x+1.)))/grid;
  float a=uv.x*tau,h=uv.y, t=time-1.18*h;
  vec2 n=vec2(cos(a),sin(a)), p=n*(.28+1.04*h);
  vec2 hand=pointer.xy;
  float reach=pointer.z*exp(-10.*dot(p-hand,p-hand));
  float edge=sin(h*3.14159);
  float twitch=shock(age-.32*h);
  float swell=.016*sin(t*1.32)+.012*sin(.71*t+1.1)+.004*sin(2.33*t);
  float radius=.28+h*1.04+(swell-.116*twitch)*sq(1.-h);
  float wave=sin(7.*a+13.*h+t*.69+sin(a*3.-h*7.));
  float curl=sin(17.*a-9.*h-.84*t);
  float detail=sin(45.*a+19.*h+1.11*t);
  float bend=edge*(.004*wave+.002*curl+.0014*detail);
  float crest=exp(-sq((h-.98*age+.055+.026*wave)*13.))*smoothstep(0.,.16,age);
  radius+=edge*(.0035*curl+.003*wave+.015*reach+.018*crest);
  vec2 pos=n*radius+vec2(-n.y,n.x)*bend;
  pos+=hand*pointer.z*(.052-.042*h);
  pos-=dot(n,hand)*hand*pointer.z*.013*radius;
  gl_Position=vec4(pos*vec2(1.,-1.)/1.32,0.,1.);
  float flow=edge*(.003*wave+.0015*detail+.006*reach);
  deep.xy=uv+vec2(.19*flow,edge*(.002*curl+.007*twitch));
  deep.zw=uv-vec2(.35*flow,edge*(.004*wave+.005*reach+.009*shock(age-.58*h)));
  fine.xy=uv+vec2(-.45*flow+.0013*edge*curl, edge*(.006*detail-.014*twitch));
  fine.zw=vec2(.00048+.0004*wave,.0008*curl);
  float caustic=cos(4.*a+12.*h+.97*t+sin(8.*a+.37*t));
  float ray=cos(27.*a+5.*h+.7*t+3.*wave);
  float lit=.96+.11*caustic+.06*ray+.105*sin(h*19.-t*1.87+wave);
  float entry=.82+.18*smoothstep(-.55,.62,time-.63*h);
  lighting=vec3(lit*entry+1.24*reach+1.5*crest+.33*twitch,1.+.18*curl,.95+.22*wave+.23*ray);
}`;
const fragment = `#version 300 es
precision highp float;
in vec4 deep;
in vec4 fine;
in vec3 lighting;
uniform sampler2D fibres, ramp;
uniform float ink;
out vec4 result;
void main(){
  float a=texture(fibres,deep.xy).r;
  float b=texture(fibres,deep.zw).g;
  float c=texture(fibres,fine.xy).b;
  float fringe=texture(fibres,deep.zw+fine.zw).g;
  float d=(a*a+b*b*lighting.y+c*c*lighting.z)*lighting.x;
  vec3 rgb=texture(ramp,vec2(min(1.,d*.4),.25+.5*ink)).rgb;
  rgb+=vec3(.21,.075,-.09)*(fringe-b)*(.6+ink);
  result=vec4(rgb,1.);
}`;

function program(gl) {
  const p = gl.createProgram();
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const message =
      gl
        .getAttachedShaders(p)
        .map((s) => gl.getShaderInfoLog(s))
        .join(" ") + gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw Error(message);
  }
  return p;
}
export function surface(gl, image) {
  const p = program(gl);
  gl.useProgram(p);
  const uniform = (name) => gl.getUniformLocation(p, name);
  const time = uniform("time"),
    age = uniform("age"),
    pointer = uniform("pointer"),
    ink = uniform("ink");
  const textures = [];
  function texture(unit, name) {
    const tex = gl.createTexture();
    textures.push(tex);
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      unit ? gl.CLAMP_TO_EDGE : gl.REPEAT,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(uniform(name), unit);
  }
  texture(0, "fibres");
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  texture(1, "ramp");
  const colors = new Uint8Array(512 * 3);
  for (let i = 0; i < 512; i++)
    colors.set(palette(Math.max(0, ((i % 256) - 0.5) / 102), i >> 8), i * 3);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGB,
    256,
    2,
    0,
    gl.RGB,
    gl.UNSIGNED_BYTE,
    colors,
  );
  gl.clearColor(2 / 255, 3 / 255, 5 / 255, 1);
  const elements = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
  let count = 0;
  return {
    resize(size, level) {
      gl.canvas.width = gl.canvas.height = size;
      gl.viewport(0, 0, size, size);
      const cols = [192, 320, 512][level],
        rows = [40, 68, 112][level];
      const indices = new Uint16Array(cols * rows * 6);
      count = 0;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const a = j * (cols + 1) + i,
            b = a + cols + 1;
          indices[count++] = a;
          indices[count++] = a + 1;
          indices[count++] = b;
          indices[count++] = b;
          indices[count++] = a + 1;
          indices[count++] = b + 1;
        }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      gl.uniform2f(uniform("grid"), cols, rows);
    },
    draw(s) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time, s.t);
      gl.uniform1f(age, s.age);
      gl.uniform3f(pointer, s.x, s.y, s.reach);
      gl.uniform1f(ink, s.ink);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteBuffer(elements);
      textures.forEach((tex) => gl.deleteTexture(tex));
      gl.useProgram(null);
      gl.deleteProgram(p);
    },
  };
}
