"""Bird names the page needs, trimmed from the model's label file, plus art credits. Run from the project folder with WORK set."""
import sys,json;sys.path.insert(0,'test/hearing');import evalb as e
O='public/'
R=[r for i,r in enumerate(e.L) if e.BIRD[i]]
json.dump(dict(ix=[int(r['ix']) for r in R],geo=[int(e.GEO[int(r['ix'])]) for r in R],sci=[r['scientific_name'] for r in R],en=[r['common_name'] for r in R]),open(O+'names.json','w'),ensure_ascii=False,separators=(',',':'))
S=json.load(open(e.W+'/plates/sources.json'));B=json.load(open(O+'birds/birds.json'));S.setdefault('robin',dict(title='File:Erithacus rubecula 1869.jpg',page='https://commons.wikimedia.org/wiki/File:Erithacus_rubecula_1869.jpg',licence='Public domain'))
who=lambda k:'J. G. Keulemans, Onze vogels in huis en tuin, 1869-76' if 'Keulemans' in S[k]['title'] or k=='robin' else {'americanrobin':'Heinrich von Kittlitz, 1832','redwinged':'Carl Wilhelm Hahn, in Iconographia Zoologica, University of Amsterdam','bluejay':'François-Nicolas Martinet, in Iconographia Zoologica, University of Amsterdam','chickadee':'Allen & Ginter card, Metropolitan Museum of Art'}.get(k,'J. J. Audubon, The Birds of America, 1827-38')
assert all(b['sci'] in e.IX for b in B.values())
json.dump({k:dict(name=e.NAME[e.IX[B[k]['sci']]],sci=B[k]['sci'],by=who(k),url=S[k]['page'],licence=S[k]['licence']) for k in B},open(O+'birds/credits.json','w'),ensure_ascii=False,indent=0);print(len(R),'names',len(B),'credits')
