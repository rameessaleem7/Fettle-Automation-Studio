import json,csv,re
from urllib.parse import urlparse
L=json.load(open('leads.json'));R=json.load(open('look_raw2.json'));EN=json.load(open('enrich.json'));SEL=json.load(open('selected.json'))
# chosen email per name
PICK={'Down Town Dental Clinic':('reception@thedentalabode.co.uk','site redirects to thedentalabode.co.uk - confirm it is the same practice'),
'Balch':('selling@balchagents.com',''),'Bond Residential':('chelmsford@bondresidential.co.uk',''),'The Home Partnership':('chelmsford@thehomepartnership.co.uk',''),
'Beresfords':('contact@beresfords.co.uk','group-wide inbox'),'Elwell Taylor':('property@elwelltaylor.co.uk',''),'Leonard Gray Property':('property@leonardgray.co.uk',''),
'The Westbury Partnership LLC':('enquiries@twpllp.co.uk',''),'Chelmsford Osteopathic Practice':('info@chelmsfordosteopathicpractice.co.uk',''),'Advanced Quality Denture Services':('info@advancedquality.co.uk',''),
'McCartney Sales':('chelmsford@mccartneyestateagents.co.uk',''),'McCartney Lettings':('lettings@mccartneyestateagents.co.uk',''),
'Advent Dental Practice':('advent-sharrow-dental@dentallymail.co.uk','shared by 3 Sharrow Dental sites'),'Sharrow Dental Care':('advent-sharrow-dental@dentallymail.co.uk','shared by 3 Sharrow Dental sites'),'Springfield Dental Practice':('advent-sharrow-dental@dentallymail.co.uk','shared by 3 Sharrow Dental sites'),
'Click Hearing':('info@clickhearing.com',''),'Cherry Wood Grange':('enquiries.cherrywood@carebase.org.uk','group (Carebase)'),'Hamilton Piers':('chelmsford@hamiltonpiers.co.uk',''),
'Chelmer Village Dental':('appts@chelmervillagedental.co.uk','appointments inbox'),'Beaulieu Dental':('beaulieudental@btinternet.com','personal-provider domain'),
'Skin Sense GP Clinic':('info@skinsensegpclinic.com','')}
def pick(name):
    for k,v in PICK.items():
        if name.startswith(k):return v
    if name.startswith('Capital Hair'):return ('info@capitalhairrestoration.co.uk','')
    return ('','')
def first(lst,prefer=None):
    lst=[x for x in lst if not re.search(r'/(tr|profile\.php|posts)(/|$)|profile\.php|joeballentyne',x)]
    if prefer:
        p=[x for x in lst if prefer in x]
        if p:return p[0]
    return lst[0] if lst else ''
for oid,r in R.items():
    em,note=pick(r['name']);ok=any(c.startswith('2') for c in r['codes'])
    pref='springfield' if r['name'].startswith('Springfield') else None
    e=dict(email=em+(f' ({note})' if note and em else ''),facebook=first(r['fb']),instagram=first(r['ig'],pref),linkedin=first(r['li']),whatsapp=first(r['wa']),source='own website')
    if r['name']=='Northwood':e['facebook']+=' (national page)' if e['facebook'] else '';e['linkedin']+=' (national page)' if e['linkedin'] else ''
    found=any(e[k] for k in('email','facebook','instagram','linkedin','whatsapp'))
    e['status']='site read: contact details found' if found else ('site read: no email/social found' if ok else 'site not reachable (blocked / error)')
    if r['name'].startswith('Pure Resourcing'):e['status']='site redirects to prsg.co.uk (not allowlisted)'
    if r['name'].startswith('Pro Tax'):e['status']='site redirects to protaxplus.co.uk (not allowlisted)'
    if r['name']=='Lucentum':e['status']='site redirects to xeinadin.com (appears to be part of a larger group; not allowlisted)'
    EN[oid]=e
byname={}
for o in L:byname.setdefault(o['name'],[]).append(o)
def put(name,**kw):
    for o in byname.get(name,[]):
        if o['wave']==1:EN[o['osm_id']]=dict(dict(email='',facebook='',instagram='',linkedin='',whatsapp='',source=''),**kw);SEL.append(o['osm_id'])
put('Property Stop',email='lettings@property-stop.com',instagram='https://www.instagram.com/propertystoplettings',source='own website',status='site read: contact details found')
put('Baddow Dental',email='baddowdental@live.co.uk (ICO register entry dated 2008 - may be out of date)',source='web search: https://ico.org.uk/ESDWebPages/Entry/Z1454293',status='web search: email found (unverified)')
put('You Wellbeing',email='info@you-wellbeing.co.uk',source='web search: https://www.osteopathy.org.uk/register-search/practices/001WT00002PzUEFYA3-you-wellbeing-baddow',status='web search: email found (unverified)')
put('Home',email='oldmoulsham@thehomepartnership.co.uk (second branch of The Home Partnership)',source='The Home Partnership website',status='site read: contact details found')
put('Writtle Podiatry Practice',status='web search: phone only (01245 421999), no email/social',source='web search')
for n in ['Woodford Medical Aesthetics','Courtyard Clinic','Pink Residential Nationwide','Reliance Employment','Beaulieu Estates']:put(n,status='web search: no email/social found')
put('Ashley House Care Home',status='web search: appears CLOSED - check',source='web search')
SEL+=list(R)
json.dump(EN,open('enrich.json','w'),indent=1);json.dump(sorted(set(SEL)),open('selected.json','w'))
# target flags
FLAG={}
for o in L:
    if o['wave']!=1:continue
    n=o['name'];h=urlparse(o['website'] if '//' in o['website'] else '//'+o['website']).netloc.lower().removeprefix('www.') if o['website'] else ''
    f=''
    if re.search(r'Surgery|Healthcare Centre|Health Centre|Medical Centre|Vaccination|Crystal Centre|Central Health Hub',n) and 'Veterinary' not in n:f='NHS / GP service - probably not a target'
    elif n in('Benbow House','Drake House','Nelson House','Jellicoe House','Mountbatten House'):f='block within a larger care site - probably not a separate lead'
    elif h in('careuk.com','excelcareholdings.com','sanctuary-care.co.uk','habinteg.org.uk','housingcare.org','chp.org.uk','rsmuk.com','mya.co.uk') or n in('RSM','Lucentum'):f='large group / housing provider - probably not an SME target'
    elif o['address'] and any(x in n for x in('Court','Sutherland House','Chancellor','Walter House','Palmerston Lodge','Cotman Lodge','Brendon Place','Albion','Dannatts','Havencourt')):f='sheltered / supported housing block - check before contacting'
    elif n=='Ashley House Care Home':f='appears closed - check'
    elif n=='Home':f='duplicate business: The Home Partnership'
    if f:FLAG[o['osm_id']]=f
json.dump(FLAG,open('flags.json','w'))
print('flagged',len(FLAG))
