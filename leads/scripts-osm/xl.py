import json,os,collections
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter
L=json.load(open('leads.json'));D=json.load(open('dropped.json'))
EN=json.load(open('enrich.json')) if os.path.exists('enrich.json') else {}
FL=json.load(open('flags.json')) if os.path.exists('flags.json') else {}
SEL=set(json.load(open('selected.json'))) if os.path.exists('selected.json') else set()
for l in L:
    e=EN.get(l['osm_id'],{})
    l['email_site']=e.get('email','');l['facebook_site']=e.get('facebook','');l['instagram_site']=e.get('instagram','')
    l['linkedin_site']=e.get('linkedin','');l['whatsapp_site']=e.get('whatsapp','');l['lookup_status']=e.get('status','not in lookup batch' if l['osm_id'] not in SEL else 'pending')
    l['best_email']=l['email_osm'] or l['email_site']
    l['email_source']='OSM tag (unverified)' if l['email_osm'] else (e.get('source') or 'own website' if l['email_site'] else '')
    l['target_flag']=FL.get(l['osm_id'],'')
    dom=l['best_email'].split(' ')[0].split('@')[-1].lower()
    if not l['consent_flag'] and dom.startswith(('gmail.','hotmail.','outlook.','yahoo.','icloud.','live.','btconnect.','aol.','yamail.','btinternet.')):l['consent_flag']='PERSONAL address - consent needed (likely sole trader)'
    l['facebook']=l['facebook_osm'] or l['facebook_site'];l['instagram']=l['instagram_osm'] or l['instagram_site']
    l['tier']='A' if l['score']>=7 else 'B' if l['score']>=5 else 'C'
H=[('tier','Tier'),('score','Score'),('name','Business'),('segment','Segment'),('wave','Wave'),('address','Address'),('distance_miles','Miles from centre'),('phone','Phone'),('best_email','Email'),('email_source','Email source'),('consent_flag','Consent flag'),('target_flag','Target check'),('website','Website'),('facebook','Facebook'),('instagram','Instagram'),('linkedin_site','LinkedIn'),('whatsapp_site','WhatsApp (research only)'),('lookup_status','Website lookup'),('opening_hours','Opening hours (OSM)'),('last_checked','OSM last checked'),('stale_flag','Stale (<2024)?'),('operator','Operator'),('cqc_ref','CQC ref'),('osm_id','OSM id')]
wb=Workbook()
def sheet(ws,rows,hdr=H):
    ws.append([h[1] for h in hdr])
    for r in rows:ws.append([r.get(h[0],'') for h in hdr])
    for c in ws[1]:c.font=Font(bold=True,color='FFFFFF');c.fill=PatternFill('solid',fgColor='1F3A5F');c.alignment=Alignment(wrap_text=True,vertical='center')
    ws.freeze_panes='D2';ws.auto_filter.ref=ws.dimensions
    for i,h in enumerate(hdr,1):ws.column_dimensions[get_column_letter(i)].width={'name':32,'address':38,'website':34,'best_email':32,'facebook':30,'instagram':26,'consent_flag':26}.get(h[0],14)
ws=wb.active;ws.title='Read me'
seg=collections.Counter(l['segment'] for l in L)
em=sum(1 for l in L if l['best_email']);ok=sum(1 for l in L if l['best_email'] and not l['consent_flag'] and not l['target_flag'])
info=[['Fettle Automation Studio - Chelmsford 5-mile lead sheet'],[''],['Source','OpenStreetMap export, 22 Dec 2026, centre 51.733356, 0.473237, radius 5 miles (8,047 m). Data under ODbL: credit OpenStreetMap contributors.'],['Places in export',1505],['Kept as independent SME leads',len(L)],['Excluded (chains, banks, NHS, charity shops, retail, etc.) - see Excluded sheet',len(D)],['Leads with an email',em],['Leads with an email that is not a personal-looking address',ok],['Leads with a website',sum(1 for l in L if l['website'])],['Website lookups done (step 2)',sum(1 for l in L if l['lookup_status'] not in('not in lookup batch','pending'))],[''],['How scored (my own untested heuristic)','Wave 1 = 3 pts, Wave 2 = 2, Wave 3 = 1; +2 email; +1 website; +1 phone. Tier A >= 7, B 5-6, C below.'],['Not in this data','Owner names, business size, verified emails, company numbers. OSM emails are whatever a mapper typed - not tested.'],['Staleness','Many OSM records were last checked in 2022. Confirm a business still trades before outreach.'],['Compliance (my understanding - verify with ICO/solicitor)','B2B cold email to limited companies on legitimate interest with sender ID + opt-out; sole traders need consent (see Consent flag); run TPS/CTPS before calls. WhatsApp and DMs stay OFF: columns are research only. Keep a suppression list; human reviews drafts before any send.'],['Known classification limits','Segment comes from OSM tags and can be wrong. Chain filter is brand-tag plus a name list, so a few chains remain and a few independents were dropped - check Excluded sheet.']]
for r in info:ws.append(r)
ws['A1'].font=Font(bold=True,size=14);ws.column_dimensions['A'].width=58;ws.column_dimensions['B'].width=110
for row in ws.iter_rows(min_row=3):
    row[0].font=Font(bold=True);row[1].alignment=Alignment(wrap_text=True)
sheet(wb.create_sheet('All leads'),L)
sheet(wb.create_sheet('Wave 1 priority'),sorted([l for l in L if l['wave']==1],key=lambda l:bool(l['target_flag'])))
sheet(wb.create_sheet('Email-ready'),[l for l in L if l['best_email'] and not l['consent_flag'] and not l['target_flag']])
sheet(wb.create_sheet('Consent needed'),[l for l in L if l['consent_flag']])
ws=wb.create_sheet('Segments');ws.append(['Segment','Wave','Leads','With email','With website'])
for s,n in seg.most_common():
    ls=[l for l in L if l['segment']==s];ws.append([s,ls[0]['wave'],n,sum(1 for l in ls if l['best_email']),sum(1 for l in ls if l['website'])])
for c in ws[1]:c.font=Font(bold=True)
ws.column_dimensions['A'].width=36
ws=wb.create_sheet('Excluded');ws.append(['Business','Segment guess','Why excluded'])
for d in D:ws.append([d['n'],d['seg'],d['reason']])
for c in ws[1]:c.font=Font(bold=True)
ws.column_dimensions['A'].width=44;ws.column_dimensions['C'].width=44
os.makedirs('/home/user/Fettle-Automation-Studio/leads',exist_ok=True)
wb.save('/home/user/Fettle-Automation-Studio/leads/chelmsford-5mi-leads-2026-12.xlsx')
print('saved',len(L),em,ok,{t:sum(1 for l in L if l['tier']==t) for t in 'ABC'})

import csv
rows=list(wb['All leads'].values)
with open('/home/user/Fettle-Automation-Studio/leads/chelmsford-5mi-leads-2026-12.csv','w',newline='') as f:csv.writer(f).writerows(rows)
w=[l for l in L if l['wave']==1];t=[l for l in w if not l['target_flag']]
for n,g in (('wave1',w),('wave1 real targets',t)):
    print(n,len(g),'email',sum(bool(l['best_email']) for l in g),'fb',sum(bool(l['facebook']) for l in g),'ig',sum(bool(l['instagram']) for l in g),'no email',sum(not l['best_email'] for l in g),'consent',sum(bool(l['consent_flag']) for l in g))
for s_ in wb:print(s_.title,s_.max_row-1)
print('site email differs from OSM:',[(l['name'],l['email_osm'],l['email_site']) for l in w if l['email_osm'] and l['email_site'] and l['email_site'].split(' ')[0] not in l['email_osm'].lower()])
