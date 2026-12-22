import json,re,math,csv,collections
from urllib.parse import urlparse
C=(51.733356,0.473237)
K=json.load(open('keep.json'))
WAVE={'Care homes / care':1,'Dentists / clinics / physio':1,'Accountants / bookkeepers / tax':1,'Estate / lettings / property':1,'Recruitment':1,'Solicitors / conveyancers':2,'Financial advisers / insurance':2,'Cleaning / laundry':2,'Garages / MOT / driving schools':2,'Business services / SME offices':2,'Logistics / transport':2,'Trades / trade suppliers':3,'Hair / beauty / spas / PTs':3,'Hospitality':3,'Childcare / nurseries':3}
PERS=('gmail.','hotmail.','outlook.','yahoo.','icloud.','live.','btconnect.','aol.','yamail.','btinternet.')
def dist(lat,lon):
    R=3958.8;p1,p2=math.radians(C[0]),math.radians(lat);dl=math.radians(lon-C[1]);dp=p2-p1
    a=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(a))
def g(p,*ks):
    for k in ks:
        v=p.get(k)
        if v:return v.strip()
    return ''
out=[]
for r in K:
    p=r['p'];email=g(p,'email','contact:email').replace(';',' ; ')
    web=g(p,'website','contact:website','url')
    fb=g(p,'facebook','contact:facebook');ig=g(p,'contact:instagram','instagram')
    if 'facebook.com' in web and not fb:fb=web;web=''
    phone=g(p,'phone','contact:phone','mobile')
    addr=', '.join(x for x in [g(p,'addr:housenumber'),g(p,'addr:street'),g(p,'addr:suburb'),g(p,'addr:city'),g(p,'addr:postcode')] if x)
    w=WAVE[r['seg']];sc=0
    sc+= {1:3,2:2,3:1}[w]
    sc+= 2 if email else 0
    sc+= 1 if web else 0
    sc+= 1 if phone else 0
    ck=p.get('check_date') or p.get('check_date:opening_hours') or ''
    stale='yes' if ck and ck<'2024' else ('' if ck else 'unknown')
    ed=email.split('@')[-1].lower() if email else ''
    pers='PERSONAL address - consent needed (likely sole trader)' if any(ed.startswith(x) for x in PERS) else ''
    out.append(dict(name=r['n'],segment=r['seg'],wave=w,score=sc,address=addr,postcode=g(p,'addr:postcode'),distance_miles=round(dist(r['lat'],r['lon']),2),phone=phone,email_osm=email,website=web,facebook_osm=fb,instagram_osm=ig,opening_hours=g(p,'opening_hours'),operator=g(p,'operator'),cqc_ref=g(p,'ref:GB:cqc_location'),last_checked=ck,stale_flag=stale,consent_flag=pers,osm_id=p['@id'],lat=r['lat'],lon=r['lon']))
out.sort(key=lambda x:(-x['score'],x['distance_miles']))
json.dump(out,open('leads.json','w'),indent=0)
print(len(out))
need=[o for o in out if o['wave']<=2 and o['website'] and not o['email_osm']]
print('wave1-2 with website, no email:',len(need),'| wave1:',sum(1 for o in need if o['wave']==1))
print('with email:',sum(1 for o in out if o['email_osm']),'with web:',sum(1 for o in out if o['website']))
hosts=sorted({urlparse(o['website'] if '//' in o['website'] else '//'+o['website']).netloc.lower().removeprefix('www.') for o in need})
print(len(hosts));print(hosts)
