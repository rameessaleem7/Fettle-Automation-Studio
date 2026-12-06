// Usage: NODE_PATH=$(npm root -g) node check.js <reel.html>
// Fails (exit 1) on: overflow/overlap/off-screen text, text under 28px, missing Geist, brand-rule lint errors.
const {chromium}=require('playwright');const path=require('path');
(async()=>{
 const file=path.resolve(process.argv[2]);const errors=[],warnings=[];
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('file://'+file);await p.evaluate(()=>document.fonts.ready);
 const geist=await p.evaluate(()=>document.fonts.check('700 40px Geist')&&document.fonts.check('400 28px "Geist Mono"'));
 if(!geist)errors.push('Geist fonts did not load');
 const scenes=await p.evaluate(()=>window.SCENES);
 for(const s of scenes){
  const t=s.type==='cta'?s.end-0.3:s.end-0.7;
  const res=await p.evaluate(({id,t})=>{
   render(t);const root=document.getElementById(id);const out=[];
   const eff=e=>{let o=1;for(let n=e;n&&n!==document.body;n=n.parentElement)o*=parseFloat(getComputedStyle(n).opacity);return o};
   if(root.scrollHeight>root.clientHeight+2)out.push(`scene content taller than its box (${root.scrollHeight}>${root.clientHeight})`);
   const texts=[...root.querySelectorAll('*')].filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&eff(e)>0.5);
   const rects=[];
   for(const e of texts){
    const cs=getComputedStyle(e),r=e.getBoundingClientRect(),label=(e.textContent||'').trim().slice(0,40);
    if(parseFloat(cs.fontSize)<28)out.push(`font ${cs.fontSize} under 28px: "${label}"`);
    if(r.left<0||r.right>1080||r.bottom>1560)out.push(`outside safe area: "${label}" (${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)})`);
    if(e.scrollWidth>e.clientWidth+2&&cs.display!=='inline')out.push(`horizontal overflow: "${label}"`);
    rects.push({e,r,label});
   }
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
    const a=rects[i],c=rects[j];if(a.e.contains(c.e)||c.e.contains(a.e))continue;
    const w=Math.min(a.r.right,c.r.right)-Math.max(a.r.left,c.r.left),h=Math.min(a.r.bottom,c.r.bottom)-Math.max(a.r.top,c.r.top);
    if(w>6&&h>6)out.push(`text overlap: "${a.label}" and "${c.label}"`);
   }
   return out;
  },{id:s.id,t});
  res.forEach(m=>errors.push(`[${s.id} ${s.type} @${t.toFixed(1)}s] ${m}`));
 }
 const text=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
 const must=['Book a 30-minute Hourback call','Illustrative example'];
 must.forEach(m=>{if(!text.toLowerCase().includes(m.toLowerCase()))errors.push(`missing required text: "${m}"`)});
 const bad=[[/[£$€]\s?\d/,'price/currency figure'],[/(?<!hands-)\bfree\b(?! up)|\b(cheap|discount|per month|per year)\b/i,'pricing/cost wording ("free up" and "hands-free" are allowed)'],[/guarantee/i,'guarantee claim'],[/\b100\s?%/,'100% claim'],
  [/whatsapp|openai|chatgpt|linkedin|zapier|claude|gemini|facebook|tiktok/i,'unapproved brand name'],
  [/\b(organi[zs]e|color|center|analy[zs]e|customi[zs]e|favorite|behavior|optimi[zs]e)\b/i,'possible US spelling (check British form)'],[/lorem|ipsum|placeholder|todo|\[x\]/i,'placeholder text'],[/[*`#]|\\s_|_\\s|&amp;|&lt;|&gt;|<\/?[a-z]/i,'stray markup characters on screen']];
 for(const [re,label] of bad){const g=new RegExp(re.source,re.flags.replace('g','')+'g');const ms=[...new Set([...text.matchAll(g)].map(m=>m[0]))];for(const m of ms){(label.startsWith('possible')?warnings:errors).push(`${label}: "${m}"`)}}
 const nums=[...new Set((text.match(/\b\d[\d,.]*\b/g)||[]))];
 if(nums.length)warnings.push('numbers on screen - confirm each is illustrative or sourced: '+nums.join(', '));
 await b.close();
 console.log(JSON.stringify({errors,warnings},null,1));
 process.exit(errors.length?1:0);
})();
