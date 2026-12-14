// Tela do Detetive pelo Mundo: escolha da viagem (Brasil ou Mundo), investigação em cada
// cidade (três lugares com testemunhas), mapa com o avião, caderno de suspeitos e a captura.
import { el } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import { retrato } from '../personagem.js';
import * as dt from '../detetive.js';

export const INFO = {
  id: 'detetive',
  nome: 'Detetive pelo Mundo',
  descricao: 'Siga as pistas e pegue o trapalhão',
  solo: true,
  rotuloNivel: 'Nível do próximo caso',
  regras: [
    'Um trapalhão do Bando da Bagunça roubou um tesouro e fugiu! Escolha a viagem: 🇧🇷 Brasil (as capitais) ou 🌎 Mundo (cidades famosas).',
    'Em cada cidade, investigue os três lugares: as testemunhas contam para onde o trapalhão foi (comidas, festas, monumentos, bandeiras, moedas…) e às vezes como ele é.',
    'Toque em ✈️ Viajar e escolha a próxima cidade no mapa. Se ninguém viu nada por lá, você errou o caminho: volte e leia as pistas de novo.',
    'Investigar gasta 2 horas e voar gasta 5. Se o prazo acabar, o trapalhão escapa.',
    'Anote no 📒 Caderno o que as testemunhas contaram sobre o trapalhão. Quando sobrar um suspeito só, sai o mandado de prisão.',
    'Na última cidade, as testemunhas avisam que ele está perto: ache o esconderijo. Com o mandado certo, ele vai preso; sem mandado ou com o mandado errado, ele foge.',
    'Fácil: 3 cidades e pistas diretas. Médio: 5 cidades. Difícil: 7 cidades, pistas que pedem mais conhecimento e prazo mais justo.',
    'Caso resolvido dá moedas 🪙 (20, 35 ou 50, conforme o nível) e figurinhas das cidades no 📔 Álbum de viagens.',
  ],
};

export const ICONE = '<svg viewBox="0 0 12 12"><defs><radialGradient id="dt-ic-g" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#7fd3ff"/><stop offset="1" stop-color="#1f78d1"/></radialGradient></defs><rect width="12" height="12" rx="2" fill="#fff1c9"/><circle cx="5" cy="5.2" r="3.7" fill="url(#dt-ic-g)"/><path d="M3 3.2c.9.2 1.3.9 1 1.6-.3.6.4 1 .9 1.4.4.4.1 1.2-.4 1.6M6.2 2c.3.7 1.2.6 1.6 1.2.3.5-.2 1 .3 1.5" fill="none" stroke="#5fc26a" stroke-width=".9" stroke-linecap="round"/><circle cx="7.1" cy="6.9" r="2.6" fill="#fff" fill-opacity=".35" stroke="#5b3a26" stroke-width=".8"/><path d="M8.9 8.8 10.8 10.7" stroke="#5b3a26" stroke-width="1.2" stroke-linecap="round"/><path d="M6 6.1a1.3 1.3 0 0 1 1.3-.9" fill="none" stroke="#fff" stroke-width=".4" stroke-linecap="round"/></svg>';

export function resumo() {
  const n = dt.casosResolvidos(prefs.historico);
  const a = dt.album(prefs.historico);
  const fig = a.brasil.size + a.mundo.size;
  const total = dt.CIDADES.brasil.length + dt.CIDADES.mundo.length;
  return {
    cartao: n ? `<b>${n}</b> ${n === 1 ? 'caso resolvido' : 'casos resolvidos'} · ${fig} 📔` : 'Nenhum caso ainda',
    placar: `<span class="lado"><span class="avatar voce">🕵️</span>Casos <span class="num">${n}</span></span><span class="x">·</span><span class="lado">Figurinhas <span class="num">${fig}/${total}</span></span>`,
    painel: { valor: `${n}`, rotulo: n === 1 ? 'caso resolvido' : 'casos resolvidos', sub: `${fig} de ${total} figurinhas no álbum` },
  };
}

// ---------- Arte ----------

let serie = 0;
const reduzido = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const nuvem = (x, y, s = 1) => `<g fill="#fff" opacity=".9" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="12" ry="5"/><ellipse cx="7" cy="-3" rx="8" ry="6"/><ellipse cx="-6" cy="-2" rx="6" ry="4"/></g>`;
const mar = (y = 86) => `<path d="M0 ${y} H200 V110 H0Z" fill="#3aa0e8"/><path d="M0 ${y + 4} q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#bfe6ff" stroke-width="1.2" opacity=".8"/>`;
const grama = (y = 88, c = '#7cc96b') => `<path d="M0 ${y} Q50 ${y - 5} 100 ${y} T200 ${y} V110 H0Z" fill="${c}"/>`;
const areia = (y = 90) => `<path d="M0 ${y} Q60 ${y - 4} 120 ${y} T200 ${y - 1} V110 H0Z" fill="#f3d9a0"/>`;
const coqueiro = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q2 -14 6 -26" fill="none" stroke="#8d5a2b" stroke-width="2.4"/><g fill="#3fae4f"><path d="M6 -26 q-12 -4 -18 4 q8 -6 18 -4Z"/><path d="M6 -26 q12 -5 18 3 q-8 -6 -18 -3Z"/><path d="M6 -26 q-4 -10 -14 -10 q8 2 14 10Z"/><path d="M6 -26 q6 -10 16 -8 q-9 1 -16 8Z"/></g></g>`;
const arvore = (x, y, s = 1, c = '#3f9e4f') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.2" y="-8" width="2.4" height="8" fill="#8d5a2b"/><circle cx="0" cy="-12" r="7" fill="${c}"/><circle cx="-4" cy="-9" r="4.5" fill="${c}"/><circle cx="4" cy="-9" r="4.5" fill="${c}"/></g>`;
const janelas = (x, y, w, h, c = '#ffe9a8') => { let s = ''; for (let j = y + 3; j < y + h - 3; j += 6) for (let i = x + 2; i < x + w - 3; i += 5) s += `<rect x="${i}" y="${j}" width="2.4" height="3" fill="${c}"/>`; return s; };

// Cada monumento é desenhado numa caixa de 200 × 110 com o chão perto de y = 88.
const MONUMENTOS = {
  cristo: () => `${mar(92)}<path d="M20 110 Q60 40 100 34 Q140 40 180 110Z" fill="#4fa95a"/><path d="M60 110 Q90 60 100 34 Q108 60 130 110Z" fill="#3f8f4a" opacity=".5"/><g fill="#f4f1ea" stroke="#c9c2b4" stroke-width=".6"><rect x="97" y="14" width="6" height="22" rx="2"/><rect x="82" y="17" width="36" height="4" rx="2"/><circle cx="100" cy="11" r="3.4"/><path d="M96 36 h8 l2 4 h-12Z"/></g>`,
  morro: () => `${mar(92)}<path d="M60 110 Q70 30 95 30 Q110 32 118 110Z" fill="#5a8f4e"/><path d="M120 110 Q130 62 145 60 Q160 64 168 110Z" fill="#6aa35c"/><path d="M95 32 L145 61" stroke="#555" stroke-width=".6"/><rect x="117" y="44" width="7" height="5" rx="1" fill="#e53935"/>`,
  predios: () => `${grama(92, '#8bbf7a')}${[[18, 40, 22], [42, 26, 18], [62, 50, 26], [90, 18, 20], [112, 34, 24], [138, 46, 18], [158, 28, 22]].map(([x, y, w], k) => `<rect x="${x}" y="${y}" width="${w}" height="${92 - y}" fill="${['#78909c', '#90a4ae', '#607d8b', '#b0bec5'][k % 4]}"/>${janelas(x, y, w, 92 - y)}`).join('')}<rect x="70" y="70" width="50" height="10" fill="#e53935"/><rect x="72" y="80" width="3" height="12" fill="#e53935"/><rect x="115" y="80" width="3" height="12" fill="#e53935"/>`,
  congresso: () => `${grama(90, '#8fd17c')}<rect x="20" y="78" width="160" height="10" fill="#eceff1"/><rect x="93" y="22" width="6" height="56" fill="#eceff1" stroke="#b0bec5" stroke-width=".5"/><rect x="101" y="22" width="6" height="56" fill="#eceff1" stroke="#b0bec5" stroke-width=".5"/><rect x="93" y="48" width="14" height="3" fill="#cfd8dc"/><path d="M40 78 Q55 58 70 78Z" fill="#fff" stroke="#b0bec5" stroke-width=".6" transform="rotate(180 55 72)"/><path d="M130 78 Q147 56 164 78Z" fill="#fff" stroke="#b0bec5" stroke-width=".6"/>`,
  elevador: () => `${mar(90)}<path d="M0 46 H86 V110 H0Z" fill="#7cae5c"/><path d="M0 52 H86 V110 H0Z" fill="#c9a26b"/>${[4, 22, 40, 58].map((x, k) => `<rect x="${x}" y="${30 - (k % 2) * 4}" width="16" height="${18 + (k % 2) * 4}" fill="${['#ffcc80', '#ef9a9a', '#90caf9', '#a5d6a7'][k]}"/><path d="M${x - 1} ${30 - (k % 2) * 4} l9 -6 l9 6Z" fill="#c0603b"/>`).join('')}<rect x="88" y="26" width="18" height="64" fill="#eceff1" stroke="#b0bec5" stroke-width=".6"/><rect x="86" y="20" width="22" height="8" fill="#e0e0e0"/><rect x="92" y="34" width="10" height="6" fill="#90caf9"/><rect x="92" y="48" width="10" height="6" fill="#90caf9"/><rect x="92" y="62" width="10" height="6" fill="#90caf9"/><rect x="86" y="28" width="6" height="4" fill="#cfd8dc"/>`,
  igreja: () => `${grama(92, '#8bc97a')}<ellipse cx="100" cy="94" rx="80" ry="5" fill="#64b5f6" opacity=".6"/><g fill="#fafafa" stroke="#90a4ae" stroke-width=".7">${[40, 70, 100, 130].map((x, k) => `<path d="M${x} 88 Q${x + 15} ${44 + (k === 0 ? 0 : 10)} ${x + 30} 88Z"/>`).join('')}</g><rect x="42" y="78" width="116" height="10" fill="#4a7bd1"/>${[46, 54, 62, 70, 78, 86, 94, 102, 110, 118, 126, 134, 142, 150].map((x) => `<rect x="${x}" y="80" width="5" height="5" fill="#bbdefb"/>`).join('')}<rect x="164" y="48" width="6" height="40" fill="#fafafa" stroke="#90a4ae" stroke-width=".7"/><path d="M160 48 h14 l-7 -8Z" fill="#fafafa" stroke="#90a4ae" stroke-width=".7"/>`,
  ponte: () => `${mar(82)}<path d="M0 82 H24 V110 H0Z M176 82 H200 V110 H176Z" fill="#7cb862"/><path d="M0 62 Q100 44 200 62" fill="none" stroke="#eceff1" stroke-width="5"/>${[40, 70, 100, 130, 160].map((x) => `<rect x="${x - 2.5}" y="${55 - Math.abs(100 - x) * -0.04}" width="5" height="34" fill="#cfd8dc"/>`).join('')}<rect x="88" y="54" width="8" height="4" rx="1" fill="#e53935"/>`,
  pontepenso: () => `${mar(84)}<path d="M0 84 H22 V110 H0Z M178 84 H200 V110 H178Z" fill="#7cb862"/><rect x="58" y="22" width="6" height="64" fill="#9e9e9e"/><rect x="136" y="22" width="6" height="64" fill="#9e9e9e"/><path d="M0 60 Q30 66 61 22 Q100 70 139 22 Q170 66 200 60" fill="none" stroke="#bdbdbd" stroke-width="2"/><rect x="0" y="66" width="200" height="4" fill="#757575"/>${[70, 80, 90, 100, 110, 120, 130].map((x) => `<path d="M${x} ${66} V${22 + Math.pow((x - 100) / 39, 2) * 26 + 22}" stroke="#bdbdbd" stroke-width=".6"/>`).join('')}`,
  estufa: () => `${grama(92, '#88c870')}<path d="M40 92 V60 H160 V92Z" fill="#b3e5fc" stroke="#fff" stroke-width="1.6"/><path d="M70 60 Q100 18 130 60Z" fill="#b3e5fc" stroke="#fff" stroke-width="1.6"/>${[50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150].map((x) => `<path d="M${x} 60 V92" stroke="#fff" stroke-width="1"/>`).join('')}<path d="M100 22 V60 M85 30 L88 60 M115 30 L112 60" stroke="#fff" stroke-width="1"/>${[20, 30, 170, 180].map((x) => `<circle cx="${x}" cy="95" r="3" fill="${x % 20 ? '#ff7aa8' : '#ffd21f'}"/>`).join('')}`,
  usina: () => `${mar(88)}<rect x="40" y="52" width="90" height="36" fill="#d1774c"/>${janelas(40, 52, 90, 36, '#ffe0b2')}<rect x="140" y="12" width="10" height="76" fill="#bf5f37"/><rect x="138" y="12" width="14" height="5" fill="#a24f2d"/>`,
  natureza: () => `${grama(88, '#a1c45a')}<path d="M0 98 H200 V110 H0Z" fill="#c0573a"/>${arvore(30, 88, 1.6)}${arvore(170, 88, 1.8, '#4caf50')}${arvore(140, 90, 1.2)}<g transform="translate(70 40)"><path d="M0 0 q8 -6 16 0 q-8 2 -16 0Z" fill="#e53935"/><path d="M14 0 l8 6" stroke="#1e63d6" stroke-width="3" stroke-linecap="round"/><circle cx="2" cy="-1" r="2.4" fill="#e53935"/></g><g transform="translate(108 30)"><path d="M0 0 q8 -6 16 0 q-8 2 -16 0Z" fill="#1e88e5"/><path d="M14 0 l8 6" stroke="#ffd21f" stroke-width="3" stroke-linecap="round"/><circle cx="2" cy="-1" r="2.4" fill="#1e88e5"/></g>`,
  obelisco: () => `${grama(92, '#9ccc65')}<rect x="60" y="86" width="80" height="6" fill="#e0e0e0"/><path d="M94 86 L97 18 L100 12 L103 18 L106 86Z" fill="#fafafa" stroke="#bdbdbd" stroke-width=".7"/>${arvore(40, 92, 1.3)}${arvore(160, 92, 1.3)}`,
  parque: () => `${grama(86, '#8fd17c')}<ellipse cx="100" cy="96" rx="60" ry="8" fill="#4fc3f7"/><path d="M100 96 V84 M100 84 q-6 -8 -12 0 M100 84 q6 -8 12 0" stroke="#b3e5fc" stroke-width="1.6" fill="none"/>${arvore(30, 88, 1.5)}${arvore(55, 86, 1.2, '#66bb6a')}${arvore(150, 87, 1.4, '#43a047')}${arvore(175, 88, 1.6)}${[60, 80, 120, 140].map((x, k) => `<rect x="${x}" y="${40 + k * 4}" width="14" height="${48 - k * 4}" fill="#b0bec5"/>`).join('')}`,
  girassol: () => `${grama(90, '#a5d66b')}<rect x="60" y="62" width="80" height="26" fill="#fff3e0"/><path d="M56 62 h88 l-44 -16Z" fill="#ffcc80"/>${[62, 72, 82, 92, 102, 112, 122, 132].map((x) => `<rect x="${x}" y="66" width="4" height="22" fill="#ffe0b2"/>`).join('')}${[[24, 70], [176, 72]].map(([x, y]) => `<path d="M${x} ${y} V95" stroke="#4caf50" stroke-width="2"/><g transform="translate(${x} ${y})">${Array.from({ length: 10 }, (_, k) => `<ellipse cx="0" cy="-8" rx="3" ry="6" fill="#ffca28" transform="rotate(${k * 36})"/>`).join('')}<circle r="5" fill="#6d4c41"/></g>`).join('')}`,
  mercado: () => `${mar(88)}<rect x="40" y="54" width="120" height="34" fill="#90a4ae"/>${[40, 76, 112, 148].map((x) => `<rect x="${x}" y="40" width="12" height="20" fill="#78909c"/><path d="M${x - 2} 40 l8 -12 l8 12Z" fill="#546e7a"/>`).join('')}${janelas(52, 60, 96, 24, '#e3f2fd')}<path d="M20 98 l14 0 l-3 5 h-8Z" fill="#c0603b"/><path d="M27 98 V86 l8 10Z" fill="#fff"/>`,
  cupula: () => `${grama(92, '#7cc96b')}<rect x="44" y="58" width="112" height="34" fill="#f8bbd0"/>${[52, 64, 76, 88, 100, 112, 124, 136, 148].map((x) => `<rect x="${x - 2}" y="62" width="4" height="30" fill="#fff"/>`).join('')}<path d="M44 58 h112 l-56 -8Z" fill="#fce4ec"/><path d="M76 50 Q100 4 124 50Z" fill="#ffd54f"/><path d="M82 50 Q100 10 100 8 M92 50 Q100 12 100 8 M108 50 Q100 12 100 8 M118 50 Q100 10 100 8" stroke="#43a047" stroke-width="3" fill="none"/><path d="M76 50 Q100 4 124 50" fill="none" stroke="#1e63d6" stroke-width="1.6"/><rect x="98" y="2" width="4" height="7" fill="#fff"/>`,
  forte: () => `${mar(90)}<path d="M30 90 L44 58 H156 L170 90Z" fill="#d7b48a"/><path d="M44 58 H156" stroke="#b08d63" stroke-width="2"/>${[48, 64, 80, 96, 112, 128, 144].map((x) => `<rect x="${x}" y="52" width="8" height="6" fill="#d7b48a"/>`).join('')}<rect x="94" y="34" width="12" height="24" fill="#c9a476"/><path d="M92 34 h16 l-8 -8Z" fill="#a1764d"/><path d="M100 26 V12" stroke="#5d4037" stroke-width="1"/><path d="M100 12 h12 l-3 4 h-9Z" fill="#e53935"/><rect x="60" y="66" width="18" height="4" rx="2" fill="#424242"/>`,
  monumento: () => `${grama(92, '#9ccc65')}<rect x="76" y="66" width="48" height="24" fill="#bcaaa4"/><rect x="70" y="86" width="60" height="6" fill="#a1887f"/><g fill="#8d6e63"><circle cx="100" cy="34" r="5"/><path d="M95 40 h10 l3 18 h-6 l-2 8 h-4 l-2 -8 h-2Z"/><path d="M105 44 l12 8 l-2 3 l-12 -6Z"/></g><ellipse cx="118" cy="56" rx="7" ry="3" fill="#ffd54f"/>`,
  caixas: () => `${grama(92, '#9ccc65')}${[60, 100, 140].map((x, k) => `<path d="M${x - 8} 92 L${x - 4} 40 M${x + 8} 92 L${x + 4} 40" stroke="#9e9e9e" stroke-width="2"/><rect x="${x - 14}" y="${18 + k * 2}" width="28" height="24" rx="3" fill="#e0e0e0" stroke="#9e9e9e" stroke-width=".8"/><ellipse cx="${x}" cy="${18 + k * 2}" rx="14" ry="4" fill="#f5f5f5" stroke="#9e9e9e" stroke-width=".8"/>`).join('')}`,
  palacio: () => `${grama(92, '#8fd17c')}<rect x="40" y="56" width="120" height="34" fill="#fff8e1"/><path d="M36 56 h128 l-64 -22Z" fill="#ffe0b2" stroke="#d7b48a" stroke-width=".8"/>${[50, 66, 82, 98, 114, 130, 146].map((x) => `<rect x="${x}" y="58" width="5" height="32" fill="#fff" stroke="#e0d0b0" stroke-width=".5"/>`).join('')}<rect x="30" y="88" width="140" height="4" fill="#d7ccc8"/><path d="M100 34 V22" stroke="#5d4037"/><path d="M100 22 h10 v6 h-10Z" fill="#43a047"/>`,
  casarao: () => `${grama(94, '#a5d66b')}${[[20, '#4a7bd1'], [62, '#fbc02d'], [104, '#e57373'], [146, '#4db6ac']].map(([x, c]) => `<rect x="${x}" y="46" width="40" height="48" fill="${c}"/><path d="M${x - 3} 46 h46 l-4 -8 h-38Z" fill="#c0603b"/>${[0, 1, 2].map((i) => `<rect x="${x + 5 + i * 12}" y="54" width="7" height="10" fill="#fff"/><rect x="${x + 5 + i * 12}" y="70" width="7" height="10" fill="#fff"/>`).join('')}<rect x="${x + 16}" y="82" width="8" height="12" fill="#6d4c41"/>`).join('')}<g opacity=".35">${Array.from({ length: 18 }, (_, k) => `<rect x="${22 + (k % 9) * 4.4}" y="${48 + Math.floor(k / 9) * 40}" width="3" height="3" fill="#fff"/>`).join('')}</g>`,
  rio: () => `${grama(80, '#8fd17c')}<path d="M0 104 Q60 92 100 96 Q140 100 200 92 V110 H0Z" fill="#4fc3f7"/><path d="M100 96 Q120 80 130 60 Q134 50 150 40" fill="none" stroke="#4fc3f7" stroke-width="9"/>${arvore(30, 86, 1.6)}${arvore(60, 84, 1.3, '#43a047')}${arvore(170, 86, 1.5)}<path d="M70 70 q6 -8 12 0 v10 h-12Z" fill="#c0603b"/><path d="M84 72 q5 -6 10 0 v8 h-10Z" fill="#d4845a"/>`,
  jangada: () => `${mar(70)}<circle cx="160" cy="34" r="12" fill="#ffd54f"/><path d="M80 90 h40 l-4 4 h-32Z" fill="#8d5a2b"/><path d="M100 90 V40 L130 84Z" fill="#fff" stroke="#e0e0e0" stroke-width=".6"/><path d="M100 50 L124 80" stroke="#ff7043" stroke-width="2"/>${areia(100)}`,
  farol: () => `${mar(86)}<path d="M100 110 L60 86 Q80 74 140 76 L170 110Z" fill="#a1887f"/><path d="M92 78 L95 26 H105 L108 78Z" fill="#fff"/>${[34, 50, 66].map((y) => `<path d="M${94.6 - (y - 26) * 0.05} ${y} H${105.4 + (y - 26) * 0.05} V${y + 7} H${94.3 - (y - 26) * 0.05}Z" fill="#e53935"/>`).join('')}<rect x="93" y="18" width="14" height="8" fill="#ffd54f"/><path d="M92 18 h16 l-8 -6Z" fill="#424242"/><path d="M107 21 L190 10 L190 32Z" fill="#fff59d" opacity=".5"/>`,
  pontes: () => `${mar(84)}${[20, 70, 120, 170].map((x, k) => `<rect x="${x - 18}" y="${44 + (k % 2) * 6}" width="36" height="${40 - (k % 2) * 6}" fill="${['#ffb74d', '#81c784', '#64b5f6', '#f06292'][k]}"/>${janelas(x - 18, 44 + (k % 2) * 6, 36, 40 - (k % 2) * 6, '#fff')}`).join('')}<path d="M0 84 Q50 72 100 84 Q150 72 200 84" fill="none" stroke="#eceff1" stroke-width="4"/>`,
  praia: () => `${mar(74)}${areia(88)}${coqueiro(30, 96, 1.6)}${coqueiro(168, 98, 1.4)}<circle cx="150" cy="30" r="11" fill="#ffd54f"/><path d="M90 78 h22 l-2 3 h-18Z" fill="#8d5a2b"/><path d="M101 78 V58 L114 76Z" fill="#fff"/>`,
  arcos: () => `${mar(80)}${areia(90)}${[30, 64, 98, 132].map((x) => `<path d="M${x} 90 V58 Q${x + 17} 40 ${x + 34} 58 V90 h-6 V60 Q${x + 17} 48 ${x + 6} 60 V90Z" fill="#fafafa" stroke="#bdbdbd" stroke-width=".6"/>`).join('')}<g transform="translate(176 96)"><ellipse rx="7" ry="4" fill="#e64a19"/><path d="M-6 -2 l-4 -4 M6 -2 l4 -4" stroke="#e64a19" stroke-width="1.6"/></g>`,
  eiffel: () => `${grama(92, '#9ccc65')}<path d="M70 92 Q90 60 96 14 H104 Q110 60 130 92 H118 Q104 74 100 74 Q96 74 82 92Z" fill="#8d6e63"/><path d="M86 56 H114 M92 36 H108" stroke="#6d4c41" stroke-width="3"/><path d="M100 14 V4" stroke="#6d4c41" stroke-width="1.4"/>${arvore(40, 92, 1.4)}${arvore(160, 92, 1.4)}`,
  bigben: () => `${mar(94)}<rect x="20" y="60" width="74" height="34" fill="#d7b48a"/>${janelas(20, 60, 74, 34, '#8d6e63')}<rect x="98" y="22" width="22" height="72" fill="#c9a476"/><circle cx="109" cy="36" r="7" fill="#fffde7" stroke="#6d4c41" stroke-width="1.2"/><path d="M109 36 V31 M109 36 h4" stroke="#333" stroke-width="1"/><path d="M96 22 h26 l-13 -18Z" fill="#5d7f6a"/><path d="M150 70 h30 v14 h-30Z" fill="#e53935"/><rect x="152" y="72" width="26" height="5" fill="#ffcdd2"/>`,
  coliseu: () => `${grama(92, '#b5d77a')}<path d="M30 92 V48 Q100 28 170 48 V92Z" fill="#e0b98a"/><path d="M130 92 V40 Q155 42 170 48 V92Z" fill="#d1a36f"/>${[0, 1, 2].map((r) => Array.from({ length: 9 }, (_, k) => `<path d="M${38 + k * 14} ${86 - r * 14} v-7 q4 -5 8 0 v7Z" fill="#8d6e63"/>`).join('')).join('')}`,
  sagrada: () => `${grama(94, '#b5d77a')}<rect x="50" y="62" width="100" height="32" fill="#d7b48a"/>${[[62, 22], [78, 12], [92, 6], [108, 6], [122, 12], [138, 22]].map(([x, y]) => `<path d="M${x - 6} 64 L${x} ${y} L${x + 6} 64Z" fill="#c9a476"/><circle cx="${x}" cy="${y + 2}" r="2" fill="#ffd54f"/>${[0, 1, 2].map((i) => `<circle cx="${x}" cy="${y + 14 + i * 12}" r="1.2" fill="#6d4c41"/>`).join('')}`).join('')}<path d="M90 94 v-16 q10 -10 20 0 v16Z" fill="#6d4c41"/>`,
  portao: () => `${grama(94, '#b5d77a')}<rect x="44" y="40" width="112" height="10" fill="#e0d6c0"/><rect x="40" y="36" width="120" height="5" fill="#d7ccc8"/>${[48, 66, 84, 106, 124, 142].map((x) => `<rect x="${x}" y="50" width="8" height="44" fill="#efe6d2" stroke="#cbbfa6" stroke-width=".6"/>`).join('')}<g fill="#5d7f6a"><path d="M88 36 l6 -10 h12 l6 10Z"/><circle cx="100" cy="20" r="4"/><path d="M84 30 q4 -6 8 0 M108 30 q4 -6 8 0" stroke="#5d7f6a" stroke-width="3"/></g>`,
  moinho: () => `${mar(96)}${grama(90, '#8fd17c')}<path d="M90 90 L94 40 H106 L110 90Z" fill="#a1887f"/><path d="M92 40 h16 l-8 -8Z" fill="#6d4c41"/><g transform="translate(100 38)" class="dt-pas"><path d="M0 0 L-4 -30 L4 -30Z M0 0 L30 -4 L30 4Z M0 0 L4 30 L-4 30Z M0 0 L-30 4 L-30 -4Z" fill="#fff" stroke="#bcaaa4" stroke-width=".6"/><circle r="2.4" fill="#5d4037"/></g>${Array.from({ length: 14 }, (_, k) => `<circle cx="${10 + k * 13 + (k > 6 ? 30 : 0)}" cy="${96 + (k % 2) * 3}" r="2.6" fill="${['#e53935', '#ffd21f', '#ff7aa8', '#ab47bc'][k % 4]}"/>`).join('')}`,
  templo: () => `<path d="M0 110 L0 84 Q50 68 100 66 Q150 68 200 84 V110Z" fill="#c5b48f"/><rect x="50" y="56" width="100" height="6" fill="#efe6d2"/><path d="M46 46 h108 l-54 -14Z" fill="#efe6d2" stroke="#cbbfa6" stroke-width=".6"/><rect x="48" y="44" width="104" height="5" fill="#e0d6c0"/>${[54, 66, 78, 90, 102, 114, 126, 138].map((x) => `<rect x="${x}" y="49" width="6" height="18" fill="#f7f1e3" stroke="#d6caae" stroke-width=".5"/>`).join('')}`,
  catedral: () => `${grama(94, '#b0bec5')}<rect x="40" y="60" width="120" height="34" fill="#c62828"/>${[[60, 50, '#43a047'], [80, 40, '#fbc02d'], [100, 26, '#1e88e5'], [120, 40, '#e53935'], [140, 50, '#26a69a']].map(([x, y, c]) => `<rect x="${x - 6}" y="${y + 8}" width="12" height="${60 - y}" fill="#ef9a9a"/><path d="M${x - 9} ${y + 10} Q${x - 10} ${y} ${x} ${y - 10} Q${x + 10} ${y} ${x + 9} ${y + 10}Z" fill="${c}"/><path d="M${x - 8} ${y + 4} Q${x} ${y} ${x + 8} ${y + 6}" stroke="#fff" stroke-width="1.4" fill="none"/><path d="M${x} ${y - 10} V${y - 16}" stroke="#ffd54f" stroke-width="1.2"/>`).join('')}`,
  piramide: () => `<path d="M0 84 H200 V110 H0Z" fill="#f3d9a0"/><path d="M20 90 L70 30 L120 90Z" fill="#e8c27a"/><path d="M70 30 L120 90 H90Z" fill="#d4a95d"/><path d="M100 90 L140 44 L180 90Z" fill="#e8c27a"/><path d="M140 44 L180 90 H156Z" fill="#d4a95d"/><path d="M150 90 L166 70 L182 90Z" fill="#e8c27a"/><g fill="#c99a52"><path d="M30 96 h22 v-6 q-2 -8 -8 -8 h-4 v-4 q-4 -2 -6 2 v6 h-4Z"/></g>`,
  degraus: () => `${grama(92, '#b5d77a')}${[0, 1, 2, 3, 4].map((k) => `<rect x="${40 + k * 12}" y="${80 - k * 12}" width="${120 - k * 24}" height="12" fill="${k % 2 ? '#c9a476' : '#d7b48a'}"/>`).join('')}<rect x="92" y="20" width="16" height="12" fill="#bf8f5f"/><path d="M96 92 V36 h8 V92" fill="#a1764d" opacity=".5"/>`,
  savana: () => `<path d="M0 86 H200 V110 H0Z" fill="#e2c46a"/><g opacity=".35" fill="#78909c"><rect x="120" y="50" width="10" height="36"/><rect x="132" y="40" width="8" height="46"/><rect x="142" y="56" width="12" height="30"/><rect x="156" y="46" width="8" height="40"/></g><path d="M40 88 V60" stroke="#6d4c41" stroke-width="3"/><ellipse cx="40" cy="56" rx="26" ry="6" fill="#689f38"/><g transform="translate(86 88)"><path d="M0 0 V-14 M8 0 V-14 M16 0 V-14 M22 0 V-14" stroke="#c98a2b" stroke-width="2"/><rect x="-2" y="-24" width="26" height="12" rx="5" fill="#f5b041"/><path d="M20 -20 L30 -52 L34 -50 L26 -18Z" fill="#f5b041"/><ellipse cx="33" cy="-52" rx="5" ry="3" fill="#f5b041"/><g fill="#a0522d"><circle cx="4" cy="-19" r="1.6"/><circle cx="12" cy="-16" r="1.6"/><circle cx="17" cy="-21" r="1.4"/><circle cx="27" cy="-36" r="1.3"/></g></g>`,
  mesa: () => `${mar(88)}<path d="M10 88 L36 34 H164 L190 88Z" fill="#7b8f73"/><path d="M36 34 H164" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M60 88 h80 v-10 h-80Z" fill="#fafafa"/>${janelas(60, 78, 80, 10, '#90caf9')}<g transform="translate(26 98)"><ellipse rx="4" ry="6" fill="#263238"/><ellipse cy="1" rx="2.4" ry="4" fill="#fff"/><path d="M-1 -5 l2 -1" stroke="#ffb300" stroke-width="1.4"/></g>`,
  fuji: () => `${grama(94, '#9ccc65')}<path d="M10 94 L80 30 Q90 24 100 30 L170 94Z" fill="#7986cb"/><path d="M68 41 L80 30 Q90 24 100 30 L112 41 Q104 46 96 40 Q88 48 80 40 Q74 46 68 41Z" fill="#fff"/><path d="M146 94 L156 20 L166 94Z" fill="#e53935"/><path d="M150 50 H162 M148 70 H164" stroke="#fff" stroke-width="3"/><g fill="#f8bbd0">${[[22, 80], [30, 74], [40, 82], [34, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g><path d="M32 94 V82" stroke="#6d4c41" stroke-width="2"/>`,
  muralha: () => `<path d="M0 70 Q40 50 80 66 T160 56 T200 62 V110 H0Z" fill="#6aa35c"/><path d="M0 110 V90 Q50 70 100 84 T200 78 V110Z" fill="#4f8f45"/><path d="M0 80 Q40 60 80 76 T160 66 T200 72" fill="none" stroke="#bcaaa4" stroke-width="7"/><path d="M0 76 Q40 56 80 72 T160 62 T200 68" fill="none" stroke="#a1887f" stroke-width="2" stroke-dasharray="3 2"/>${[[40, 62], [118, 66], [176, 62]].map(([x, y]) => `<rect x="${x - 6}" y="${y - 12}" width="12" height="14" fill="#a1887f"/><path d="M${x - 8} ${y - 12} h16 l-3 -5 h-10Z" fill="#c62828"/>`).join('')}`,
  taj: () => `${grama(94, '#9ccc65')}<rect x="92" y="80" width="16" height="14" fill="#4fc3f7"/><rect x="56" y="54" width="88" height="34" fill="#fafafa" stroke="#e0e0e0" stroke-width=".6"/><path d="M84 54 Q84 24 100 18 Q116 24 116 54Z" fill="#fafafa" stroke="#e0e0e0" stroke-width=".6"/><path d="M100 18 V10" stroke="#ffb300" stroke-width="1.4"/><path d="M92 88 v-18 q8 -10 16 0 v18Z" fill="#e3f2fd" stroke="#e0e0e0" stroke-width=".6"/>${[46, 154].map((x) => `<rect x="${x - 2.5}" y="30" width="5" height="58" fill="#fafafa" stroke="#e0e0e0" stroke-width=".5"/><circle cx="${x}" cy="29" r="3.4" fill="#fafafa" stroke="#e0e0e0" stroke-width=".5"/>`).join('')}`,
  opera: () => `${mar(80)}<path d="M0 64 Q40 34 80 64" fill="none" stroke="#78909c" stroke-width="3"/><rect x="56" y="76" width="120" height="6" fill="#d7ccc8"/>${[[72, 40, 26], [98, 30, 30], [126, 36, 28], [150, 48, 22]].map(([x, y, w]) => `<path d="M${x} 76 Q${x + 2} ${y} ${x + w} ${y - 4} Q${x + w - 6} ${y + 18} ${x + w + 4} 76Z" fill="#fafafa" stroke="#cfd8dc" stroke-width=".8"/>`).join('')}`,
  liberdade: () => `${mar(86)}<rect x="84" y="70" width="32" height="18" fill="#bcaaa4"/><rect x="88" y="60" width="24" height="10" fill="#a1887f"/><path d="M92 60 L94 30 H106 L108 60Z" fill="#4db6ac"/><circle cx="100" cy="26" r="5" fill="#4db6ac"/><path d="M95 22 l-2 -5 M100 21 v-6 M105 22 l2 -5" stroke="#4db6ac" stroke-width="1.6"/><path d="M106 32 L114 12" stroke="#4db6ac" stroke-width="3" stroke-linecap="round"/><path d="M114 12 q-3 -6 0 -9 q3 3 0 9Z" fill="#ffca28"/><rect x="88" y="38" width="6" height="8" fill="#80cbc4"/>`,
  torrefina: () => `${mar(90)}${[[20, 50, 16], [40, 60, 14], [130, 52, 18], [152, 62, 14], [170, 46, 16]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${90 - y}" fill="#90a4ae"/>${janelas(x, y, w, 90 - y)}`).join('')}<path d="M98 90 L99.5 8 H100.5 L102 90Z" fill="#cfd8dc"/><ellipse cx="100" cy="38" rx="8" ry="4" fill="#b0bec5"/><ellipse cx="100" cy="30" rx="4" ry="2" fill="#b0bec5"/>`,
  machu: () => `<path d="M0 110 L0 70 L40 40 L70 64 L110 20 L132 46 L150 30 L200 74 V110Z" fill="#5d9c59"/><path d="M110 20 L132 46 L120 50Z" fill="#4a7f46"/>${[0, 1, 2, 3].map((k) => `<path d="M${20 + k * 8} ${96 - k * 6} H${110 - k * 6}" stroke="#8d6e63" stroke-width="2"/>`).join('')}<rect x="60" y="72" width="10" height="7" fill="#bcaaa4"/><rect x="74" y="74" width="8" height="5" fill="#bcaaa4"/><g transform="translate(150 96)"><ellipse rx="9" ry="5" fill="#f5f5f5"/><path d="M6 -2 L9 -16 L13 -16 L12 -2Z" fill="#f5f5f5"/><path d="M10 -16 l-1 -4 M12 -16 l1 -4" stroke="#f5f5f5" stroke-width="1.4"/><path d="M-6 3 v6 M-2 4 v5 M3 4 v5 M7 3 v6" stroke="#e0e0e0" stroke-width="1.6"/><circle cx="12" cy="-13" r=".8" fill="#333"/></g>`,
  montanha: () => `<path d="M0 90 L30 40 L54 64 L84 22 L112 60 L140 30 L170 56 L200 36 V110 H0Z" fill="#8c9eff"/><path d="M22 54 L30 40 L38 52Z M76 34 L84 22 L92 34 L86 32Z M132 42 L140 30 L148 42Z M192 42 L200 36 V48Z" fill="#fff"/>${[[30, 70, 12], [48, 62, 14], [140, 66, 14], [160, 72, 12]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${96 - y}" fill="#78909c"/>${janelas(x, y, w, 96 - y)}`).join('')}${grama(96, '#9ccc65')}<path d="M100 96 L104 76 L108 96Z" fill="#fafafa"/><path d="M104 76 V70" stroke="#ffb300" stroke-width="1.4"/>`,
  mesquita: () => `${mar(94)}<rect x="50" y="60" width="100" height="34" fill="#cfd8dc"/><path d="M70 60 Q100 20 130 60Z" fill="#90a4ae"/><path d="M54 60 Q66 44 78 60Z M122 60 Q134 44 146 60Z" fill="#a7b6be"/><path d="M100 30 V22" stroke="#ffb300" stroke-width="1.2"/>${[34, 46, 154, 166].map((x, k) => `<rect x="${x - 2}" y="${24 + (k % 2) * 8}" width="4" height="${70 - (k % 2) * 8}" fill="#eceff1"/><path d="M${x - 3} ${24 + (k % 2) * 8} L${x} ${12 + (k % 2) * 8} L${x + 3} ${24 + (k % 2) * 8}Z" fill="#78909c"/>`).join('')}`,
  aurora: () => `<path d="M0 30 Q50 6 100 26 T200 18" fill="none" stroke="#69f0ae" stroke-width="10" opacity=".55"/><path d="M0 44 Q60 22 120 40 T200 34" fill="none" stroke="#b388ff" stroke-width="7" opacity=".45"/><path d="M0 90 Q50 80 100 88 T200 84 V110 H0Z" fill="#eceff1"/><path d="M84 88 L92 40 L100 18 L108 40 L116 88Z" fill="#cfd8dc"/>${[0, 1, 2, 3].map((k) => `<path d="M${84 - k * 6} 88 V${60 + k * 6} H${90 - k * 6} V88Z M${110 + k * 6} 88 V${60 + k * 6} H${116 + k * 6} V88Z" fill="#b0bec5"/>`).join('')}<path d="M30 88 L42 66 L54 88Z" fill="#795548"/><path d="M38 72 L42 66 L46 72Z" fill="#fff"/><path d="M160 88 q2 -16 4 -28 q2 12 4 28Z" fill="#e3f2fd" opacity=".8"/>`,
  arranha: () => `<path d="M0 86 H200 V110 H0Z" fill="#f3d9a0"/>${[[30, 60, 14], [50, 50, 12], [140, 56, 14], [160, 66, 12]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${86 - y}" fill="#b0bec5"/>${janelas(x, y, w, 86 - y, '#e3f2fd')}`).join('')}<path d="M88 86 L92 52 L95 52 L96 30 L98 30 L99 8 L100 2 L101 8 L102 30 L104 30 L105 52 L108 52 L112 86Z" fill="#cfd8dc" stroke="#90a4ae" stroke-width=".5"/>${coqueiro(176, 92, 1)}${coqueiro(20, 92, 1)}`,
};

const CEUS = {
  dia: ['#7cc8ff', '#d9f1ff'], tarde: ['#ffb27a', '#ffe8c4'], noite: ['#1a237e', '#5c6bc0'],
};
function cena(c, { classe = '' } = {}) {
  const id = `dt-c${++serie}`;
  const ceu = c.cena === 'aurora' ? CEUS.noite : ['usina', 'jangada', 'piramide', 'savana', 'arranha'].includes(c.cena) ? CEUS.tarde : CEUS.dia;
  const sol = c.cena === 'aurora' ? '<circle cx="170" cy="18" r="6" fill="#fff9c4"/><g fill="#fff"><circle cx="20" cy="12" r=".9"/><circle cx="60" cy="8" r=".8"/><circle cx="140" cy="10" r=".9"/><circle cx="186" cy="40" r=".7"/></g>' : `<circle cx="178" cy="20" r="9" fill="#fff59d" opacity=".9"/>${nuvem(140, 22)}${nuvem(70, 36, 0.7)}`;
  return `<svg class="dt-cena ${classe}" viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(c.nome)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ceu[0]}"/><stop offset="1" stop-color="${ceu[1]}"/></linearGradient></defs><rect width="200" height="110" fill="url(#${id})"/>${sol}${(MONUMENTOS[c.cena] ?? MONUMENTOS.predios)()}</svg>`;
}

// Os trapalhões: rostinho com orelhas, cores e o acessório de cada um.
const BICHOS = {
  gato: { pele: '#f5a142', claro: '#ffe3bf', orelha: 'ponta', focinho: 'gato' },
  raposa: { pele: '#f07c2a', claro: '#fff4ea', orelha: 'ponta-alta', focinho: 'raposa' },
  pinguim: { pele: '#2b2f3a', claro: '#ffffff', orelha: 'nenhuma', focinho: 'bico' },
  panda: { pele: '#ffffff', claro: '#ffffff', orelha: 'redonda-preta', focinho: 'panda' },
  coelha: { pele: '#a9b0bb', claro: '#e9edf2', orelha: 'longa', focinho: 'coelho' },
  lobo: { pele: '#7f8896', claro: '#d6dbe2', orelha: 'ponta-alta', focinho: 'lobo' },
  macaca: { pele: '#8d5a3b', claro: '#efc9a0', orelha: 'lado', focinho: 'macaco' },
  urso: { pele: '#9b6a43', claro: '#e2c29c', orelha: 'redonda', focinho: 'urso' },
};

function bicho(s, { classe = '' } = {}) {
  const b = BICHOS[s.bicho];
  const contorno = '#3b2a20';
  let orelhas = '';
  if (b.orelha === 'ponta') orelhas = `<path d="M26 42 L28 16 L46 30Z M74 42 L72 16 L54 30Z" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6" stroke-linejoin="round"/><path d="M30 36 L31 23 L41 31Z M70 36 L69 23 L59 31Z" fill="#ffb3c1"/>`;
  if (b.orelha === 'ponta-alta') orelhas = `<path d="M24 44 L24 10 L46 30Z M76 44 L76 10 L54 30Z" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6" stroke-linejoin="round"/><path d="M28 36 L28 19 L40 31Z M72 36 L72 19 L60 31Z" fill="${s.bicho === 'raposa' ? '#3b2a20' : '#f3c6cf'}"/>`;
  if (b.orelha === 'redonda') orelhas = `<circle cx="28" cy="30" r="11" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6"/><circle cx="72" cy="30" r="11" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6"/><circle cx="28" cy="30" r="5.5" fill="${b.claro}"/><circle cx="72" cy="30" r="5.5" fill="${b.claro}"/>`;
  if (b.orelha === 'redonda-preta') orelhas = `<circle cx="28" cy="30" r="11" fill="#22252d"/><circle cx="72" cy="30" r="11" fill="#22252d"/>`;
  if (b.orelha === 'longa') orelhas = `<ellipse cx="38" cy="16" rx="7" ry="20" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6" transform="rotate(-10 38 16)"/><ellipse cx="62" cy="16" rx="7" ry="20" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6" transform="rotate(10 62 16)"/><ellipse cx="38" cy="17" rx="3.4" ry="14" fill="#ffb3c1" transform="rotate(-10 38 17)"/><ellipse cx="62" cy="17" rx="3.4" ry="14" fill="#ffb3c1" transform="rotate(10 62 17)"/>`;
  if (b.orelha === 'lado') orelhas = `<circle cx="20" cy="54" r="10" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6"/><circle cx="80" cy="54" r="10" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6"/><circle cx="20" cy="54" r="5.5" fill="${b.claro}"/><circle cx="80" cy="54" r="5.5" fill="${b.claro}"/>`;

  const cabeca = s.bicho === 'pinguim'
    ? `<ellipse cx="50" cy="55" rx="29" ry="31" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6"/><path d="M50 40 Q30 36 28 58 Q30 80 50 82 Q70 80 72 58 Q70 36 50 40Z" fill="#fff"/>`
    : `<circle cx="50" cy="55" r="29" fill="${b.pele}" stroke="${contorno}" stroke-width="1.6"/>`;
  let rosto = '';
  if (b.focinho === 'macaco') rosto = `<path d="M50 40 Q32 36 31 54 Q30 74 50 78 Q70 74 69 54 Q68 36 50 40Z" fill="${b.claro}"/>`;
  if (b.focinho === 'raposa' || b.focinho === 'lobo') rosto = `<path d="M24 56 Q38 58 50 80 Q62 58 76 56 Q66 74 50 82 Q34 74 24 56Z" fill="${b.claro}"/>`;
  if (b.focinho === 'panda') rosto = '<ellipse cx="39" cy="53" rx="7" ry="9" fill="#22252d" transform="rotate(20 39 53)"/><ellipse cx="61" cy="53" rx="7" ry="9" fill="#22252d" transform="rotate(-20 61 53)"/>';
  if (['gato', 'urso', 'coelho'].includes(b.focinho)) rosto = `<ellipse cx="50" cy="66" rx="13" ry="9" fill="${b.claro}"/>`;
  const olhos = s.acessorio === 'oculos' ? '' : `<circle cx="40" cy="53" r="4.2" fill="${s.bicho === 'panda' ? '#fff' : '#22252d'}"/><circle cx="60" cy="53" r="4.2" fill="${s.bicho === 'panda' ? '#fff' : '#22252d'}"/><circle cx="40" cy="53" r="2.4" fill="#22252d"/><circle cx="60" cy="53" r="2.4" fill="#22252d"/><circle cx="41.4" cy="51.6" r="1.2" fill="#fff"/><circle cx="61.4" cy="51.6" r="1.2" fill="#fff"/>`;
  const nariz = b.focinho === 'bico'
    ? '<path d="M43 62 Q50 58 57 62 Q50 70 43 62Z" fill="#ffa726" stroke="#e08a12" stroke-width="1"/>'
    : `<path d="M46 62 Q50 60 54 62 Q50 67 46 62Z" fill="${b.focinho === 'coelho' || b.focinho === 'gato' ? '#ff8fa3' : '#22252d'}"/><path d="M50 65 V68 M50 68 Q46 72 43 69 M50 68 Q54 72 57 69" fill="none" stroke="#3b2a20" stroke-width="1.3" stroke-linecap="round"/>`;
  const bigode = b.focinho === 'gato' ? '<path d="M34 64 H20 M34 67 L21 71 M66 64 H80 M66 67 L79 71" stroke="#3b2a20" stroke-width="1.2" stroke-linecap="round"/>' : '';
  const bochecha = `<circle cx="33" cy="64" r="3.6" fill="#ff8fa3" opacity=".45"/><circle cx="67" cy="64" r="3.6" fill="#ff8fa3" opacity=".45"/>`;
  let acessorio = '';
  if (s.acessorio === 'boina') acessorio = '<ellipse cx="44" cy="29" rx="24" ry="9" fill="#e53935" stroke="#a82424" stroke-width="1.4" transform="rotate(-10 44 29)"/><rect x="42" y="16" width="3" height="5" rx="1.5" fill="#a82424"/>';
  if (s.acessorio === 'oculos') acessorio = '<rect x="30" y="47" width="17" height="12" rx="5" fill="#1d1f26"/><rect x="53" y="47" width="17" height="12" rx="5" fill="#1d1f26"/><path d="M47 52 H53 M30 51 L24 49 M70 51 L76 49" stroke="#1d1f26" stroke-width="2"/><path d="M33 50 l5 0" stroke="#fff" stroke-width="1.4" opacity=".6"/>';
  if (s.acessorio === 'cachecol') acessorio = `<path d="M24 80 Q50 92 76 80 L76 88 Q50 100 24 88Z" fill="#26a69a"/><path d="M34 84 v9 M46 87 v9 M58 87 v9 M70 84 v8" stroke="#ffd54f" stroke-width="4"/><path d="M62 88 L66 104 L74 102 L70 86Z" fill="#26a69a"/><path d="M64 94 l8 -2" stroke="#ffd54f" stroke-width="3"/>`;
  if (s.acessorio === 'cartola') acessorio = '<rect x="22" y="26" width="56" height="5" rx="2.5" fill="#1d1f26"/><rect x="32" y="2" width="36" height="26" rx="2" fill="#1d1f26"/><rect x="32" y="20" width="36" height="5" fill="#e53935"/>';
  return `<svg class="dt-bicho ${classe}" viewBox="0 0 100 106" role="img" aria-label="${esc(s.nome)}">${orelhas}${cabeca}${rosto}${olhos}${nariz}${bigode}${bochecha}${acessorio}</svg>`;
}

// Selo de figurinha (com picote) para o álbum.
function selo(c, ganho, modo) {
  const id = `dt-s${++serie}`;
  const furos = [];
  for (let x = 6; x <= 114; x += 9) furos.push(`<circle cx="${x}" cy="0" r="3"/><circle cx="${x}" cy="150" r="3"/>`);
  for (let y = 6; y <= 144; y += 9) furos.push(`<circle cx="0" cy="${y}" r="3"/><circle cx="120" cy="${y}" r="3"/>`);
  const cenario = cena(c).replace('<svg class="dt-cena ', '<svg x="10" y="10" width="100" height="96" class="dt-cena ');
  return `<svg class="dt-selo ${ganho ? 'ganho' : 'falta'}" viewBox="0 0 120 150" role="img" aria-label="${esc(c.nome)}${ganho ? '' : ' (ainda não visitada)'}"><defs><clipPath id="${id}"><rect x="10" y="10" width="100" height="96" rx="3"/></clipPath></defs><rect width="120" height="150" fill="#fffdf6"/><g class="dt-furos">${furos.join('')}</g><rect x="7" y="7" width="106" height="136" fill="none" stroke="${c.cor}" stroke-width="2.4" rx="2"/><g clip-path="url(#${id})">${cenario}</g><text x="60" y="122" text-anchor="middle" font-size="${c.nome.length > 13 ? 10 : 12}" font-weight="800" fill="#2b2420" font-family="ui-rounded, sans-serif">${esc(c.nome)}</text><text x="60" y="136" text-anchor="middle" font-size="9" fill="${c.cor}" font-weight="700" font-family="ui-rounded, sans-serif">${esc(modo === 'brasil' ? c.uf : c.pais)}</text>${ganho ? '' : '<rect x="10" y="10" width="100" height="96" fill="#fff" opacity=".78"/><text x="60" y="70" text-anchor="middle" font-size="34" fill="#b9b1a3" font-weight="900" font-family="ui-rounded, sans-serif">?</text>'}</svg>`;
}

function carimbo(c, horaTexto) {
  return `<svg class="dt-carimbo" viewBox="0 0 100 100" aria-hidden="true" style="--cor:${c.cor}"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--cor)" stroke-width="4"/><circle cx="50" cy="50" r="36" fill="none" stroke="var(--cor)" stroke-width="1.6" stroke-dasharray="3 2"/><text x="50" y="38" text-anchor="middle" font-size="9" font-weight="800" fill="var(--cor)">CHEGADA</text><text x="50" y="56" text-anchor="middle" font-size="${c.nome.length > 11 ? 8.5 : 11}" font-weight="900" fill="var(--cor)">${esc(c.nome.toUpperCase())}</text><text x="50" y="70" text-anchor="middle" font-size="8" font-weight="700" fill="var(--cor)">${esc(horaTexto)}</text></svg>`;
}

const retratoDetetive = (sorriso = 'feliz') => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(retrato({ ...(prefs.personagem ?? {}), estilo: prefs.carteira?.estilo, sorriso }))}`;

// ---------- Mapa ----------
// Contornos simplificados (longitude, latitude). O mapa é desenhado em graus: x = lon, y = −lat.

const BRASIL_CONTORNO = [-73.99, -7.5, -72.9, -5.2, -70, -4.2, -69.5, -1.1, -69.4, 1.1, -66.9, 1.2, -64, 2, -63.4, 3.9, -62.8, 4, -61, 4.5, -60, 5.2, -59.8, 4.4, -59.6, 3, -58.5, 1.3, -56, 1.9, -54, 2.2, -51.6, 4.2, -51, 3.2, -50.2, 1.8, -50, 1, -50.5, 0.2, -50.9, -0.2, -49.5, -0.2, -48.4, -0.3, -47.8, -0.6, -46, -1, -44.4, -2.2, -43.5, -2.4, -42, -2.8, -39.5, -2.9, -39, -3.1, -38.4, -3.6, -37.2, -4.6, -35.5, -5.1, -35.1, -5.6, -34.8, -7.15, -34.82, -8.1, -35.3, -9.3, -36.4, -10.5, -37.5, -11.7, -38.3, -13, -39, -15.5, -39.1, -17.6, -39.7, -19.5, -40.1, -20.4, -41, -22, -42, -22.95, -44.6, -23.1, -46.4, -24, -48, -25.2, -48.5, -26, -48.4, -27.6, -48.7, -28.6, -49.7, -29.3, -50.7, -31, -52.3, -32.4, -53.4, -33.75, -53.5, -32.5, -55, -31.2, -56, -30.2, -57.6, -30.2, -55.8, -28.2, -54, -27.2, -53.7, -26.2, -54.6, -25.6, -54.3, -24, -55.4, -23.9, -55.7, -22.6, -57.9, -22.1, -58.2, -20, -57.6, -18.2, -58.4, -16.3, -60.2, -16.3, -60.6, -13.7, -62, -13, -63.5, -12.3, -65, -11.9, -65.4, -10.4, -66.6, -9.9, -68.6, -11.1, -69.6, -11, -70.6, -11, -70.6, -9.5, -72.2, -10, -73.2, -9.4, -72.9, -8.9];
const VIZINHOS = [-82, 13, -61, 11, -57, 6, -52, 5, -51.6, 4.2, -55, -5, -55, -30, -53.4, -33.75, -54, -34.9, -56, -34.9, -57.5, -34.4, -58.4, -34.6, -57, -36.5, -62, -39, -65, -42, -68, -50, -75, -50, -73, -30, -71, -18, -76, -14, -81, -6, -80, 0, -78, 2, -77, 8, -82, 9];
const CONTINENTES = [
  [-168, 66, -140, 70, -95, 72, -80, 73, -62, 60, -55, 52, -66, 45, -70, 42, -76, 35, -81, 31, -80, 25, -82, 28, -84, 30, -90, 29, -97, 27, -97, 22, -95, 18, -90, 21, -87, 21, -88, 16, -83, 15, -83, 10, -79, 9, -77, 8, -80, 7, -86, 11, -92, 15, -97, 16, -105, 20, -110, 23, -115, 30, -117, 33, -120, 34, -124, 40, -124, 48, -130, 54, -138, 59, -150, 60, -158, 57, -165, 60, -168, 66],
  [-55, 60, -43, 60, -20, 70, -18, 80, -60, 82, -72, 77, -55, 60],
  [-77, 8, -72, 12, -64, 10.6, -61, 10.5, -57, 6, -52, 5, -50, 1.7, -50.5, 0, -48, -1, -44, -2.4, -39, -3, -35.3, -5.2, -34.8, -7.5, -35.3, -9.3, -38.3, -13, -39, -17.6, -40, -20.5, -42, -23, -46.4, -24, -48.5, -26, -48.6, -28.5, -51, -31, -53.4, -33.8, -55, -34.9, -58.4, -34.6, -57, -37, -62, -39, -65, -42, -66, -48, -68, -52, -68, -55, -72, -54, -75, -49, -73.5, -40, -72, -30, -70.4, -18, -76, -14, -81, -6, -80, 0, -78, 2, -77, 8],
  [-10, 36, -9, 43, -1.5, 43.5, -1, 46, -4.5, 48, 2, 51, 4, 52, 8, 54, 9, 57, 6, 58, 5, 61, 12, 66, 14, 68, 25, 71, 40, 67, 60, 70, 80, 73, 110, 76, 140, 72, 170, 69, 180, 66, 170, 60, 156, 51, 142, 54, 140, 46, 135, 43, 129, 35, 121, 31, 122, 25, 110, 20, 108, 12, 105, 9, 100, 13, 98, 8, 103, 1, 98, 4, 94, 16, 90, 22, 86, 20, 80, 15, 77, 8, 73, 18, 67, 24, 57, 25, 56, 26, 51, 24, 56, 18, 52, 16, 44, 12, 39, 21, 35, 28, 34, 31, 36, 36, 30, 36.5, 27, 37, 26, 40, 28.5, 41, 29.5, 41.3, 26, 41.5, 24, 40, 23, 36.5, 21, 38, 20, 40, 13, 45.5, 12.5, 44, 18.5, 40.3, 16, 38, 12, 44, 8, 44, 3, 43, -0.5, 39, -2, 37, -6, 36, -10, 36],
  [-5.5, 50, 1.5, 51, 1.7, 52.8, -0.5, 54, -2, 56, -3, 58.6, -6, 57.5, -5, 55, -3, 54, -5, 52, -5.5, 50],
  [-10, 51.8, -6, 52, -6, 55, -8, 55.2, -10, 54],
  [-17, 21, -13, 28, -10, 30, -6, 35.8, 10, 37, 11, 33, 20, 31, 32, 31.3, 34.2, 31.2, 35, 28, 43, 12, 51, 12, 40, -3, 40, -15, 35, -24, 32, -29, 27, -34, 18.5, -34.4, 15, -26, 12, -18, 13, -6, 9, 4, 4, 6, -8, 4.5, -13, 8, -17, 14, -17, 21],
  [44, -25, 49, -13, 50, -16, 47, -25],
  [114, -22, 122, -18, 130, -12, 137, -12, 142, -11, 146, -19, 153, -27, 150, -37, 146, -39, 140, -38, 131, -31, 115, -34, 114, -22],
  [130, 31, 135, 34, 140, 35, 141, 38, 142, 43, 145, 44, 141, 45.5, 139, 40, 136, 36, 133, 35, 130, 33],
  [-24, 64, -14, 64.5, -13.5, 66, -22, 66.5],
  [95, 5, 104, -2, 106, -6, 115, -8, 120, -9, 112, -6, 105, -6.5, 98, 1],
  [109, 1, 118, 6, 119, 1, 116, -4, 110, -3],
  [-80, 23, -74, 20, -77, 20, -85, 22],
  [166, -46, 174, -41, 178, -38, 173, -35, 172, -41, 168, -46],
  [120, 23, 122, 25, 121, 22],
];

const caminho = (pts) => { let d = ''; for (let k = 0; k < pts.length; k += 2) d += `${k ? 'L' : 'M'}${pts[k]} ${-pts[k + 1]}`; return `${d}Z`; };
const xy = (c) => [c.lon, -c.lat];

// Calcula a janela do mapa (em graus) que mostra todos os pontos, com folga.
function janela(modo, pontos) {
  const xs = pontos.map((p) => p[0]); const ys = pontos.map((p) => p[1]);
  let x0 = Math.min(...xs); let x1 = Math.max(...xs); let y0 = Math.min(...ys); let y1 = Math.max(...ys);
  const minimo = modo === 'brasil' ? 16 : 34;
  const folga = modo === 'brasil' ? 3.2 : 9;
  x0 -= folga; x1 += folga * 1.6; y0 -= folga; y1 += folga;
  let w = Math.max(minimo, x1 - x0); let h = Math.max(minimo / 1.35, y1 - y0);
  if (w / h < 1.35) w = h * 1.35; else h = w / 1.35;
  const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
  return [cx - w / 2, cy - h / 2, w, h];
}

// Coloca os nomes sem um encavalar no outro (direita, esquerda, cima ou baixo do ponto).
function rotulos(itens, fs, r, [vx, vy, vw, vh] = [-1e9, -1e9, 2e9, 2e9]) {
  const caixas = [];
  const bate = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const pontos = itens.map((it) => ({ x: it.x - r, y: it.y - r, w: 2 * r, h: 2 * r }));
  return itens.map((it) => {
    const w = it.texto.length * fs * 0.56 + fs * 0.6; const h = fs * 1.25;
    const opc = [
      { x: it.x + r * 1.6, y: it.y - h / 2, ancora: 'start', tx: it.x + r * 1.6 + fs * 0.3 },
      { x: it.x - r * 1.6 - w, y: it.y - h / 2, ancora: 'end', tx: it.x - r * 1.6 - fs * 0.3 },
      { x: it.x - w / 2, y: it.y - r * 1.6 - h, ancora: 'middle', tx: it.x },
      { x: it.x - w / 2, y: it.y + r * 1.6, ancora: 'middle', tx: it.x },
      { x: it.x + r * 1.2, y: it.y - r - h, ancora: 'start', tx: it.x + r * 1.2 + fs * 0.3 },
      { x: it.x + r * 1.2, y: it.y + r, ancora: 'start', tx: it.x + r * 1.2 + fs * 0.3 },
      { x: it.x - r * 1.2 - w, y: it.y - r - h, ancora: 'end', tx: it.x - r * 1.2 - fs * 0.3 },
      { x: it.x - r * 1.2 - w, y: it.y + r, ancora: 'end', tx: it.x - r * 1.2 - fs * 0.3 },
      { x: it.x - w / 2, y: it.y - r * 1.6 - 2.2 * h, ancora: 'middle', tx: it.x },
      { x: it.x - w / 2, y: it.y + r * 1.6 + 1.2 * h, ancora: 'middle', tx: it.x },
    ];
    const dentro = (o) => o.x >= vx && o.y >= vy && o.x + w <= vx + vw && o.y + h <= vy + vh;
    const ok = opc.find((o) => { const cx = { x: o.x, y: o.y, w, h }; return dentro(o) && !caixas.some((c) => bate(c, cx)) && !pontos.some((p, k) => itens[k] !== it && bate(p, cx)); }) ?? opc[0];
    caixas.push({ x: ok.x, y: ok.y, w, h });
    return { ...ok, w, h, ty: ok.y + h * 0.74 };
  });
}

// ---------- Montagem ----------

export function montar(area, ctl) {
  const raiz = el('div', 'dt');
  area.append(raiz);
  let caso = null;
  let est = null;
  let fala = null; // { k, ...fala } do último lugar investigado
  let carimbar = false;
  let ultimoMandado = null;

  const salvar = () => { if (caso && !est.fim) ctl.salvar({ v: 1, caso, est }); };
  const C = (id) => dt.cidade(caso.modo, id);
  const nivelAtual = () => (dt.NIVEIS[ctl.nivel()] ? ctl.nivel() : 'medio');

  function trocar(...filhos) {
    raiz.replaceChildren(...filhos);
    raiz.scrollIntoView?.({ block: 'nearest' });
  }

  const textoNivel = (cfg) => `Nível <b>${cfg.nome}</b>: ${cfg.cidades} cidades de fuga, ${cfg.pistas === 'diretas' ? 'pistas diretas' : cfg.pistas === 'mistas' ? 'pistas diretas e de adivinhar' : 'pistas de adivinhar'} e ${dt.prazoMinimo(cfg.cidades) + cfg.folga} horas de prazo.`;
  // O seletor de nível fica fora da área do jogo: quando ele muda, atualiza a frase da capa.
  const aoMudarNivel = (e) => {
    if (!raiz.isConnected) { document.removeEventListener('click', aoMudarNivel, true); return; }
    if (!e.target.closest?.('.niveis')) return;
    setTimeout(() => { const p = raiz.querySelector('.dt-nivel-info'); if (p) p.innerHTML = textoNivel(dt.NIVEIS[nivelAtual()]); }, 0);
  };
  if (typeof document !== 'undefined') document.addEventListener('click', aoMudarNivel, true);

  // ----- Tela inicial: escolher a viagem -----
  function inicio() {
    caso = null; est = null; fala = null;
    const cfg = dt.NIVEIS[nivelAtual()];
    const a = dt.album(prefs.historico);
    const total = dt.CIDADES.brasil.length + dt.CIDADES.mundo.length;
    const capa = el('div', 'dt-capa', `
      <svg class="dt-capa-globo" viewBox="0 0 120 120" aria-hidden="true">
        <defs><radialGradient id="dt-globo" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8fe0ff"/><stop offset="1" stop-color="#1f6fd1"/></radialGradient></defs>
        <circle cx="54" cy="56" r="40" fill="url(#dt-globo)"/>
        <path d="M30 34c8 2 12 8 9 14s4 10 9 14 1 12-4 16M60 20c3 6 12 5 16 12 3 5-2 10 3 15 4 4 12 2 14 8" fill="none" stroke="#5fc26a" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="54" cy="56" rx="40" ry="14" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"/>
        <g class="dt-capa-lupa"><circle cx="78" cy="76" r="20" fill="#fff" fill-opacity=".3" stroke="#6d4325" stroke-width="6"/><path d="M92 90 108 106" stroke="#6d4325" stroke-width="9" stroke-linecap="round"/><path d="M68 70a12 12 0 0 1 10-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>
      </svg>
      <img class="dt-capa-menina" alt="" src="${retratoDetetive('uau')}">
      <div class="dt-capa-texto"><small>Agência Lupa Mirim</small><strong>Detetive pelo Mundo</strong><span>Um trapalhão do Bando da Bagunça roubou um tesouro! Para onde vamos?</span></div>`);
    const modos = el('div', 'dt-modos');
    for (const m of Object.values(dt.MODOS)) {
      const fig = a[m.id].size; const tot = dt.CIDADES[m.id].length;
      const b = el('button', `dt-modo dt-modo-${m.id}`, `<span class="dt-modo-ic">${m.icone}</span><strong>${m.nome}</strong><small>${m.descricao}</small><span class="dt-modo-fig">📔 ${fig}/${tot}</span>`);
      b.onclick = () => { ctl.som('clique'); novoCaso(m.id); };
      modos.append(b);
    }
    const info = el('p', 'dt-nivel-info', textoNivel(cfg));
    const bAlbum = el('button', 'botao secundario dt-bt-album', `📔 Álbum de viagens · ${a.brasil.size + a.mundo.size}/${total}`);
    bAlbum.onclick = () => { ctl.som('clique'); telaAlbum(); };
    const bBando = el('button', 'botao secundario dt-bt-album', '🕵️ O Bando da Bagunça');
    bBando.onclick = () => { ctl.som('clique'); telaBando(); };
    const linha = el('div', 'dt-linha-botoes'); linha.append(bAlbum, bBando);
    trocar(capa, modos, info, linha);
    ctl.status('Escolha a viagem: Brasil ou Mundo', 'voce');
  }

  function telaBando() {
    const lista = el('div', 'dt-bando');
    for (const s of dt.SUSPEITOS) lista.append(cartaoSuspeito(s, true));
    const voltar = el('button', 'botao', '‹ Voltar');
    voltar.onclick = () => { ctl.som('clique'); inicio(); };
    trocar(el('h3', 'dt-titulo', '🕵️ O Bando da Bagunça'), el('p', 'dt-sub', 'Oito trapalhões fofos que vivem pegando o que não é deles. Cada um tem uma cor, algo na cabeça ou no pescoço, uma comida favorita e uma mania.'), lista, el('div', 'dt-linha-botoes'));
    raiz.lastChild.append(voltar);
  }

  function telaAlbum(aba = 'brasil') {
    const a = dt.album(prefs.historico);
    const abas = el('div', 'dt-abas');
    for (const m of Object.values(dt.MODOS)) {
      const b = el('button', '', `${m.icone} ${m.nome} <small>${a[m.id].size}/${dt.CIDADES[m.id].length}</small>`);
      b.setAttribute('aria-pressed', String(m.id === aba));
      b.onclick = () => { ctl.som('clique'); telaAlbum(m.id); };
      abas.append(b);
    }
    const grade = el('div', 'dt-album');
    for (const c of dt.CIDADES[aba]) grade.append(el('div', 'dt-album-item', selo(c, a[aba].has(c.id), aba)));
    const voltar = el('button', 'botao', '‹ Voltar');
    voltar.onclick = () => { ctl.som('clique'); inicio(); };
    const rodape = el('div', 'dt-linha-botoes'); rodape.append(voltar);
    trocar(el('h3', 'dt-titulo', '📔 Álbum de viagens'), el('p', 'dt-sub', 'Cada caso resolvido cola as figurinhas das cidades por onde você passou.'), abas, grade, rodape);
  }

  // ----- Começo do caso -----
  function novoCaso(modo) {
    caso = dt.gerarCaso(modo, nivelAtual());
    est = dt.novoEstado(caso);
    fala = null;
    salvar();
    const c = C(caso.rota[0]);
    const prazo = dt.horario(caso.prazo);
    const card = el('div', 'dt-alerta', `
      <div class="dt-alerta-topo">🚨 Chamado urgente da Agência Lupa Mirim!</div>
      <div class="dt-cartao-cidade">${cena(c)}<div class="dt-nome-cidade">${esc(c.nome)} <small>${esc(caso.modo === 'brasil' ? c.uf : `${c.bandeira} ${c.pais}`)}</small></div></div>
      <p>Sumiu <b>${esc(caso.tesouro)}</b>, em ${esc(c.nome)}!</p>
      <p>As testemunhas viram um trapalhão do <b>Bando da Bagunça</b> fugindo. Siga as pistas, descubra quem é no caderno e prenda o trapalhão até <b>${prazo.nomeDia}, ${prazo.hora}h</b>.</p>`);
    const b = el('button', 'botao dt-comecar', '🔎 Começar a investigação');
    b.onclick = () => { ctl.som('clique'); carimbar = true; telaCidade(); };
    trocar(card, b);
    ctl.status(`Novo caso em ${c.nome}!`, 'voce');
  }

  // ----- Relógio e progresso -----
  function hud() {
    const h = dt.horario(est.tempo);
    const resta = dt.horasRestantes(caso, est);
    const pct = Math.max(0, Math.min(100, (resta / caso.prazo) * 100));
    const pontos = caso.rota.map((id, i) => `<i class="${i < est.passo ? 'ok' : i === est.passo ? 'aqui' : ''}" title="${i <= est.passo ? esc(C(id).nome) : '?'}"></i>`).join('');
    return el('div', `dt-hud${resta <= 12 ? ' urgente' : ''}`, `
      <div class="dt-relogio"><span class="dt-relogio-ic">⏰</span><span><b>${h.texto}</b><small>faltam ${resta} h</small></span></div>
      <div class="dt-prazo" role="progressbar" aria-label="Tempo que falta" aria-valuemin="0" aria-valuemax="${caso.prazo}" aria-valuenow="${resta}"><i style="width:${pct}%"></i></div>
      <div class="dt-trilha" aria-label="Cidades: ${est.passo + 1} de ${caso.rota.length}">${pontos}</div>`);
  }

  function botaoCaderno() {
    const m = dt.mandado(est.marcas);
    const n = dt.filtrar(est.marcas).length;
    const b = el('button', `dt-acao dt-acao-caderno${m ? ' com-mandado' : ''}`, m ? `📜<span>Mandado<small>${esc(dt.suspeito(m).nome)}</small></span>` : `📒<span>Caderno<small>${n} ${n === 1 ? 'suspeito' : 'suspeitos'}</small></span>`);
    b.onclick = () => { ctl.som('carta'); telaCaderno(); };
    return b;
  }

  // ----- Cidade: investigar -----
  function telaCidade() {
    const c = C(est.onde);
    const i = dt.indiceNaRota(caso, est);
    const final = dt.naCidadeFinal(caso, est);
    const cartao = el('div', 'dt-cartao-cidade', `${cena(c)}<div class="dt-nome-cidade">${esc(c.nome)} <small>${esc(caso.modo === 'brasil' ? c.uf : `${c.bandeira} ${c.pais}`)}</small></div>`);
    if (carimbar) {
      cartao.insertAdjacentHTML('beforeend', carimbo(c, dt.horario(est.tempo).texto));
      carimbar = false;
      ctl.som('captura');
    }
    const lugares = el('div', 'dt-lugares');
    dt.lugaresAqui(caso, est).forEach((id, k) => {
      const L = dt.lugar(id);
      const visto = dt.jaViu(est, k);
      const b = el('button', `dt-lugar${visto ? ' visto' : ''}${fala?.k === k ? ' atual' : ''}`, `<span class="dt-lugar-ic">${L.icone}</span><strong>${L.nome}</strong><small>${visto ? '✓ visto' : `🕑 ${dt.HORAS.investigar} h`}</small>`);
      b.setAttribute('aria-label', `${L.nome}${visto ? ', já investigado' : `, investigar gasta ${dt.HORAS.investigar} horas`}`);
      b.onclick = () => investigar(k);
      lugares.append(b);
    });
    const balao = el('div', 'dt-conversa');
    if (fala) {
      const L = dt.lugar(dt.lugaresAqui(caso, est)[fala.k]);
      const tracoBotao = fala.tipo === 'traco' && dt.NIVEIS[caso.nivel].tracoDireto;
      balao.innerHTML = `<span class="dt-rosto" aria-hidden="true">${L.rosto}</span><div class="dt-balao dt-balao-${fala.tipo}"><small>${esc(L.quem[0].toUpperCase() + L.quem.slice(1))}, ${L.em} ${esc(L.nome.toLowerCase())}:</small><p>${esc(fala.texto)}</p></div>`;
      if (tracoBotao) {
        const v = dt.valor(fala.cat, fala.valor);
        const marcado = est.marcas[fala.cat] === fala.valor;
        const ba = el('button', `dt-anotar${marcado ? ' feito' : ''}`, marcado ? `✓ Anotado: ${v.icone} ${v.nome}` : `📒 Anotar: ${v.icone} ${v.nome}`);
        ba.onclick = () => { if (est.marcas[fala.cat] !== fala.valor) dt.anotar(est, fala.cat, fala.valor); ctl.som('acerto'); salvar(); telaCidade(); };
        balao.querySelector('.dt-balao').append(ba);
      }
    } else {
      balao.innerHTML = `<span class="dt-rosto dt-rosto-eu"><img alt="" src="${retratoDetetive()}"></span><div class="dt-balao dt-balao-eu"><p>${final ? 'Chegamos! Sinto cheiro de trapalhada… Onde ele se escondeu?' : i === 0 && est.passo === 0 && !Object.keys(est.vistos).length ? `Vamos perguntar por aí para onde o trapalhão fugiu.` : 'Vamos investigar! Toque num lugar para conversar com as testemunhas.'}</p></div>`;
    }
    const acoes = el('div', 'dt-acoes');
    const voar = el('button', 'dt-acao dt-acao-voar', `✈️<span>Viajar<small>🕑 ${dt.HORAS.viajar} h</small></span>`);
    voar.onclick = () => { ctl.som('clique'); telaMapa(); };
    acoes.append(voar, botaoCaderno());
    trocar(hud(), cartao, lugares, balao, acoes);
    if (!fala) ctl.status(final ? `Você chegou a ${c.nome}. O trapalhão está por perto!` : `Investigue os lugares de ${c.nome}`, 'voce');
  }

  function investigar(k) {
    if (est.fim) return;
    const nova = !dt.jaViu(est, k);
    const f = dt.investigar(caso, est, k);
    fala = { k, ...f };
    if (est.fim === 'tempo') return terminar();
    if (f.tipo === 'achou') return terminar();
    if (nova) ctl.som(f.tipo === 'beco' ? 'passo' : f.tipo === 'perto' ? 'xeque' : f.tipo === 'traco' ? 'item' : 'carta');
    else ctl.som('clique');
    const L = dt.lugar(dt.lugaresAqui(caso, est)[k]);
    ctl.status(f.tipo === 'beco' ? 'Ninguém viu nada por aqui…' : f.tipo === 'perto' ? 'Ele está por perto!' : f.tipo === 'traco' ? 'Pista sobre o trapalhão! 📒' : `Pista ${L.em} ${L.nome.toLowerCase()}!`, f.tipo === 'beco' ? 'robo' : 'voce');
    salvar();
    telaCidade();
  }

  // ----- Mapa e viagem -----
  function telaMapa() {
    const { destinos, anterior } = dt.opcoesDeViagem(caso, est);
    const aqui = C(est.onde);
    const todos = dt.CIDADES[caso.modo];
    const mostrar = [aqui, ...destinos.map(C), ...(anterior && !destinos.includes(anterior) ? [C(anterior)] : [])];
    const [vx, vy, vw, vh] = janela(caso.modo, mostrar.map(xy));
    const r = vw / 70; const fs = vw / 27;
    const trajeto = caso.rota.slice(0, est.passo + 1).map((id) => xy(C(id)));
    const itens = mostrar.map((c) => ({ c, x: xy(c)[0], y: xy(c)[1], texto: c.nome }));
    const rots = rotulos(itens, fs, r * 1.6, [vx, vy, vw, vh]);
    const terra = caso.modo === 'brasil'
      ? `<path d="${caminho(VIZINHOS)}" class="dt-terra-vizinha"/><path d="${caminho(BRASIL_CONTORNO)}" class="dt-terra-brasil"/>`
      : CONTINENTES.map((p) => `<path d="${caminho(p)}" class="dt-terra"/>`).join('');
    const pontinhos = todos.filter((c) => !mostrar.includes(c)).map((c) => `<circle cx="${c.lon}" cy="${-c.lat}" r="${r * 0.55}" class="dt-ponto-longe"/>`).join('');
    const marcas = itens.map((it, k) => {
      const tipo = it.c === aqui ? 'aqui' : destinos.includes(it.c.id) ? 'destino' : 'anterior';
      const lr = rots[k];
      return `<g class="dt-pin dt-pin-${tipo}" data-id="${it.c.id}">
        ${tipo === 'aqui' ? `<circle cx="${it.x}" cy="${it.y}" r="${r * 2.6}" class="dt-pulso"/>` : ''}
        <circle cx="${it.x}" cy="${it.y}" r="${r * (tipo === 'aqui' ? 1.5 : 1.25)}" class="dt-pin-ponto"/>
        <rect x="${lr.x}" y="${lr.y}" width="${lr.w}" height="${lr.h}" rx="${lr.h / 2}" class="dt-pin-fundo"/>
        <text x="${lr.tx}" y="${lr.ty}" text-anchor="${lr.ancora}" font-size="${fs}" class="dt-pin-nome">${esc(it.texto)}</text></g>`;
    }).join('');
    const svg = `<svg class="dt-mapa-svg" viewBox="${vx} ${vy} ${vw} ${vh}" role="img" aria-label="Mapa com as cidades para onde dá para voar">
      <rect x="${vx - 50}" y="${vy - 50}" width="${vw + 100}" height="${vh + 100}" class="dt-oceano"/>
      ${terra}
      ${pontinhos}
      ${trajeto.length > 1 ? `<polyline points="${trajeto.map((p) => p.join(',')).join(' ')}" class="dt-trajeto" stroke-width="${r * 0.5}" stroke-dasharray="${r} ${r * 0.8}"/>` : ''}
      ${marcas}
      <g class="dt-aviao" style="display:none"><path d="M0 -1.2 L5 0 L0 1.2 L-1 0Z M1.2 0 L-1.5 -3.4 L-.4 -3.4 L3 0 L-.4 3.4 L-1.5 3.4Z M-3 0 L-4 -1.6 L-3.4 -1.6 L-2 0 L-3.4 1.6 L-4 1.6Z" fill="#fff" stroke="#1d1b18" stroke-width=".3" transform="scale(${r * 0.9})"/></g>
    </svg>`;
    const mapa = el('div', 'dt-mapa', svg);
    const lista = el('div', 'dt-destinos');
    const sub = el('p', 'dt-sub', destinos.length ? 'Para onde o trapalhão foi? Escolha a cidade que combina com as pistas.' : dt.indiceNaRota(caso, est) < 0 ? 'Ninguém viu o trapalhão por aqui. Volte e leia as pistas de novo!' : 'O trapalhão está nesta cidade! Ache o esconderijo.');
    for (const id of destinos) {
      const c = C(id);
      const b = el('button', 'dt-destino', `<span class="dt-destino-ic">${caso.modo === 'brasil' ? `<b>${c.uf}</b>` : c.bandeira}</span><span><strong>${esc(c.nome)}</strong><small>${esc(caso.modo === 'brasil' ? '' : c.pais)}</small></span><span class="dt-destino-voo">✈️ ${dt.HORAS.viajar} h</span>`);
      b.onclick = () => voar(id, mapa);
      lista.append(b);
    }
    if (anterior) {
      const c = C(anterior);
      const b = el('button', 'dt-destino dt-destino-volta', `<span class="dt-destino-ic">↩️</span><span><strong>Voltar para ${esc(c.nome)}</strong><small>cidade anterior</small></span><span class="dt-destino-voo">✈️ ${dt.HORAS.viajar} h</span>`);
      b.onclick = () => voar(anterior, mapa);
      lista.append(b);
    }
    const ficar = el('button', 'botao secundario', `🔎 Continuar em ${aqui.nome}`);
    ficar.onclick = () => { ctl.som('clique'); telaCidade(); };
    const rodape = el('div', 'dt-linha-botoes'); rodape.append(ficar);
    trocar(hud(), el('h3', 'dt-titulo', '🗺️ Para onde voar?'), mapa, sub, lista, rodape);
    // Tocar no nome da cidade no mapa também escolhe.
    mapa.querySelectorAll('.dt-pin-destino, .dt-pin-anterior').forEach((g) => { g.onclick = () => voar(g.dataset.id, mapa); });
    ctl.status(`Você está em ${aqui.nome}`, 'voce');
  }

  let voando = false;
  async function voar(destino, mapa) {
    if (voando || est.fim) return;
    voando = true;
    const ativa = ctl.ativa();
    const de = C(est.onde); const para = C(destino);
    raiz.querySelectorAll('.dt-destino, .botao').forEach((b) => { b.disabled = true; });
    ctl.som('voo');
    ctl.status(`Voando para ${para.nome}…`, 'voce');
    const aviao = mapa.querySelector('.dt-aviao');
    if (aviao && !reduzido()) {
      const [x0, y0] = xy(de); const [x1, y1] = xy(para);
      const d = Math.hypot(x1 - x0, y1 - y0) || 1;
      const cx = (x0 + x1) / 2 + ((y1 - y0) / d) * d * 0.25; const cy = (y0 + y1) / 2 - ((x1 - x0) / d) * d * 0.25;
      const linha = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      linha.setAttribute('d', `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`);
      linha.setAttribute('class', 'dt-rota-voo');
      aviao.before(linha);
      aviao.style.display = '';
      const dur = 1500; const t0 = performance.now();
      await new Promise((fim) => {
        const passo = (agora) => {
          if (!ativa()) return fim();
          const t = Math.min(1, (agora - t0) / dur);
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const px = (1 - e) ** 2 * x0 + 2 * (1 - e) * e * cx + e * e * x1;
          const py = (1 - e) ** 2 * y0 + 2 * (1 - e) * e * cy + e * e * y1;
          const dx = 2 * (1 - e) * (cx - x0) + 2 * e * (x1 - cx); const dy = 2 * (1 - e) * (cy - y0) + 2 * e * (y1 - cy);
          aviao.setAttribute('transform', `translate(${px} ${py}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`);
          if (t < 1) requestAnimationFrame(passo); else fim();
        };
        requestAnimationFrame(passo);
      });
    } else if (!await ctl.esperar(250)) { voando = false; return; }
    voando = false;
    if (!ativa()) return;
    dt.viajar(caso, est, destino);
    fala = null;
    if (est.fim === 'tempo') return terminar();
    carimbar = true;
    salvar();
    telaCidade();
  }

  // ----- Caderno de suspeitos -----
  function cartaoSuspeito(s, aberto = true) {
    return el('div', `dt-suspeito${aberto ? '' : ' fora'}`, `${bicho(s)}<strong>${esc(s.nome)}</strong><span class="dt-tracos">${dt.CATEGORIAS.map((c) => { const v = dt.valor(c.id, s[c.id]); return `<i title="${esc(v.nome)}">${v.icone}</i>`; }).join('')}</span>`);
  }

  function telaCaderno() {
    const caixa = el('div', 'dt-caderno');
    const descobertos = dt.tracosDescobertos(caso, est);
    if (descobertos.length) {
      const dicas = el('div', 'dt-dicas', `<b>As testemunhas contaram:</b><ul>${caso.paradas.flatMap((p, i) => p.lugares.filter((l, k) => l.tipo === 'traco' && est.vistos[`${caso.rota[i]}:${k}`]).map((l) => `<li>“${esc(l.texto)}”</li>`)).join('')}</ul>`);
      caixa.append(dicas);
    } else {
      caixa.append(el('div', 'dt-dicas', 'Ainda ninguém contou como o trapalhão é. Converse com as testemunhas!'));
    }
    for (const cat of dt.CATEGORIAS) {
      const linha = el('div', 'dt-cat', `<span class="dt-cat-nome">${cat.icone} ${cat.nome}</span>`);
      const chips = el('div', 'dt-chips');
      for (const v of dt.VALORES[cat.id]) {
        const b = el('button', 'dt-chip', `${v.icone} ${v.nome}`);
        b.setAttribute('aria-pressed', String(est.marcas[cat.id] === v.id));
        b.onclick = () => { dt.anotar(est, cat.id, v.id); ctl.som('clique'); salvar(); telaCaderno(); };
        chips.append(b);
      }
      linha.append(chips);
      caixa.append(linha);
    }
    const restam = dt.filtrar(est.marcas);
    const m = dt.mandado(est.marcas);
    const mandadoEl = m
      ? el('div', 'dt-mandado', `<div class="dt-mandado-papel">${bicho(dt.suspeito(m))}<div><small>MANDADO DE PRISÃO</small><strong>${esc(dt.suspeito(m).nome)}</strong><span>Agência Lupa Mirim</span></div><span class="dt-mandado-selo"><svg viewBox="0 0 20 20" width="24" height="24"><path d="M4 10.5 8.2 14.5 16 5.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div>`)
      : el('div', 'dt-mandado vazio', restam.length ? `Marque o que as testemunhas contaram. Ainda há <b>${restam.length}</b> suspeitos.` : 'Nenhum suspeito combina com tudo isso! Desmarque alguma coisa.');
    if (m && m !== ultimoMandado) ctl.som('premio');
    ultimoMandado = m;
    const grade = el('div', 'dt-bando');
    for (const s of dt.SUSPEITOS) grade.append(cartaoSuspeito(s, restam.includes(s)));
    const voltar = el('button', 'botao', '‹ Voltar para a investigação');
    voltar.onclick = () => { ctl.som('clique'); telaCidade(); };
    const rodape = el('div', 'dt-linha-botoes'); rodape.append(voltar);
    trocar(hud(), el('h3', 'dt-titulo', '📒 Caderno de suspeitos'), mandadoEl, caixa, grade, rodape);
    ctl.status(m ? `Mandado emitido: ${dt.suspeito(m).nome}!` : 'Marque as características do trapalhão', 'voce');
  }

  // ----- Fim -----
  function terminar() {
    const s = dt.suspeito(caso.vilao);
    const c = C(est.onde);
    const inicioC = C(caso.rota[0]);
    const venceu = est.fim === 'preso';
    const textos = {
      preso: `Você prendeu ${s.pronome === 'ela' ? 'a' : 'o'} ${s.nome}! ${caso.tesouro[0].toUpperCase()}${caso.tesouro.slice(1)} vai voltar para ${inicioC.nome}.`,
      semMandado: `Você achou ${s.pronome === 'ela' ? 'a' : 'o'} ${s.nome}, mas sem mandado não dava para prender… ${s.pronome === 'ela' ? 'Ela' : 'Ele'} fugiu de fininho! Na próxima, complete o caderno antes.`,
      mandadoErrado: `Você achou ${s.pronome === 'ela' ? 'a' : 'o'} ${s.nome}, mas o mandado era para ${dt.suspeito(dt.mandado(est.marcas))?.nome ?? 'outro trapalhão'}! ${s.pronome === 'ela' ? 'Ela' : 'Ele'} escapou rindo. Confira bem as pistas da próxima vez.`,
      tempo: `O prazo acabou e ${s.pronome === 'ela' ? 'a' : 'o'} ${s.nome} escapou desta vez… Mas a Agência Lupa Mirim confia em você: no próximo caso você pega!`,
    };
    const texto = textos[est.fim];
    const moedas = venceu ? dt.MOEDAS[caso.nivel] : 0;
    const antes = dt.album(prefs.historico)[caso.modo];
    const novas = venceu ? caso.rota.filter((id) => !antes.has(id)) : [];
    if (venceu) {
      prefs.carteira.moedas = (prefs.carteira.moedas ?? 0) + moedas;
      guardar();
    }
    const palco = el('div', `dt-fim ${venceu ? 'venceu' : 'perdeu'}`);
    const cenaFim = venceu
      ? `<div class="dt-fim-cena">${cena(c)}<div class="dt-jaula">${bicho(s)}<div class="dt-grades"></div></div><img class="dt-fim-menina" alt="" src="${retratoDetetive('uau')}"><div class="dt-confete">${Array.from({ length: 18 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * 0.15}s;--c:${['#ff5c8a', '#ffd21f', '#3e8bff', '#2fbf71', '#a35cff'][k % 5]}"></i>`).join('')}</div></div>`
      : `<div class="dt-fim-cena">${cena(c)}<div class="dt-fuga">${bicho(s)}<span class="dt-poeira">💨</span></div><img class="dt-fim-menina" alt="" src="${retratoDetetive('feliz')}"></div>`;
    palco.innerHTML = `${cenaFim}<div class="dt-fim-texto"><strong>${venceu ? '🎉 Caso resolvido!' : est.fim === 'tempo' ? '⏰ O prazo acabou' : '💨 Escapou!'}</strong><p>${esc(texto)}</p>${venceu ? `<span class="dt-ganho">+${moedas} 🪙</span>` : ''}</div>`;
    if (venceu) {
      const fig = el('div', 'dt-fim-figs', `<b>${novas.length ? `Figurinhas novas no álbum: ${novas.length}` : 'Figurinhas desta viagem'}</b>`);
      const tira = el('div', 'dt-fim-tira');
      for (const id of caso.rota) tira.append(el('div', `dt-album-item${novas.includes(id) ? ' nova' : ''}`, selo(C(id), true, caso.modo)));
      fig.append(tira);
      palco.append(fig);
    }
    const linha = el('div', 'dt-linha-botoes');
    const bNovo = el('button', 'botao', '🔎 Novo caso');
    bNovo.onclick = () => { ctl.som('clique'); inicio(); };
    const modo = caso.modo;
    const bAlbum = el('button', 'botao secundario', '📔 Álbum');
    bAlbum.onclick = () => { ctl.som('clique'); telaAlbum(modo); };
    linha.append(bAlbum, bNovo);
    palco.append(linha);
    trocar(palco);
    if (venceu) ctl.som('apito');
    else ctl.som('vupt');
    const extra = { nivel: caso.nivel, modo: caso.modo, horas: est.tempo };
    if (venceu) Object.assign(extra, { cidades: [...caso.rota], pontos: moedas });
    ctl.fim(venceu ? 'vitoria' : 'derrota', venceu ? `Caso resolvido! +${moedas} moedas` : est.fim === 'tempo' ? 'O prazo acabou. Tente de novo!' : `${s.nome} escapou. Tente de novo!`, null, extra);
    caso = null;
  }

  // ----- Começo -----
  function retomar(s) {
    if (!s?.caso || !s?.est || s.v !== 1) return false;
    try {
      caso = s.caso; est = s.est; fala = null;
      if (!C(est.onde)) throw new Error('cidade');
      telaCidade();
      ctl.status('Caso retomado: continue a investigação!', 'voce');
      return true;
    } catch { caso = null; est = null; return false; }
  }

  if (!retomar(ctl.salvo())) inicio();
  return { reiniciar: () => inicio() };
}
