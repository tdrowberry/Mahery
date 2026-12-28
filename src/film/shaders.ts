// GLSL for the story scenes. Premultiplied alpha throughout, as on the battle stage.

const NOISE = `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;

/** A painted location: relit for any hour, with a sky, mist, light and distance of its own. */
export const SET_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec4 uMap; uniform vec2 uStage;
uniform float uFlip, uBlur, uTime, uHz, uPan, uSat, uGamma, uStars, uMistA, uWind, uShafts, uWater, uGlowSun;
uniform vec3 uTone, uMist, uSun, uMoon, uFireC, uSkyTone; uniform vec2 uSunAt; uniform vec4 uFireP;
${NOISE}
float airy(vec3 c){ return smoothstep(.36,.6,dot(c, vec3(.3,.59,.11))); }
/** the painting there, and how much of it is sky: both go out of focus together */
vec4 pick(vec2 q){
  if (uFlip<0.) q.x = 1.-q.x;
  if (uBlur<.02) { vec3 c=texture(uTex, q).rgb; return vec4(c, airy(c)); }
  vec4 s=vec4(0.); float r=uBlur*.021, lod=clamp(log2(uBlur*46.+1.)-.7+log2(float(textureSize(uTex,0).x)/1600.),0.,7.);
  for(int i=0;i<14;i++){ float t=float(i)*2.3999, d=sqrt((float(i)+.5)/14.); vec3 c=textureLod(uTex, q+vec2(cos(t)*.546,sin(t))*d*r, lod).rgb; s+=vec4(c, airy(textureLod(uTex, q+vec2(cos(t)*.546,sin(t))*d*r, max(lod-2.,0.)).rgb)); }
  return s/14.;
}
void main(){
  vec2 px = vUv*uStage;
  float aspect = uStage.x/uStage.y;
  float near = smoothstep(uHz, 1.05, vUv.y);
  vec2 q = (px-uMap.xy)/uMap.zw;
  q.x += uPan*near*.09;                        // the near ground slides past faster than the hills
  float gust = fbm(vec2(q.x*6.-uTime*.45, q.y*5.));
  q.x += (gust-.5)*uWind*.0065*near; q.y += sin(q.x*46.+uTime*1.7)*uWind*.0008*near;
  vec4 got = pick(q); vec3 raw = got.rgb;
  float l = dot(raw, vec3(.3,.59,.11));
  float sky = smoothstep(uHz+.03, uHz-.05, vUv.y)*got.a;
  vec3 c = mix(vec3(l), raw, uSat);
  c = pow(max(c,0.), vec3(uGamma))*mix(uTone, uSkyTone, sky);
  c *= mix(1., .8+.4*fbm(vec2(vUv.x*2.2*aspect-uTime*.03, vUv.y*3.)), near*.8);  // cloud shadow crossing
  if (uStars>0.) {
    vec2 g = vec2(vUv.x*aspect, vUv.y)*46.; vec2 id=floor(g); float h=hash(id);
    vec2 at = vec2(hash(id+3.1), hash(id+7.7))*.7+.15; float d=length(fract(g)-at);
    float tw = .55+.45*sin(uTime*(1.2+h*3.)+h*40.);
    c += vec3(.8,.88,1.)*sky*uStars*step(.62,h)*smoothstep(.085*(h-.4),.0,d)*tw*(1.-uBlur)*1.5;
    c += vec3(.16,.2,.42)*sky*uStars*smoothstep(.42,.8,fbm(vec2(vUv.x*aspect*1.6+vUv.y*1.3, vUv.y*2.6-vUv.x*.7)))*.5;
  }
  if (uMoon.z>0.) { vec2 d=(vUv-uMoon.xy)*vec2(aspect,1.); float r=length(d);
    float disc=smoothstep(uMoon.z*(1.+uBlur*.5), uMoon.z*(.96-uBlur*.5), r); float mar=.8+.2*fbm(d/uMoon.z*2.4+5.);
    c = mix(c, vec3(.98,.97,.9)*mar, disc*max(sky, uBlur)); c += uSun*(exp(-r*r*26.)*.3+exp(-r*5.)*.2); }
  if (uWater>0.) { float w=near*smoothstep(.5,.72,l)*smoothstep(.32,.12,max(raw.r,max(raw.g,raw.b))-min(raw.r,min(raw.g,raw.b)));
    float s=vnoise(vec2(q.x*190.+uTime*1.1, q.y*420.-uTime*2.6))*vnoise(vec2(q.x*120.-uTime*1.6, q.y*300.)); c += uSun*w*smoothstep(.42,.66,s)*uWater; }
  if (uFireP.w>0.) { vec2 d=(vUv-uFireP.xy)*vec2(aspect,2.4)/uFireP.z; c += (.25+raw)*uFireC*exp(-dot(d,d)*2.2)*uFireP.w*(1.-sky)*1.1*(1.-uBlur*1.25); }
  // mist lies along the far ground and drifts
  float m = fbm(vec2(vUv.x*3.*aspect*.6-uTime*.03, vUv.y*7.)), band = exp(-pow((vUv.y-uHz-.02)*7.,2.));
  c = mix(c, uMist, clamp((band*m*1.5 + near*fbm(vec2(vUv.x*2.*aspect+uTime*.045, vUv.y*4.))*.34)*uMistA, 0., .92));
  vec2 d = vUv-uSunAt; d.x*=aspect; float ang=atan(d.x, d.y+.12);
  c += uSun*fbm(vec2(ang*9., uTime*.05))*fbm(vec2(ang*23.+4., -uTime*.035))*uShafts*smoothstep(1.1,.0,length(d))*smoothstep(.02,.4,length(d))*1.25;
  c += uSun*exp(-dot(d,d)*5.)*uGlowSun;
  o = vec4(min(c,vec3(3.)), 1.);
}`;

/** A still drawing brought to life: it breathes, sways, blinks, speaks, and takes the light. */
export const RIG_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uSize;
uniform float uFlip, uTime, uSeed, uAlpha, uDim, uBlur, uBreath, uLean, uWind, uBlink, uTalk, uDissolve, uGlow, uKeyP, uStiff, uAge;
uniform vec3 uNod, uLid, uAmb, uKey, uRim, uBack, uGlowC; uniform vec2 uHead, uKeyDir, uRimDir;
uniform vec4 uEyes, uMouth, uTint, uFlash, uFog, uMark;
${NOISE}
float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
/** Years: grey in the hair and brows, lines where a face folds. Measured from the eyes, so it fits every face. */
vec3 grow(vec3 c, float l, vec2 p, float asp){
  vec2 m=(uEyes.xy+uEyes.zw)*.5; float E=abs(uEyes.z-uEyes.x)*asp; vec2 f=(p-m)*vec2(asp,1.)/E; float x=abs(f.x);
  float face=length((f-vec2(0.,.42))/vec2(1.06,1.5)), sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  float strand=vnoise(vec2(f.x*17.+f.y*1.5,f.y*1.1))*.6+vnoise(vec2(f.x*41.-f.y*3.,f.y*2.))*.4;
  float brow=smoothstep(.16,.05,abs(f.y+.27-.05*x))*smoothstep(.95,.8,x)*smoothstep(.1,.22,x);
  float hair=max(smoothstep(.92,1.06,face)*smoothstep(3.6,2.4,f.y)*smoothstep(2.3,1.6,x), brow)*smoothstep(.34,.12,l)*smoothstep(.26,.1,sat);
  c=mix(c, vec3(.74,.72,.69)*(.18+1.15*strand), hair*smoothstep(1.05-uAge,1.25-uAge,strand+.25)*.92);
  float w=0.;
  for(int i=0;i<3;i++){ float n=float(i), y=-.62-.2*n+.035*sin(f.x*5.+n*2.)+x*x*.09; w=max(w, smoothstep(.034,.006,abs(f.y-y))*smoothstep(.78-.1*n,.3,x)*(.75-.13*n)); }
  vec2 q=vec2(x,f.y);
  w=max(w, smoothstep(.03,.0,seg(q,vec2(.12,-.42),vec2(.085,-.1)))*.8);
  for(int i=0;i<3;i++){ float n=float(i)-1.; w=max(w, smoothstep(.024,.0,seg(q,vec2(.8,.03+n*.05),vec2(1.02,.02+n*.17)))*.7); }
  w=max(w, smoothstep(.03,.0,abs(length((q-vec2(.5,-.03))*vec2(1.,1.25))-.33))*smoothstep(.05,.2,f.y)*.6);
  w=max(w, smoothstep(.05,.0,seg(q,vec2(.3,.58),vec2(.52,1.12)))*.8);
  w=max(w, smoothstep(.07,.0,seg(q,vec2(.86,.62),vec2(.62,1.3)))*.5);
  return c*(1.-w*uAge*.62*smoothstep(1.05,.9,face));
}
float A(vec2 p, float lod){ vec4 t=textureLod(uTex,p,lod); return t.a*.72+dot(t.rgb,vec3(.3,.59,.11))*.62; }
void main(){
  vec2 p = vec2(uFlip<0. ? 1.-vUv.x : vUv.x, vUv.y);
  float asp = uSize.x/uSize.y, h = 1.-p.y;
  p.x -= uLean*pow(max(h,0.),1.6)/asp;
  float chest = smoothstep(.42,.72,h)*smoothstep(1.,.82,h);
  p.x = mix(p.x, uHead.x+(p.x-uHead.x)/(1.+uBreath*.013), chest);
  p.y += uBreath*.0036*smoothstep(.3,.75,h);
  // the head turns on the neck
  float k = smoothstep(uHead.y+.02, uHead.y-.05, p.y);
  vec2 c0 = uHead, q = (p-c0)*vec2(asp,1.); float a = uNod.x*k;
  p = mat2(cos(a),sin(a),-sin(a),cos(a))*q/vec2(asp,1.)+c0 - uNod.yz*k;
  // wind in whatever hangs loose: hair, feathers, the hem of a cloak
  vec2 face = uLid.z>0. ? vec2((uEyes.x+(uLid.z>1.?uEyes.z:uEyes.x))*.5, uEyes.y+uLid.y*3.) : uHead;
  float off = smoothstep(.055,.13, length((p-face)*vec2(asp,1.)));
  float loose = off*(smoothstep(.62,.9,h)*.55 + smoothstep(.55,.2,h)*smoothstep(.06,.2,abs(p.x-uHead.x)*asp))*(1.-uStiff);
  vec2 g = vec2(fbm(vec2(p.x*7.-uTime*1.3+uSeed, p.y*5.+uTime*.4)), fbm(vec2(p.x*6.+uSeed, p.y*6.-uTime*1.1)))-.5;
  p += g*loose*uWind*vec2(.026,.011);
  float dark = 1., lash = 0.;
  if (uTalk>.002 && uMouth.z>0.) {
    float deep=uMouth.w-uMouth.y, m=1.-smoothstep(.6,1.,abs(p.x-uMouth.x)/(uMouth.z*1.7)), dy=p.y-uMouth.y;
    float drop=uTalk*deep*.24*m*(1.-smoothstep(deep,deep*2.1,dy));
    if (dy>0.) { if (dy<drop) { p.y=uMouth.y; dark=mix(1.,.34,smoothstep(0.,deep*.05,min(dy,drop-dy))*(1.-smoothstep(.55,.95,abs(p.x-uMouth.x)/uMouth.z))); } else p.y-=drop; }
  }
  float glow=0.;
  for(int i=0;i<2;i++){ if(float(i)>=uLid.z) break; vec2 e = i==0?uEyes.xy:uEyes.zw, d=(p-e)/uLid.xy; float r=dot(d,d);
    glow += exp(-r*.85)+exp(-r*.1)*.2;
    if (uBlink>.01 && r<1.3) { float lid=mix(-1.2,1.05,uBlink); if (d.y<lid) { lash=max(lash, smoothstep(.42,.05,lid-d.y)); p.y=e.y+uLid.y*(1.3+.2*d.y); glow*=.2; } } }
  vec4 t;
  if (uBlur>.02) { t=vec4(0.); float R=uBlur*.03, lod=clamp(log2(uBlur*R*uSize.y*.5+1.)+1.,0.,6.);
    for(int i=0;i<16;i++){ float n=float(i)*2.3999, s=sqrt((float(i)+.5)/16.); t+=textureLod(uTex, p+vec2(cos(n)/asp,sin(n))*s*R, lod); } t/=16.; }
  else t = texture(uTex, p);
  float al=t.a; vec3 col = al>.002 ? t.rgb/al : vec3(0.);
  col *= dark*(1.-lash*.72);
  float lum = dot(col, vec3(.3,.59,.11));
  if (uAge>0. && uLid.z>1.) { col = grow(col, lum, p, asp); lum = dot(col, vec3(.3,.59,.11)); }
  if (uMark.a>0. && uLid.z>1.) { // put on with two fingers, so it is thick in the middle and breaks up at the ends
    vec2 f=(p-(uEyes.xy+uEyes.zw)*.5)*vec2(asp,1.)/(abs(uEyes.z-uEyes.x)*asp); float x=abs(f.x), g=vnoise(vec2(f.x*5.,f.y*26.))*.6+vnoise(vec2(f.x*13.,f.y*60.))*.4;
    float band=smoothstep(-.3,-.2,f.y+(g-.5)*.12)*smoothstep(.4,.27,f.y+(g-.5)*.16-x*.05)*smoothstep(1.06,.84,x+(g-.5)*.34);
    vec2 a=(p-uEyes.xy)/uLid.xy, b=(p-uEyes.zw)/uLid.xy; band*=smoothstep(.9,1.5,min(dot(a,a),dot(b,b)));
    col=mix(col, uMark.rgb*(.16+1.5*lum), band*uMark.a*(.72+.4*g));
  }
  col = mix(col, uTint.rgb*lum*(1.15+lum*.6), uTint.a);
  // relief guessed from the drawing itself, so that a moving light can model it
  vec2 e = vec2(1./asp,1.)*.011;
  vec2 n = vec2(A(p-vec2(e.x,0.),3.4)-A(p+vec2(e.x,0.),3.4), A(p-vec2(0.,e.y),3.4)-A(p+vec2(0.,e.y),3.4))
         + .8*vec2(A(p-vec2(e.x,0.)*3.,4.6)-A(p+vec2(e.x,0.)*3.,4.6), A(p-vec2(0.,e.y)*3.,4.6)-A(p+vec2(0.,e.y)*3.,4.6));
  vec3 N = normalize(vec3(n*1.7, .62));
  vec3 L = normalize(vec3(uKeyDir.x*uFlip, -uKeyDir.y, .42));
  float key = pow(clamp(dot(N,L)*.72+.28,0.,1.),1.7);
  vec2 rd = vec2(uRimDir.x*uFlip, -uRimDir.y), u = vec2(1./uSize.x,1./uSize.y);
  float edge = clamp(al-textureLod(uTex,p+rd*u*9.,1.).a,0.,1.), edge2 = clamp(al-textureLod(uTex,p-rd*u*7.,1.).a,0.,1.);
  float top = smoothstep(0.,.75,h);
  vec3 lit = col*(uAmb*mix(.7,1.05,top) + uKey*key*uKeyP);
  lit = mix(lit, .78+.3*(1.-exp(-(lit-.78)*2.4)), step(.78,lit));   // bright skin and white feathers keep their drawing
  lit += uRim*edge*(.5+.6*top)*(.35+col) + uBack*edge2*(.3+col)*.7;
  float pk=max(lit.r,max(lit.g,lit.b)); if(pk>.85) lit*=(.85+.4*(1.-exp(-(pk-.85)/.5)))/pk;
  lit = mix(vec3(dot(lit,vec3(.02))), lit, uDim) + uRim*edge*(1.-uDim)*.42;
  lit = mix(lit, uFog.rgb, uFog.a);
  lit = mix(lit, uFlash.rgb, uFlash.a);
  vec4 r = vec4(lit*al, al);
  if (uDissolve>0.) { float w=fbm(vUv*vec2(24.,30.)+uSeed)*.75+(1.-vUv.y)*.35, z=uDissolve*1.25, keep=smoothstep(z-.02,z+.02,w); r*=keep; r.rgb+=uGlowC*smoothstep(z+.12,z,w)*keep*r.a*1.8; }
  if (uDim<0.) r=vec4(0.);   // nothing of them but their eyes
  r.rgb += uGlowC*glow*uGlow*(.45+.55*max(al,.0));
  o = r*uAlpha;
}`;

/** Props and foreground: a drawing in the scene's light, sharp or far out of focus. */
export const PLATE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex; uniform vec2 uSize; uniform float uFlip, uBlur, uTime, uSway, uAlpha, uDim, uSeed, uKeyP; uniform vec4 uTurn; uniform vec3 uAmb, uRim, uKey; uniform vec2 uRimDir; uniform vec4 uFog;
void main(){
  vec2 p=vec2(uFlip<0.?1.-vUv.x:vUv.x, vUv.y);
  if(uTurn.z>0.){ vec2 q=(p-.5)*vec2(uTurn.z,uTurn.w); p=vec2(q.x*uTurn.x+q.y*uTurn.y, -q.x*uTurn.y+q.y*uTurn.x)/vec2(uSize.x/uSize.y,1.)+.5; }
  float hang=uSway<0.?p.y:1.-p.y;
  p.x+=sin(uTime*.9+uSeed+hang*2.4)*abs(uSway)*.02*hang*hang+sin(uTime*2.3+uSeed*2.+p.x*7.)*abs(uSway)*.0035*hang;
  vec4 t; float asp=uSize.x/uSize.y;
  if(uBlur>.02){ t=vec4(0.); float R=uBlur*.05, lod=clamp(log2(R*uSize.y*.32+1.),0.,6.); for(int i=0;i<16;i++){ float n=float(i)*2.3999, s=sqrt((float(i)+.5)/16.); vec2 q=p+vec2(cos(n)/asp,sin(n))*s*R; t+=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?vec4(0.):textureLod(uTex,q,lod); } t/=16.; }
  else t=(p.x<0.||p.x>1.||p.y<0.||p.y>1.)?vec4(0.):texture(uTex,p);
  float a=t.a; vec3 c=a>.002?t.rgb/a:vec3(0.);
  vec2 rd=vec2(uRimDir.x*uFlip,-uRimDir.y)/uSize*8.; float edge=clamp(a-textureLod(uTex,p+rd,1.).a,0.,1.);
  c=c*(uAmb+uKey*uKeyP*.5)*mix(.03,1.,uDim)+uRim*edge*(.25+c)*mix(.3,.8,uDim); c=mix(c,uFog.rgb,uFog.a);
  o=vec4(c*a,a)*uAlpha;
}`;

/** Drawn film, brought up to the size of the screen: a smooth enlargement, with the ink lines pulled
 * tight again, and light left in the bright parts for the bloom to find. */
export const FOOTAGE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uSize; uniform vec4 uMap; uniform vec3 uTone; uniform float uSat, uFlip, uCrisp, uLow;
vec3 big(vec2 uv){ // Catmull-Rom in nine fetches
  vec2 p=uv*uSize, c=floor(p-.5)+.5, f=p-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2;
  vec2 a=(c-1.)/uSize, b=(c+w2/w)/uSize, d=(c+2.)/uSize; vec3 s=vec3(0.);
  s+=texture(uTex,vec2(a.x,a.y)).rgb*w0.x*w0.y+texture(uTex,vec2(b.x,a.y)).rgb*w.x*w0.y+texture(uTex,vec2(d.x,a.y)).rgb*w3.x*w0.y;
  s+=texture(uTex,vec2(a.x,b.y)).rgb*w0.x*w.y+texture(uTex,vec2(b.x,b.y)).rgb*w.x*w.y+texture(uTex,vec2(d.x,b.y)).rgb*w3.x*w.y;
  s+=texture(uTex,vec2(a.x,d.y)).rgb*w0.x*w3.y+texture(uTex,vec2(b.x,d.y)).rgb*w.x*w3.y+texture(uTex,vec2(d.x,d.y)).rgb*w3.x*w3.y;
  return s; }
void main(){
  vec2 uv=(vUv-uMap.xy)/uMap.zw; if(uFlip<0.) uv.x=1.-uv.x; uv=clamp(uv,.5/uSize,1.-.5/uSize);
  vec3 c=big(uv); vec2 e=.8/uSize;
  vec3 n=texture(uTex,uv-vec2(0.,e.y)).rgb, s=texture(uTex,uv+vec2(0.,e.y)).rgb, w=texture(uTex,uv-vec2(e.x,0.)).rgb, x=texture(uTex,uv+vec2(e.x,0.)).rgb;
  vec3 lo=min(c,min(min(n,s),min(w,x))), hi=max(c,max(max(n,s),max(w,x)));
  c=clamp(c+(c-(n+s+w+x)*.25)*uCrisp, lo-.03, hi+.03);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat)*uTone;
  c=pow(max(c,0.),vec3(1.12)); float p=max(c.r,max(c.g,c.b)); c*=1.+.42*smoothstep(.72,1.,p);
  if(uLow<.999) c*=1.-smoothstep(uLow*.68,uLow,vUv.y);
  o=vec4(c,1.);
}`;

/** Standing water. Its look depends only on where it is in the picture, so the piece drawn over a
 * wading body joins up with the rest of the river. */
export const POOL_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform vec2 uStage; uniform float uTime, uTop, uHz, uStrip, uShore; uniform vec3 uSky, uDeep, uSun, uRing;
${NOISE}
void main(){
  vec2 s=vec2(vUv.x, uTop+vUv.y*(1.-uTop)); float asp=uStage.x/uStage.y, v=max((s.y-uHz)/(1.-uHz),.02), z=1./v;
  vec2 w=vec2((s.x-.5)*asp*z*2.2, z*4.5);
  float n=fbm(w*vec2(1.1,2.4)+vec2(uTime*.10,-uTime*.22)), m=fbm(w*vec2(3.4,7.)-vec2(uTime*.16,uTime*.4)), r=n*.62+m*.38;
  float ring=0.;
  if(uRing.z>0.){ vec2 d=(s-uRing.xy)*vec2(asp,3.4); float q=length(d)/uRing.z; ring=(.5+.5*sin(q*13.-uTime*3.2))*exp(-q*1.35)*smoothstep(.2,.6,q); }
  vec3 c=mix(uDeep, uSky, clamp(.62-v*.62+(r-.5)*1.15+ring*.3,0.,1.));
  c+=uSun*smoothstep(.6,.78,m)*(.16+.3*(1.-v))+uSky*ring*.22;
  float a=uStrip>0.?smoothstep(0.,.02,s.y-uTop+(m-.5)*.016)*.97:smoothstep(0.,.07,s.y-uShore+(n-.5)*.07);
  o=vec4(c*a,a);
}`;

export const FLAME_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform float uTime, uSeed, uAlpha;
${NOISE}
void main(){
  vec2 p=vec2(vUv.x*2.-1., 1.-vUv.y); float t=uTime*1.15+uSeed;
  float w=fbm(vec2(p.x*2.6, p.y*1.7-t*1.9))*.62+fbm(vec2(p.x*6.+3., p.y*3.6-t*3.1))*.38;
  p.x+=(w-.5)*.75*p.y; float body=(1.-smoothstep(.05,.62+.1*sin(t*3.),abs(p.x)*(1.+p.y*1.15)));
  float f=body*smoothstep(1.02,.0,p.y+(.5-w)*1.15)*smoothstep(0.,.07,p.y); f=clamp(f*1.7,0.,1.)*mix(.5,1.,smoothstep(.02,.36,p.y));
  vec3 c=mix(vec3(.75,.1,.01), vec3(1.,.46,.08), smoothstep(.05,.42,f)); c=mix(c, vec3(1.,.86,.46), smoothstep(.45,.85,f)); c=mix(c, vec3(1.,.94,.7), smoothstep(.9,1.,f));
  float a=smoothstep(.02,.34,f); o=vec4(c*a, a*.5)*uAlpha;
}`;

/** Rain in three depths, or snow blowing past close to the lens. */
export const WEATHER_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform float uTime, uRain, uSnow; uniform vec2 uStage; uniform vec3 uColor;
${NOISE}
void main(){
  float asp=uStage.x/uStage.y, s=0.;
  if(uRain>0.) for(int i=0;i<3;i++){ float f=float(i), z=1.+f*.75; vec2 p=vec2(vUv.x*asp+vUv.y*.13, vUv.y)*z; p.x*=58.; p.y=p.y*2.2-uTime*(4.6-f*.7)-hash(vec2(floor(p.x),f))*9.;
    float h=hash(vec2(floor(p.x),floor(p.y)+f*31.)), y=fract(p.y); s+=step(.7,h)*smoothstep(.0,.35,y)*smoothstep(.62,.36,y)*smoothstep(.5,.1,abs(fract(p.x)-.5))*(.5-f*.12); }
  if(uSnow>0.) for(int i=0;i<4;i++){ float f=float(i), z=2.6+f*2.4; vec2 p=vec2(vUv.x*asp+uTime*(.5-f*.07), vUv.y-uTime*(.32-f*.035))*z; p.x+=sin(uTime*.8+p.y*1.3+f*2.)*.18; vec2 id=floor(p); float h=hash(id+f*17.); vec2 at=vec2(hash(id+2.3),hash(id+5.9))*.6+.2; s+=step(.5,h)*smoothstep(.17-.02*f,.0,length(fract(p)-at))*(.62-.1*f)*uSnow; }
  s*=max(uRain,step(.001,uSnow)); o=vec4(uColor*s*.62, 0.);
}`;

export const FILM_POST_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uBloom, uPrev;
uniform float uMemory, uDesat, uVignette, uTime, uPrevMix, uPunch, uGrain, uStreak; uniform vec4 uFlash, uFade; uniform vec3 uLift, uGain; uniform vec2 uStage;
${NOISE}
void main(){
  vec2 d=vUv-.5; vec3 c;
  float ca=(uPunch*.012+uMemory*.0022)*dot(d,d)*4.;
  c=vec3(texture(uTex,vUv-d*ca).r, texture(uTex,vUv).g, texture(uTex,vUv+d*ca).b);
  vec3 b=texture(uBloom,vUv).rgb;
  if(uMemory>0.){ // remembered, not seen: soft at the edges, burnt with light, drained of colour
    float r=smoothstep(.12,.62,length(d*vec2(1.,.9))); vec3 s=vec3(0.); for(int i=0;i<8;i++){ float t=float(i)*.785; s+=texture(uTex,vUv+vec2(cos(t),sin(t))*.006*(.4+r*2.2)).rgb; } c=mix(c,s/8.,uMemory*(.25+.75*r)); b*=1.+uMemory*1.4;
  }
  vec3 st=vec3(0.); for(int i=-7;i<=7;i++){ float n=float(i), X=vUv.x+n*.026; st+=max(texture(uBloom,vec2(X,vUv.y)).rgb-.32,0.)*exp(-n*n*.045)*(1.-abs(n)/8.)*smoothstep(0.,.05,X)*smoothstep(1.,.95,X); }
  c+=b*.4+mix(st,vec3(dot(st,vec3(.4)))*vec3(.55,.8,1.35),.45)*uStreak;
  c=c*uGain+uLift*(1.-c);
  float pk=max(c.r,max(c.g,c.b)); if(pk>.7){ float t=.7+.3*(1.-exp(-(pk-.7)/.5)); c=mix(c*t/pk, vec3(t), clamp((pk-1.1)*.25,0.,.8)); }
  c=pow(max(c,0.),vec3(.88));
  c=mix(c,c*c*(3.-2.*c),.34);
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,vec3(l),uDesat);
  if(uMemory>0.){ vec3 old=vec3(l)*vec3(1.1,.95,.76)+vec3(.035,.018,.0); c=mix(c,mix(old,c,.3),uMemory); c*=1.+uMemory*(.035*sin(uTime*21.)+.03*sin(uTime*8.3)); }
  vec2 v=vUv*2.-1.; float vg=dot(v,v)*.85; c*=1.-(uVignette+uMemory*.3)*smoothstep(.4,1.7,vg);
  c+=(hash(floor(vUv*uStage*1.5)+fract(uTime*7.)*91.)-.5)*uGrain*(1.15-l*.6);
  c=mix(c,uFlash.rgb,uFlash.a);
  c=mix(c,uFade.rgb,uFade.a);
  if(uPrevMix>.001) c=mix(c,texture(uPrev,vUv).rgb,uPrevMix);
  o=vec4(c,1.);
}`;
