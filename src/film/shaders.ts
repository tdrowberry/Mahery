// GLSL for the drawn film. Premultiplied alpha throughout, as on the battle stage.

const HASH = `float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }`;

/** The film itself, scaled up without going soft, and leaning into the mood of the scene. */
export const FOOTAGE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uSize; uniform vec4 uMap; uniform vec3 uTone; uniform float uSat, uFlip, uCrisp, uLow, uBlur, uInk;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
vec3 soft(vec2 uv){ vec3 c=vec3(0.); float n=0.; for(int i=0;i<21;i++){ float a=float(i)*2.4, r=sqrt(float(i)/21.); c+=texture(uTex,uv+vec2(cos(a),sin(a)*uSize.x/uSize.y)*r*uBlur*.016,uBlur*2.4).rgb; n+=1.; } return c/n; }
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
  c=clamp(c+(c-(n+s+w+x)*.25)*uCrisp, lo-.03, hi+.03); if(uBlur>.01) c=soft(uv);
  float l=dot(c,vec3(.3,.59,.11));
  if(uInk>.01){ // the pen and the quieter colours of the painted figures who stand in it
    vec2 q=uv*uSize; float g=vn(vec2(q.x*.30+q.y*.10,q.y*.055-q.x*.012))*.6+vn(vec2(q.x*.62-q.y*.16,q.y*.10+q.x*.03))*.4-.5, mid=smoothstep(.03,.2,l)*(1.-smoothstep(.55,.95,l));
    c*=1.+g*.34*mid*uInk; c=mix(vec3(l),c,1.-.2*uInk); }
  c=mix(vec3(l),c,uSat)*uTone;
  c=pow(max(c,0.),vec3(1.12)); float p=max(c.r,max(c.g,c.b)); c*=1.+.42*smoothstep(.72,1.,p);
  if(uLow<.999) c*=1.-smoothstep(uLow*.68,uLow,vUv.y);
  o=vec4(c,1.);
}`;

/** A figure filmed on its own, put into a country: lit by it, with its light along the edges and its air in front. */
export const FIGURE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uSize; uniform vec4 uMap; uniform vec3 uLight, uRim, uHaze; uniform float uSat, uFlip, uPacked, uSide, uLow;
vec2 cl(vec2 uv){ return clamp(uv,1./uSize,1.-1./uSize); }
float al(vec2 uv){ uv=cl(uv); return uPacked>.5 ? smoothstep(.06,.94,texture(uTex,vec2(uv.x,.5+uv.y*.5)).r) : texture(uTex,uv).a; }
vec3 co(vec2 uv){ uv=cl(uv); if(uPacked>.5) return texture(uTex,vec2(uv.x,uv.y*.5)).rgb; vec4 t=texture(uTex,uv); return t.rgb/max(t.a,.004); }
void main(){
  vec2 uv=(vUv-uMap.xy)/uMap.zw; if(uFlip<0.) uv.x=1.-uv.x; float a=al(uv); if(a<.004) discard;
  vec2 e=.9/uSize, r=vec2(uSide*uFlip*6., -8.+abs(uSide)*3.)/uSize;
  vec3 c=co(uv), m=(co(uv-vec2(e.x,0.))+co(uv+vec2(e.x,0.))+co(uv-vec2(0.,e.y))+co(uv+vec2(0.,e.y)))*.25;
  c=clamp(c+(c-m)*.6,0.,1.);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat)*uLight;
  c*=mix(1.05,.74,smoothstep(.45,1.05,uv.y)); if(abs(uSide)>.1) c*=mix(1.12,.72,smoothstep(.25,.75,uSide*uFlip>0.?1.-uv.x:uv.x));
  float edge=a-min(al(uv+r),min(al(uv+r*.5+vec2(4.,0.)/uSize),al(uv+r*.5-vec2(4.,0.)/uSize)));
  c+=uRim*smoothstep(.1,.9,edge)*(1.-.6*smoothstep(.5,1.,uv.y));
  c=mix(c,uHaze,.07);
  c=pow(max(c,0.),vec3(1.12));
  if(uLow<.999) c*=1.-smoothstep(uLow*.68,uLow,vUv.y);
  o=vec4(c*a,a);
}`;

/** Somebody cut out and stood in front of the film: lit like it, breathing, with the wind in his clothes. */
export const HIM_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uSize; uniform vec3 uTone, uRim; uniform float uSat, uTime, uCrown;
void main(){
  float d=clamp((vUv.y-uCrown)/(1.-uCrown),0.,1.); vec2 uv=vUv;
  uv.x+=(sin(uTime*1.15+d*4.2)*.0055+sin(uTime*2.3+d*9.)*.0018)*smoothstep(.3,1.,d)+sin(uTime*.62)*.0016*(1.-d);
  uv.y+=sin(uTime*1.45)*.0022*(1.-d);
  if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.) discard;
  vec4 t=texture(uTex,uv); if(t.a<.004) discard;
  vec3 c=t.rgb/t.a; float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,uSat)*uTone*mix(1.,.8,smoothstep(.45,1.,d));
  float edge=t.a-min(texture(uTex,uv+vec2(0.,-7.)/uSize).a, min(texture(uTex,uv+vec2(-5.,-3.)/uSize).a, texture(uTex,uv+vec2(5.,-3.)/uSize).a));
  c+=uRim*smoothstep(.15,.9,edge);
  c=pow(max(c,0.),vec3(1.12));
  o=vec4(c*t.a,t.a);
}`;

/** The last pass: light, memory, fades, and the join between two shots. */
export const FILM_POST_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uBloom, uPrev;
uniform float uMemory, uDesat, uVignette, uTime, uPrevMix, uPunch, uGrain, uStreak; uniform vec4 uFlash, uFade; uniform vec2 uStage;
${HASH}
void main(){
  vec2 d=vUv-.5; vec3 c;
  float ca=(uPunch*.012+uMemory*.0022)*dot(d,d)*4.;
  c=vec3(texture(uTex,vUv-d*ca).r, texture(uTex,vUv).g, texture(uTex,vUv+d*ca).b);
  vec3 b=texture(uBloom,vUv).rgb;
  if(uMemory>0.){ // remembered, not seen: soft at the edges, burnt with light, drained of colour
    float r=smoothstep(.12,.62,length(d*vec2(1.,.9))); vec3 s=vec3(0.); for(int i=0;i<8;i++){ float t=float(i)*.785; s+=texture(uTex,vUv+vec2(cos(t),sin(t))*.006*(.4+r*2.2)).rgb; } c=mix(c,s/8.,uMemory*(.25+.75*r)); b*=1.+uMemory*1.4;
  }
  vec3 st=vec3(0.); for(int i=-7;i<=7;i++){ float n=float(i), X=vUv.x+n*.026; st+=max(texture(uBloom,vec2(X,vUv.y)).rgb-.32,0.)*exp(-n*n*.045)*(1.-abs(n)/8.)*smoothstep(0.,.05,X)*smoothstep(1.,.95,X); }
  // somebody dark in front of snow or sun stays solid: the glow goes round them, not through them
  float lit=smoothstep(.3,.8,dot(c,vec3(.33))); b*=mix(min(1.,.2/max(dot(b,vec3(.33)),.01)),1.,lit); st*=mix(min(1.,.1/max(dot(st,vec3(.33)),.01)),1.,lit);
  c+=b*.4+mix(st,vec3(dot(st,vec3(.4)))*vec3(.55,.8,1.35),.45)*uStreak;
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
