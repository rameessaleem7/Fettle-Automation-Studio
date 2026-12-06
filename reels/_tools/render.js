// Usage: NODE_PATH=$(npm root -g) node reels/_tools/render.js <reel-folder-name> <seconds> [out.mp4]
// Renders reels/<folder>/reel.html (driven by window.render(t)) at 1080x1920, 24fps,
// muxes reels/<folder>/soundtrack.wav (if present), writes fettle-<folder>-reel-with-sound.mp4.
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');const path=require('path');
(async()=>{
 const [,,dir,Tstr,outArg]=process.argv; if(!dir||!Tstr){console.error('usage: render.js <folder> <seconds> [out.mp4]');process.exit(1);}
 const FPS=24,T=parseFloat(Tstr),N=Math.round(FPS*T);
 const R=path.resolve(__dirname,'..',dir)+'/'; const wav=R+'soundtrack.wav';
 const out=outArg||R+`fettle-${dir}-reel-with-sound.mp4`;
 const args=['-v','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-'];
 if(fs.existsSync(wav)) args.push('-i',wav,'-map','0:v','-map','1:a','-c:a','aac','-b:a','160k','-shortest');
 args.push('-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium','-r',String(FPS),'-movflags','+faststart',out);
 const ff=spawn('ffmpeg',args,{stdio:['pipe','inherit','inherit']});
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('file://'+R+'reel.html');await p.evaluate(()=>document.fonts.ready);
 for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);const buf=await p.screenshot({type:'jpeg',quality:95});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('wrote',out);
})();
