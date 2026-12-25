"""Birds shown when none are there. false.py <set> <rule json>: runs the stage rule over every quiet file at several places and dates."""
import sys,json,glob,os;sys.path.insert(0,os.path.dirname(__file__));import evalb as e,numpy as np
rule=json.loads(sys.argv[2]);PL=[('Berlin',52.5,13.4,18),('Birmingham',52.5,-1.9,3),('Pittsburgh',40.4,-80.,18),('Seattle',47.6,-122.3,39)];G=[(n,e.geo(a,b,w)) for n,a,b,w in PL];H=0;out={n:[] for n,*_ in PL}
for f in sorted(glob.glob(f'{e.W}/scores/{sys.argv[1]}/*.npz')):
    z=np.load(f);P=np.zeros((int(z['n']),len(e.L)),'f4');P[z['t'],z['i']]=z['p'];H+=len(P)/3600
    for n,g in G:out[n]+=[(os.path.basename(f)[:-4],w,e.NAME[i],round(float(P[max(0,w-4):w+1,i].max()),2)) for w,i in e.stage(P,g,rule)]
print(round(H,1),'hours')
for n,v in out.items():print(n,'false birds',len(v),'per 24 h',round(len(v)*24/H,2),v[:12])
