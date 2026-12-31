import { B, A, limit, color } from "./orbits.js";
const vertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D orbit,gas,sky,ramp;
uniform vec4 clock,view;
uniform vec3 hand;
out vec4 result;
const float pi=3.14159265;
const vec2 grid=vec2(${B}.,${A}.);
float hit(float b,float a){
  vec2 p=clamp(vec2(b/${limit}.,a/(2.*pi)),vec2(0.),vec2(1.))*(grid-1.);
  vec2 rg=texture(orbit,(p+.5)/grid).rg;
  return rg.x+rg.y/255.;
}
float sq(float x){return x*x;}
float sampleGas(float u,float v,float plane){
 return texture(gas,vec2(u,(plane+clamp(v,.001,.999))/3.)).r;
}
float stream(float u,float v,float r,float compression){
 float t=clock.x;
 float phase=fract(t/2.8);
 float rate=.139*pow(3./r,1.5);
 float slip=2.8*(rate-.106);
 float base=u+.106*t;
 float cloud=sampleGas(u+.081*t+.112*v+.034*sin(v*8.+.61*t),v,1.);
 float braid=sampleGas(u+.137*t-.37*v+.022*cos(v*17.-.85*t),v,2.);
 float radial=v+.034*(cloud-.5);
 float a=sampleGas(base+slip*phase,radial,0.);
 float b=sampleGas(base+slip*(phase-1.),radial,0.);
 float body=mix(a,b,smoothstep(0.,1.,phase));
 float wave=exp(-sq((r-2.4-clock.y*3.4)/.93));
 float density=mix(body*1.01+cloud*.61+braid*.375,cloud*1.75+.125,compression);
 float heat=exp(clamp((density-1.005)*3.3,-4.,1.66));
 return 1.46*heat*(1.+wave*2.4*(1.-exp(-clock.y*12.))+clock.z*.55);
}
void main(){
 vec2 p=(uv-.5)*view.xy;
 p=mat2(view.z,-view.w,view.w,view.z)*p;
 float x=p.x,y=p.y,b=length(p)+.00001;
 vec2 coord=p/vec2(10.,5.6)+.5;
 if(any(greaterThan(abs(coord-.5),vec2(.5)))){result=vec4(.00784,.01176,.0196,1.);return;}
 float grain=texture(sky,coord).r;
 float light=grain*grain*1.35;
 float time=clock.x;
 float inc=.099+.004*sin(.61*time)+.009*hand.z*clamp(hand.y,-1.,1.);
 float theta=atan(inc*b,y);
 float phi=atan(y,x*(inc+.84*smoothstep(.13,1.14,-y)+.22*smoothstep(.46,1.13,y)));
 float cover=1.,disk=0.;
 for(int k=0;k<2;k++){
   if(k==1&&(b<1.||b>2.3))break;
   float inv=hit(b,theta+float(k)*pi);
   if(inv<.058||inv>.508)continue;
   float r=1./inv;
   float em=smoothstep(2.03,3.11,r)*(1.-smoothstep(7.3,16.9,r));
   float doppler=sqrt(max(.05,1.-1.46*inv))/(1.+1.75*x*inv*sqrt(inv));
   float power=em*pow(3.24*inv,2.61)*pow(doppler,2.41)*cover;
   power*=k==1?.39*exp(-3.2*(b-1.)):1.-.56*smoothstep(0.,1.,-y);
   float u=phi/(2.*pi)+.5*float(k),v=log(r*.5)/2.15;
   disk+=power*stream(u,v,r,.62*smoothstep(-.01,.115,y)*(1.-smoothstep(.667,1.,y)));
   cover=1.-.96*em;
 }
 float edge=clamp((5.-abs(x))*1.35,0.,1.)*clamp((2.8-abs(y))*2.2,0.,1.);
 light+=disk*edge*edge;
 vec2 d=p-hand.xy;
 light*=1.+hand.z*1.5/sq(1.+5.*dot(d,d));
 float t=1.-exp(-1.37*pow(max(0.,light),.64));
 result=vec4(texture(ramp,vec2(t,.25+.5*clock.w)).rgb,1.);
}`;

export function surface(gl, field, sky, table) {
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
  const clock = at("clock"),
    view = at("view"),
    hand = at("hand");
  const textures = [];
  function texture(name, format, width, height, bytes, wrap = false) {
    const k = textures.length;
    const tex = gl.createTexture();
    textures.push(tex);
    gl.activeTexture(gl.TEXTURE0 + k);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_WRAP_S,
      wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (bytes instanceof Uint8Array)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        format === gl.RG ? gl.RG8 : format,
        width,
        height,
        0,
        format,
        gl.UNSIGNED_BYTE,
        bytes,
      );
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, bytes);
    gl.uniform1i(at(name), k);
  }
  const rays = new Uint8Array(B * A * 2);
  for (let i = 0; i < table.length; i++) {
    const x = table[i] * 255;
    rays[i * 2] = x;
    rays[i * 2 + 1] = Math.round((x - Math.floor(x)) * 255);
  }
  texture("orbit", gl.RG, B, A, rays);
  texture("gas", gl.RGB, field.naturalWidth, field.naturalHeight, field, true);
  texture("sky", gl.RGB, sky.naturalWidth, sky.naturalHeight, sky);
  const lut = new Uint8Array(256 * 2 * 3);
  for (let i = 0; i < 512; i++)
    for (let c = 0; c < 3; c++)
      lut[i * 3 + c] = color((i & 255) / 255, i >> 8, c);
  texture("ramp", gl.RGB, 256, 2, lut);
  return {
    resize(w, h) {
      gl.canvas.width = w;
      gl.canvas.height = h;
      gl.viewport(0, 0, w, h);
    },
    draw(s, angle, radius) {
      gl.uniform4f(clock, s.t + s.boost + 0.47, s.age, s.burst, s.ink);
      gl.uniform4f(
        view,
        1 / radius,
        gl.canvas.height / gl.canvas.width / radius,
        Math.cos(angle),
        Math.sin(angle),
      );
      gl.uniform3f(hand, s.x, s.y, s.reach);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t));
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
