// GLSL for the battle stage. Everything is premultiplied alpha, and the picture is built in open-
// ended light: 1 is a white wall in the sun, and fire, sparks and blows go far above it. The last
// pass (POST) brings it back to what a screen can show.

export const NOISE = `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;

/** How many passing lights (a hit, a flame, a spell) can fall on the picture at once. */
export const LIGHTS = 6;

/** A fighter's key pose, bent part of the way towards the next one, with weight and breath on top. */
export const BODY_VS = `#version 300 es
layout(location=0) in vec2 aRest;
layout(location=1) in vec2 aBend;
layout(location=2) in vec2 aBend2;
uniform float uT, uT2, uH, uBreath, uLean, uWhip, uSquash, uSway, uTime, uLoose;
uniform vec2 uAnchor, uAtlas, uPose, uLocal; // uLocal: canvas size, feet height as a fraction
out vec2 vUv; out vec2 vIn;
void main(){
  vec2 rest = aRest*.125; // stored in eighths of a pixel
  vec2 p = rest + aBend*.125*uT + aBend2*.125*uT2;
  float h = clamp(-p.y/uH, 0., 1.4);
  // a breath fills the chest and lifts the shoulders; the head rides on them and keeps its size
  float chest = smoothstep(.38,.62,h)*smoothstep(.92,.72,h)*smoothstep(.34,.12,abs(p.x)/uH);
  p.x += p.x*uBreath*.022*chest;
  p.y -= uBreath*uH*.0055*smoothstep(.45,.75,h);
  p.x += uBreath*uH*.003*smoothstep(.55,.95,h);
  // he tips over his feet as one solid body, and from the hips up he follows a moment late: never sheared, or a face smears
  float tip = uLean*smoothstep(0.,.4,h), c = cos(tip), s = sin(tip);
  p = vec2(p.x*c-p.y*s, p.x*s+p.y*c);
  p.x += uWhip*max(0.,h-.42)*uH;
  // standing, the weight goes over from foot to foot: the hips move and the feet do not
  p.x += uSway*uH*smoothstep(.0,.5,h)*(1.-.35*smoothstep(.6,1.,h));
  p.y += abs(uSway)*uH*.22*smoothstep(.05,.45,h);
  // hair, feathers and tails are never quite still
  float loose = smoothstep(.1,.42,abs(rest.x)/uH)*smoothstep(.12,.6,h)*uLoose;
  p += vec2(sin(uTime*2.3+rest.y*.021+rest.x*.012), cos(uTime*1.9+rest.x*.024))*loose*uH*vec2(.0075,.0045);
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

/** The two bent poses as one body. Where they agree they melt together; where they do not, one
 * takes over from the other quickly, so an arm in two places is never seen twice. */
export const MIX_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uA, uB; uniform float uMix, uUse;
void main(){
  vec2 q=vUv*uUse; vec4 a=texture(uA,q), b=texture(uB,q);
  float d=length(a-b), w=mix(.5,.09,smoothstep(.1,.55,d));
  w=mix(w,.02,smoothstep(.3,.7,abs(a.a-b.a))); // a body is there or it is not: never half see-through
  o=mix(a,b,smoothstep(.5-w,.5+w,uMix));
}`;

/** A textured quad in stage units. */
export const QUAD_VS = `#version 300 es
layout(location=0) in vec2 aPos; // 0..1
uniform vec4 uRect;   // x, y, w, h in stage units (y down)
uniform vec4 uView;   // camera x, y, zoom, unused
uniform vec2 uStage;  // stage size
uniform vec2 uSkew;   // x shift per unit of height, for cast shadows
out vec2 vUv; out vec2 vAt;
void main(){
  vUv = aPos;
  vec2 p = uRect.xy + aPos*uRect.zw;
  vAt = p;
  p.x += (1.-aPos.y)*uSkew.x;
  p = (p - uView.xy)*uView.z + uStage*.5;
  gl_Position = vec4(p.x/uStage.x*2.-1., 1.-p.y/uStage.y*2., 0., 1.);
}`;

export const FIGHTER_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vAt; out vec4 o;
uniform sampler2D uA;
uniform float uUse, uFlip, uAlpha, uDissolve, uSeed, uFeet, uLit, uTime, uTall, uSheen, uGrain; // uGrain: 1 when a person stands 640 dots tall
uniform vec2 uTexel, uVel;
uniform vec3 uAmbient, uRim, uRimB, uKey, uKeyAt, uBounce; uniform vec2 uRimDir;
uniform vec4 uFlash, uOutline, uGlow, uTint;
uniform vec4 uL[${LIGHTS}]; uniform vec3 uLc[${LIGHTS}]; uniform int uLn; // x, y, height off the picture, reach
${NOISE}
vec4 tap(vec2 uv, float lod){
  vec2 q = vec2(uFlip<0. ? 1.-uv.x : uv.x, 1.-uv.y)*uUse;
  if (q.x<0.||q.y<0.||q.x>uUse||q.y>uUse) return vec4(0.);
  return textureLod(uA,q,lod);
}
float bulge(vec2 uv, float lod){ vec4 t=tap(uv,lod); return t.a*.8+dot(t.rgb,vec3(.3,.59,.11))*.75; }
void main(){
  vec2 px = uTexel/uUse;
  vec4 c = tap(vUv,0.);
  float speed = length(uVel);
  if (speed>.004) { c=vec4(0.); float s=0.; float j=hash(gl_FragCoord.xy)-.5; for(int i=0;i<10;i++){ float t=(float(i)+.5+j*.8)/10., w=.35+t; c+=tap(vUv+uVel*(t-.72),0.)*w; s+=w; } c/=s; }
  float a = c.a;
  vec3 col = vec3(0.);
  if (a>.002) {
    col = c.rgb/a;
    // crisp ink: the drawing against a slightly soft copy of itself
    if (speed<=.004) { vec4 s=tap(vUv,1.7); if (s.a>.5) col=max(col+(col-s.rgb/s.a)*.32, col*.5); }
    float lum = dot(col, vec3(.3,.59,.11));
    // paint sits in the color of the hide; pale skin, bone and white feathers mostly keep their own
    col = mix(col, uTint.rgb*lum*(1.15+lum*.6), uTint.a*mix(1.,.42,smoothstep(.42,.82,lum)));
    // the shape of the body, guessed from the drawing: broad masses first, then muscle and fur
    vec2 e5=px*30.*uGrain, e3=px*7.*uGrain; float z=log2(max(uGrain,.12)), l5=4.6+z, l3=max(0.,2.5+z);
    vec2 g = vec2(bulge(vUv-vec2(e5.x,0.),l5)-bulge(vUv+vec2(e5.x,0.),l5), bulge(vUv+vec2(0.,e5.y),l5)-bulge(vUv-vec2(0.,e5.y),l5))*1.25
           + vec2(bulge(vUv-vec2(e3.x,0.),l3)-bulge(vUv+vec2(e3.x,0.),l3), bulge(vUv+vec2(0.,e3.y),l3)-bulge(vUv-vec2(0.,e3.y),l3))*1.1;
    vec3 N = normalize(vec3(g, .55)); // x right, y up, z towards us
    float up = clamp((uFeet-vUv.y)/uTall, 0., 1.2), top = smoothstep(0.,.85,up);
    float key = clamp(dot(N,uKeyAt)*.68+.32, 0., 1.); key = key*key*(3.-2.*key);
    vec3 lit = uAmbient*(mix(.52,.74,top)+.14*N.y) + uKey*key*mix(.8,1.06,top) + uBounce*(1.-top)*clamp(.35-N.y*.65,0.,1.);
    lit *= mix(.5,1.,smoothstep(-.01,.13,up));        // the ground takes the light from the feet
    float shine = pow(clamp(dot(reflect(-uKeyAt,N),vec3(0.,0.,1.)),0.,1.),14.);
    vec3 base = col;
    col = base*lit + uKey*shine*uSheen*(.25+base);
    float edge = clamp(a - tap(vUv + uRimDir*px*6.,.6).a, 0., 1.), edge2 = clamp(a - tap(vUv - uRimDir*px*5.,.6).a, 0., 1.);
    col += uRim*edge*(.5+.75*top)*(.45+base*.9) + uRimB*edge2*.55*(.5+base);
    for (int i=0;i<uLn;i++) {
      vec3 d = vec3(uL[i].x-vAt.x, vAt.y-uL[i].y, uL[i].z); float r=length(d)/uL[i].w;
      if (r<1.) { float f=(1.-r*r); f*=f; float q=clamp(dot(N,normalize(d))*.8+.2,0.,1.);
        vec2 n2=normalize(d.xy+1e-3); float back=clamp(a-tap(vUv+vec2(n2.x,-n2.y)*px*6.,.6).a,0.,1.);
        col += uLc[i]*f*(base*q*1.15 + back*.55); }
    }
  }
  float pk = max(col.r,max(col.g,col.b)); if (pk>.8) col *= (.8+.42*(1.-exp(-(pk-.8)/.55)))/pk; // bright skin and white feathers keep their drawing
  col *= uLit;
  col = mix(col, uFlash.rgb, uFlash.a);
  vec4 r = vec4(col*a, a);
  // outline and aura, drawn outside the body
  if (uOutline.a>.001 || uGlow.a>.001) {
    float m=0., g=0.;
    for(int i=0;i<10;i++){ float t=float(i)*.6283; m=max(m, tap(vUv+vec2(cos(t),sin(t))*px*3.4,0.).a); }
    g = tap(vUv,3.).a*.35 + tap(vUv,4.).a*.4 + tap(vUv,5.2).a*.4;
    vec2 edge = smoothstep(vec2(0.),vec2(.05),min(vUv,1.-vUv)); g *= edge.x*edge.y*(1.-.92*smoothstep(uFeet-.07,uFeet+.004,vUv.y)); // gone before the picture ends, and never between somebody and his shadow
    r += vec4(uOutline.rgb*1.35,1.)*uOutline.a*m*(1.-r.a);
    float lick = .6+.75*fbm(vUv*vec2(20.,13.)+vec2(uSeed, uTime*2.2));
    r.rgb += uGlow.rgb*uGlow.a*g*lick*(1.-r.a*.972)*1.6;
  }
  if (uDissolve>0.) {
    float n = fbm(vUv*vec2(30.,30.)+uSeed)*.75 + (1.-vUv.y)*.35;
    float k = uDissolve*1.25;
    float keep = smoothstep(k-.02, k+.02, n);
    float ember = smoothstep(k+.1, k, n)*keep;
    r *= keep;
    r.rgb += vec3(3.4,1.15,.22)*ember*r.a;
  }
  o = r*uAlpha;
}`;

/** A body's own outline laid on the ground: sharp at the feet, soft where it reaches away. */
export const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA; uniform float uUse, uFlip, uAlpha, uFeet, uTall; uniform vec2 uTexel;
void main(){
  // 0 at the feet, 1 at the top of the head, however the shadow lies
  float up = 1.-vUv.y, lod = mix(1.5, 5.4, pow(up,.6)), s = 0.;
  vec2 uv = vec2(vUv.x, uFeet-up*uTall*1.08), px = uTexel/uUse*exp2(lod)*.55;
  for(int i=0;i<5;i++){ vec2 q = uv + (i==0?vec2(0.):vec2(i<3?-1.:1., (i&1)==1?-1.:1.))*px;
    q = vec2(uFlip<0. ? 1.-q.x : q.x, 1.-q.y)*uUse; if (q.x>0.&&q.x<uUse&&q.y>0.) s += textureLod(uA,q,lod).a; }
  // thin legs still throw a dark line: hold the shadow together where it meets the feet
  o = vec4(0.,0.,0., min(1.,s*.2*(1.+.9*exp(-up*7.)))*uAlpha*mix(1.,.12,up*up));
}`;
/** The dark where something touches the ground, under each foot rather than under the whole body. */
export const CONTACT_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA; uniform float uUse, uFlip, uAlpha, uFeet, uTall;
void main(){
  float y = vUv.y*2.-1., s=0.;
  for(int i=0;i<3;i++){ vec2 q=vec2(uFlip<0.?1.-vUv.x:vUv.x, 1.-uFeet+uTall*(.012+.022*float(i)))*uUse; s+=textureLod(uA,q,3.4+float(i)*.6).a; }
  o = vec4(0.,0.,0., clamp(s*.42,0.,1.)*exp(-y*y*5.)*uAlpha);
}`;

/** Grass growing up in front of someone's feet: the picture behind them, laid back over them blade by blade. */
export const TUFT_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vAt; out vec4 o;
uniform sampler2D uGround; uniform vec2 uSize; uniform float uTall, uFoot, uAlpha, uTime, uSeed;
${NOISE}
void main(){
  vec2 p=vec2(vAt.x, uFoot-vAt.y)/uTall; // in body heights, up from the foot line
  float a=0., lit=1.;
  for(int row=0;row<4;row++){
    float R=float(row), n=mix(92.,64.,R/3.), X=p.x+R*.371;
    for(int k=-3;k<=3;k++){
      float id=floor(X*n)+float(k), r=hash(vec2(id,R+uSeed)), r2=hash(vec2(id+7.3,R+3.7)), r3=hash(vec2(id+1.9,R+9.1));
      float clump=smoothstep(.36,.72,vnoise(vec2(id/n*9.+R*3.1,uSeed+R)));
      float root=.004-.05*r3, h=(.02+.06*r2*r2)*(.4+.75*clump), y=(p.y-root)/h;
      if(y<0.||y>1.) continue;
      float bend=((r-.5)*.05+.005*sin(uTime*1.6+id*.35))*y*y, w=(.0034+.0036*r)*(1.-y*y*.9);
      float s=smoothstep(w,w*.3,abs(X-(id+.5)/n-(r3-.5)*.012-bend))*smoothstep(0.,.45,y)*clump;
      if(s>a){ a=s; lit=.6+.34*y+.22*(r-.5); }
    }
  }
  a*=smoothstep(1.,.5,abs(vUv.x*2.-1.))*uAlpha;
  vec3 c=texture(uGround, gl_FragCoord.xy/uSize-vec2(0.,.01)).rgb; float hi=max(c.r,max(c.g,c.b));
  a*=smoothstep(.16,.34,(hi-min(c.r,min(c.g,c.b)))/max(hi,.01)); // nothing grows on water or bare stone
  a*=.82; o=vec4(c*lit*a,a);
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
  float w=fwidth(d);
  float ring=smoothstep(.022+w,.0,abs(d-.84)), halo=exp(-abs(d-.84)*13.)*.5;
  float marks=smoothstep(.02+w,.0,abs(d-.68))*smoothstep(.1,.3,sin(an*12.+uTime*1.1));
  float sweep=.7+.5*pow(.5+.5*sin(an-uTime*1.7),4.);
  float fill=smoothstep(.98,.1,d)*.16;
  float a=(ring*1.25*sweep+halo+marks*.5+fill)*uColor.a*smoothstep(1.,.95,d); o=vec4(uColor.rgb*a*1.25, a*.3); }`;

/** Everything slow and soft in the air, worked out small and stretched over the picture: wind, cloud shadow, mist, sunbeams. */
export const DRIFT_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uStage, uSunAt; uniform vec3 uCam; uniform float uTime;
${NOISE}
void main(){
  float aspect = uStage.x/uStage.y; vec2 d = vUv-uSunAt; d.x*=aspect; float ang = atan(d.x, d.y+.12);
  o = vec4(fbm(vec2(vUv.x*5.-uTime*.5, vUv.y*4.)+uCam.xy*vec2(4.,3.)),
           fbm(vec2(vUv.x*2.1*aspect-uTime*.035, vUv.y*3.2)),
           fbm(vec2(vUv.x*3.2*aspect*.6 - uTime*.035, vUv.y*7.) + uCam.xy),
           fbm(vec2(ang*9., uTime*.06))*fbm(vec2(ang*23.+4., -uTime*.04)));
}`;

export const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uMap, uDrift; uniform vec2 uStage; uniform vec3 uCam; uniform float uTime, uHorizon, uDim, uHush, uSoft, uRise;
uniform vec3 uMist, uSun; uniform vec2 uSunAt; uniform float uShafts, uWind;
uniform vec4 uL[${LIGHTS}]; uniform vec3 uLc[${LIGHTS}]; uniform int uLn; // where each light stands on the ground, 0..1, and its reach
${NOISE}
vec3 paint(vec2 q, float blur){
  if (blur<.02) return texture(uTex,q).rgb;
  vec3 s=vec3(0.); float r=blur*.0042, lod=clamp(blur*1.7,0.,3.);
  for(int i=0;i<8;i++){ float t=float(i)*2.3999, d=sqrt((float(i)+.5)/8.); s+=textureLod(uTex,q+vec2(cos(t)*.546,sin(t))*d*r,lod).rgb; }
  return s/8.;
}
void main(){
  float aspect = uStage.x/uStage.y, tex = 1.8325;
  // nearer ground slides past faster than the horizon does
  float near = smoothstep(uHorizon, 1., vUv.y);
  vec2 p = (vUv-.5)/mix(1., uCam.z, .35+.6*near) + uCam.xy*mix(.18,.8,near);
  p *= .93-2.*max(0.,uRise-.03);
  if (aspect>tex) p.y *= tex/aspect; else p.x *= aspect/tex;
  vec2 q = p+vec2(.5,.5+uRise);
  vec3 map = texture(uMap, q).rgb; vec4 drift = texture(uDrift, vec2(vUv.x, 1.-vUv.y));
  // a breath of wind through grass and leaves
  float gust = drift.r, dry = 1.-map.b;
  q.x += (gust-.5)*uWind*.0036*near*dry + sin(q.y*190.+q.x*60.+uTime*2.1)*uWind*.00022*near*dry;
  q.y += sin(q.x*46.+uTime*1.7)*uWind*.0005*near*dry;
  // water runs towards us and bends what it shows
  float flow = 0.;
  if (map.b>.02) { vec2 w=vec2(q.x*62., q.y*150.); flow=fbm(w+vec2(uTime*.35,-uTime*1.15))-.5; q += vec2(flow*.0045, flow*.006)*map.b; }
  q = clamp(q,.002,.998);
  // the eye is on the ground the fighters share; what lies behind it goes soft as we move in
  float far = smoothstep(uHorizon+.34, uHorizon-.02, vUv.y), under = smoothstep(.86,1.05,vUv.y);
  float blur = far*uSoft*(.55+max(0.,uCam.z-1.)*7.) + under*uSoft*1.3;
  vec3 c = paint(q, blur);
  // clouds: the sky slides under itself, one copy fading out as the next fades in
  if (map.r>.01) { float T=uTime*.021, a=fract(T), b=fract(T+.5); vec2 d=vec2(.055,.004)*map.r;
    vec3 s=mix(paint(clamp(q-d*(a-.5),.002,.998),blur), paint(clamp(q-d*(b-.5),.002,.998),blur), abs(a-.5)*2.); c=mix(c,s,smoothstep(0.,.3,map.r)); }
  vec3 raw = c;
  // quiet the ground the fighters stand on, so they carry the picture
  float field = smoothstep(uHorizon-.05, uHorizon+.25, vUv.y);
  float l = dot(c, vec3(.3,.59,.11));
  vec3 calm = textureLod(uTex, q, 4.5).rgb;
  c = mix(c, mix(calm, c, .7), field*.6);
  c = mix(c, mix(vec3(l), c, .84)*.66, field*uDim);
  c *= .86+.26*drift.g*mix(1.,near,.6);   // cloud shadow crossing
  if (map.b>.02) { float s=vnoise(vec2(q.x*300.+uTime*1.3, q.y*980.-uTime*3.6))*vnoise(vec2(q.x*170.-uTime*1.9, q.y*620.+uTime*.7));
    c *= 1.+flow*.6*map.b; float g=smoothstep(.36,.86,s); c += (uSun*.7+.2)*g*g*smoothstep(.12,.5,l)*map.b*smoothstep(.0,.35,near)*1.7; }
  float stand = exp(-pow((vUv.y-.76)*3.4,2.))*exp(-pow((vUv.x-.5)*1.7,2.));
  c += uMist*stand*.05;
  // mist lying along the far ground, drifting
  float m = drift.b;
  float band = exp(-pow((vUv.y-uHorizon-.03)*8.,2.));
  c = mix(c, uMist, clamp(band*m*.62,0.,.5));
  // light through the trees
  vec2 d = vUv-uSunAt; d.x*=aspect;
  c += uSun*drift.a*uShafts*smoothstep(1.15,.0,length(d))*1.2;
  c += uSun*exp(-dot(d,d)*7.)*.22;
  float lum = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(lum), c, .96) * mix(.95, .82, smoothstep(.4,1.,lum));
  c *= 1.-uHush;
  // passing lights fall on the ground around where they stand
  for (int i=0;i<uLn;i++) { vec2 e=(vUv-uL[i].xy)*vec2(aspect,3.1)/uL[i].w; float f=max(0.,1.-dot(e,e)); c += (raw*1.5+.02)*uLc[i]*f*f*field*uL[i].z; }
  o = vec4(c, map.g*smoothstep(.3,.8,l));   // alpha: how much bright sky shows here, for the sun's rays
}`;

/** Grass and undergrowth right in front of the lens, out of focus, and low mist. */
export const FOREGROUND_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uDrift; uniform vec2 uStage, uSunAt; uniform vec3 uCam; uniform float uTime, uBlades; uniform vec3 uMist, uDark, uSun;
${NOISE}
vec2 blades(vec2 p, float n, float seed, float tall, float soft){
  float a=0., hi=0.;
  for(int k=-2;k<=2;k++){
    float id=floor(p.x*n)+float(k), r=hash(vec2(id,seed)), r2=hash(vec2(id,seed+3.7));
    float x0=(id+.5+(r-.5)*.9)/n, h=tall*(.35+.9*r2);
    float y=clamp(p.y/h,0.,1.);
    float bend=((r-.5)*.13+.02*sin(uTime*1.3+id*.9+p.x*5.)+.012*sin(uTime*2.9+id*2.1))*y*y;
    float w=(.0085+.009*r2)*(1.-y*y), d=abs(p.x-x0-bend);
    float s=smoothstep(w+soft, w*.3-soft*.4, d)*smoothstep(h+soft, h*.94, p.y);
    if (s>a) { a=s; hi=y*smoothstep(0.,w,p.x-x0-bend); }
  }
  return vec2(a,hi);
}
void main(){
  float aspect=uStage.x/uStage.y;
  vec2 p=vec2((vUv.x+uCam.x*1.5)*aspect, 1.-vUv.y + uCam.y*1.2);
  float side = pow(abs(vUv.x-.5)*2., 3.2);
  float low = smoothstep(.74,1.,vUv.y)*texture(uDrift, vec2(vUv.x, 1.-vUv.y)).g*.3;
  if (p.y>.42 && low<.002) discard; // most of the picture has nothing in front of it
  vec2 g1 = vec2(0.), g2 = g1;
  if (side*uBlades>.1 && p.y<.42) { g1 = blades(p, 9., 1., .02+.34*side, .017); g2 = blades(p+vec2(.31,0.), 15., 7., .015+.22*side, .011); }
  float g = max(g1.x*.8, g2.x*.72)*uBlades*smoothstep(.12,.5,side), hi = g1.x>g2.x?g1.y:g2.y;
  vec4 mist = vec4(uMist*low, low);
  float sun = exp(-pow((vUv.x-uSunAt.x)*1.8,2.));
  vec4 grass = vec4((uDark*(1.+2.2*hi)+uMist*.05+uSun*hi*.12*sun)*g, g)*.95;
  o = grass + mist*(1.-grass.a);
}`;

/** One program for every spark, puff, ring and slash; instanced. */
export const PARTICLE_VS = `#version 300 es
layout(location=0) in vec2 aPos;
layout(location=1) in vec4 iA; // x, y, size, stretch
layout(location=2) in vec4 iB; // rotation, kind, life 0..1, seed
layout(location=3) in vec4 iC; // colour, alpha
uniform vec4 uView; uniform vec2 uStage; uniform float uFlat;
out vec2 vP; out vec4 vC; flat out float vKind; out float vLife; flat out float vSeed;
void main(){
  vec2 q=(aPos*2.-1.); vP=q; vC=iC; vKind=iB.y; vLife=iB.z; vSeed=iB.w;
  q *= iA.z*vec2(iA.w,1.);
  float c=cos(iB.x), s=sin(iB.x);
  q = vec2(q.x*c-q.y*s, q.x*s+q.y*c);
  q.y *= uFlat; // marks on the ground lie down
  vec2 p=iA.xy+q;
  p=(p-uView.xy)*uView.z+uStage*.5;
  gl_Position=vec4(p.x/uStage.x*2.-1., 1.-p.y/uStage.y*2., 0.,1.);
}`;
export const PARTICLE_FS = `#version 300 es
precision highp float;
in vec2 vP; in vec4 vC; flat in float vKind; in float vLife; flat in float vSeed; out vec4 o;
uniform float uAdd; uniform vec3 uAir;
${NOISE}
void main(){
  float d=length(vP), a=0., hot=1.; vec3 c=vC.rgb; int k=int(vKind+.5);
  if(k==0){ a=pow(clamp(1.-d,0.,1.),2.4); hot=1.+pow(clamp(1.-d*2.6,0.,1.),2.)*3.; }                                         // glow
  else if(k==1){ float w=1.-abs(vP.x); float core=pow(clamp(1.-abs(vP.y)/max(.05,w),0.,1.),2.); a=core*smoothstep(0.,.5,w); c=mix(c,vec3(1.),a*a*.55); hot=1.2+2.6*a; } // spark: a hot needle, thickest in the middle
  else if(k==2){ float r=.86, w=mix(.16,.012,vLife); a=smoothstep(w,0.,abs(d-r)); a+=smoothstep(.0,r,d)*step(d,r)*.12; a*=.7+.6*vnoise(vec2(atan(vP.y,vP.x)*4.,vSeed)); hot=1.5; } // ring
  else if(k==3){ // slash: a thin crescent, swept open along its length and fading from the tail
    float r=length(vP), an=atan(vP.y,vP.x);
    float body=smoothstep(.84,.80,r)*smoothstep(.70,.81,length(vP-vec2(0.,.15)));
    float open=smoothstep(-1.,-.55,vP.x+mix(-1.7,1.5,smoothstep(0.,.32,vLife)));
    float tail=smoothstep(-.35,.35,vP.x-mix(-1.7,1.2,smoothstep(.3,1.,vLife)));
    float streak=.35+1.05*vnoise(vec2(r*58.,an*1.6+vSeed));
    float lip=smoothstep(.75,.825,r);
    float tip=smoothstep(.5,-.3,vP.y); // both ends run out to a point
    a=body*open*tail*tip*mix(streak,1.1,lip*.6)*1.25; c=mix(c,vec3(1.),lip*.5); hot=1.+1.3*lip*(1.-vLife); }
  else if(k==12){ // claw marks: three torn lines side by side
    float s=0., in_=0.;
    for(int i=-1;i<=1;i++){ float f=float(i), y=vP.y-f*.36-.16*(1.-vP.x*vP.x)+.05*f*vP.x; float len=.92-.12*abs(f); float rag=.75+.5*vnoise(vec2(vP.x*9.+f*7.,vSeed)); float w=.115*rag*pow(max(0.,1.-abs(vP.x)/len),.6)*(1.-.75*vLife); s=max(s, smoothstep(w,w*.35,abs(y))*step(.003,w)); in_=max(in_, smoothstep(w*.5,0.,abs(y))*step(.003,w)); }
    float open=smoothstep(-1.,-.6,vP.x+mix(-1.7,1.6,smoothstep(0.,.2,vLife)));
    a=s*open*smoothstep(1.,.45,vLife); c=mix(c,vec3(1.),in_*.75*smoothstep(.6,.0,vLife)+.1); hot=1.+1.5*in_*smoothstep(.7,.0,vLife); }
  else if(k==4){ // smoke and dust: lit from above, with a rolling edge
    vec2 w=vP*1.7+vSeed; float n=fbm(w+vec2(0.,vLife*.9)), n2=fbm(w+vec2(.0,.22)+vec2(0.,vLife*.9)); float body=smoothstep(1.,.2,d+(n-.5)*1.05);
    a=body*(.45+n)*1.15; c*=clamp(.86+(n-n2)*3.4-vP.y*.34,.35,1.5); c=mix(c,c*uAir*1.5,.5); }
  else if(k==5){ a=step(abs(vP.x)+abs(vP.y)*1.7,.8); c*=.6+.9*step(0.,vP.y*.6-vP.x*.4); }                                 // shard
  else if(k==6){ float w=.42*(1.-vP.x*vP.x)*(1.-.35*vP.x), y=abs(vP.y-.18*vP.x*vP.x); a=smoothstep(w,w*.7,y); c*=(.62+.5*smoothstep(.0,.05,y))*(.8+.35*sin(vP.x*46.+y*30.)*smoothstep(.05,.2,y)); } // feather / leaf
  else if(k==7){ // a blow: a torn star of light with an empty heart, opening from the middle
    float an=atan(vP.y,vP.x)/6.2832+.5, n=13., id=floor(an*n), f=abs(fract(an*n)-.5)*2., h=hash(vec2(id,floor(vSeed*9.)));
    float reach=(.42+.56*h)*(1.-pow(f,.75)*.72), open=smoothstep(.0,.35,vLife), hole=mix(-.1,.62,smoothstep(.22,1.,vLife))*(.7+.5*h);
    a=smoothstep(reach,reach-.12,d/mix(.45,1.,open))*smoothstep(hole,hole+.16,d); float core=pow(clamp(1.-d*2.,0.,1.),1.3)*(1.-smoothstep(.1,.5,vLife));
    a=max(a*.9,core); c=mix(c,vec3(1.),clamp(.75-d*.9,0.,1.)*(1.-vLife)); hot=1.+.7*(1.-vLife)*clamp(1.-d,0.,1.); }
  else if(k==8){ float an=atan(vP.y,vP.x); float sag=.1*pow(abs(cos(an*5.)),1.5); float sp=smoothstep(.030,.004,abs(sin(an*5.+vSeed*.0))*d*.55); float q=fract((d+sag)*5.2)-.5; float rn=smoothstep(.10,.03,abs(q))*step(.12,d); a=max(sp,rn*.8)*smoothstep(1.,.88,d+sag)*(.55+.45*vnoise(vP*9.+vSeed)); } // web
  else if(k==9){ a=pow(clamp(1.-abs(vP.y),0.,1.),3.); float core=pow(clamp(1.-abs(vP.y)*2.4,0.,1.),2.); c=mix(c,vec3(1.),core); hot=1.+core*3.; a*=smoothstep(-1.,-.2,vP.x); }  // beam tail
  else if(k==10){ float s=length(vP*vec2(1.,.8)+vec2(0.,.2*max(0.,-vP.y))); a=smoothstep(.7,.55,s); c*=.7+.5*smoothstep(.7,.0,length(vP-vec2(.1,.15))); c+=smoothstep(.3,.0,length(vP-vec2(-.2,-.24)))*.7; }          // drop
  else if(k==11){ // ward: a shell of six-sided plates, clear in the middle, with light running over it
    float z=sqrt(max(0.,1.-d*d)); vec2 q=vP/(.55+z)*4.2; vec2 s=vec2(1.,1.732), ha=mod(q,s)-s*.5, hb=mod(q-s*.5,s)-s*.5; vec2 g=dot(ha,ha)<dot(hb,hb)?ha:hb; vec2 id=q-g; g=abs(g); float hx=max(dot(g,s*.5),g.x);
    float seam=smoothstep(.40,.49,hx), rim=pow(clamp(1.-z,0.,1.),2.2)*smoothstep(1.,.965,d), wave=smoothstep(.34,.0,abs(vP.y+1.35-vLife*3.6)), plate=hash(floor(id*7.)+floor(vSeed));
    float lit=smoothstep(.15,.0,abs(plate-fract(vLife*1.6)));
    a=step(d,1.)*(rim*1.15+seam*(.10+.5*rim+.8*wave)+(.06*wave+.12*lit)*(.3+rim)); c=mix(c,vec3(1.),seam*wave*.5); hot=1.1+rim+wave*seam; }
  else if(k==14){ // a row of teeth hanging from a curved gum line
    float x=vP.x, gum=-.55+.42*x*x, cell=fract(x*3.5+.5)-.5, big=1.-.45*abs(x);
    float t=clamp((vP.y-gum)/(.95*big),0.,1.), wide=(1.-t*t*.35-t*.62)*.5, e=abs(cell+.10*t*sign(x))*1.24; // curved, broad at the root and sharp at the tip
    float tooth=smoothstep(wide,wide-.09,e)*step(gum,vP.y)*step(vP.y,gum+.95*big), side=smoothstep(wide*.2,wide,e);
    a=tooth*smoothstep(1.,.86,abs(x))*smoothstep(1.,.5,vLife); c=mix(mix(vec3(1.,.96,.88),c,.25),c*.55,side*.8+(1.-t)*.25); hot=1.15; }
  else if(k==15){ // flame: a tongue that climbs and tears
    vec2 p=vec2(vP.x,vP.y*.5+.5); float n=fbm(vec2(p.x*2.2+vSeed,p.y*2.4+vLife*3.4+vSeed)); float up=1.-p.y; // up: 0 at the root
    float b=smoothstep(.62*(1.-up*.7),.0,abs(p.x+(n-.5)*.9*up)); float f=b*smoothstep(1.05,.0,up+(.5-n)*1.2+vLife*.7)*smoothstep(0.,.12,up); f=clamp(f*1.9,0.,1.);
    a=smoothstep(.03,.5,f); c=mix(c*vec3(.75,.35,.3), mix(c,vec3(1.,.74,.3),.45), smoothstep(.45,1.,f)); hot=.6+.55*f; }
  else if(k==16){ // cracked ground
    float an=atan(vP.y,vP.x), arms=5.+floor(fract(vSeed)*3.), t=an/6.2832*arms+vSeed, id=floor(t), h=hash(vec2(mod(id,arms),floor(vSeed*7.)));
    float len=.5+.5*h, wob=(vnoise(vec2(d*7.+h*30.,vSeed))-.5)*.55, w=(.05+.045*h)*(1.-d/len); float line=smoothstep(w,w*.2,abs(fract(t)-.5+wob*d)*d*1.3)*step(d,len);
    a=max(line, smoothstep(.34,.0,d)*.55)*(1.-smoothstep(.6,1.,vLife)); c*=.8; }
  else if(k==17){ float y=abs(vP.y); a=pow(clamp(1.-y,0.,1.),9.)*pow(clamp(1.-abs(vP.x),0.,1.),2.2); hot=1.+a*2.5; c=mix(c,vec3(1.),a*.5); } // flare off a hard blow
  else if(k==18){ a=smoothstep(1.,.2,d+(fbm(vP*3.+vSeed)-.5)*.7)*(1.-smoothstep(.5,1.,vLife)); }                // stain on the ground
  else { a=smoothstep(.2,.0,abs(d-.8))*step(0.,sin(atan(vP.y,vP.x)*14.)); hot=1.4; }
  a*=vC.a; o=vec4(c*a*(uAdd>.5?hot:1.), uAdd>.5 ? 0. : clamp(a,0.,1.));
}`;

export const FULL_VS = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vUv;
void main(){ vUv=aPos; gl_Position=vec4(aPos*2.-1.,0.,1.); }`;

/** Light spilling out of the bright parts: halved again and again, then gathered back up. */
export const BRIGHT_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uKnee;
void main(){ vec3 c=vec3(0.); float w=0.;
  for(int i=0;i<5;i++){ vec2 d=i==4?vec2(0.):(vec2(i&1,i>>1)*2.-1.); vec3 s=min(texture(uTex, vUv+d*uPx).rgb,vec3(14.)); float k=1./(1.+max(s.r,max(s.g,s.b))); c+=s*k; w+=k; } // one stray dot must not flicker
  c/=w; float l=max(c.r,max(c.g,c.b)), t=clamp((l-uKnee)/max(l,.001),0.,1.); o=vec4(c*t,1.); }`;
export const DOWN_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=texture(uTex,vUv).rgb*.25; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(uTex,vUv+d*uPx).rgb*.125; c+=texture(uTex,vUv+(i<2?vec2(d.x*2.,0.):vec2(0.,d.x*2.))*uPx).rgb*.0625; } o=vec4(c,1.); }`;
export const UP_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform float uGain;
void main(){ vec3 c=texture(uTex,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(uTex,vUv+d*uPx).rgb; c+=texture(uTex,vUv+(i<2?vec2(d.x,0.):vec2(0.,d.x))*uPx).rgb*2.; } o=vec4(c/16.*uGain,1.); }`;

/** The sun's rays: bright sky smeared away from the sun, cut by whoever stands in front of it. */
export const RAYS_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uAt; uniform float uReach, uFirst;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
void main(){ vec2 d=(uAt-vUv)*uReach/14.; float j=uFirst>.5?hash(gl_FragCoord.xy):.5, w=1., W=0.; vec3 c=vec3(0.);
  for(int i=0;i<14;i++){ vec4 s=texture(uTex, vUv+d*(float(i)+j)); c+=(uFirst>.5?min(s.rgb,vec3(2.))*s.a:s.rgb)*w; W+=w; w*=.93; } o=vec4(c/W,1.); }`;

export const POST_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uBloom, uRays; uniform float uPunch, uDesat, uVignette, uTime, uRayP; uniform vec4 uFlash; uniform vec3 uLift, uGain, uSun; uniform vec2 uFocus, uPx, uStage;
uniform vec4 uWaves[3]; // a pressure wave: x, y, how far out it is, how hard it pushes
${NOISE}
void main(){
  vec2 uv=vUv; float asp=uStage.x/uStage.y;
  for(int i=0;i<3;i++) if(uWaves[i].w>.0005){ vec2 d=(uv-uWaves[i].xy)*vec2(asp,1.); float r=length(d), k=(r-uWaves[i].z)/.055; uv -= d/max(r,.001)*exp(-k*k)*uWaves[i].w*vec2(1./asp,1.); }
  vec2 d=uv-uFocus; vec3 c;
  if(uPunch>.001){ c=vec3(0.); for(int i=0;i<8;i++){ float k=float(i)/8.*uPunch*.055; c+=vec3(texture(uTex,uv-d*(k+uPunch*.006)).r, texture(uTex,uv-d*k).g, texture(uTex,uv-d*(k-uPunch*.006)).b); } c/=8.; }
  else { c=texture(uTex,uv).rgb; vec3 s=(texture(uTex,uv+vec2(uPx.x,0.)).rgb+texture(uTex,uv-vec2(uPx.x,0.)).rgb+texture(uTex,uv+vec2(0.,uPx.y)).rgb+texture(uTex,uv-vec2(0.,uPx.y)).rgb)*.25;
    vec3 x=c-s; c=max(c+clamp(x,-.12,.12)*.28,0.); }
  c+=texture(uBloom,uv).rgb*.42;
  c+=texture(uRays,uv).rgb*uSun*uRayP;
  c=c*uGain+uLift*(1.-min(c,1.));
  // roll the brightest light off gently, towards white rather than into flat colour
  float pk=max(c.r,max(c.g,c.b)); if(pk>.72){ float t=.72+.28*(1.-exp(-(pk-.72)/.42)); vec3 h=c*t/pk; c=mix(h, vec3(t), clamp((pk-1.1)*.22,0.,.75)); }
  c=mix(c, c*c*(3.-2.*c), .3);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l),uDesat);
  vec2 v=vUv*2.-1.; c*=1.-uVignette*smoothstep(.4,1.7,dot(v,v)*.85);
  c=mix(c,uFlash.rgb,uFlash.a);
  c+=(hash(vUv*917.+fract(uTime))-.5)*.016;
  o=vec4(c,1.);
}`;
