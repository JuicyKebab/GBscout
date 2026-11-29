import fs from 'fs';
const SR = 44100, DUR = 19.0, N = Math.round(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const nf = (s)=>440*Math.pow(2,s/12);
// key: A major
const pad = [nf(-24), nf(-17), nf(-12), nf(-5)];
const padBright = [nf(-12), nf(-5), nf(0), nf(4)];

function addPad(freqs, start, len, amp){
  const s0=Math.floor(start*SR), s1=Math.min(N,Math.floor((start+len)*SR));
  for(let i=s0;i<s1;i++){ const t=(i-s0)/SR; const swell=0.6+0.4*Math.sin(2*Math.PI*0.12*t - Math.PI/2);
    let v=0; for(const f of freqs){ v+=Math.sin(2*Math.PI*f*t)+0.3*Math.sin(2*Math.PI*f*2*t); }
    v/=freqs.length; const fade=Math.min(1,t/1.0)*Math.min(1,(len-t)/1.0);
    const s=amp*swell*fade*v; L[i]+=s*0.95; R[i]+=s; }
}
function kick(start, amp){
  const s0=Math.floor(start*SR), len=0.14, s1=Math.min(N,s0+Math.floor(len*SR));
  for(let i=s0;i<s1;i++){ const t=(i-s0)/SR; const f=55*Math.pow(0.5,t*18)+40; const e=Math.exp(-t*22); const v=amp*e*Math.sin(2*Math.PI*f*t); L[i]+=v; R[i]+=v; }
}
function pluck(freq, start, amp){
  const s0=Math.floor(start*SR), len=0.5, s1=Math.min(N,s0+Math.floor(len*SR));
  for(let i=s0;i<s1;i++){ const t=(i-s0)/SR; const e=Math.exp(-t*7); const v=amp*e*(Math.sin(2*Math.PI*freq*t)+0.3*Math.sin(2*Math.PI*freq*2*t)); L[i]+=v*0.9; R[i]+=v; }
}
function whoosh(start, amp){
  const s0=Math.floor(start*SR), len=0.45, s1=Math.min(N,s0+Math.floor(len*SR));
  let lp=0;
  for(let i=s0;i<s1;i++){ const t=(i-s0)/SR; const e=Math.sin(Math.PI*clamp(t/len,0,1)); const nz=(Math.random()*2-1); lp=lp*0.75+nz*0.25; const v=amp*e*lp; L[i]+=v; R[i]+=v*0.9; }
}
function chime(baseFreq, start, amp){
  const parts=[[1,1],[2,0.6],[3,0.35],[4.2,0.2],[5.4,0.12]];
  const s0=Math.floor(start*SR), len=1.6, s1=Math.min(N,s0+Math.floor(len*SR));
  for(let i=s0;i<s1;i++){ const t=(i-s0)/SR; let v=0; for(const [h,a] of parts){ v+=a*Math.sin(2*Math.PI*baseFreq*h*t)*Math.exp(-t*(2+h*0.6)); } const s=amp*v; L[i]+=s; R[i]+=s*0.95; }
}
function thud(start, amp){ // soft low alert for the fee reveal
  const s0=Math.floor(start*SR), len=0.5, s1=Math.min(N,s0+Math.floor(len*SR));
  for(let i=s0;i<s1;i++){ const t=(i-s0)/SR; const f=90*Math.pow(0.5,t*6); const e=Math.exp(-t*7); const v=amp*e*Math.sin(2*Math.PI*f*t); L[i]+=v; R[i]+=v; }
}

// --- arrangement (cuts: 3.25 / 6.7 / 11.1 / 14.3 / 16.5) ---
addPad(pad, 0.0, 16.6, 0.10);
addPad(padBright, 16.4, 2.6, 0.13);
// beat pulse: light in hook, builds through product, eases on honest, lift on CTA
for(let b=0;b*0.5<18.7;b++){ const t=b*0.5; let amp=0;
  if(t>=1.0&&t<6.7)amp=0.09; if(t>=6.7&&t<14.3)amp=0.17; if(t>=14.3&&t<16.5)amp=0.10; if(t>=16.5)amp=0.13;
  if(amp>0) kick(t, amp); }
// arpeggio during product beat
const arp=[nf(0),nf(4),nf(7),nf(11)];
for(let i=0;i*0.25<14.2;i++){ const t=6.9+i*0.25; if(t>=6.9&&t<14.2) pluck(arp[i%arp.length], t, 0.05); }
// transitions
[3.25,6.7,11.1,14.3,16.5].forEach(t=>whoosh(t-0.12, 0.09));
// hook question = soft low thud (curiosity beat)
thud(2.05, 0.12);
// bright chimes on the good moments
chime(nf(12), 4.35, 0.18);   // reveal (high A)
chime(nf(16), 10.9, 0.16);   // ranking settled (C#)
chime(nf(19), 16.75, 0.19);  // CTA sparkle (E)

// master: soft limit + fade tail
for(let i=0;i<N;i++){ const fo = i> N-0.4*SR ? (N-i)/(0.4*SR) : 1; L[i]=Math.tanh(L[i]*1.1)*0.9*fo; R[i]=Math.tanh(R[i]*1.1)*0.9*fo; }

const bps=2, ch=2, dataLen=N*ch*bps;
const buf=Buffer.alloc(44+dataLen);
buf.write('RIFF',0); buf.writeUInt32LE(36+dataLen,4); buf.write('WAVE',8);
buf.write('fmt ',12); buf.writeUInt32LE(16,16); buf.writeUInt16LE(1,20); buf.writeUInt16LE(ch,22);
buf.writeUInt32LE(SR,24); buf.writeUInt32LE(SR*ch*bps,28); buf.writeUInt16LE(ch*bps,32); buf.writeUInt16LE(16,34);
buf.write('data',36); buf.writeUInt32LE(dataLen,40);
let o=44; for(let i=0;i<N;i++){ for(const s of [L[i],R[i]]){ const x=Math.max(-1,Math.min(1,s)); buf.writeInt16LE((x*32767)|0,o); o+=2; } }
fs.writeFileSync('audio.wav', buf);
console.log('audio.wav', (dataLen/1e6).toFixed(1)+'MB');
