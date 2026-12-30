# Cuts Mahery and his animal out of their daylight clips, for shots that are put together in the
# country they happen in. Each result is one mp4: the picture on top, its outline underneath.
# Needs the `h-<animal>-day` clips from before they were cut out (in git history, commit 43c4e38), and
# isnet-anime.onnx and isnet-general-use.onnx from github.com/danielgatis/rembg/releases in /tmp/mahery-models.
#   pip install numpy opencv-python-headless onnxruntime ; python3 tools/art/film-cuts.py
import cv2;cv2.setNumThreads(1)
import numpy as np,onnxruntime as ort,os,subprocess,sys

loops = __import__('film-loops')
from concurrent.futures import ProcessPoolExecutor
A='bear moose boar wolf elk platypus mountainLion bobcat buffalo eagle falcon'.split()
R=loops.R;SES={}
def matte(m,im):
    if m not in SES:
        o=ort.SessionOptions();o.intra_op_num_threads=1;SES[m]=ort.InferenceSession(f'/tmp/mahery-models/{m}.onnx',o,providers=['CPUExecutionProvider'])
    s=SES[m];x=cv2.resize(im,(1024,1024))[:,:,::-1].astype(np.float32)/255
    x=x-(np.array([.485,.456,.406],np.float32) if m=='isnet-anime' else .5)
    y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
    return cv2.resize((y-y.min())/(y.max()-y.min()),(im.shape[1],im.shape[0]))
def solid(y):   # firm it up, and fill holes that touch neither the outside nor a gap between antlers
    y=np.clip((y-.35)/.4,0,1);b=(y<.5).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(b,connectivity=4)
    for i in range(1,n):
        x,yy,w,h,ar=st[i]
        if x>0 and yy>0 and x+w<b.shape[1] and yy+h<b.shape[0] and (yy+h/2>200):y[l==i]=1
    n,l,st,_=cv2.connectedComponentsWithStats((y>.3).astype(np.uint8));
    if n>2:
        big=1+np.argmax(st[1:,4]);y=np.where((l==big)|(l==0),y,0)
    return y.astype(np.float32)
def sky(im,hint):
    h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(int);s=((h[...,2]>178)&(h[...,1]<75)).astype(np.uint8)
    n,l,st,_=cv2.connectedComponentsWithStats(s,connectivity=4);ids=(set(l[0])|set(l[:300,0])|set(l[:300,-1]))-{0}
    bg=np.isin(l,list(ids))
    for i in range(1,n):
        if i not in ids and st[i,4]>25:
            m=l==i
            if hint[m].mean()<.55 :bg|=m
    return (cv2.GaussianBlur(cv2.erode((~bg).astype(np.float32),np.ones((3,3))),(3,3),0))
def src(n):
    p=f'/tmp/mahery-loops/{n}.mp4';return loops.read(p if os.path.exists(p) else R+n+'.mp4')
def job(t):
    kind,a=t;n=f'{kind}-{a}-day';f=src(n);N=len(f);K=8 if kind=='h' else 4;keys=list(range(0,N,K))
    model='isnet-anime' if kind=='h' or a not in('eagle','falcon','wolf') else 'isnet-general-use'
    ms=[matte(model,f[i]) for i in keys]
    if kind=='m':ms=[solid(m) for m in ms]
    out=np.zeros((N,1024,1152,3),np.uint8);first=None
    for i in range(N):
        j=i//K;w=(i%K)/K;m0=ms[j];m1=ms[(j+1)%len(ms)];y=m0*(1-w)+m1*w
        if kind=='h':y=sky(f[i],y)
        else:y=cv2.GaussianBlur(cv2.erode(y,np.ones((3,3))),(3,3),0)
        im=f[i].astype(np.float32)
        if a=='platypus' and kind=='m':   # he was drawn on a rock; bring him nearer, so that the ground is out of the picture
            M=np.float32([[1.32,0,-190],[0,1.32,-10]]);im=cv2.warpAffine(im,M,(1152,512),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);y=cv2.warpAffine(y,M,(1152,512))
        k=cv2.dilate(y,np.ones((9,9)))[...,None];im=im*k+18*(1-k)
        out[i,:512]=im.clip(0,255);out[i,512:]=(y*255).clip(0,255).astype(np.uint8)[...,None]
        if i==0:first=np.dstack([out[0,:512],out[0,512:,:,0]])
    loops.enc(out,f'/tmp/mahery-cuts/{kind}-{a}-cut.mp4',18);cv2.imwrite(f'/tmp/mahery-cuts/{kind}-{a}-cut.webp',first,[cv2.IMWRITE_WEBP_QUALITY,90])
    return n,N,os.path.getsize(f'/tmp/mahery-cuts/{kind}-{a}-cut.mp4')//1000
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        for r in e.map(job,[(k,a) for a in A for k in 'hm']):print(*r,flush=True)
