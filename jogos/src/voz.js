// Voz em português para o rádio, o prático e o instrutor. Usa a voz do próprio aparelho, então
// funciona sem internet e nada é enviado para fora. Uma fala de cada vez: o rádio passa na frente.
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
const fila = []; let atual = null; let liberada = false; let relogio = 0;

export const temVoz = () => !!sint();
export const vozLigada = () => prefs.voz !== false;
export function trocarVoz() { prefs.voz = !vozLigada(); guardar(); if (!prefs.voz) calar(); return prefs.voz; }
// O iPhone só deixa falar depois de uma primeira fala dentro de um toque: esta é muda.
export function liberarVoz() { const s = sint(); if (!s || liberada) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'pt-BR'; s.getVoices(); s.speak(u); liberada = true; } catch { /* sem voz */ } }
export const falando = (papel) => !!atual && (!papel || atual.papel === papel) && performance.now() < atual.ate;
function proxima() {
  const s = sint(); if (!s || atual || !fila.length) return; const f = fila.shift(); atual = f;
  const u = new SpeechSynthesisUtterance(f.texto); f.u = u; u.lang = 'pt-BR'; const v = melhorVoz(s.getVoices()); if (v) { u.voice = v; u.lang = v.lang; } Object.assign(u, TOM[f.papel] ?? {});
  f.ate = performance.now() + 2500 + f.texto.length * 110; // se o aparelho não avisar que acabou, a fila anda assim mesmo
  const fim = () => { contextoDeAudio(); if (atual !== f) return; atual = null; /* a voz pode ter pausado o som do jogo */ clearTimeout(relogio); proxima(); };
  u.onend = fim; u.onerror = fim; clearTimeout(relogio); relogio = setTimeout(fim, f.ate - performance.now());
  try { s.resume(); s.speak(u); } catch { fim(); }
}
export function falar(texto, papel = 'radio') {
  const s = sint(); if (!s || !prefs.som || !vozLigada()) return; const t = paraFalar(texto); if (!t) return;
  for (let k = fila.length - 1; k >= 0; k--) if (fila[k].papel === papel) fila.splice(k, 1);
  const f = { texto: t, papel }; if (papel === 'radio') fila.unshift(f); else fila.push(f);
  if (atual && (atual.papel === papel || papel === 'radio')) { atual = null; clearTimeout(relogio); s.cancel(); }
  setTimeout(proxima, papel === 'radio' ? 320 : 60); // o chiado do rádio vem antes da voz
}
export function calar() { fila.length = 0; atual = null; clearTimeout(relogio); try { sint()?.cancel(); } catch { /* sem voz */ } }
