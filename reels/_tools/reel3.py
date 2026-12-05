import sys; sys.path.insert(0,'/home/user/Fettle-Automation-Studio/reels/_tools')
from build_html import *
b=''
b+=el('h h1',0.2,3.9,'top:480px','Before you hire an assistant,')
b+=el('h h1 gold',1.3,3.9,'top:790px','automate these five things.')
b+=el('sub',2.6,3.9,'top:1180px','Start with the admin that repeats.')
b+=el('h h2',4.2,24.5,'top:340px','Five jobs <span class="gold">to hand over.</span>')
items=[(5.0,'1','Invoice reminders','Before and after the due date'),
       (8.6,'2','New enquiries','Logged and acknowledged straight away'),
       (12.2,'3','Booking reminders','Cancelled slots offered to a waiting list'),
       (15.8,'4','Social post drafts','You approve every one'),
       (19.4,'5','A morning summary','Takings and spend, by email')]
tops=[640,800,960,1120,1280]
for i,(ti,n,tt,dd) in enumerate(items):
    b+=node(tops[i],n,tt,dd,ti,24.5,'panel','height:140px;')
    nxt=items[i+1][0] if i<4 else 23.0
    b+=el('',ti,nxt,f'left:96px;top:{tops[i]}px;width:888px;height:140px;border:4px solid var(--gold);border-radius:6px;pointer-events:none','')
b+=el('mono',20.0,24.5,'left:96px;top:1450px;font-size:26px;color:var(--muted)','Illustrative examples, not a full list')
b+=el('h h1',24.8,28.8,'top:560px','Start with a workflow.')
b+=el('sub',26.0,28.8,'top:840px','Then decide whether you still need the extra pair of hands.')
b+=el('sub',27.4,28.8,'top:1100px','A person stays in charge of every decision.')
b+=el('mono',29.2,None,'left:72px;top:420px;font-size:32px;color:var(--muted)','Want to know what to automate first?')
b+=el('h h1',29.5,None,'top:500px','Comment <span class="gold">FIVE</span>')
b+=el('sub',30.1,None,'top:790px','and we’ll send the full list.')
b+=el('cta',30.9,None,'left:72px;top:1000px;width:936px','Book a 30-minute<br>Hourback call')
b+=el('',31.7,None,'left:72px;top:1280px;width:936px;text-align:center;font-size:44px;font-weight:700','@fettle_automation')
b+=el('mono',32.1,None,'left:72px;top:1360px;width:936px;text-align:center;font-size:26px;color:var(--muted)','Link in bio')
build('/home/user/Fettle-Automation-Studio/reels/five-things/reel.html','Fettle reel: five things',35,b)
