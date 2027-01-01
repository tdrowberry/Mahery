# Yorrun in battle: the wolf hybrid with the white mane and greying fur he has in the film.
# Run it again after `npm run art`, which rebuilds the wolf he is made from.
#   python3 tools/art/old-chief.py
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
import cv2,numpy as np,json,shutil,sys
A=ROOT+'/public/art/'
def age(im,scale=1.):
    b=im[...,:3].astype(np.float32);al=im[...,3];h=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2HSV).astype(np.float32);L=b@np.array([.11,.59,.3],np.float32)
    cool=np.clip((b[...,0]-b[...,2]+4)/10,0,1)               # his hair is drawn blue-black; the ink and the leather are brown-black
    dark=np.clip((92-L)/22,0,1)*cool*(al>60)
    r=max(1,int(round(3*scale)));k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
    m=cv2.morphologyEx((dark>.35).astype(np.uint8),cv2.MORPH_CLOSE,k);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,k)
    n,l,st,_=cv2.connectedComponentsWithStats(m);keep=np.isin(l,[i for i in range(1,n) if st[i,4]>330*scale*scale]).astype(np.float32)
    m2=((dark>.12)&(al>60)).astype(np.uint8)
    for _ in range(3):   # the rest of a braid, joined to what is already found
        near=cv2.dilate(keep.astype(np.uint8),np.ones((int(17*scale)|1,)*2));n,l,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(m2,cv2.MORPH_OPEN,np.ones((2,2))));t=np.unique(l[(near>0)&(l>0)]);keep=np.maximum(keep,np.isin(l,[i for i in t if 24*scale*scale<st[i,4]<6000*scale*scale]).astype(np.float32))
    m=cv2.GaussianBlur(cv2.dilate(keep,np.ones((3,3))),(0,0),1.2*scale)
    white=np.clip(66+L*3.1,0,236)[...,None]*np.array([1.0,.975,.95],np.float32)
    out=b*(1-m[...,None])+white*m[...,None]
    # and his fur has gone from brown to white-grey
    fur=np.clip((h[...,1]-0)/1,0,1)*np.clip((88-h[...,1])/30,0,1)*np.clip((L-40)/40,0,1)*(1-m)
    g=(out@np.array([.11,.59,.3],np.float32))[...,None];out=out*(1-.75*fur[...,None])+(g*1.17+8)*np.array([1.02,1,.97],np.float32)*.75*fur[...,None]
    return np.dstack([out.clip(0,255),al]).astype(np.uint8)
for d,s,q in[('fighters',1,90),('stills',.9,92),('portraits',.55,92)]:
    P=ROOT+'/tools/art/painted/fights/';im=cv2.imread(f'{P}{d}/mahery-wolf.webp',cv2.IMREAD_UNCHANGED);cv2.imwrite(f'{P}{d}/oldChief.webp',age(im,s),[cv2.IMWRITE_WEBP_QUALITY,q])
shutil.copy(A+'fighters/mahery-wolf.bin',A+'fighters/oldChief.bin')
p=ROOT+'/src/data/fighterAtlas.json';t=open(p).read();d=json.loads(t);d['oldChief']=d['mahery-wolf'];open(p,'w').write(json.dumps(d,separators=(',',':'))+('\n' if t.endswith('\n') else ''))
