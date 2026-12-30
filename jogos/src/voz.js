// Voz em português para o rádio, o prático e o instrutor. As falas já vêm gravadas com uma voz natural
// (scripts/voz); a voz do próprio aparelho fica só para o que não tem gravação. Nada é enviado para
// fora. Uma fala de cada vez: o rádio passa na frente.
import { prefs, guardar } from './dados.js';
import { contextoDeAudio } from './som.js';

const sint = () => (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null);
const NUM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
// O texto da tela, do jeito que se lê em voz alta: sem figurinhas, e "pista 09" vira "pista zero nove".
export function paraFalar(t) {
  return String(t).replace(/<[^>]*>/g, ' ').replace(/\b(pista|cabeceira|raia)( \w+)? (\d)(\d)\b/gi, (_, p, m, a, b) => `${p}${m ?? ''} ${NUM[a]} ${NUM[b]}`)
    .replace(/(\d)\s*°/g, '$1 graus').replace(/(\d)\s*[×x](?=\W|$)/g, '$1 vezes').replace(/\bPAPI\b/g, 'papi').replace(/\b[A-ZÀ-Ú]{4,}\b/g, (m) => m.toLowerCase())
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}“”"()*_]/gu, ' ').replace(/\s+/g, ' ').replace(/ ([,.!?:;])/g, '$1').trim();
}
// A melhor voz em português do aparelho: brasileira primeiro e, entre elas, as de qualidade maior.
export function melhorVoz(vozes) {
  const nota = (v) => { const l = v.lang.replace('_', '-').toLowerCase(); return (l === 'pt-br' ? 100 : l.startsWith('pt') ? 50 : -999) + (/premium|enhanced|aprimorad|neural|natural/i.test(`${v.name} ${v.voiceURI}`) ? 20 : 0) + (/luciana|google|francisca/i.test(v.name) ? 8 : 0) - (/eloquence|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(`${v.name} ${v.voiceURI}`) ? 15 : 0); };
  return [...vozes].filter((v) => nota(v) > 0).sort((a, b) => nota(b) - nota(a))[0] ?? null;
}
const TOM = { radio: { pitch: 0.85, rate: 1.05 }, instrutor: { pitch: 1.05, rate: 1.03 }, bordo: { pitch: 1.15, rate: 1.05 } };
// ---------- As gravações ----------
// Cada papel é uma das duas vozes gravadas, mais aguda (criança, bichinho) ou mais grave (vovô, coruja).
export const VOZ_DE = { radio: 'alex', instrutor: 'dora', bordo: 'dora', homem: 'alex', vovo: 'alex', reporter: 'alex', vilao: 'alex', mulher: 'dora', crianca: 'dora', coruja: 'dora', juiza: 'dora', narrador: 'dora', mascote: 'dora', bicho: 'dora' };
const TAXA = { vovo: 0.9, reporter: 1.05, vilao: 1.17, crianca: 1.13, coruja: 0.93, juiza: 0.87, mascote: 1.18, bicho: 1.27 };
// O vento muda a cada voo: fica só na tela, a voz diz o resto.
const semVento = (t) => t.replace(/, vento (calmo|\d+ graus \d+ nós)(?=[,.])/g, '');
export function frasesDe(texto, papel = 'radio') { return semVento(paraFalar(texto)).split(/(?<=[.!?…])\s+/).filter((f) => /[\p{L}\d]/u.test(f)).map((f) => ({ chave: `${VOZ_DE[papel] ?? 'dora'}:${f}`, texto: f })); }
const pacotes = {}; const prontos = new Map(); let tocando = null;
// Um arquivo por jogo: uma lista (onde cada frase começa) e todos os sons, um depois do outro.
const PARES = new Set(['navio', 'voo']);
export function carregarFalas(jogo) {
  return (pacotes[jogo] ??= (async () => {
    if (!PARES.has(jogo)) { // arquivo único: tamanho da lista (4 bytes), a lista e os sons
      const r = await fetch(new URL(`../vozes/${jogo}.voz`, import.meta.url)); if (!r.ok) throw new Error('sem gravações'); const b = await r.arrayBuffer(); const n = new DataView(b).getUint32(0, true);
      pacotes[jogo].falas = { l: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), d: b.slice(4 + n) }; return true;
    }
    const base = new URL(`../vozes/${jogo}`, import.meta.url).href; const [l, d] = await Promise.all([fetch(`${base}.json`).then((r) => (r.ok ? r.json() : null)), fetch(`${base}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null))]);
    if (!l || !d) throw new Error('sem gravações'); pacotes[jogo].falas = { l, d }; return true;
  })().catch(() => { delete pacotes[jogo]; return false; }));
}
// Esquece os arquivos com esse começo de nome que não estão na lista (as cidades do caso anterior).
export function soltarFalas(comeco, manter = []) { for (const k of Object.keys(pacotes)) if (k.startsWith(comeco) && !manter.includes(k)) delete pacotes[k]; }
const chegando = () => Object.values(pacotes).filter((p) => !p.falas); // arquivos ainda sendo baixados
const gravada = (chave) => { for (const p of Object.values(pacotes)) { const q = p.falas?.l[chave]; if (q) return { d: p.falas.d, i: q[0], n: q[1] }; } return null; };
async function som_(c, chave) {
  if (prontos.has(chave)) return prontos.get(chave); const g = gravada(chave); if (!g) return null;
  const b = await new Promise((ok, erro) => { const p = c.decodeAudioData(g.d.slice(g.i, g.i + g.n), ok, erro); p?.catch?.(erro); }); prontos.set(chave, b); if (prontos.size > 40) prontos.delete(prontos.keys().next().value); return b;
}
export const temGravacao = (texto, papel) => frasesDe(texto, papel).filter((f) => gravada(f.chave));
// Toca as frases gravadas em seguida. O rádio ganha um filtro leve de rádio.
async function tocarGravacao(f, frases, fim) {
  const c = contextoDeAudio(); if (!c) return fim(); const bs = []; try { for (const q of frases) bs.push(await som_(c, q.chave)); } catch { /* arquivo estragado: usa o que deu */ }
  if (atual !== f) return; const L = bs.map((b, k) => b && { b, taxa: frases[k].taxa ?? 1 }).filter(Boolean); if (!L.length) return fim();
  const g = c.createGain(); g.gain.value = f.papel === 'radio' ? 1.15 : 1; let entra = g;
  if (f.papel === 'radio') { const a = c.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 260; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 4600; a.connect(b).connect(g); entra = a; }
  g.connect(c.destination); let t = c.currentTime + 0.03; const nos = L.map(({ b, taxa }) => { const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = taxa; s.connect(entra); s.start(t); t += b.duration / taxa + 0.16; return s; });
  tocando = { nos, g }; const dura = t - c.currentTime; f.ate = performance.now() + dura * 1000 + 600; clearTimeout(relogio); relogio = setTimeout(fim, dura * 1000 + 500); nos.at(-1).onended = () => { if (atual === f) fim(); };
}
function parar() { if (!tocando) return; const q = tocando; tocando = null; for (const s of q.nos) { s.onended = null; try { s.stop(); } catch { /* já parou */ } } try { q.g.disconnect(); } catch { /* nada */ } }

const fila = []; let atual = null; let liberada = false; let relogio = 0;

export const temVoz = () => !!sint() || Object.keys(pacotes).length > 0;
export const vozLigada = () => prefs.voz !== false;
export function trocarVoz() { prefs.voz = !vozLigada(); guardar(); if (!prefs.voz) calar(); return prefs.voz; }
// O iPhone só deixa falar depois de uma primeira fala dentro de um toque: esta é muda.
export function liberarVoz() { const s = sint(); if (!s || liberada) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'pt-BR'; s.getVoices(); s.speak(u); liberada = true; } catch { /* sem voz */ } }
export const falando = (papel) => !!atual && (!papel || atual.papel === papel) && performance.now() < atual.ate;
function proxima() {
  const s = sint(); if (atual || !fila.length) return; const f = fila.shift(); atual = f;
  const g = temGravacao(f.original, f.papel); if (g.length) { f.ate = performance.now() + 20000; tocarGravacao(f, g, () => { if (atual !== f) return; parar(); atual = null; clearTimeout(relogio); proxima(); }); return; }
  // a gravação ainda está chegando: espera até 5 segundos antes de usar a voz do aparelho
  if (!f.esperou && chegando().length) { f.esperou = true; f.ate = performance.now() + 5200; const volta = () => { if (atual !== f) return; clearTimeout(relogio); atual = null; fila.unshift(f); proxima(); }; clearTimeout(relogio); relogio = setTimeout(volta, 5000); Promise.all(chegando()).then(volta); return; }
  if (!s) { atual = null; proxima(); return; }
  const u = new SpeechSynthesisUtterance(f.texto); f.u = u; u.lang = 'pt-BR'; const v = melhorVoz(s.getVoices()); if (v) { u.voice = v; u.lang = v.lang; } Object.assign(u, TOM[f.papel] ?? {});
  f.ate = performance.now() + 2500 + f.texto.length * 110; // se o aparelho não avisar que acabou, a fila anda assim mesmo
  const fim = () => { contextoDeAudio(); if (atual !== f) return; atual = null; /* a voz pode ter pausado o som do jogo */ clearTimeout(relogio); proxima(); };
  u.onend = fim; u.onerror = fim; clearTimeout(relogio); relogio = setTimeout(fim, f.ate - performance.now());
  try { s.resume(); s.speak(u); } catch { fim(); }
}
export function falar(texto, papel = 'radio') {
  const s = sint(); if ((!s && !chegando().length && !temGravacao(texto, papel).length) || !prefs.som || !vozLigada()) return; const t = paraFalar(texto); if (!t) return;
  for (let k = fila.length - 1; k >= 0; k--) if (fila[k].papel === papel) fila.splice(k, 1);
  const f = { texto: t, original: texto, papel }; if (papel === 'radio') fila.unshift(f); else fila.push(f);
  if (atual && (atual.papel === papel || papel === 'radio')) { atual = null; clearTimeout(relogio); parar(); s?.cancel(); }
  setTimeout(proxima, papel === 'radio' ? 320 : 60); // o chiado do rádio vem antes da voz
}
// Conta uma cena: lista de [papel, texto], um depois do outro. Usa só o que está gravado; sem gravação
// (ou com a voz desligada) fica quieto. A promessa termina com true quando a voz acaba de falar.
export function contar(partes, papel = 'conta') {
  if (!prefs.som || !vozLigada()) return Promise.resolve(false); calar();
  const f = { papel, ate: performance.now() + 9000 }; atual = f;
  return new Promise((ok) => {
    f.fim = ok; const acaba = (falou) => { if (atual !== f) return; parar(); atual = null; clearTimeout(relogio); ok(falou); };
    const vai = () => { if (atual !== f || f.foi) return; f.foi = true; const frases = partes.flatMap(([p, t]) => frasesDe(t, p).filter((q) => gravada(q.chave)).map((q) => ({ ...q, taxa: TAXA[p] ?? 1 }))); if (!frases.length) return acaba(false); f.ate = performance.now() + 20000; tocarGravacao(f, frases, () => acaba(true)); };
    if (chegando().length) { setTimeout(vai, 3000); Promise.all(chegando()).then(vai); } else vai();
  });
}
export function calar() { fila.length = 0; const era = atual; atual = null; era?.fim?.(false); clearTimeout(relogio); parar(); try { sint()?.cancel(); } catch { /* sem voz */ } }
