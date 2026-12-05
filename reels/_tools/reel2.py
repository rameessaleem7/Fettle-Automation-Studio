import sys; sys.path.insert(0,'/home/user/Fettle-Automation-Studio/reels/_tools')
from build_html import *
b=''
# hook
b+=el('h h1',0.2,3.9,'top:520px','Everyone says automate your admin.')
b+=el('h h1 gold',1.3,3.9,'top:870px','Nobody shows you how.')
b+=el('sub',2.5,3.9,'top:1200px','So here is every step.')
# steps
b+=el('h h2',4.2,21.5,'top:340px','Take a <span class="gold">new enquiry.</span>')
b+=el('mono',4.6,21.5,'left:96px;top:600px;font-size:26px;color:var(--muted)','Example: a fictional home-improvement firm')
steps=[(5.0,'1','Someone fills in your form','On your website, by email or message'),
       (8.6,'2','It is logged automatically','No typing it in twice'),
       (12.2,'3','Acknowledged straight away','Example: within a minute'),
       (15.8,'4','Passed to a named person','With reminders until someone replies')]
tops=[700,880,1060,1240]
for i,(ti,n,tt,dd) in enumerate(steps):
    kind='card' if i==3 else 'panel'
    st='border-color:var(--gold);border-width:3px;' if i==3 else ''
    b+=node(tops[i],n,tt,dd,ti,21.5,kind,st)
    if i<3: b+=link(tops[i]+132,48,ti+0.5,21.5)
b+=el('mono',16.6,21.5,'left:96px;top:1420px;font-size:28px;color:var(--muted)','A person stays in charge of every decision.')
# before / after
b+=el('h h2',21.9,28.8,'top:340px','Before and <span class="gold">after.</span>')
b+=el('card side',22.8,28.8,'left:72px;top:720px;background:#cfcec9;color:#7a797a;box-shadow:none','<h4 class="mono">Before</h4><ul><li>Typed in by hand</li><li>Replied to tomorrow</li><li>Easy to forget</li></ul>')
b+=el('',23.6,28.8,'left:538px;top:720px;width:4px;height:680px;background:linear-gradient(var(--gold),var(--gold2))','')
b+=el('panel side',24.0,28.8,'left:540px;top:720px;border-color:var(--gold)','<h4 class="mono" style="color:var(--gold2)">After</h4><ul><li>Logged for you</li><li>Acknowledged straight away</li><li>Assigned to a person</li></ul>')
# tagline
b+=el('h h1',29.0,33.2,'top:600px','Four steps.')
b+=el('h h1 gold',29.9,33.2,'top:830px','No re-typing.')
b+=el('sub',31.0,33.2,'top:1110px','Nothing left sitting in an inbox.')
# CTA
b+=el('mono',33.5,None,'left:72px;top:420px;font-size:32px;color:var(--muted)','Want this set up for your business?')
b+=el('h h1',33.8,None,'top:500px','Comment <span class="gold">ENQUIRY</span>')
b+=el('sub',34.4,None,'top:790px','and we’ll send the steps.')
b+=el('cta',35.2,None,'left:72px;top:1000px;width:936px','Book a 30-minute<br>Hourback call')
b+=el('',36.0,None,'left:72px;top:1280px;width:936px;text-align:center;font-size:44px;font-weight:700','@fettle_automation')
b+=el('mono',36.4,None,'left:72px;top:1360px;width:936px;text-align:center;font-size:26px;color:var(--muted)','Link in bio')
build('/home/user/Fettle-Automation-Studio/reels/enquiry-reply/reel.html','Fettle reel: enquiry reply',39,b)
