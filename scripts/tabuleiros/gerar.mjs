// Gera as figuras dos tabuleiros de madeira (jogos/arte/{tab,xad,dam,rev,lig}-*.webp).
// Uso: PORT=4215 node scripts/servidor.mjs &  depois  node scripts/tabuleiros/gerar.mjs [filtro]
import { createRequire } from 'node:module';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const filtro = new RegExp(process.argv[2] ?? '.'); const tmp = mkdtempSync(join(tmpdir(), 'tab-'));
const b = await chromium.launch(); 
const abrir = async () => { const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERRO', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600))); await p.goto(`http://localhost:${process.env.PORTA ?? 4215}/scripts/tabuleiros/estudio.html?luzes=${process.env.LUZES ?? 48}`); await p.waitForFunction(() => document.title === 'pronto', null, { timeout: 30000 }); return p; };
const p0 = await abrir(); const fila = (await p0.evaluate(() => window.nomes)).filter((n) => filtro.test(n));
await Promise.all([p0, abrir(), abrir()].map(async (p) => { p = await p; for (let n = fila.shift(); n; n = fila.shift()) { const d = await p.evaluate((x) => window.fazer(x), n); writeFileSync(join(tmp, `${n}.png`), Buffer.from(d.split(',')[1], 'base64')); } }));
await b.close();
execFileSync('python3', ['-c', `
import glob,os,sys
from PIL import Image
for f in glob.glob(sys.argv[1]+'/*.png'):
    n=os.path.basename(f)[:-4]; im=Image.open(f)
    if not n.startswith('tab'): im=im.resize((176,round(176*im.height/im.width)),Image.LANCZOS)
    elif n!='tab-lig4': im=im.convert('RGB')
    im.save('jogos/arte/'+n+'.webp',quality=86 if not n.startswith('tab') else 78,method=6); print(n,os.path.getsize('jogos/arte/'+n+'.webp'))
`, tmp], { stdio: 'inherit' });
rmSync(tmp, { recursive: true });
