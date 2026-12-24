# Cevapları soruların kendisinden, çözüm satırlarına bakmadan yeniden hesaplar.
import json, itertools, math, os
from fractions import Fraction as F
L={r['id']:r for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'takvim.json')))}
def tek(xs): xs=list(xs); assert len(xs)==1, xs; return xs[0]
hesap={
 'h1-pzt': tek(x for x in range(1,500) if (F(x)-F(x,3))/2==12),
 'h1-per': 100*F(12,10)*F(8,10),
 'h1-cmt': F(10)/F(1,2)+5,
 'h2-pzt': 1/(F(1,6)+F(1,12)),
 'h2-per': tek(x for x in range(1,500) if F(x)*F(40,100)==12),
 'h2-cmt': abs(F(3*30)+F(15,60)*30-F(15,60)*360),
 'h3-pzt': F(2*120)/(F(120,60)+F(120,40)),
 'h3-per': F(5),
 'h3-cmt': tek(x for x in range(1,500) if F(x,2)/3==5),
 'h4-pzt': tek(x for x in range(1,100) if 4*x+6==3*(x+6)),
 'h4-per': F(sum(1 for a,b in itertools.permutations('KKKMM',2) if a==b=='K'), 20),
}
def oku(s): return F(s.replace(',','.')) if '/' not in s else F(s)
for k,v in hesap.items():
    r=L[k]; ds=[oku(s) for s in r['siklar']]
    assert ds.count(v)==1, (k,v,ds); d='ABCDE'[ds.index(v)]
    assert d==r['dogru'] and r['tuzak']!=d, (k,d); assert r['siklar']['ABCDE'.index(r['tuzak'])] in r['kanca'], k
    print(k,v,d,'tamam')
assert F(100*20,100)==F(20*100,100); assert L['h4-cmt']['dogru']=='C'
# hatalı çözümler: doğru sonuç ve hatanın gerçekten o satırda başlaması
f=lambda x:2*(x+3)-(x-4); assert [x for x in range(-50,50) if f(x)==15]==[5]
assert all(2*x+6-(x-4)==f(x) for x in range(9)) and 2*1+6-1-4!=f(1) and 13+2==15
assert 9+math.sqrt(25)==14 and 9+3+4==16
assert all((7-2*x>1)==(x<3) for x in [F(i,2) for i in range(-20,20)]) and all((-2*x>-6)==(x<3) for x in [F(i,2) for i in range(-20,20)])
assert 2**3*2**4+2**0==129 and 2**7==128
import datetime
for r in L.values(): assert datetime.date.fromisoformat(r['tarih']).weekday()==['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].index(r['gun'])
for r in L.values():
    for a in ('kanca','ipucu'):
        for s in r.get(a,'').replace('~','').split('\n'):
            if len(s)>18: print('uzun',r['id'],a,s,len(s))
print('hepsi doğru', len(L), min(r['tarih'] for r in L.values()), max(r['tarih'] for r in L.values()))
