"""One tuning file's scores and the entrances Python gives, so the page's rule can be checked against it."""
import sys,json;sys.path.insert(0,'test/hearing');import evalb as e,numpy as np
z=np.load(e.W+'/scores/birds/Recording_1_Segment_04.npz');P=np.zeros((int(z['n']),len(e.L)),'f4');P[z['t'],z['i']]=z['p'];g=e.geo(*e.SITE['PM'],e.week(e.annotations(['tune-na'])['Recording_1_Segment_04'][2]))
ev=e.stage(P,g,dict(T=.5,strong=.8,need=4,span=5,geo=.1,prior=.6));W=[[[int(i),round(float(P[w,i]),5)] for i in np.nonzero(P[w]>.02)[0] if e.BIRD[i]] for w in range(len(P))]
json.dump(dict(windows=W,geo={int(i):float(g[i]) for w in W for i,_ in w},entrances=sorted(ev)),open('test/fixtures/rule.json','w'),separators=(',',':'));print(len(ev))
