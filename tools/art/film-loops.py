# Joins the end of each looping clip to its start (half a second of cross-fade), so that a line longer
# than the clip does not show a jump, and brings Drevik back to one green in the clips where he was
# drawn brighter. Writes to /tmp/mahery-loops; copy back what you want to keep, and set `ms` in
# src/data/footage.json. Do not run it on a clip twice: each run takes half a second off.
#
#   pip install numpy opencv-python-headless ; python3 tools/art/film-loops.py [clip ...]
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
import cv2;cv2.setNumThreads(1)
import cv2,numpy as np,json,subprocess,sys,shutil,os
from concurrent.futures import ProcessPoolExecutor
R=ROOT+'/public/art/movie/';J=ROOT+'/src/data/footage.json'
os.makedirs('/tmp/mahery-loops',exist_ok=True)
def read(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout
    w,h=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0:s=x',p],capture_output=True,text=True).stdout.strip().split('x'))
    return np.frombuffer(r,np.uint8).reshape(-1,h,w,3)
def small(a):return np.array([cv2.cvtColor(cv2.resize(i,(288,128),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY) for i in a]).astype(np.float32)
def seam(a):
    s=small(a);k=np.abs(s[4:]-s[:-4]).mean((1,2));return np.abs(s[-1]-s[0]).mean(),np.percentile(k,95)
def enc(a,out,crf=17):
    h,w=a.shape[1:3]
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','48','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf',str(crf),'-maxrate','4M','-bufsize','8M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
    p.stdin.write(a.tobytes());p.stdin.close();assert p.wait()==0
def hues(n,a):
    # Drevik is a dull river green everywhere but these four; bring them home
    if n not in('f06','k03','e05','n-sink'):return a
    o=[]
    for f in a:
        h=cv2.cvtColor(f,cv2.COLOR_BGR2HSV).astype(np.float32);H,S,V=h[...,0],h[...,1],h[...,2]
        m=np.clip((H-42)/12,0,1)*np.clip((92-H)/10,0,1)*np.clip((S-60)/50,0,1)
        if n!='n-sink':
            yy,xx=np.mgrid[0:512,0:1152]/np.array([512,1152]).reshape(2,1,1)
            x0,x1,y1={'f06':(.42,.60,.86),'k03':(.40,.62,.95),'e05':(.0,.36,.90)}[n]
            m=m*np.clip((xx-x0)/.02,0,1)*np.clip((x1-xx)/.02,0,1)*np.clip((y1-yy)/.03,0,1)
        k=.5 if n!='n-sink' else .3
        h[...,1]=S*(1-m*k);h[...,2]=V*(1-m*(.24 if n!='n-sink' else .12))
        o.append(cv2.cvtColor(h.clip(0,255).astype(np.uint8),cv2.COLOR_HSV2BGR))
    return np.array(o)
def job(n):
    loop=json.load(open(J))[n].get('loop')
    a=read(R+n+'.mp4');s,p=seam(a);tint=n in('f06','k03','e05','n-sink')
    if not((loop and s>1.1*p) or tint):return n,s,p,None
    N=30;b=a[:len(a)-N].copy()
    if loop:
        for i in range(N):
            w=(i+.5)/N;w=w*w*(3-2*w);b[i]=cv2.addWeighted(a[len(a)-N+i],1-w,a[i],w,0)
    b=hues(n,b);enc(b,f'/tmp/mahery-loops/{n}.mp4');c=read(f'/tmp/mahery-loops/{n}.mp4');s2,p2=seam(c)
    cv2.imwrite(f'/tmp/mahery-loops/{n}.webp',c[0],[cv2.IMWRITE_WEBP_QUALITY,88])
    return n,s,p,(len(b),s2,os.path.getsize(R+n+'.mp4')//1000,os.path.getsize(f'/tmp/mahery-loops/{n}.mp4')//1000)
if __name__=='__main__':
    names=sys.argv[1:] or list(json.load(open(J)))
    with ProcessPoolExecutor(4) as e:
        for r in e.map(job,names):
            if r[3]:print(r[0],f'{r[1]:.2f}->{r[3][1]:.2f} p95 {r[2]:.2f} KB {r[3][2]}->{r[3][3]}',flush=True)
