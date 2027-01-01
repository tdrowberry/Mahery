# The opening's sound, made from sums and noise: python3 tools/codefilm/sound.py out.wav
import sys, wave, numpy as np
R=48000; N=int(52.4*R); T=np.arange(N)/R; rng=np.random.default_rng(7); out=np.zeros((N,2))
def put(x,at,g=1,pan=0):
    i=int(at*R); n=min(len(x),N-i)
    if n>0: out[i:i+n,0]+=x[:n]*g*min(1,1-pan); out[i:i+n,1]+=x[:n]*g*min(1,1+pan)
def band(n,lo,hi,tilt=0):
    f=np.fft.rfftfreq(n,1/R); s=rng.normal(size=len(f))+1j*rng.normal(size=len(f)); w=(1/(1+(lo/np.maximum(f,1))**4))*(1/(1+(f/hi)**4))*np.maximum(f,20.)**tilt; x=np.fft.irfft(s*w,n); return x/np.abs(x).max()
def env(ks): return np.interp(T,[k[0] for k in ks],[k[1] for k in ks])
def room(x,sec=2.4,mix=.35,hi=4000):
    n=int(sec*R); h=band(n,150,hi)*np.exp(-np.arange(n)/R*5/sec); h/=np.sqrt((h**2).sum()); m=1<<int(np.ceil(np.log2(len(x)+n))); y=np.fft.irfft(np.fft.rfft(x,m)*np.fft.rfft(h,m),m)[:len(x)+n]; z=np.zeros(len(x)+n); z[:len(x)]=x; return z*(1-mix)+y*mix*.7
def drum(f=62,l=1.1,snap=.25):
    t=np.arange(int(l*R))/R; p=2*np.pi*np.cumsum(f*(1+1.3*np.exp(-t*26)))/R; x=np.sin(p)*np.exp(-t*5/l)+band(len(t),200,2600)*np.exp(-t*42)*snap; return np.tanh(x*1.7)
def thunder(l=4,near=1):
    t=np.arange(int(l*R))/R; x=band(len(t),28,190,-.4)*np.exp(-t*1.1)*(1+.7*np.interp(t,np.arange(0,l+.2,.11),rng.random(len(np.arange(0,l+.2,.11))))); c=band(len(t),400,7000)*np.exp(-t*13)*near; c[:int(.02*R)]*=np.linspace(0,1,int(.02*R)); return np.tanh((x*1.5+c*.9)*1.3)
def boom(): t=np.arange(int(4*R))/R; return np.tanh(2*np.sin(2*np.pi*np.cumsum(34+46*np.exp(-t*7))/R)*np.exp(-t*1.2))+.3*band(len(t),60,900)*np.exp(-t*6)
def string(f,l,a=.8,r=1.2,bright=7,vib=.004):
    t=np.arange(int(l*R))/R; x=0
    for d in (-.0035,0,.0031):
        p=2*np.pi*np.cumsum(f*(1+d)*(1+vib*np.sin(2*np.pi*(4.8+d*90)*t)*np.clip(t-.4,0,1)))/R
        for h in range(1,bright+1): x=x+np.sin(h*p+h*d*900)/h**1.35
    return x/4*np.clip(t/a,0,1)**1.3*np.clip((l-t)/r,0,1)
def flute(f,l,bend=0):
    t=np.arange(int(l*R))/R; p=2*np.pi*np.cumsum(f*(1+bend*np.exp(-t*9))*(1+.007*np.sin(2*np.pi*5.1*t)*np.clip((t-.35)*1.6,0,1)))/R; e=np.clip(t/.09,0,1)*np.clip((l-t)/.25,0,1); b=band(len(t),f*.9,f*5)*.11; return (np.sin(p)+.28*np.sin(2*p)+.09*np.sin(3*p)+b)*e*(.85+.15*np.sin(2*np.pi*5.1*t))
def bell(f,l=3): t=np.arange(int(l*R))/R; return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*d) for m,a,d in ((1,1,1.6),(2.76,.35,3.4),(5.4,.16,6)))
n=lambda k:440*2**((k-69)/12)
# weather
rain=env([(0,0),(1.4,.05),(4,.55),(7.4,.6),(12.4,.6),(12.5,.07),(13.5,.09),(13.8,.55),(19.4,.5),(23,.5),(24.6,.03),(25.5,0),(28.9,0),(29,.6),(31.4,.5),(31.6,0),(53,0)])
out+=np.stack([band(N,500,9000,-.15),band(N,500,9000,-.15)],1)*rain[:,None]*.34
w=band(N,120,520)*(.55+.45*np.sin(T*.9)*np.sin(T*.37+1)); out+=(w*env([(0,.5),(3,.3),(8,.1),(41,0),(42,.75),(48,.5),(52,0),(53,0)]))[:,None]*.5
for at,g in ((2.12,.45),(5.17,.95),(8.92,.7),(10.47,.6),(12.55,1),(14.72,.4),(29.77,1)): put(room(thunder(near=g)),at,g*.62,rng.uniform(-.3,.3))
# the charge: drums that close in, feet and breath under them
b=7.4; i=0
while b<12.4:
    put(drum(58 if i%4 else 46),b,.62 if i%4 in(0,3) else .36,(-.2,.2)[i%2]); put(drum(120,.3,.6),b+.172,.13,.3); b+=.344; i+=1
for k in range(150): put(band(int(.09*R),60,600)*np.exp(-np.arange(int(.09*R))/R*45),7.4+rng.random()*4.7,.12+.1*rng.random(),rng.uniform(-.8,.8))
for a,l,ns in ((0,7.6,(38,45)),(3.5,4.2,(50,53)),(7.4,2.7,(38,50,53,57)),(10.1,2.3,(39,51,55,58))):
    for m in ns: put(room(string(n(m),l+.6,a=min(1.5,l*.3))),a,.11)
t=np.arange(int(1.1*R))/R; put(band(len(t),300,6000)*(t/1.1)**3,11.4,.42)
# steel, and the world slowed
put(room(sum(np.sin(2*np.pi*f*np.arange(int(2.5*R))/R)*np.exp(-np.arange(int(2.5*R))/R*d)*a for f,d,a in ((1730,2.2,.5),(2610,3,.4),(4120,5,.3),(5830,8,.2))),3,.5),12.55,.32); put(boom(),12.55,.75); put(room(string(n(81),1.5,.3,.3,4)),12.6,.05); put(drum(44,1.4,.7),14.62,.7)
# the throat: one held note and a heart
for m,l in ((38,8.2),(45,8.2),(62,8)): put(room(string(n(m),l,2,1.5)),14.8,.085)
for k in range(8): put(drum(50,.34,.02),15.3+k*.98,.5); put(drum(46,.3,.02),15.3+k*.98+.24,.32)
# the hand: the rain is gone
for at,ns in ((23.6,(50,57,62,66)),(25.5,(43,55,62,67,71)),(27,(50,57,62,66,69,74))):
    for m in ns: put(room(string(n(m),2.5 if at<27 else 2.3,.7,1)),at,.095)
for at,m in ((23.9,86),(24.35,81),(24.9,90),(25.6,83),(26.2,86),(26.75,93),(27.2,90),(27.9,86)): put(room(bell(n(m)),3,.6),at,.05,rng.uniform(-.6,.6))
for at,m,l in ((24.6,69,.9),(25.5,74,1.1),(26.6,71,.5),(27.05,74,1.8)): put(room(flute(n(m),l,-.03),3,.5),at,.15)
for m in (26,38,39): put(room(string(n(m),2.7,.2,.6)),29,.16)
put(boom(),29.75,.6)
# the fire
cr=np.zeros(N); 
for k in range(700):
    i=int((31.5+rng.random()*9.8)*R); q=int(rng.uniform(.002,.016)*R); cr[i:i+q]+=rng.normal(size=q)*np.exp(-np.linspace(0,5,q))*rng.random()**2
fe=env([(31.4,0),(31.55,1),(39,.85),(40.4,.2),(41.2,0)]); out+=((cr*.42+band(N,60,420)*.3)*fe)[:,None]
put(boom(),31.5,.5)
at=32.3; gap=1.05
while at<39.4: put(drum(52,.9,.12),at,.5); put(drum(52,.5,.05),at+.2,.24); at+=gap; gap=max(.42,gap*.9)
for m,l in ((38,7.6),(41,7.6),(44,6.2),(50,4.4)): put(room(string(n(m),l,l*.6,.15)),39.6-l,.12)
t=np.arange(int(2*R))/R; put(band(len(t),200,5000)*(t/2)**4,37.65,.5); put(boom(),39.68,1.1); put(drum(38,1.6,.9),39.68,.9)
# alone
for m in (38,45): put(room(string(n(m),7.4,2,2)),42,.075)
for at,m,l in ((42.6,69,1.5),(44.05,72,.5),(44.5,70,.45),(44.95,69,1.2),(46.1,65,.6),(46.65,62,1.5)): put(room(flute(n(m),l,-.04),3.4,.5),at,.17)
for k in range(13): put(band(int(.16*R),700,5200)*np.hanning(int(.16*R)),41.5+k*.47,.07)
put(room(string(n(37),2.2,1,.6)),45.4,.15); put(boom(),45.4,.25)
# the name
for at,ns,g in ((48.9,(38,50,57,62,65),.1),(50.2,(34,46,58,62,65,70),.1)):
    for m in ns: put(room(string(n(m),3 if at<50 else 2.6,.5,1.6)),at,g)
put(boom(),49.1,.7); put(drum(44,1.5,.4),49.1,.7); put(drum(44,1.5,.4),50.2,.6); put(room(flute(n(74),2,-.03),3,.5),50.25,.15)
out*=env([(0,0),(.4,1),(51,1),(52.3,0),(53,0)])[:,None]; out=np.tanh(out*1.15); out*=.89/np.abs(out).max()
with wave.open(sys.argv[1],'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes((out*32767).astype('<i2').tobytes())
for a in range(0,52,2): print(a,round(float(20*np.log10(np.sqrt((out[a*R:(a+2)*R]**2).mean())+1e-6)),1),end=' | ')
