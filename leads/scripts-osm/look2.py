import json,re,subprocess,html as H_
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor
L=json.load(open('leads.json'))
HOSTS=set("""adrians-property.co.uk advancedquality.co.uk adventdental.co.uk balchagents.com balgoresproperty.co.uk baycroft.co.uk beaulieudental.co.uk beresfords.co.uk bondresidential.co.uk chelmervillagedental.co.uk chelmsfordosteopathicpractice.co.uk cherrywoodgrangecarehome.co.uk clickhearing.com downtowndentalclinic.co.uk elwelltaylor.co.uk hamiltonpiers.co.uk leonardgrayproperty.co.uk lodgehousedental.co.uk lucentum.co.uk mccartneyestateagents.co.uk northwooduk.com property-stop.com protaxpluschelmsford.co.uk prs.uk.com sharrowdental.co.uk skinsensegpclinic.com springfielddentists.co.uk thehomepartnership.co.uk westburypartnership.co.uk capitalhairrestoration.co.uk sanctuary-care.co.uk""".split())
def host(w):return urlparse(w if '//' in w else '//'+w).netloc.lower().removeprefix('www.')
sel=[o for o in L if o['wave']==1 and o['website'] and host(o['website']) in HOSTS]
EM=re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}')
BAD=('sentry','wixpress','example.','domain.com','yourname','email@','.png','.jpg','.webp','.svg','.gif','godaddy','wordpress','schema.org','u003e')
def get(u):
    r=subprocess.run(['curl','-sL','--max-time','20','--max-filesize','3000000','-A','Mozilla/5.0 (compatible; lead-research)','-w','\n%{http_code}',u],capture_output=True)
    b=r.stdout.decode('utf8','ignore');c=b.rsplit('\n',1)
    return (c[0] if len(c)>1 else ''),(c[-1].strip() if c else '000')
def one(o):
    w=o['website'];w=w if '//' in w else 'https://'+w
    p=urlparse(w);root=f'{p.scheme}://{p.netloc}';page='';codes=[]
    for u in [w,root+'/',root+'/contact',root+'/contact-us/']:
        b,c=get(u);codes.append(c)
        if c.startswith('2'):page+=b
    page=H_.unescape(page)
    ems=[]
    for m in EM.findall(page):
        m=m.strip('.').lower()
        if not any(x in m for x in BAD) and m not in ems:ems.append(m)
    def find(pat):
        s=[]
        for m in re.findall(pat,page,flags=re.I):
            m=m.rstrip('/"\'\\.')
            if m not in s and not any(x in m.lower() for x in ('sharer','/share','/intent','plugins','/tr?','dialog','login','/explore/','wix','squarespace','/p/')):s.append(m)
        return s
    return o['osm_id'],dict(name=o['name'],site=w,codes=codes,emails=ems[:15],
     fb=find(r'https?://(?:www\.)?facebook\.com/[A-Za-z0-9_.\-/]+')[:4],ig=find(r'https?://(?:www\.)?instagram\.com/[A-Za-z0-9_.\-/]+')[:4],
     li=find(r'https?://(?:[a-z]{2,3}\.)?linkedin\.com/(?:company|in)/[A-Za-z0-9_.\-%]+')[:3],wa=find(r'https?://(?:wa\.me/|api\.whatsapp\.com/send/?\?phone=)[0-9+]+')[:2])
with ThreadPoolExecutor(8) as ex:res=dict(ex.map(one,sel))
json.dump(res,open('look_raw2.json','w'),indent=1)
for k,r in res.items():print(r['name'][:30],'|',','.join(r['codes']),'| E',r['emails'][:6],'| F',r['fb'][:2],'| I',r['ig'][:2],'| L',r['li'][:1],'| W',r['wa'][:1])
print(len(res))
