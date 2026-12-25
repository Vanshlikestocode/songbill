"""Show part of a plate with a grid in original pixels, for tracing by hand. view.py <plate> <x0> <y0> <x1> <y1> <out>"""
import sys,cv2,json,os,numpy as np
f,x0,y0,x1,y1,o=sys.argv[1],*map(int,sys.argv[2:6]),sys.argv[6];i=cv2.imread(f);x0,y0=max(0,x0),max(0,y0);c=i[y0:y1,x0:x1];s=1000/max(c.shape[:2]);c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
for v in range(-(-x0//50)*50,x1,50):
    X=int((v-x0)*s);cv2.line(c,(X,0),(X,c.shape[0]),(255,0,255) if v%100==0 else (200,160,200),1)
    if v%100==0:cv2.putText(c,str(v),(X+2,11),0,.4,(0,0,255),1)
for v in range(-(-y0//50)*50,y1,50):
    Y=int((v-y0)*s);cv2.line(c,(0,Y),(c.shape[1],Y),(255,0,255) if v%100==0 else (200,160,200),1)
    if v%100==0:cv2.putText(c,str(v),(2,Y-2),0,.4,(0,0,255),1)
cv2.imwrite(o,c)
