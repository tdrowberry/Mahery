// GLSL for the drawn film. Premultiplied alpha throughout, as on the battle stage.

const HASH = `float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }`;

/** The film itself, scaled up without going soft, and leaning into the mood of the scene. */
export const FOOTAGE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uSize; uniform vec4 uMap; uniform vec3 uTone; uniform float uSat, uFlip, uCrisp, uLow, uBlur, uInk, uPen, uTime; uniform vec4 uMist; uniform float uShaft;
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
    vec2 q=uv*uSize; float g=0., mid=smoothstep(.03,.2,l)*(1.-smoothstep(.55,.95,l));
    if(uBlur<.01&&uPen>.5){ // short strokes that follow no one direction, so that they never read as rain
      float turn=smoothstep(.42,.58,vn(q*.017)), a=vn(vec2(q.x*.42+q.y*.20,q.y*.16-q.x*.07)), b=vn(vec2(q.x*.15+q.y*.10,q.y*.44-q.x*.16)); g=mix(a,b,turn)-.5; }
    c*=1.+g*.19*mid*uInk; c=mix(vec3(l),c,1.-.2*uInk); }
  c=mix(vec3(l),c,uSat)*uTone;
  c=pow(max(c,0.),vec3(1.12)); float p=max(c.r,max(c.g,c.b)); c*=1.+.42*smoothstep(.72,1.,p);
  if(uMist.a>.01){ // it lies low, and it drifts
    float m=vn(vec2(uv.x*3.4-uTime*.05,uv.y*7.+uTime*.012))*.62+vn(vec2(uv.x*8.+uTime*.07,uv.y*17.))*.38; c=mix(c,uMist.rgb,uMist.a*smoothstep(.28,.8,m)*smoothstep(.3,.78,uv.y)); }
  if(uShaft>.01){ // light falling through leaves
    vec2 q=uv-vec2(.5,-.22); float a=atan(q.x,q.y), r=vn(vec2(a*13.+uTime*.05,uTime*.09))*vn(vec2(a*31.-uTime*.04,3.+uTime*.06)); c+=vec3(1.,.92,.7)*smoothstep(.2,.62,r)*uShaft*(1.-smoothstep(.35,1.15,uv.y)); }
  if(uLow<.999) c*=1.-smoothstep(uLow*.68,uLow,vUv.y);
  o=vec4(c,1.);
}`;

/** The last pass: light, memory, fades, and the join between two shots. */
export const FILM_POST_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uBloom, uPrev;
uniform float uRoll; uniform vec4 uMist; uniform float uMemory, uDesat, uVignette, uTime, uPrevMix, uPunch, uGrain, uStreak; uniform vec4 uFlash, uFade; uniform vec2 uStage;
${HASH}
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
void main(){
  // a camera that is not level: turned about the middle, and let in just far enough to hide the corners
  float asp=uStage.x/uStage.y, sn=sin(uRoll), cs=cos(uRoll); vec2 P=(vUv-.5)*vec2(asp,1.)/(cs+abs(sn)*max(asp,1./asp)); P=vec2(cs*P.x-sn*P.y,sn*P.x+cs*P.y)/vec2(asp,1.)+.5;
  vec2 d=P-.5; vec3 c;
  float ca=(uPunch*.012+uMemory*.0022)*dot(d,d)*4.;
  c=vec3(texture(uTex,P-d*ca).r, texture(uTex,P).g, texture(uTex,P+d*ca).b);
  vec3 b=texture(uBloom,P).rgb;
  if(uMemory>0.){ // remembered, not seen: soft at the edges, burnt with light, drained of colour
    float r=smoothstep(.12,.62,length(d*vec2(1.,.9))); vec3 s=vec3(0.); for(int i=0;i<8;i++){ float t=float(i)*.785; s+=texture(uTex,P+vec2(cos(t),sin(t))*.006*(.4+r*2.2)).rgb; } c=mix(c,s/8.,uMemory*(.25+.75*r)); b*=1.+uMemory*1.4;
  }
  vec3 st=vec3(0.); for(int i=-7;i<=7;i++){ float n=float(i), X=P.x+n*.026; st+=max(texture(uBloom,vec2(X,P.y)).rgb-.32,0.)*exp(-n*n*.045)*(1.-abs(n)/8.)*smoothstep(0.,.05,X)*smoothstep(1.,.95,X); }
  // somebody dark in front of snow or sun stays solid: the glow goes round them, not through them
  float lit=smoothstep(.3,.8,dot(c,vec3(.33))); b*=mix(min(1.,.2/max(dot(b,vec3(.33)),.01)),1.,lit); st*=mix(min(1.,.1/max(dot(st,vec3(.33)),.01)),1.,lit);
  c+=b*.4+mix(st,vec3(dot(st,vec3(.4)))*vec3(.55,.8,1.35),.45)*uStreak;
  float pk=max(c.r,max(c.g,c.b)); if(pk>.7){ float t=.7+.3*(1.-exp(-(pk-.7)/.5)); c=mix(c*t/pk, vec3(t), clamp((pk-1.1)*.25,0.,.8)); }
  if(uMist.a>.01){ float m=vn(vec2(P.x*2.6-uTime*.09,P.y*5.+uTime*.02)); c=mix(c,uMist.rgb,uMist.a*.5*smoothstep(.35,.85,m)*smoothstep(.55,1.05,P.y)); } // the same air, in front of them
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
