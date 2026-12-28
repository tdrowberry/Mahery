// GLSL for the battle stage. Everything is premultiplied alpha.

const NOISE = `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;

/** A fighter's key pose, bent part of the way towards the next one, with weight and breath on top. */
export const BODY_VS = `#version 300 es
layout(location=0) in vec2 aRest;
layout(location=1) in vec2 aBend;
uniform float uT, uH, uBreath, uLean, uSquash, uSway;
uniform vec2 uAnchor, uAtlas, uPose, uLocal; // uLocal: canvas size, feet height as a fraction
out vec2 vUv; out vec2 vIn;
void main(){
  vec2 rest = aRest*.125; // stored in eighths of a pixel
  vec2 p = rest + aBend*.125*uT;
  float h = clamp(-p.y/uH, 0., 1.4);
  float chest = smoothstep(.25,.7,h)*smoothstep(1.15,.7,h);
  p.x *= 1. + uBreath*.018*chest;
  p.y -= uBreath*uH*.008*smoothstep(.2,.8,h);
  p.x += (uLean + uSway*(.6+.4*h))*pow(h,1.35)*uH;
  p.y *= uSquash;
  p.x /= sqrt(uSquash);
  vIn = rest + uAnchor;
  vUv = (uPose + vIn)/uAtlas;
  float half_ = uLocal.x*.5;
  gl_Position = vec4(p.x/half_, 1. - (p.y + uLocal.y*uLocal.x)/half_, 0., 1.);
}`;
export const BODY_FS = `#version 300 es
precision mediump float;
in vec2 vUv; in vec2 vIn;
uniform sampler2D uTex; uniform vec2 uSize;
out vec4 o;
void main(){
  if (vIn.x<0. || vIn.y<0. || vIn.x>uSize.x || vIn.y>uSize.y) discard;
  o = texture(uTex, vUv);
}`;

/** A textured quad in stage units. */
export const QUAD_VS = `#version 300 es
layout(location=0) in vec2 aPos; // 0..1
uniform vec4 uRect;   // x, y, w, h in stage units (y down)
uniform vec4 uView;   // camera x, y, zoom, unused
uniform vec2 uStage;  // stage size
uniform vec2 uSkew;   // x shift per unit of height, for cast shadows
out vec2 vUv;
void main(){
  vUv = aPos;
  vec2 p = uRect.xy + aPos*uRect.zw;
  p.x += (1.-aPos.y)*uSkew.x;
  p = (p - uView.xy)*uView.z + uStage*.5;
  gl_Position = vec4(p.x/uStage.x*2.-1., 1.-p.y/uStage.y*2., 0., 1.);
}`;

export const FIGHTER_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB;
uniform float uMix, uUse, uFlip, uAlpha, uDissolve, uSeed, uFeet, uLit, uTime;
uniform vec2 uTexel;
uniform vec3 uAmbient, uRim, uRimB; uniform vec2 uRimDir;
uniform vec4 uFlash, uOutline, uGlow, uTint;
${NOISE}
vec4 tap(vec2 uv){
  vec2 q = vec2(uFlip<0. ? 1.-uv.x : uv.x, 1.-uv.y)*uUse;
  if (q.x<0.||q.y<0.||q.x>uUse||q.y>uUse) return vec4(0.);
  return mix(texture(uA,q), texture(uB,q), uMix);
}
void main(){
  vec4 c = tap(vUv);
  vec2 px = uTexel/uUse;
  float a = c.a;
  vec3 col = a>.002 ? c.rgb/a : vec3(0.);
  // painterly lighting: a cool or warm edge on the side facing the light, a softer one opposite
  float edge = clamp(a - tap(vUv + uRimDir*px*5.).a, 0., 1.);
  float edge2 = clamp(a - tap(vUv - uRimDir*px*4.).a, 0., 1.);
  float top = smoothstep(uFeet, .15, vUv.y);
  float lum = dot(col, vec3(.3,.59,.11));
  col = mix(col, uTint.rgb*lum*(1.15+lum*.6), uTint.a);
  col *= uAmbient*mix(.72, 1.06, top);
  col += uRim*edge*(.45+.55*top) + uRimB*edge2*.5;
  col *= uLit;
  col = mix(col, uFlash.rgb, uFlash.a);
  vec4 r = vec4(col*a, a);
  // outline and aura, drawn outside the body
  if (uOutline.a>.001 || uGlow.a>.001) {
    float m=0., g=0.;
    for(int i=0;i<12;i++){ float t=float(i)*.5236; vec2 d=vec2(cos(t),sin(t));
      m=max(m, tap(vUv+d*px*3.2).a); g+=tap(vUv+d*px*9.).a+tap(vUv+d*px*18.).a*.7; }
    g/=20.4;
    r += vec4(uOutline.rgb,1.)*uOutline.a*m*(1.-r.a);
    float lick = .65+.55*fbm(vUv*vec2(22.,16.)+vec2(uSeed, uTime*2.2));
    r.rgb += uGlow.rgb*uGlow.a*g*lick*(1.-r.a*.72);
  }
  if (uDissolve>0.) {
    float n = fbm(vUv*vec2(26.,26.)+uSeed)*.75 + (1.-vUv.y)*.35;
    float k = uDissolve*1.25;
    float keep = smoothstep(k-.02, k+.02, n);
    float ember = smoothstep(k+.12, k, n)*keep;
    r *= keep;
    r.rgb += vec3(1.,.45,.12)*ember*r.a*1.6;
  }
  o = r*uAlpha;
}`;

export const SHADOW_FS = `#version 300 es
precision mediump float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform float uMix, uUse, uFlip, uAlpha, uFeet; uniform vec2 uTexel;
float tap(vec2 uv){
  uv.y = 1.-(1.-uv.y)*uFeet - (1.-uFeet);
  vec2 q = vec2(uFlip<0. ? 1.-uv.x : uv.x, 1.-uv.y)*uUse;
  return mix(texture(uA,q).a, texture(uB,q).a, uMix);
}
void main(){
  float s=0.; float blur = mix(26., 5., vUv.y);
  vec2 px=uTexel/uUse*blur;
  for(int i=0;i<9;i++){ float t=float(i)*2.4; float d=sqrt(float(i)/9.); s+=tap(vUv+vec2(cos(t),sin(t))*d*px); }
  float a = s/9.*uAlpha*mix(.25,1.,vUv.y);
  o = vec4(0.,0.,0.,a);
}`;

export const BLOB_FS = `#version 300 es
precision mediump float;
in vec2 vUv; out vec4 o; uniform vec4 uColor;
void main(){ float d=length(vUv*2.-1.); float a=pow(clamp(1.-d,0.,1.),1.4)*uColor.a; o=vec4(uColor.rgb*a, a); }`;

/** A marker on the ground: whose turn it is, who is aimed at. */
export const RING_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform vec4 uColor; uniform float uTime;
void main(){ vec2 p=vUv*2.-1.; float d=length(p); float an=atan(p.y,p.x);
  float ring=smoothstep(.06,.0,abs(d-.82)) + .5*smoothstep(.03,.0,abs(d-.64))*step(.0,sin(an*8.+uTime*1.6));
  float fill=smoothstep(.95,.2,d)*.22;
  float a=(ring+fill)*uColor.a; o=vec4(uColor.rgb*a, a*.35); }`;

export const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uStage; uniform vec3 uCam; uniform float uTime, uHorizon, uDim, uHush;
uniform vec3 uMist, uSun; uniform vec2 uSunAt; uniform float uShafts, uWind;
${NOISE}
void main(){
  float aspect = uStage.x/uStage.y, tex = 1600./873.;
  // nearer ground slides past faster than the horizon does
  float near = smoothstep(uHorizon, 1., vUv.y);
  vec2 p = (vUv-.5)/mix(1., uCam.z, .35+.6*near) + uCam.xy*mix(.18,.8,near);
  p *= .93;
  if (aspect>tex) p.y *= tex/aspect; else p.x *= aspect/tex;
  // a breath of wind through grass and leaves
  vec2 q = p+.5;
  float gust = fbm(vec2(q.x*5.-uTime*.5, q.y*4.));
  q.x += (gust-.5)*uWind*.0055*near;
  q.y += sin(q.x*46.+uTime*1.7)*uWind*.0007*near;
  vec3 c = texture(uTex, clamp(q,.002,.998)).rgb;
  // quiet the ground the fighters stand on, so they carry the picture
  float field = smoothstep(uHorizon-.05, uHorizon+.25, vUv.y);
  float l = dot(c, vec3(.3,.59,.11));
  c = mix(c, mix(vec3(l), c, .72)*.62, field*uDim);
  float stand = exp(-pow((vUv.y-.76)*3.4,2.))*exp(-pow((vUv.x-.5)*1.7,2.));
  c += uMist*stand*.10;
  // mist lying along the far ground, drifting
  float m = fbm(vec2(vUv.x*3.2*aspect*.6 - uTime*.035, vUv.y*7.) + uCam.xy);
  float band = exp(-pow((vUv.y-uHorizon-.03)*8.,2.));
  c = mix(c, uMist, clamp(band*m*1.05,0.,.72));
  // light through the trees
  vec2 d = vUv-uSunAt; d.x*=aspect;
  float ang = atan(d.x, d.y+.12);
  float ray = fbm(vec2(ang*9., uTime*.06))*fbm(vec2(ang*23.+4., -uTime*.04));
  c += uSun*ray*uShafts*smoothstep(1.15,.0,length(d))*1.5;
  c += uSun*exp(-dot(d,d)*5.)*.16;
  // hold the scenery back a little: the brightest things on the stage should be the fighters and the hits
  float lum = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(lum), c, .92) * mix(.94, .74, smoothstep(.35,.95,lum));
  o = vec4(c*(1.-uHush),1.);
}`;

/** Grass and undergrowth right in front of the lens, out of focus, and low mist. */
export const FOREGROUND_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform vec2 uStage; uniform vec3 uCam; uniform float uTime, uBlades; uniform vec3 uMist, uDark;
${NOISE}
float blades(vec2 p, float n, float seed, float tall){
  float a=0.;
  for(int k=-1;k<=1;k++){
    float id=floor(p.x*n)+float(k), r=hash(vec2(id,seed)), r2=hash(vec2(id,seed+3.7));
    float x0=(id+.5+(r-.5)*.9)/n, h=tall*(.35+.9*r2);
    float y=clamp(p.y/h,0.,1.);
    float bend=((r-.5)*.09+.016*sin(uTime*1.5+id*.9+p.x*5.))*y*y;
    float w=(.0095+.008*r2)*(1.-y);
    a=max(a, smoothstep(w, w*.25, abs(p.x-x0-bend))*step(p.y,h));
  }
  return a;
}
void main(){
  float aspect=uStage.x/uStage.y;
  vec2 p=vec2((vUv.x+uCam.x*1.5)*aspect, 1.-vUv.y + uCam.y*1.2);
  float side = pow(abs(vUv.x-.5)*2., 2.2);
  float g = max(blades(p, 13., 1., .05+.17*side), blades(p+vec2(.31,0.), 21., 7., .035+.11*side))*uBlades;
  float m = fbm(vec2(vUv.x*2.4*aspect-uTime*.05, vUv.y*3.+uTime*.02));
  float low = smoothstep(.72,1.,vUv.y)*m*.36;
  vec4 mist = vec4(uMist*low, low);
  vec4 grass = vec4(uDark*g, g)*.94;
  o = grass + mist*(1.-grass.a);
}`;

/** One program for every spark, puff, ring and slash; instanced. */
export const PARTICLE_VS = `#version 300 es
layout(location=0) in vec2 aPos;
layout(location=1) in vec4 iA; // x, y, size, stretch
layout(location=2) in vec4 iB; // rotation, kind, life 0..1, seed
layout(location=3) in vec4 iC; // colour, alpha
uniform vec4 uView; uniform vec2 uStage;
out vec2 vP; out vec4 vC; flat out float vKind; out float vLife; flat out float vSeed;
void main(){
  vec2 q=(aPos*2.-1.); vP=q; vC=iC; vKind=iB.y; vLife=iB.z; vSeed=iB.w;
  q *= iA.z*vec2(iA.w,1.);
  float c=cos(iB.x), s=sin(iB.x);
  vec2 p=iA.xy+vec2(q.x*c-q.y*s, q.x*s+q.y*c);
  p=(p-uView.xy)*uView.z+uStage*.5;
  gl_Position=vec4(p.x/uStage.x*2.-1., 1.-p.y/uStage.y*2., 0.,1.);
}`;
export const PARTICLE_FS = `#version 300 es
precision highp float;
in vec2 vP; in vec4 vC; flat in float vKind; in float vLife; flat in float vSeed; out vec4 o;
uniform float uAdd;
${NOISE}
void main(){
  float d=length(vP), a=0.; vec3 c=vC.rgb; int k=int(vKind+.5);
  if(k==0){ a=pow(clamp(1.-d,0.,1.),2.2); }                                         // glow
  else if(k==1){ a=pow(clamp(1.-abs(vP.y),0.,1.),2.5)*pow(clamp(1.-abs(vP.x),0.,1.),.8); c=mix(c,vec3(1.),a*.6); } // spark
  else if(k==2){ float r=.86, w=mix(.16,.015,vLife); a=smoothstep(w,0.,abs(d-r)); a*=.7+.6*vnoise(vec2(atan(vP.y,vP.x)*4.,vSeed)); } // ring
  else if(k==3){ // slash: a thin crescent, swept open along its length and fading from the tail
    float r=length(vP), an=atan(vP.y,vP.x);
    float body=smoothstep(.84,.79,r)*smoothstep(.70,.80,length(vP-vec2(0.,.15)));
    float open=smoothstep(-1.,-.55,vP.x+mix(-1.7,1.5,smoothstep(0.,.32,vLife)));
    float tail=smoothstep(-.35,.35,vP.x-mix(-1.7,1.2,smoothstep(.3,1.,vLife)));
    float streak=.55+.75*vnoise(vec2(r*46.,an*2.+vSeed));
    a=body*open*tail*streak*1.35; c=mix(c,vec3(1.),smoothstep(.74,.82,r)*.6); }
  else if(k==12){ // claw marks: three torn lines side by side
    float s=0.;
    for(int i=-1;i<=1;i++){ float f=float(i), y=vP.y-f*.36-.16*(1.-vP.x*vP.x)+.05*f*vP.x; float len=.92-.12*abs(f); float w=.105*pow(max(0.,1.-abs(vP.x)/len),.6)*(1.-.75*vLife); s=max(s, smoothstep(w,w*.25,abs(y))*step(.003,w)); }
    float open=smoothstep(-1.,-.6,vP.x+mix(-1.7,1.6,smoothstep(0.,.2,vLife)));
    a=s*open*smoothstep(1.,.45,vLife); c=mix(c,vec3(1.),.45*smoothstep(.35,.0,vLife)+.2); }
  else if(k==4){ float n=fbm(vP*2.1+vSeed+vLife*.8); a=smoothstep(.95,.15,d+ (n-.5)*.9)*n*1.5; }              // smoke
  else if(k==5){ a=step(abs(vP.x)+abs(vP.y)*1.7,.8); c*=.75+.5*step(0.,vP.y); }                                 // shard
  else if(k==6){ float w=.42*(1.-vP.x*vP.x)*(1.-.35*vP.x); a=smoothstep(w,w*.7,abs(vP.y-.18*vP.x*vP.x)); c*=.7+.45*smoothstep(.0,.05,abs(vP.y-.18*vP.x*vP.x)); } // feather / leaf
  else if(k==7){ float an=atan(vP.y,vP.x); float r=pow(abs(cos(an*3.+vSeed)),18.)+pow(abs(cos(an*2.+vSeed*2.)),34.); a=pow(clamp(1.-d,0.,1.),1.3)*(r*.9+pow(clamp(1.-d*2.1,0.,1.),1.2)*2.4); c=mix(c,vec3(1.),clamp(1.-d*2.,0.,1.)); } // star burst
  else if(k==8){ float an=atan(vP.y,vP.x); float sag=.1*pow(abs(cos(an*5.)),1.5); float sp=smoothstep(.030,.004,abs(sin(an*5.+vSeed*.0))*d*.55); float q=fract((d+sag)*5.2)-.5; float rn=smoothstep(.10,.03,abs(q))*step(.12,d); a=max(sp,rn*.8)*smoothstep(1.,.88,d+sag)*(.55+.45*vnoise(vP*9.+vSeed)); } // web
  else if(k==9){ a=pow(clamp(1.-abs(vP.y),0.,1.),3.); c=mix(c,vec3(1.),pow(clamp(1.-abs(vP.y)*2.4,0.,1.),2.)); a*=smoothstep(-1.,-.2,vP.x); }  // beam tail
  else if(k==10){ float s=length(vP*vec2(1.,.8)+vec2(0.,.2*max(0.,-vP.y))); a=smoothstep(.7,.5,s); c+=smoothstep(.35,.0,length(vP-vec2(-.2,-.2)))*.5; }          // drop
  else if(k==11){ float e=smoothstep(.98,.93,d)*smoothstep(.55,.97,d); float hx=smoothstep(.06,.0,abs(fract((vP.x*.866+vP.y*.5)*3.5)-.5))+smoothstep(.06,.0,abs(fract((vP.x*.866-vP.y*.5)*3.5)-.5)); a=e+.22*hx*smoothstep(1.,.8,d)+.06*step(d,.95); } // ward
  else if(k==14){ // a row of teeth hanging from a curved gum line
    float x=vP.x, gum=-.55+.42*x*x, cell=fract(x*3.5+.5)-.5, big=1.-.45*abs(x);
    float tooth=smoothstep(.06,.0,abs(cell)*2.*.62-(1.-clamp((vP.y-gum)/(.95*big),0.,1.))*.5)*step(gum,vP.y)*step(vP.y,gum+.95*big);
    a=max(tooth, smoothstep(.1,.02,abs(vP.y-gum)))*smoothstep(1.,.86,abs(x))*smoothstep(1.,.6,vLife); c=mix(c,vec3(1.),.45); }
  else { a=smoothstep(.2,.0,abs(d-.8))*step(0.,sin(atan(vP.y,vP.x)*14.)); }
  a*=vC.a; o=vec4(c*a, uAdd>.5 ? 0. : a);
}`;

export const FULL_VS = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vUv;
void main(){ vUv=aPos; gl_Position=vec4(aPos*2.-1.,0.,1.); }`;
export const BRIGHT_FS = `#version 300 es
precision mediump float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=texture(uTex, vUv+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb; c*=.25;
  float l=mix(max(c.r,max(c.g,c.b)), dot(c,vec3(.3,.59,.11)), .35); o=vec4(c*smoothstep(.8,1.2,l),1.); }`;
export const BLUR_FS = `#version 300 es
precision mediump float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir;
void main(){ vec3 c=texture(uTex,vUv).rgb*.227; c+=(texture(uTex,vUv+uDir*1.385).rgb+texture(uTex,vUv-uDir*1.385).rgb)*.316; c+=(texture(uTex,vUv+uDir*3.231).rgb+texture(uTex,vUv-uDir*3.231).rgb)*.0703; o=vec4(c,1.); }`;
export const POST_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uBloom; uniform float uPunch, uDesat, uVignette, uTime; uniform vec4 uFlash; uniform vec3 uLift, uGain; uniform vec2 uFocus;
${NOISE}
void main(){
  vec2 d=vUv-uFocus; vec3 c;
  if(uPunch>.001){ c=vec3(0.); for(int i=0;i<6;i++){ float k=float(i)/6.*uPunch*.06; c+=vec3(texture(uTex,vUv-d*(k+uPunch*.006)).r, texture(uTex,vUv-d*k).g, texture(uTex,vUv-d*(k-uPunch*.006)).b); } c/=6.; }
  else c=texture(uTex,vUv).rgb;
  c+=texture(uBloom,vUv).rgb*.7;
  c=c*uGain+uLift*(1.-c);
  c=mix(c, c*c*(3.-2.*c), .28);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l),uDesat);
  vec2 v=vUv*2.-1.; c*=1.-uVignette*smoothstep(.45,1.65,dot(v,v)*.85);
  c=mix(c,uFlash.rgb,uFlash.a);
  c+=(hash(vUv*917.+fract(uTime))-.5)*.022;
  o=vec4(c,1.);
}`;
