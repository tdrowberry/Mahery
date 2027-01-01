# The second evening's sound: python3 tools/codefilm/sound_night.py out.wav
import os; os.environ['LENGTH']='24.35'
from notes import *
out+=(band(N,120,620)*env([(0,.5),(1,.4),(1.6,1),(7,1),(8.4,.35),(11,.25),(25,.2)])*(.7+.3*np.sin(T*1.7)))[:,None]*.34
def pad(g): n_=int(.13*R); t=np.arange(n_)/R; return (band(n_,45,170)*np.exp(-t*30)*1.3+band(n_,1500,7000)*np.exp(-t*22)*.28)*g
def huff(l,g,lo=500,hi=2600): n_=int(l*R); return band(n_,lo,hi)*np.sin(np.pi*np.linspace(0,1,n_)**.6)**1.5*g
# birds in the evening trees, quiet while it runs close, and none at all once the wolf is seen
def chirp(f0,f1,l): n_=int(l*R); u=np.linspace(0,1,n_); return np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*u+180*np.sin(u*40))/R)*np.sin(np.pi*u)**1.4
for s,p in ((.1,-.6),(.55,.7),(1.7,-.8),(3.2,.6),(5.5,-.7),(7.4,.8),(8.3,-.5),(9.1,.6),(10.9,-.7),(11.8,.7),(20.6,.6),(22,-.6),(22.9,.7)):
    b0=2600+rng.random()*1700
    for k in range(rng.integers(2,5)): put(chirp(b0,b0*(1.25 if k%2 else .84),.09),s+k*.13,.045,p)
# the run: four paws in a roll, then a breath, again and again; nothing while it is in the air
at=.9; gap=.5
while at<8.9:
    fast=min(1,max(0,(at-.9)/.6))*(1 if at<7.3 else max(.25,1-(at-7.3)*.6)); air=4.1<at<4.72
    if not air:
        for k,d in enumerate((0,.075,.17,.235)): put(pad(.55*fast+.15),at+d/(.4+.6*fast),1,(-.25,.25,-.2,.2)[k])
        put(huff(.2,.17+.1*fast),at+.24,1)
    at+=.425/(.35+.65*fast)
put(huff(.7,.5,200,1400),4.1); put(pad(1.9),4.76); put(drum(44,.8,.5),4.76,.6)
for s,p in ((1.55,-.8),(2.3,.8),(3.05,-.7),(3.6,.7),(5.3,.8),(5.9,-.8),(6.5,.7)): put(huff(.45,.5,250,1800),s,1,p) # trees going by
b=1.5; i=0
while b<7.9:
    if not 4.05<b<4.7: put(drum(56 if i%4 else 43),b,(.5,.2,.3,.2)[i%4],(-.2,.2)[i%2])
    b+=.2128; i+=1
for a,l,ns,g in ((0,3.2,(38,45),.08),(2.8,2,(38,50,53),.09),(4.7,3.4,(36,48,55,58),.09),(7.6,3.6,(38,45,57),.07)):
    for m in ns: put(room(string(n(m),l,.5,1)),a,g)
# the fire comes nearer
cr=np.zeros(N)
for k in range(460): i=int((7+rng.random()*17.2)*R); q=int(rng.uniform(.002,.014)*R); cr[i:i+q]+=(rng.normal(size=q)*np.exp(-np.linspace(0,5,q))*rng.random()**2)[:len(cr[i:i+q])]
out+=((cr*.3+band(N,60,400)*.16)*env([(7,0),(10.2,.8),(15,.8),(15.1,.3),(19.3,.3),(19.4,.8),(23.4,.6),(24.3,0)]))[:,None]
put(huff(.1,.3,1500,6000),9.25); put(huff(.28,.4,300,2400),10.3,1,.4)
# he looks, finds it, and the night holds its breath
put(room(string(n(74),2.3,1.6,.1,5,.002)),10.4,.035); put(room(string(n(75),2.3,1.6,.1,5,.002)),10.4,.035); put(boom(),12.75,.4); put(huff(.35,.35),12.85); put(room(bell(n(81)),3,.6),12.78,.06)
for s in (10.7,11.7,13.1,14.1): put(huff(.5,.16),s)
def heart(at,g=1,f=50): put(drum(f,.34,.02),at,.5*g); put(drum(f-4,.3,.02),at+.22,.32*g)
for s in (12.95,13.6,14.25,14.9): heart(s,.9,56)
for s in (15.5,16.6,17.7,18.8): heart(s,.8,42)
for m in (38,45,52): put(room(string(n(m),4.6,1.6,1)),15,.06)
put(pad(1.1),16.55); put(pad(1.3),17.55); put(huff(.9,.2,200,1200),16.4); put(huff(1,.22,200,1200),17.9)
# two hearts, and then one
for k in range(5): heart(19.5+k*.96,.8,46); d=.3*max(0,1-k/2.5); d and heart(19.5+k*.96+d,.5,58)
for a,l,ns in ((19.2,2.6,(50,57,62,65)),(21.5,2.9,(46,53,58,62,65,70)),(23,1.4,(50,57,62,66,69))):
    for m in ns: put(room(string(n(m),l,.9,1)),a,.06)
for a,m,l in ((20.1,69,1),(21.15,72,.45),(21.6,74,1.5),(22.95,69,.5),(23.4,74,.9)): put(room(flute(n(m),l,-.03),3,.5),a,.14)
put(huff(.8,.2),21.1)
out*=env([(0,0),(.5,1),(23.5,1),(24.3,0)])[:,None]; save(out, sys.argv[1])
