"""Score the 'may this bird come on stage' rule against expert annotations. Definitions are the ones in PRD.md."""
import csv,glob,os,re,sys,json,hashlib,datetime,numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(__file__));import score
W=score.W
SITE={'BIAL':(52.75,23.85),'SCHG':(53.0,13.85),'KAR':(64.1,18.6),'SLOB':(50.1,35.2),'MABI':(43.63,-72.53),'PM':(40.16,-79.27)}
SETS={'tune-eu':['BIAL'],'tune-na':['PM12'],'held-eu':['SCHG','KAR','SLOB'],'held-na':['PM34','MABI']}
SYN={'Troglodytes troglodytes':'Nannus troglodytes','Emberiza schoeniclus':'Schoeniclus schoeniclus','Leiopicus medius':'Dendrocoptes medius','Picoides pubescens':'Dryobates pubescens','Parus caeruleus':'Cyanistes caeruleus','Dendrocopos minor':'Dryobates minor','Miliaria calandra':'Emberiza calandra','Regulus calendula':'Corthylio calendula','Carduelis chloris':'Chloris chloris','Carduelis spinus':'Spinus spinus','Parus ater':'Periparus ater','Parus montanus':'Poecile montanus','Parus palustris':'Poecile palustris','Parus cristatus':'Lophophanes cristatus'}
L=list(csv.DictReader(open(f'{W}/model/BirdNET+_V3.0_Global_12K_Labels.csv')))
IX={r['scientific_name']:int(r['ix']) for r in L};BIRD=np.array([r['taxon_group']=='Aves' for r in L]);NAME=[r['common_name'] for r in L]
GL=[l.split('\t') for l in open(f'{W}/model/BirdNET+_Geomodel_V4.1_Global_17K_Labels.txt').read().splitlines()];G={r[0]:i for i,r in enumerate(GL)};GEO=np.array([G.get(r['birdnet_id'],-1) for r in L])
def ix(s):s=' '.join(s.split()[:2]);return IX.get(SYN.get(s,s),-1)
_g=None
def geo(lat,lon,week):
    global _g
    import onnxruntime as o
    if _g is None:_g=o.InferenceSession(f'{W}/model/BirdNET+_Geomodel_V4.1_Global_17K_INT8.onnx',providers=['CPUExecutionProvider'])
    p=_g.run(None,{'input':np.array([[lat,lon,week]],'f4')})[0][0];return np.where(GEO>=0,p[GEO],0)
def week(d):return min(48,(d.month-1)*4+min(4,(d.day-1)//7+1))
def num(s):return float(s.replace(',','.'))
def annotations(sets):
    """-> {file key: (audio path, site, date, [(ix,t0,t1,f0,f1)])}"""
    out={};sites=[s for k in sets for s in SETS[k]];miss={}
    if any(s.startswith('PM') for s in sites):
        code={m[1]:m[2] for m in re.finditer(r'\t([A-Z]{4})\t+([A-Z][a-z]+ [a-z]+)',open(f'{W}/birds/powdermill/README.txt').read())}
        day={'1':(2018,4,27),'2':(2018,5,8),'3':(2018,5,28),'4':(2018,7,16)}
        for f in sorted(glob.glob(f'{W}/birds/powdermill/**/*.selections.txt',recursive=True)):
            b=os.path.basename(f).split('.')[0];n=b.split('_')[1]
            if 'PM'+('12' if n in'12' else '34') not in sites or '__MACOSX' in f:continue
            A=[]
            for r in csv.DictReader(open(f),delimiter='\t'):
                i=ix(code.get(r['Species'].strip(),'?'))
                if i<0:miss[r['Species']]=miss.get(r['Species'],0)+1;continue
                A.append((i,num(r['Begin Time (s)']),num(r['End Time (s)']),num(r['Low Freq (Hz)']),num(r['High Freq (Hz)'])))
            out[b]=(glob.glob(f'{W}/birds/powdermill/**/{b}.mp3',recursive=True)[0],'PM',datetime.date(*day[n]),A)
    W_=[s for s in sites if not s.startswith('PM')]
    if W_:
        for s in W_:
            for f in glob.glob(f'{W}/birds/{os.environ.get("WABAD","wabad")}/{s}/*.[wW][aA][vV]'):
                b=os.path.splitext(os.path.basename(f))[0];d=b.split('_')[1];out[b]=(f,s,datetime.date(int(d[:4]),int(d[4:6]),int(d[6:8])),[])
        for r in csv.DictReader(open(f'{W}/birds/wabad/annotations.csv',encoding='cp1252'),delimiter=';'):
            b=os.path.splitext(r['Recording'])[0]
            if b in out and r['Recording site'] in W_:
                i=ix(r['Species'])
                if i<0:miss[r['Species']]=miss.get(r['Species'],0)+1;continue
                out[b][3].append((i,num(r['Begin Time (s)']),num(r['End Time (s)']),num(r['Low Freq (Hz)']),num(r['High Freq (Hz)'])))
    if miss:print('labels without a model class (never counted as right):',miss)
    return out
def clear(x,A,sr=score.SR):
    """species-minutes that are clearly audible: 2 s or more of boxes, loudest box 10 dB or more over that band's usual level"""
    n=1024;h=512;fr=np.lib.stride_tricks.sliding_window_view(np.pad(x,(0,n)),n)[::h]*np.hanning(n)
    S=(np.abs(np.fft.rfft(fr.astype('f4'),axis=1))**2);bin=sr/n;tot={};loud={}
    for i,a,b,lo,hi in A:
        l,u=max(1,int(lo/bin)),min(n//2,int(hi/bin)+1);u=max(u,l+1);e=S[:,l:u].mean(1);base=np.median(e)+1e-12
        s=e[int(a*sr/h):max(int(a*sr/h)+1,int(b*sr/h))]
        if not len(s):continue
        k=(int(a//60),i);tot[k]=tot.get(k,0)+b-a;loud[k]=max(loud.get(k,-99),10*np.log10(s.mean()/base+1e-12))
    return {k for k in tot if tot[k]>=2 and loud[k]>=10}
def stage(P,g,rule):
    """P windows x species scores. Returns [(window, species)] the first time each species earns its entrance in each minute."""
    T,need,span,gmin,strong=rule['T'],rule['need'],rule['span'],rule['geo'],rule['strong'];ok=[]
    if rule.get('prior'):  # unlikely birds need stronger evidence
        q=np.clip(P,1e-4,1-1e-4);P=(1/(1+np.exp(-(np.log(q/(1-q))+rule['prior']*np.log(np.clip(g,.02,1)))))).astype('f4')
    cand=np.nonzero((P.max(0)>=T)&BIRD&(g>=gmin))[0]
    for s in cand:
        p=P[:,s];hit=p>=T;v=np.lib.stride_tricks.sliding_window_view(np.r_[np.zeros(span-1,'f4'),p],span);r=(v>=T).sum(1);top=v.max(1)
        go=np.nonzero(hit&(r>=need)&(top>=strong))[0];seen=set()
        for w in go:
            if w//60 not in seen:seen.add(w//60);ok.append((int(w),int(s)))
    return ok
def cached(sets):
    """scores plus annotations plus clearly audible set, per file"""
    D=[]
    for b,(f,s,d,A) in annotations(sets).items():
        q=f'{W}/scores/birds/{b}.npz'
        if not os.path.exists(q):continue
        z=np.load(q);P=np.zeros((int(z['n']),len(L)),'f4');P[z['t'],z['i']]=z['p'];c=f'{W}/scores/clear/{b}.json';os.makedirs(os.path.dirname(c),exist_ok=True)
        if not os.path.exists(c):json.dump(sorted([int(a),int(b_)] for a,b_ in clear(score.load(f),A)),open(c,'w'))
        D.append((b,s,P,geo(*SITE[s],week(d)),A,{tuple(v) for v in json.load(open(c))}))
    return D
def judge(D,rule,detail=False):
    good=bad=found=want=blocked=0;wrong={}
    for b,s,P,g,A,C in D:
        ev=stage(P,g,rule)
        for w,i in ev:
            lo,hi=w-3,w+6
            if any(a[0]==i and a[2]>lo and a[1]<hi for a in A):good+=1
            else:bad+=1;wrong[(s,NAME[i])]=wrong.get((s,NAME[i]),0)+1
        S={(w//60,i) for w,i in ev}|{((w+3)//60,i) for w,i in ev};n=max(1,len(P)//60+1)
        want+=len(C);found+=len(C&S);blocked+=sum(g[i]<rule['geo'] for _,i in C)
    r=dict(shown=good+bad,right=good/max(1,good+bad),clear=want,found=found/max(1,want),blocked=blocked)
    if detail:r['wrong']=sorted(wrong.items(),key=lambda x:-x[1])[:14]
    return r
