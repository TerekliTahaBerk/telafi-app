# Cevapları soruların kendisinden, çözüm satırlarına bakmadan yeniden hesaplar.
import json, math, os
from fractions import Fraction as F
L={r['id']:r for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'takvim.json')))}
def tek(xs): xs=list(xs); assert len(xs)==1, xs; return xs[0]
hesap={
 'h1-pzt': 100*F(12,10)*F(8,10),
 'h1-per': tek(k for k in range(0,111) if k+(k+100)==110),
 'h2-cmt': F(10)/F(1,2)+5,
 'h2-pzt': F(2*2,1*1),
 'h2-per': F(8)/2*(2+2),
 'h1-cmt': abs(F(3*30)+F(15,60)*30-F(15,60)*360),
 'h3-pzt': F(-(3**2)),
 'h3-per': F(20)/(20*F(5,5*5)),  # bir öğrenci dakikada 1/5 soru
 'h3-cmt': tek(x for x in range(1,500) if F(x,2)/3==5),
 'h4-pzt': F(2,10)*F(3,10),
 'h4-per': F(5-1),
 'e0-cum': F(next(g for g in range(1,99) if sum([3-2]*(g-1))+3>=12)),  # gündüz sonunda ağza varınca çıkar
 'e1-pzt': tek(g for g in range(1,31) if F(2)**(g-30)==F(1,2)),
 'e1-sal': tek(x for x in range(0,40) if 2**x==2**3+2**3),
 'e1-car': F(3-(3-2)),  # masada kalan 1, gerisi sende
 'e1-per': F(2)/(F(1,3)+F(1,6)),  # 1 km gidiş, 1 km dönüş
 'e1-cum': F(50-(6-F(6,2))),
 'e1-cmt': F(1,2)+F(1,3),
 'e1-paz': F(len(range(20,50+1))),
}
def oku(s): return F(s.replace(',','.').replace('−','-'))
for k,v in hesap.items():
    r=L[k]; ds=[oku(s) for s in r['siklar']]
    assert ds.count(v)==1, (k,v,ds); d='ABCDE'[ds.index(v)]
    assert d==r['dogru'] and r['tuzak']!=d, (k,d); assert r['siklar']['ABCDE'.index(r['tuzak'])] in r['kanca'], k
    print(k,v,d,'tamam')
assert F(100*20,100)==F(20*100,100); assert L['h4-cmt']['dogru']=='C'
# hatalı çözümler: doğru sonuç ve hatanın gerçekten o satırda başlaması
f=lambda x:10-(x-4); assert [x for x in range(-50,50) if f(x)==8]==[6] and f(1)!=10-1-4 and all(10-x-4==6-x for x in range(9)) and 6-(-2)==8
assert 9+math.sqrt(9+16)==14 and 9+3+4==16 and 3**2==9
assert all((7-2*x>1)==(x<3) for x in [F(i,2) for i in range(-20,20)]) and all((-2*x>-6)==(x<3) for x in [F(i,2) for i in range(-20,20)])
assert 2**3*2**4+2**0==129 and 2**7==128
assert {r['id']:(r['yer'],r['sonuc']) for r in L.values() if r['kalip']=='hata'}=={'h1-sal':('A','x = 6'),'h2-sal':('B','14'),'h3-sal':('C','x < 3'),'h4-sal':('B','129')}
for r in L.values():  # seslendirme ekrandaki cevabı söylüyor mu
    if r['kalip']=='sure':
        d=r['siklar']['ABCDE'.index(r['dogru'])].lower().replace('−','eksi ').replace('7,5','7 buçuk').replace('/',' bölü '); assert d in r['ses']['cevap'].split('!')[0].lower(), r['id']
        assert r['ses']['tuzak'].startswith(r['tuzakSoru'].replace('4,5','4 buçuk').replace('/',' bölü ')) and r['sure']==5, r['id']
    if r['kalip']=='hata': assert r['ses']['tuzak'].startswith(r['yer']+' satırı') and r['sure']==5
import datetime
for r in L.values(): assert datetime.date.fromisoformat(r['tarih']).weekday()==['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].index(r['gun'])
for r in L.values():
    for a in ('kanca','ipucu'):
        for s in r.get(a,'').replace('~','').split('\n'):
            if len(s)>18: print('uzun',r['id'],a,s,len(s))
print('hepsi doğru', len(L), min(r['tarih'] for r in L.values()), max(r['tarih'] for r in L.values()))
