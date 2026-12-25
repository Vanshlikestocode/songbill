"""Contact sheet of cut birds, to check edges by eye. sheet.py <out> [bird ...]"""
import cv2,json,sys,os,numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/../public/birds/';B=json.load(open(D+'birds.json'));t=[]
for k in sys.argv[2:] or B:
    b=B[k];c=np.full((b['h'],b['w'],3),(214,190,150),np.float32)
    def put(im,x,y):
        a=im[...,3:]/255.;r=c[y:y+im.shape[0],x:x+im.shape[1]];h,w=r.shape[:2];r[:]=r*(1-a[:h,:w])+im[:h,:w,:3]*a[:h,:w]
    put(cv2.imread(D+k+'.webp',-1),0,0);put(cv2.imread(D+k+'-jaw.webp',-1),b['jaw'][0],b['jaw'][1])
    s=390/max(c.shape[:2]);c=cv2.resize(c.astype(np.uint8),None,fx=s,fy=s,interpolation=cv2.INTER_AREA);o=np.full((410,400,3),(214,190,150),np.uint8);o[16:16+c.shape[0],:c.shape[1]]=c;cv2.putText(o,k,(3,12),0,.42,(0,0,150),1);t.append(o)
while len(t)%4:t.append(0*t[0])
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(t[i:i+4]) for i in range(0,len(t),4)]))
