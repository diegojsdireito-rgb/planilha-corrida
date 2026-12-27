// Quadros da Antonella 3D para o Detetive: servidor na raiz (PORT=4173 node scripts/servidor.mjs), depois node pose.cjs <pasta>; montar.py <pasta> junta em WebP.
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log(e));await p.goto('http://localhost:4173/scripts/tripo/poses/pose.html');await p.waitForFunction(()=>document.title==='ok',null,{timeout:30000});
const cl=Object.fromEntries(await p.evaluate(()=>window.clips));console.log(cl);const out=process.argv[2];
for(const [n,clip,ang,N] of [['parada','parada',-12,10],['acenar','acenar',-8,14],['dancar','dancar',0,16],['correr','correr',62,12],['pular','pular',-10,10]]){for(let i=0;i<N;i++){fs.writeFileSync(`${out}/${n}-${String(i).padStart(2,'0')}.png`,Buffer.from(await p.evaluate(([c,t,a])=>quadro(c,t,a),[clip,cl[clip]*i/N,ang]),'base64'));}}
await b.close()})()
