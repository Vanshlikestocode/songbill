"""The fresh bird check: frozen rule, files never scored before, judged once. Refuses to run until every file is scored."""
import os,sys;os.environ['WABAD']='fresh';sys.path.insert(0,os.path.dirname(__file__));import evalb as e,glob
R=dict(T=.5,strong=.8,need=4,span=5,geo=.1,prior=.6);PM={f'Recording_4_Segment_{n:02d}' for n in range(1,26,2)}
F=glob.glob(e.W+'/birds/fresh/*/*.wav')+glob.glob(e.W+'/birds/fresh/*/*.WAV');need=PM|{os.path.splitext(os.path.basename(f))[0] for f in F};miss=[b for b in need if not os.path.exists(f'{e.W}/scores/birds/{b}.npz')]
if miss:sys.exit(f'{len(miss)} of {len(need)} files not scored yet')
old={os.path.basename(f) for f in glob.glob(e.W+'/birds/wabad/*/*')};assert not old&{os.path.basename(f) for f in F},'a file was seen before'
J={}
for k in ['held-eu','held-na']:
    D=[x for x in e.cached([k]) if x[1]!='PM' or x[0] in PM];J[k]=j=e.judge(D,R,True);print(k.replace('held','fresh'),len(D),'files',{a:(round(float(b),4) if a!='wrong' else b) for a,b in j.items()})
    for s in sorted({x[1] for x in D}):print('  ',s,{a:round(float(b),3) for a,b in e.judge([x for x in D if x[1]==s],R).items()})
n=sum(j['shown'] for j in J.values());c=sum(j['clear'] for j in J.values());print('overall shown',n,'right',round(sum(j['right']*j['shown'] for j in J.values())/n,4),'clear',c,'found',round(sum(j['found']*j['clear'] for j in J.values())/c,4))
