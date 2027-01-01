import re,json,sys
days=[];cur=None
for f in 'abc':
  for ln in open(f'../content/{f}.txt',encoding='utf8'):
    ln=ln.strip()
    if not ln: continue
    k,rest=ln[0],ln[2:]; p=[x.strip() for x in rest.split(' | ')]
    n={'#':2,'W':4,'D':5,'G':5,'P':5,'S':2,'A':2,'B':2,'Q':4}[k]
    assert len(p)==n,(f,ln)
    if k=='#': cur=dict(t=p[0],r=p[1],w=[],g=[],s=[],q=[]);days.append(cur)
    elif k in'WD':
      if k=='D': p=[p[0],p[2],p[3],p[4],p[1]]
      assert p[2].count('[')==1 and p[2].count(']')==1,ln
      cur['w'].append(p)
    elif k=='G': assert '___' in p[0]; assert len(set(p[1:4]))==3,ln; cur['g'].append(p)
    elif k=='P': assert len(set(p[1:4]))==3; cur['p']=p
    elif k=='S': cur['st']=p
    elif k in'AB': cur['s'].append([k]+p)
    else: assert len(set(p[1:]))==3; cur['q'].append(p)
for d in days: assert (len(d['w']),len(d['g']),len(d['q']))==(7,3,2) and 'p' in d and len(d['s'])>=5,d['t']
bad=set()
al=set('abcçdefgğhıijklmnoöprsştuüvyzâîû')
for d in days:
  for s in [w[2] for w in d['w']]+[w[0] for w in d['w']]+[x[1] for x in d['s']]+[y for g in d['g'] for y in g[:4]]:
    for c in s.replace('I','ı').replace('İ','i').lower():
      if c.isalpha() and c not in al: bad.add((c,s))
  for s in [w[1] for w in d['w']]+[x[2] for x in d['s']]:
    if re.search('[а-я][a-z]|[a-z][а-я]',s): bad.add(s)
print(len(days),'days',sum(len(d['w']) for d in days),'words','bad',bad)
ws=[w[0] for d in days for w in d['w']]; print('dups',{x for x in ws if ws.count(x)>1})
json.dump(days,open('../content/days.json','w',encoding='utf8'),ensure_ascii=False)
open('../public/content.js','w',encoding='utf8').write('window.DAYS='+json.dumps(days,ensure_ascii=False,separators=(',',':'))+';')
