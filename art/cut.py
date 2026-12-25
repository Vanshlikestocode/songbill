"""Cut one bird out of its plate. Points in art/birds.json are pixels of the original scan, traced by hand.
usage: python cut.py <plates dir> <out dir> [bird ...]"""
import json,os,sys,cv2,numpy as np
H=os.path.dirname(os.path.abspath(__file__));SP=json.load(open(H+'/birds.json'))
plates,out,only=sys.argv[1],sys.argv[2],sys.argv[3:]
GX,GY=56,40
def cut(k,b):
    im=cv2.imread(f"{plates}/{k}.jpg")
    for a,dx,dy in b.get('patch',[]):  # a twig or foot in front of the bird is painted over with plumage from next door
        m=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32(a)],255);m=cv2.GaussianBlur(m,(0,0),4)[...,None]/255.
        im=(im*(1-m)+cv2.warpAffine(im,np.float32([[1,0,-dx],[0,1,-dy]]),im.shape[1::-1])*m).astype(np.uint8)
    b={n:v for n,v in b.items() if n!='patch'}
    if b.get('turn'):
        c=np.array(b['outline']).mean(0);R=cv2.getRotationMatrix2D(tuple(c),b['turn'],1);im=cv2.warpAffine(im,R,im.shape[1::-1],flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);tr=lambda p:(R@[p[0],p[1],1]).tolist()
        b={n:([tr(p) for p in v] if isinstance(v[0],list) else tr(v)) if isinstance(v,list) else v for n,v in b.items()}
    if b.get('flip'):im=im[:,::-1].copy();fx=lambda p:[im.shape[1]-1-p[0],p[1]]
    else:fx=lambda p:list(p)
    b={n:([fx(p) for p in v] if isinstance(v[0],list) else fx(v)) if isinstance(v,list) else v for n,v in b.items()}
    poly=np.array(b['outline'],np.float32);x0,y0=poly.min(0)-40;x1,y1=poly.max(0)+40
    x0,y0,x1,y1=[int(v) for v in (max(x0,0),max(y0,0),min(x1,im.shape[1]),min(y1,im.shape[0]))]
    c=im[y0:y1,x0:x1];o=np.array([x0,y0],np.float32);w=c.shape[1];band=max(3,int(w*b.get('band',.009)))
    # the hand outline is the truth; GrabCut may only move the edge inside a thin band around it
    m=np.zeros(c.shape[:2],np.uint8);cv2.fillPoly(m,[np.int32(poly-o)],1);ker=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
    g=np.where(cv2.erode(m,ker(band)),1,np.where(cv2.dilate(m,ker(band)),np.where(m,3,2),0)).astype(np.uint8)
    if band>3:cv2.grabCut(c,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);m=((g==1)|(g==3)).astype(np.uint8)
    n,l,s,_=cv2.connectedComponentsWithStats(m);m=(l==1+s[1:,4].argmax()).astype(np.uint8);m=cv2.medianBlur(m*255,5)//255
    # lower half of the beak becomes its own piece
    line=np.array(b['beak'],np.float32)-o;low=np.array(b['jaw'],np.float32)-o
    j=np.zeros_like(m);cv2.fillPoly(j,[np.int32(np.concatenate([line,low[::-1]]))],1);jaw=j&cv2.dilate(m,ker(2));body=m&~j
    S=900/max(w,c.shape[0]);W,HH=round(w*S),round(c.shape[0]*S)
    def soft(a):return cv2.GaussianBlur(cv2.resize(a.astype(np.float32),(W,HH),interpolation=cv2.INTER_AREA),(0,0),.7)
    small=cv2.resize(c,(W,HH),interpolation=cv2.INTER_AREA)
    # paint outside the edge is replaced by the nearest bird colour, so no plate background fringes show
    def bleed(a):
        a=cv2.erode((cv2.resize(a.astype(np.float32),(W,HH))>.6).astype(np.uint8),ker(1));_,lab=cv2.distanceTransformWithLabels(1-a,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
        ys,xs=np.nonzero(a);t=np.zeros((lab.max()+1,2),int);t[lab[ys,xs]]=np.c_[ys,xs];q=t[lab];return small[q[...,0],q[...,1]]
    os.makedirs(out,exist_ok=True)
    cv2.imwrite(f'{out}/{k}.webp',np.dstack([bleed(body),soft(body)*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
    ja=np.argwhere(jaw);jy0,jx0=(ja.min(0)*S-4).astype(int).clip(0);jy1,jx1=(ja.max(0)*S+4).astype(int)
    cv2.imwrite(f'{out}/{k}-jaw.webp',np.dstack([bleed(jaw),soft(jaw)*255]).astype(np.uint8)[jy0:jy1,jx0:jx1],[cv2.IMWRITE_WEBP_QUALITY,90])
    d=cv2.distanceTransform(cv2.resize(body,(W,HH),interpolation=cv2.INTER_NEAREST),cv2.DIST_L2,5);top=np.percentile(d[d>0],97)
    h=np.sqrt(1-(1-np.clip(d/top,0,1))**2);h=cv2.GaussianBlur(h,(0,0),9)*top
    gx=np.linspace(0,W-1,GX+1).astype(int);gy=np.linspace(0,HH-1,GY+1).astype(int)
    P=lambda n:[[round(float(v),1) for v in (np.array(p,np.float32)-o)*S] for p in (b[n] if isinstance(b[n][0],list) else [b[n]])]
    r={n:P(n)[0] for n in ['eye','neck','shoulder','tail','tailtip','wingtip']};r.update(beak=P('beak'),feet=P('feet'),w=W,h=HH,grid=[GX,GY],lift=[int(v) for v in h[np.ix_(gy,gx)].round().ravel()],jaw=[int(v) for v in(jx0,jy0,jx1-jx0,jy1-jy0)],legs=b['legs'],size=b['size'],shut=b.get('shut',0),sci=b['sci'])
    return r
R={}
p=f'{out}/birds.json'
if only and os.path.exists(p):R=json.load(open(p))
for k,b in SP.items():
    if not only or k in only:R[k]=cut(k,b)
json.dump(R,open(p,'w'),separators=(',',':'));print(len(R),'birds')
