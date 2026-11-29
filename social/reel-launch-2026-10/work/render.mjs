import { chromium } from 'playwright-core';
import ffmpegPath from 'ffmpeg-static';
import { execFileSync } from 'child_process';
import fs from 'fs';
import { pathToFileURL } from 'url';

const mode = process.argv[2] || 'probe';
const DUR = 19.0, FPS = 30;
const DIR = process.cwd();

if (mode === 'mux') {
  // frames + audio.wav -> brag.mp4 ; then bake poster as frame 0
  execFileSync(ffmpegPath, ['-y','-framerate',String(FPS),'-i','frames/f%04d.png','-i','audio.wav',
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-preset','slow',
    '-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','brag.mp4'], { stdio:'inherit' });
  console.log('brag.mp4 done');
  process.exit(0);
}

const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport:{ width:1080, height:1920 }, deviceScaleFactor:1 });
const p = await ctx.newPage();
await p.goto(pathToFileURL(DIR + '/scene.html').href, { waitUntil:'load' });
await p.evaluate(() => document.fonts.ready);

async function shot(t, path){
  await p.evaluate((tt)=>window.seek(tt), t);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await p.screenshot({ path });
}

if (mode === 'probe'){
  fs.mkdirSync('probe', { recursive:true });
  const times = { '01_hook':1.3,'02_chip':2.9,'03_logo':4.0,'04_h1':6.1,'05_tiles':7.3,'06_pick':9.0,'07_brief':10.6,'08_notrick':12.2,'09_button':13.8,'10_honest':15.6,'11_cta':17.4,'12_url':18.5 };
  for (const [k,t] of Object.entries(times)) await shot(t, `probe/${k}.png`);
  console.log('probe done');
} else if (mode === 'poster'){
  const pt = Number(process.argv[3]||6.1);
  await shot(pt, 'brag.jpg');
  await shot(pt, 'frames/f0000.png');
  console.log('poster done @', pt);
} else {
  fs.mkdirSync('frames', { recursive:true });
  const N = Math.round(FPS*DUR);
  for (let i=0;i<N;i++){ await shot(i/FPS, `frames/f${String(i).padStart(4,'0')}.png`); if(i%60===0) console.log('frame',i,'/',N); }
  console.log('frames done', N);
}
await b.close();
