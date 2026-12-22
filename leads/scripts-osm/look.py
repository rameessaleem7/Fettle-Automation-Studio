import json,re,subprocess,sys
from urllib.parse import urlparse
L={o['osm_id']:o for o in json.load(open('leads.json'))}
sel=json.load(open('selected.json'))
EM=re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}')
BAD=('sentry','wixpress','example.','domain.com','yourname','email@','.png','.jpg','.webp','.svg','.gif','godaddy','wordpress','schema.org','u003e')
def get(u):
    r=subprocess.run(['curl','-sL','--max-time','15','--max-filesize','2000000','-A','Mozilla/5.0 (compatible; lead-research)','-w','\n%{http_code}',u],capture_output=True)
    b=r.stdout.decode('utf8','ignore');c=b.rsplit('\n',1)
    return (c[0] if len(c)>1 else ''),(c[-1].strip() if c else '000')
res={}
for oid in sel:
    o=L[oid];w=o['website'];w=w if '//' in w else 'https://'+w
    base=urlparse(w);root=f'{base.scheme}://{base.netloc}'
    html='';codes=[]
    for u in [w]+[root+p for p in ('/contact','/contact-us','/contact-us/')]:
        b,c=get(u);codes.append(c)
        if c.startswith('2'):html+=b
        if c.startswith('2') and u!=w and EM.search(b):break
    low=html.lower()
    ems=[]
    for m in EM.findall(html):
        m=m.strip('.').lower()
        if any(x in m for x in BAD) or m in ems:continue
        ems.append(m)
    def find(pat):
        s=[]
        for m in re.findall(pat,html,flags=re.I):
            m=m.rstrip('/"\'\\').split('?')[0]
            if m not in s and not any(x in m.lower() for x in ('sharer','/share','/intent','plugins','/tr?','dialog','login','wix','squarespace')):s.append(m)
        return s
    fb=find(r'https?://(?:www\.)?facebook\.com/[A-Za-z0-9_.\-/]+');ig=find(r'https?://(?:www\.)?instagram\.com/[A-Za-z0-9_.\-/]+')
    li=find(r'https?://(?:[a-z]{2,3}\.)?linkedin\.com/(?:company|in)/[A-Za-z0-9_.\-%]+');wa=find(r'https?://(?:wa\.me|api\.whatsapp\.com/send\?phone=)[0-9+=]+')
    res[oid]=dict(name=o['name'],site=w,codes=codes,emails=ems[:6],fb=fb[:3],ig=ig[:3],li=li[:2],wa=wa[:2],len=len(html))
    print(o['name'][:34].ljust(34),codes,ems[:3],fb[:1],ig[:1])
json.dump(res,open('look_raw.json','w'),indent=1)
