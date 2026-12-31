import { width, height } from "./orbits.js";
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;

// The two exposures supply the broad luminous field. Move small ridges of
// material along the local tangent, with opposite flows on the two faces.
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D cyan,red;
uniform float ink,time,age;
uniform vec3 pointer;
out vec4 result;
const vec2 extent=vec2(${width.toFixed(2)},${height.toFixed(2)});
float sq(float n){return n*n;}
vec3 density(vec2 p){
 return mix(texture(cyan,p).rgb,texture(red,p).rgb,ink);
}
void main(){
 vec2 p=(uv-.5)*extent;
 float r=length(p),x=p.x, y=p.y;
 float phi=atan(y,x+.000001);
 float mid=smoothstep(-.03,.1,y);
 float lower=smoothstep(.7,.95,y);
 float disc=1.-smoothstep(.28,.83,abs(y));
 float bend=1./(1.+.215*x*x+.315*x*x*x*x);
 float slope=.99*bend*bend*(.43*x+1.26*x*x*x)+x*.16*bend;
 vec2 tangent=normalize(vec2(1.,slope));
 tangent=mix(tangent,vec2(-1.,-.033*x),mid);
 tangent=mix(tangent,vec2(-sin(phi),cos(phi)),lower);
 float rim=exp(-sq((r-1.)*27.));
 tangent=mix(tangent,vec2(-sin(phi),cos(phi)),rim);
 float lane=y+bend*(1.-mid)-.018*mid*x*x;
 float wave=sin(lane*88.+sin(lane*38.+x*2.)+sin(lane*17.-time*.81));
 float band=sin(lane*52.+wave+x*(mid*2.-1.)*3.8+time*1.76);
 float speed=(.85+.13*wave)/(1.+.08*x*x);
 float front=exp(-sq((r-1.-age*2.6)*3.7));
 float ignition=(1.-exp(-20.*age))*exp(-2.6*age);
 float reach=pointer.z*exp(-dot(p-pointer.xy,p-pointer.xy)*1.65);
 float scale=.033+.046*disc+.046*ignition;
 vec2 flow=tangent*scale/extent;
 // Two half-phase samples give continuous transport across the wrap.
 float f=fract(time*.88+.17*wave+.045*band);
 float g=fract(f+.5);
 vec3 body=mix(density(uv-(f-.5)*flow),density(uv-(g-.5)*flow),abs(2.*f-1.));
 vec3 fixedLight=density(uv);
 vec3 rgb=mix(fixedLight,body,.62*speed);
 float shimmer=.105*band+.055*wave+.085*cos(4.*phi-1.15*time+2.*wave);
 vec3 bright=rgb*(1.+shimmer+.87*reach+front*1.4+ignition*.36);
 result=vec4(bright,1.);
}`;

export function surface(gl, blue, red) {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const msg =
      gl
        .getAttachedShaders(program)
        .map((v) => gl.getShaderInfoLog(v))
        .join(" ") + gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw Error(msg);
  }
  gl.useProgram(program);
  const at = (name) => gl.getUniformLocation(program, name);
  const time = at("time"),
    age = at("age"),
    pointer = at("pointer"),
    ink = at("ink");
  const textures = [blue, red].map((image, k) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + k);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(at(k ? "red" : "cyan"), k);
    return tex;
  });
  return {
    resize(size) {
      gl.canvas.width = size;
      gl.canvas.height = Math.round((size * height) / width);
      gl.viewport(0, 0, size, gl.canvas.height);
    },
    draw(s) {
      gl.uniform1f(time, s.t + s.boost);
      gl.uniform1f(age, s.age);
      gl.uniform1f(ink, s.ink);
      gl.uniform3f(pointer, s.x, s.y, s.reach);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t));
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
