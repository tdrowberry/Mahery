# The out-of-focus pictures that stand behind the close shots, cut from the wide shots of each country.
#   python3 tools/art/film-places.py public/art/movie
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# Quiet pictures of each country, thrown out of focus, to stand behind the close shots
import os,cv2,numpy as np,sys
R=ROOT+'/public/art/movie/'
def crop(n,x0=0,x1=1,y0=0,y1=1):
    p=R+n+'.webp';a=cv2.imread(p if os.path.exists(p) else ROOT+'/tools/art/footage/'+n+'.webp');h,w=a.shape[:2];return a[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]
def full(a):  # fill 1152x512
    h,w=a.shape[:2];k=max(1152/w,512/h);a=cv2.resize(a,(int(np.ceil(w*k)),int(np.ceil(h*k))),interpolation=cv2.INTER_CUBIC);h,w=a.shape[:2];y,x=(h-512)//2,(w-1152)//2;return a[y:y+512,x:x+1152]
def mirror(a):return np.hstack([a[:,::-1],a])
def lit(a):  # the fire they sit at in the snow: the flames are the river bank's
    f=crop('n-bank')[280:470,480:660].astype(np.float32);y,x=np.mgrid[0:190,0:180];m=np.clip((f[...,2]-f[...,0]-50)/60,0,1)*np.exp(-(((x-90)/70)**2+((y-105)/82)**2)**2);f,m=(cv2.resize(i,(306,322),interpolation=cv2.INTER_CUBIC) for i in (f,m));a=a.astype(np.float32);Y,X=np.mgrid[0:512,0:1152]
    a=a*np.array([.5,.5,.52])+(np.exp(-(((X-566)/420)**2+((Y-440)/120)**2))[...,None]*np.array([-18,64,170]))*(a/255*1.1+.15);m=cv2.GaussianBlur(cv2.dilate(m,np.ones((5,5))),(0,0),1.5)[...,None];q=a[158:480,413:719];a[158:480,413:719]=q*(1-m)+f*1.05*m;return a.clip(0,255).astype(np.uint8)
P={
 'gulch':full(crop('c1a',.0,1,.0,.86)),
 'cave':full(crop('c1j',.30,.86,.0,.40)),
 'wood':full(crop('c2e',.08,.92,.05,.9)),
 'sunwood':full(crop('n-web',.1,.9,.0,.8)),
 'river':full(crop('c3a',.05,.95,.0,.85)),
 'swim':full(crop('c3c',.74,1,.05,.62)),
 'ice':full(crop('n-ice',.0,1,.0,.78)),
 'icenight':full(crop('n-snownight',.0,1,.0,.78)),
 'black':full(crop('c5a',.08,.92,.05,.9)),
 'ridge':full(crop('n-ridge',.0,1,.0,.8)),
 'valley':full(crop('c5q',.0,1,.0,.9)),
 'morning':full(crop('c1c',.0,1,.0,.9)),
 'camp':full(crop('f01',.05,.95,.0,.88)),
 'riverfire':full(crop('n-bank',.0,1,.0,.96)),
 'dawn':full(crop('n-kneel',.0,1,.0,.5)),
 'gulchfire':full(crop('c2a',.0,1,.0,.94)),
 'icefire':lit(full(crop('n-snownight',.0,1,.0,.78))),

 'grass':full(crop('p13',.60,1,.0,.62)),
 'storm':full(crop('p04',.0,.29,.0,.6)),
 'tree':full(crop('n-tree',.0,1,.0,.95)),
 'deep':full(crop('c3h',.0,1,.0,.62)),
 'blackfire':full(crop('c5f',.1,.9,.1,1)),
 'campfire':full(crop('n-fire',.0,1,.0,.96)),
}
if __name__=='__main__':
    out=sys.argv[1]; only=sys.argv[2:]
    for n,a in P.items():
        if only and n not in only: continue
        a=cv2.GaussianBlur(a,(0,0),5.5);cv2.imwrite(f'{out}/at-{n}.webp',a,[cv2.IMWRITE_WEBP_QUALITY,86])
    k=list(P);cv2.imwrite('/tmp/mahery-places.jpg',np.vstack([np.hstack([cv2.putText(cv2.resize(cv2.imread(f'{out}/at-{n}.webp'),(576,256)),n,(8,24),0,.8,(0,255,255),2) for n in k[i:i+3]]) for i in range(0,len(k)//3*3,3)]))
