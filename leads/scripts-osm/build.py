import json,re,csv,math,collections
SRC='/root/.claude/uploads/288a9042-0150-53fa-acfd-1433b1dda918/1c18af92-export.geojson'
C=(51.733356,0.473237)
d=json.load(open(SRC))['features']
def dist(lat,lon):
    R=3958.8;p1,p2=math.radians(C[0]),math.radians(lat);dl=math.radians(lon-C[1]);dp=p2-p1
    a=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(a))
CHAINS=set(x.lower() for x in """tesco;asda;aldi;lidl;sainsbury;morrisons;co-op;the co-operative;waitrose;m&s;marks & spencer;mcdonald;kfc;subway;greggs;costa;starbucks;domino;pizza hut;burger king;nando;zizzi;prezzo;wagamama;five guys;boots;superdrug;specsavers;vision express;optical express;halfords;kwik fit;national tyres;hiq;ats euromaster;screwfix;toolstation;wickes;b&q;howdens;jewson;wolseley;city plumbing;travis perkins;topps tiles;ctd tiles;magnet;benchmarx;dunelm;next;primark;h&m;river island;jd sports;sports direct;tk maxx;homesense;matalan;argos;currys;halifax;hsbc;lloyds;natwest;barclays;santander;nationwide;tsb;metro bank;co-operative bank;william hill;ladbrokes;betfred;coral;paddy power;timpson;vodafone;o2;ee;three;sky;greene king;stonegate;wetherspoon;harvester;toby carvery;miller & carter;vintage inns;ember inns;chef & brewer;nicholson;pizzaexpress;taco bell;popeyes;wendy;pret;caffè nero;caffe nero;muffin break;savers;poundland;poundstretcher;home bargains;b&m;the works;card factory;clarks;schuh;office;claire;pandora;ernest jones;h.samuel;goldsmiths;warren james;fraser hart;hotel chocolat;lush;the body shop;l'occitane;rituals;ann summers;hays travel;tui;flight centre;trailfinders;virgin;john lewis;foyles;waterstones;whsmith;hmv;cex;specialized;evans cycles;cycles uk;oxfam;bhf;british heart foundation;barnardo;rspca;age uk;cancer research;salvation army;farleigh hospice;havens hospices;mydentist;bupa;kiddi caru;busy bees;bright horizons;nuffield;puregym;the gym;virgin active;anytime fitness;f45;trident;ford;mercedes;bmw;mini;audi;volkswagen;vauxhall;peugeot;nissan;toyota;land rover;bentley;lamborghini;tesla;shell;bp;esso;texaco;applegreen;londis;premier;spar;budgens;mccoll;morrisons daily;evri;screwfix;mountain warehouse;pets at home;pets corner;vets4pets;medivet;molly maid;savills;connells;haart;martin & co;belvoir;strutt & parker;leaders;nfu mutual;a-plan;howden;safestore;big yellow;hss;euro car parts;gsf;motor parts direct;cef;brewers;kent blaxill;eurocell;sharps;dfs;scs;furniture village;oak furnitureland;wren;dreams;bensons;and so to bed;tapi;carpetright;the range;iceland;farmfoods;food warehouse;sally beauty;fastsigns;mail boxes;wed2b;kaspa;wingstop;five guys;giggling squid;cote;côte;ask italian;las iguanas;turtle bay;bill's;cosy club;banana tree;mowgli;preto;ego;jamaica blue;bakers + baristas;coffee republic;puccino;wenzel;black sheep;walkabout;be at one;slug and lettuce;slug & lettuce;popworld;brewhouse;iceland;mobilebitz;imobile;mr clutch;halfords autocentre;formula one;national;autoglass;artis;medicare;gadget;the hot tub barn""".split(';'))
BADOP=('nhs','essex county council','chelmsford city council','essex partnership','government')
def tag(p,k):return (p.get(k) or p.get('contact:'+k) or '').strip()
def seg(p):
    a=p.get('amenity','');s=p.get('shop','');o=p.get('office','');h=p.get('healthcare','');c=p.get('craft','');sf=p.get('social_facility','')
    if a=='social_facility' and sf in('care_home','group_home','nursing_home','retirement_home','assisted_living') or h=='hospice':return 'Care homes / care'
    if a=='dentist' or h=='dentist':return 'Dentists / clinics / physio'
    if a in('clinic','doctors') or h in('clinic','alternative','physiotherapist','audiologist','podiatrist','rehabilitation'):return 'Dentists / clinics / physio'
    if o in('accountant','tax_advisor'):return 'Accountants / bookkeepers / tax'
    if o in('financial','financial_advisor','insurance'):return 'Financial advisers / insurance'
    if o=='lawyer':return 'Solicitors / conveyancers'
    if o=='estate_agent' or s=='estate_agent':return 'Estate / lettings / property'
    if o=='employment_agency':return 'Recruitment'
    if s in('hairdresser','beauty','massage','tattoo') or a=='spa' or p.get('leisure') in('fitness_centre','tanning_salon'):return 'Hair / beauty / spas / PTs'
    if a in('restaurant','cafe','pub','bar','fast_food'):return 'Hospitality'
    if s in('car_repair','car','car_parts','tyres') or a in('driving_school','car_wash'):return 'Garages / MOT / driving schools'
    if s in('trade','electrical','doityourself','tool_hire','hardware','paint','flooring','tiles','kitchen','bathroom_furnishing','carpet','window_blind','curtain','plant_hire') or c:return 'Trades / trade suppliers'
    if o in('company','construction_company','engineer','architect','surveyor','consulting','advertising_agency','graphic_design','research','security','coworking') or s in('wholesale','storage_rental','copyshop'):return 'Business services / SME offices'
    if a in('childcare','kindergarten'):return 'Childcare / nurseries'
    if s=='laundry' or s=='dry_cleaning':return 'Cleaning / laundry'
    if o in('taxi',) or 'removals' in (p.get('name','').lower()):return 'Logistics / transport'
    return 'Other retail / misc'
rows=[];dropped=collections.Counter()
for x in d:
    p=x['properties'];n=p.get('name','').strip();lon,lat=x['geometry']['coordinates']
    nl=n.lower()
    reason=None
    if any(k.startswith('disused') for k in p) and not p.get('shop') and not p.get('amenity') :reason='disused'
    if 'closed' in nl:reason='closed'
    if p.get('shop') in('charity','vacant','second_hand'):reason='charity/vacant'
    if p.get('amenity') in('bank','fuel','hospital','pharmacy','community_centre','post_office','veterinary'):reason='non-target (bank/fuel/hospital/pharmacy/vet)'
    if p.get('leisure')=='sports_centre' and not p.get('phone'):reason='club/sports facility'
    if p.get('office') in('government','ngo','charity','religion','newspaper','head'):reason='public/non-profit'
    if p.get('building') in('school',):reason='school'
    if p.get('shop') in('supermarket','convenience','mall','department_store','bookmaker','alcohol','frozen_food','variety_store','newsagent','pawnbroker','chemist','optician','mobile_phone','jewelry','clothes','shoes','gift','books','electronics','sports','toys','charity','cosmetics','houseware','interior_decoration','bakery','pastry','confectionery','deli','butcher','florist','hearing_aids','furniture','bed','garden_centre','pet','pet_grooming','art','music','musical_instrument','kiosk','camera','computer','games','fashion_accessories','health_food','outdoor','bicycle','motorcycle','farm','tailor','e-cigarette','erotic','fireplace','sewing','photo','locksmith','storage_rental','yes','watches','travel_agency','catalogue','stationery','party','baby_goods','wedding','weapons','perfumery','fishing','frame','lighting','textiles','pottery','pyrotechnics','dry_cleaning','laundry') and not reason:
        pass # keep for retail-other, filtered below
    chain=bool(p.get('brand') or p.get('brand:wikidata') or p.get('operator:wikidata')) or any(nl==c or nl.startswith(c+' ') or nl.startswith(c+"'") for c in CHAINS)
    op=(p.get('operator','')).lower()
    if any(b in op for b in BADOP):reason='public body'
    if not reason and chain:reason='chain / national brand'
    s=seg(p)
    if not reason and s=='Other retail / misc':reason='retail / not a target segment'
    if not reason and s=='Hospitality' : pass
    rows.append(dict(p=p,n=n,lat=lat,lon=lon,seg=s,reason=reason))
keep=[r for r in rows if not r['reason']]
for r in rows:
    if r['reason']:dropped[r['reason']]+=1
print(len(rows),len(keep));print(dropped)
print(collections.Counter(r['seg'] for r in keep))
json.dump([dict(n=r['n'],seg=r['seg'],lat=r['lat'],lon=r['lon'],p=r['p']) for r in keep],open('/tmp/claude-0/s/737003260754/scratchpad/osm2/keep.json','w'))
json.dump([dict(n=r['n'],reason=r['reason'],seg=r['seg']) for r in rows if r['reason']],open('/tmp/claude-0/s/737003260754/scratchpad/osm2/dropped.json','w'))
