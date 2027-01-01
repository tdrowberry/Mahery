# Instruments and weather made from sums and noise; LENGTH seconds of silence to put them in
import os, sys, wave, numpy as np
R=48000; N=int(float(os.environ['LENGTH'])*R); T=np.arange(N)/R; rng=np.random.default_rng(7); out=np.zeros((N,2))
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
def save(out, name):
    out=np.tanh(out*1.15); out*=.89/np.abs(out).max()
    with wave.open(name,'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes((out*32767).astype('<i2').tobytes())
