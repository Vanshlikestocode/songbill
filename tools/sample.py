"""Cut one sample dawn and time the beaks to it. The birds and their moments are the experts' marks, not our guesses. sample.py <key> <seconds> <out name>"""
import sys,json,subprocess,tempfile;sys.path.insert(0,'test/hearing');import evalb as e,score,numpy as np,soundfile as sf
key,n,out=sys.argv[1],int(sys.argv[2]),sys.argv[3];P='public/';B=json.load(open(P+'birds/birds.json'));C={e.IX[b['sci']]:k for k,b in B.items()}
S=e.annotations(['tune-na' if key.startswith('Rec') else 'tune-eu'])
def tot(A,t):
    d={}
    for i,a,b,l,h in A:
        if i in C:d[i]=d.get(i,0)+max(0,min(b,t+n)-max(a,t))
    return d
def rate(d):return sum(min(v,6) for v in d.values())+14*sum(v>.9 for v in d.values())
if key in('Rec','any'):key,start=max(((k,t) for k,v in S.items() for t in range(0,300-n,5)),key=lambda q:rate(tot(S[q[0]][3],q[1])))
else:start=max(range(0,max(1,60-n+1)),key=lambda t:rate(tot(S[key][3],t)))
f,s,day,A=S[key];x=score.load(f)[start*32000:(start+n)*32000];H=320;W=1024;fr=np.lib.stride_tricks.sliding_window_view(np.pad(x,(W//2,W)),W)[::H]*np.hanning(W);M=10*np.log10(np.abs(np.fft.rfft(fr,axis=1))**2+1e-12);hz=32000/W;birds={}
for i,d in tot(A,start).items():
    if d<.9:continue
    lv=np.zeros(len(M))
    for j,a,b,l,h in A:
        if j!=i or b<start or a>start+n:continue
        u,v=max(0,int((a-start)*100)),min(len(M),int((b-start)*100)+1)
        if v-u<3:continue
        q=M[u:v,int(l/hz):int(h/hz)+2].max(1);top=np.percentile(q,97);lv[u:v]=np.maximum(lv[u:v],np.clip((q-top+17)/14,0,1))
    on=[(a-start) for j,a,b,*_ in A if j==i and b>start+.5 and a<start+n];birds[C[i]]=dict(at=round(max(0,min(on)),1),lv=''.join('0123456789'[int(v*9.99)] for v in lv[::3]))
tmp=tempfile.mktemp('.wav');x=x/np.abs(x).max()*.8;f_=int(.4*32000);x[:f_]*=np.linspace(0,1,f_);x[-f_:]*=np.linspace(1,0,f_);sf.write(tmp,x,32000)
subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-ac','1','-b:a','96k',P+f'sample/{out}.mp3'],check=True)
json.dump(dict(from_=key,site=s,date=str(day),seconds=n,rate=100/3,birds=birds),open(P+f'sample/{out}.json','w'),separators=(',',':'));print(key,start,day,{k:v['at'] for k,v in birds.items()})
