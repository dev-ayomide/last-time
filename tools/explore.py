import csv,sys,collections as C
csv.field_size_limit(10**9)
R=list(csv.DictReader(open(sys.argv[1],encoding='cp1252',errors='replace')))
print(len(R)); n=[r['Final Narrative'] for r in R]
print('chars',sum(map(len,n)),'empty',sum(not x.strip() for x in n),'dup',len(n)-len(set(n)))
print('years',sorted(C.Counter(r['EventDate'][-4:] for r in R).items()))
bp=C.Counter(r['Part of Body Title'].strip() for r in R); print('bodyparts',len(bp))
for k,v in bp.most_common(110): print(v,k,end=' | ')
print('\n--events by title'); ev=C.Counter(r['EventTitle'].strip() for r in R); print(len(ev))
for k,v in ev.most_common(70): print(v,k[:80],end=' | ')
print('\namp',sum(float(r['Amputation'] or 0)>0 for r in R),'hosp',sum(float(r['Hospitalized'] or 0)>0 for r in R),'eye',sum(float(r['Loss of Eye'] or 0)>0 for r in R))
