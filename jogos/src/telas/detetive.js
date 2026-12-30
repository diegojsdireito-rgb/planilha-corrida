// Tela do Detetive pelo Mundo: escolha da viagem (Brasil ou Mundo), investigação em cada
// cidade (três lugares com testemunhas), mapa com o avião, caderno de suspeitos e a captura.
// Entre as partes, a “novelinha”: cenas curtas animadas (plantão na TV, a chefe, o pouso em
// cada cidade, o trapalhão passando correndo, a perseguição e a manchete do jornal), e mais:
// decolagem, cidade errada, chamadas da chefe, noite no hotel, bilhete, mandado e medalha.
import { el, MOEDA } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import { retrato } from '../personagem.js';
import * as dt from '../detetive.js';
import * as voz from '../voz.js';
import { CENAS, CHEFE, VOZ_DO_LUGAR, semEle, pacoteDaCidade, prepCidade as prep } from '../detetive-voz.js';

export const INFO = {
  id: 'detetive',
  nome: 'Detetive pelo Mundo',
  descricao: 'Siga as pistas e pegue o trapalhão',
  solo: true,
  rotuloNivel: 'Nível do próximo caso',
  regras: [
    'Um trapalhão do Bando da Bagunça roubou um tesouro e fugiu! Escolha a viagem: 🇧🇷 Brasil (as 27 capitais e outras cidades famosas) ou 🌎 Mundo (cidades famosas de todos os continentes).',
    'Em cada cidade, entre nos três lugares e converse com as testemunhas: pergunte se viram alguém estranho, para onde o trapalhão foi (comidas, festas, monumentos, bandeiras…) e como ele era. Cada testemunha sabe uma coisa só!',
    'Toque em ✈️ Viajar e escolha a próxima cidade no mapa. Se ninguém viu nada por lá, você errou o caminho: volte e leia as pistas de novo.',
    'Entrar num lugar gasta 2 horas (conversar à vontade lá dentro não gasta mais nada) e voar gasta 5. Se o prazo acabar, o trapalhão escapa.',
    'Nas cidades certas, às vezes o trapalhão disfarçado passa correndo e deixa cair alguma coisa: sinal de que você está no caminho certo! Cuidado com os capangas do Bando, que atrasam você 1 hora. Toque na cena para passar, ou em Pular ▶.',
    'Anote no 📒 Caderno o que as testemunhas contaram sobre o trapalhão. Quando sobrar um suspeito só, sai o mandado de prisão.',
    'Na última cidade, as testemunhas avisam que ele está perto: ache o esconderijo. Com o mandado certo, ele vai preso; sem mandado ou com o mandado errado, ele foge.',
    'Fácil: 3 cidades e pistas diretas. Médio: 5 cidades. Difícil: 7 cidades, pistas que pedem mais conhecimento e prazo mais justo.',
    'Caso resolvido dá moedas ' + MOEDA + ' (20, 35 ou 50, conforme o nível) e figurinhas das cidades no 📔 Álbum de viagens.',
    'A cada caso resolvido, a Dona Coruja entrega uma medalha. Com 3, 7, 15 e 30 casos, você sobe de posto: Detetive Aprendiz, Júnior, Detetive, Super Detetive e Detetive Lendária!',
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
  // --- Cidades famosas do Brasil que não são capitais ---
  cataratas: () => `<path d="M0 40 Q40 30 70 44 L70 110 H0Z" fill="#3f8f4a"/><path d="M200 36 Q160 30 132 44 L132 110 H200Z" fill="#4fa95a"/><path d="M60 44 Q100 30 142 44 L140 82 H62Z" fill="#5c9e52"/>${[66, 78, 90, 102, 114, 126].map((x, k) => `<path d="M${x} ${44 - (k % 3)} q2 20 -1 40" stroke="#fff" stroke-width="${5 + (k % 2) * 2}" fill="none" opacity=".92"/>`).join('')}${[8, 22, 36, 150, 166, 182].map((x, k) => `<path d="M${x} ${46 + k % 2 * 4} q2 22 -1 44" stroke="#e3f6ff" stroke-width="4" fill="none" opacity=".85"/>`).join('')}<path d="M0 86 Q100 78 200 86 V110 H0Z" fill="#4fb3e0"/><ellipse cx="100" cy="86" rx="60" ry="8" fill="#fff" opacity=".75"/><path d="M40 92 A60 50 0 0 1 160 92" fill="none" stroke="#ff5252" stroke-width="2" opacity=".55"/><path d="M44 92 A56 46 0 0 1 156 92" fill="none" stroke="#ffd21f" stroke-width="2" opacity=".55"/><path d="M48 92 A52 42 0 0 1 152 92" fill="none" stroke="#4caf50" stroke-width="2" opacity=".55"/><path d="M52 92 A48 38 0 0 1 148 92" fill="none" stroke="#2196f3" stroke-width="2" opacity=".5"/>`,
  barroca: () => `<path d="M0 70 Q60 56 120 66 T200 60 V110 H0Z" fill="#7cae5c"/>${[[10, 74, '#fff3e0'], [34, 78, '#ffe0b2'], [150, 76, '#fff8e1'], [174, 72, '#ffecb3']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="22" height="${110 - y}" fill="${c}"/><path d="M${x - 2} ${y} h26 l-4 -6 h-18Z" fill="#c0603b"/><rect x="${x + 4}" y="${y + 6}" width="5" height="7" fill="#1e88e5"/><rect x="${x + 13}" y="${y + 6}" width="5" height="7" fill="#1e88e5"/>`).join('')}<rect x="66" y="40" width="68" height="52" fill="#fffdf6" stroke="#cbbfa6" stroke-width=".8"/><path d="M78 40 Q100 22 122 40Z" fill="#fffdf6" stroke="#cbbfa6" stroke-width=".8"/><circle cx="100" cy="34" r="4" fill="#5d4037"/>${[60, 128].map((x) => `<rect x="${x}" y="22" width="12" height="70" fill="#fffdf6" stroke="#cbbfa6" stroke-width=".8"/><path d="M${x - 1} 22 Q${x + 6} 10 ${x + 13} 22Z" fill="#8d6e63"/><path d="M${x + 6} 12 v-6 M${x + 3} 9 h6" stroke="#5d4037" stroke-width="1"/><rect x="${x + 3}" y="30" width="6" height="8" rx="3" fill="#5d4037"/>`).join('')}<path d="M92 92 v-16 q8 -8 16 0 v16Z" fill="#6d4c41"/><rect x="76" y="52" width="8" height="10" rx="4" fill="#90caf9"/><rect x="116" y="52" width="8" height="10" rx="4" fill="#90caf9"/><path d="M0 100 H200" stroke="#a1887f" stroke-width="10" stroke-dasharray="4 2"/>`,
  chale: () => `${grama(92, '#8bc97a')}<ellipse cx="150" cy="98" rx="40" ry="6" fill="#4fc3f7"/>${[[22, '#fff3e0', '#8d4a2b'], [76, '#ffe0b2', '#6d4c41'], [128, '#fff8e1', '#a0522d']].map(([x, c, t]) => `<rect x="${x}" y="58" width="40" height="34" fill="${c}"/><path d="M${x - 6} 60 L${x + 20} 30 L${x + 46} 60Z" fill="${t}"/><path d="M${x} 62 H${x + 40} M${x} 92 V58 M${x + 40} 92 V58 M${x + 20} 58 V92" stroke="#6d4c41" stroke-width="1.4"/><rect x="${x + 5}" y="66" width="9" height="9" fill="#90caf9" stroke="#6d4c41"/><rect x="${x + 26}" y="66" width="9" height="9" fill="#90caf9" stroke="#6d4c41"/><path d="M${x + 4} 77 h11 M${x + 25} 77 h11" stroke="#e53935" stroke-width="2"/>`).join('')}${Array.from({ length: 16 }, (_, k) => `<circle cx="${6 + k * 12.5}" cy="${98 + (k % 2) * 3}" r="4" fill="${['#64b5f6', '#9575cd', '#f48fb1', '#7986cb'][k % 4]}"/>`).join('')}`,
  colonial: () => `${mar(88)}<path d="M120 88 L200 60 V88Z" fill="#4f9a48" opacity=".8"/><path d="M0 70 Q40 40 80 64 L100 88 H0Z" fill="#5a8f4e"/>${[[8, '#1e88e5'], [36, '#fbc02d'], [64, '#43a047'], [92, '#e53935']].map(([x, c]) => `<rect x="${x}" y="64" width="26" height="26" fill="#fff"/><path d="M${x - 2} 64 h30 l-3 -6 h-24Z" fill="#c0603b"/><rect x="${x + 4}" y="70" width="6" height="8" fill="${c}"/><rect x="${x + 15}" y="70" width="6" height="8" fill="${c}"/><rect x="${x + 10}" y="80" width="6" height="10" fill="${c}"/>`).join('')}<path d="M0 92 H120" stroke="#9e9e9e" stroke-width="4" stroke-dasharray="3 2"/><g transform="translate(150 84)"><path d="M-20 0 h40 l-6 8 h-28Z" fill="#fff"/><path d="M-20 0 h40" stroke="#e53935" stroke-width="2"/><path d="M0 0 V-30 L18 -4Z" fill="#ffcc80"/><path d="M-2 0 V-24 L-16 -4Z" fill="#fff59d"/></g>`,
  aguaclara: () => `<rect width="200" height="110" fill="#7fdcf0"/><path d="M0 0 H200 V20 Q100 26 0 20Z" fill="#b3ecff"/><path d="M0 20 Q100 26 200 20" stroke="#fff" stroke-width="1.6" fill="none"/>${[20, 70, 130, 180].map((x) => `<path d="M${x} 20 l-8 90 M${x + 10} 20 l6 90" stroke="#fff" stroke-width="5" opacity=".15"/>`).join('')}<path d="M0 98 Q50 90 100 96 T200 94 V110 H0Z" fill="#e8d7a8"/>${[[20, 96], [150, 94], [178, 98]].map(([x, y]) => `<path d="M${x} ${y} q-4 -16 2 -26 q2 12 4 26Z" fill="#43a047"/><path d="M${x + 6} ${y} q4 -14 -2 -22 q0 10 -2 22Z" fill="#66bb6a"/>`).join('')}${[[60, 50, '#ffb300'], [96, 64, '#fb8c00'], [128, 44, '#ffd54f'], [80, 80, '#90a4ae'], [150, 70, '#ffb300']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><ellipse rx="9" ry="4.5" fill="${c}"/><path d="M8 0 l6 -4 v8Z" fill="${c}"/><circle cx="-5" cy="-1" r="1" fill="#333"/><path d="M-2 -4 q3 -3 6 0" stroke="${c}" stroke-width="1.4" fill="none"/></g>`).join('')}<g transform="translate(40 34)"><ellipse rx="10" ry="4" fill="#ff7043"/><rect x="-16" y="-2" width="8" height="4" rx="2" fill="#263238"/><path d="M-4 -4 v-12" stroke="#ff7043" stroke-width="2"/></g>${[30, 34, 38].map((x, k) => `<circle cx="${x + k}" cy="${26 - k * 5}" r="${1.2 + k * 0.4}" fill="none" stroke="#fff" stroke-width=".7"/>`).join('')}`,
  imperial: () => `<path d="M0 70 L30 40 L60 62 L90 34 L130 60 L160 38 L200 64 V110 H0Z" fill="#6aa35c"/>${grama(92, '#8fd17c')}<rect x="40" y="56" width="120" height="36" fill="#ffd8a8"/><rect x="80" y="46" width="40" height="46" fill="#ffcc80"/><path d="M76 46 h48 l-24 -12Z" fill="#fff3e0" stroke="#e0b47a"/><path d="M36 56 h128 v-4 h-128Z" fill="#fff3e0"/>${[46, 58, 128, 140, 152].map((x) => `<rect x="${x}" y="62" width="6" height="10" fill="#fff" stroke="#e0b47a" stroke-width=".6"/><rect x="${x}" y="76" width="6" height="10" fill="#fff" stroke="#e0b47a" stroke-width=".6"/>`).join('')}${[84, 96, 108].map((x) => `<rect x="${x}" y="52" width="6" height="14" rx="3" fill="#fff"/>`).join('')}<path d="M94 92 v-14 q6 -6 12 0 v14Z" fill="#8d6e63"/><g transform="translate(100 28)"><path d="M-7 0 L-8 -8 L-4 -4 L0 -10 L4 -4 L8 -8 L7 0Z" fill="#ffd54f" stroke="#c49000" stroke-width=".8"/><circle cx="0" cy="-12" r="1.4" fill="#e53935"/></g>${arvore(20, 92, 1.4)}${arvore(182, 92, 1.4)}`,
  doisirmaos: () => `${mar(74)}<path d="M84 76 Q90 34 104 30 Q114 36 112 76Z" fill="#6d8f4a"/><path d="M110 76 Q118 40 130 38 Q140 44 138 76Z" fill="#5c7f3e"/><path d="M90 50 q8 -4 14 2 M116 52 q8 -4 14 2" stroke="#8bc34a" stroke-width="3" fill="none"/><path d="M0 76 Q30 60 56 76Z" fill="#7cae5c"/>${areia(96)}${coqueiro(20, 98, 1.2)}<g transform="translate(132 84)"><path d="M-14 4 Q-4 -14 14 -4 Q6 -2 4 4 Q-4 2 -14 4Z" fill="#78909c"/><path d="M0 -8 l2 -6 l3 5Z" fill="#78909c"/><circle cx="8" cy="-4" r=".9" fill="#fff"/></g><path d="M122 88 q4 -3 8 0 q4 3 8 0" stroke="#fff" stroke-width="1" fill="none"/>`,
  navios: () => `${mar(80)}<path d="M0 92 Q100 84 200 92 V110 H0Z" fill="#f3d9a0"/><path d="M0 96 H200 V104 H0Z" fill="#7cc96b"/>${Array.from({ length: 12 }, (_, k) => `<circle cx="${8 + k * 17}" cy="100" r="2.4" fill="${['#e53935', '#ffd21f', '#ab47bc'][k % 3]}"/>`).join('')}<g transform="translate(40 60)"><path d="M0 10 h90 l-8 12 h-76Z" fill="#37474f"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${8 + k * 12}" y="${k % 2 ? 0 : -6}" width="11" height="${k % 2 ? 10 : 16}" fill="${['#e53935', '#1e88e5', '#ffb300', '#43a047', '#ef6c00', '#8e24aa'][k]}" stroke="#263238" stroke-width=".4"/>`).join('')}<rect x="78" y="-12" width="10" height="22" fill="#eceff1"/><rect x="80" y="-8" width="6" height="3" fill="#90caf9"/></g><g transform="translate(164 40)"><path d="M0 40 V0 h4 V40" fill="#ffb300"/><path d="M2 2 L-24 2 L-24 6" fill="none" stroke="#ffb300" stroke-width="2.6"/><path d="M-24 6 V18" stroke="#555" stroke-width=".8"/></g>`,
  bandeirinhas: () => `${grama(92, '#c5a467')}<path d="M0 96 H200 V110 H0Z" fill="#b3875a"/>${[[10, 22, 190, 22], [0, 40, 200, 44]].map(([x1, y1, x2, y2], j) => `<path d="M${x1} ${y1} Q100 ${y1 + 16} ${x2} ${y2}" fill="none" stroke="#795548" stroke-width=".7"/>${Array.from({ length: 13 }, (_, k) => { const x = x1 + (k + 0.5) * (x2 - x1) / 13; const y = y1 + 16 * (1 - Math.pow((x - 100) / 100, 2)) * 0.75; return `<path d="M${x - 5} ${y} h10 l-5 8Z" fill="${['#e53935', '#ffd21f', '#1e88e5', '#43a047', '#ff7aa8', '#ff9800'][(k + j * 2) % 6]}"/>`; }).join('')}`).join('')}<g transform="translate(100 84)"><path d="M-12 8 L12 8 L8 4 L-8 4Z" fill="#6d4c41"/><path d="M-8 4 q-2 -12 8 -20 q10 8 8 20Z" fill="#ff7043"/><path d="M-4 4 q0 -8 4 -12 q4 4 4 12Z" fill="#ffd54f"/></g>${[[68, '#e91e63'], [132, '#1e88e5']].map(([x, c]) => `<g transform="translate(${x} 72)"><circle cx="0" cy="-6" r="4" fill="#ffcc80"/><path d="M-6 -12 h12 l-6 -6Z" fill="#fbc02d"/><path d="M-6 0 h12 l4 16 h-20Z" fill="${c}"/><path d="M-8 6 h16" stroke="#fff" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M-3 16 v8 M3 16 v8" stroke="#5d4037" stroke-width="2"/></g>`).join('')}`,
  barro: () => `<path d="M0 84 H200 V110 H0Z" fill="#d7a86e"/><path d="M0 40 h200 v8 h-200Z" fill="#e57373"/>${[0, 40, 80, 120, 160].map((x, k) => `<path d="M${x} 48 l20 10 l20 -10Z" fill="${k % 2 ? '#fff176' : '#4fc3f7'}"/>`).join('')}<rect x="10" y="74" width="180" height="10" fill="#8d5a2b"/>${[[30, '#c0603b', '#1e88e5'], [62, '#b5562f', '#e53935'], [94, '#c0603b', '#43a047'], [126, '#a84f2a', '#ffb300'], [158, '#c0603b', '#8e24aa']].map(([x, b, r], k) => `<g transform="translate(${x} 74)"><ellipse cx="0" cy="0" rx="9" ry="2" fill="#6d4c41" opacity=".4"/><path d="M-6 0 q0 -14 6 -16 q6 2 6 16Z" fill="${r}"/><circle cx="0" cy="-20" r="5" fill="${b}"/><path d="M-6 -22 h12 l-2 -5 h-8Z" fill="${k % 2 ? '#fbc02d' : '#6d4c41'}"/><path d="M-6 -10 l-5 ${k % 2 ? -6 : 4} M6 -10 l5 ${k % 2 ? 4 : -6}" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/></g>`).join('')}${[[20, 96], [70, 100], [120, 96], [172, 100]].map(([x, y]) => `<path d="M${x - 6} ${y} q0 -10 6 -10 q6 0 6 10Z" fill="#b5562f"/><path d="M${x - 3} ${y - 10} h6" stroke="#8d3f20" stroke-width="2"/>`).join('')}`,
  bois: () => `<path d="M0 86 H200 V110 H0Z" fill="#7cb862"/><path d="M0 40 Q50 20 100 40 V86 H0Z" fill="#ffcdd2"/><path d="M100 40 Q150 20 200 40 V86 H100Z" fill="#bbdefb"/>${Array.from({ length: 40 }, (_, k) => { const x = 4 + (k % 20) * 10; const y = 56 + Math.floor(k / 20) * 9 + (k % 2) * 2; return `<circle cx="${x}" cy="${y}" r="2.6" fill="${x < 100 ? (k % 3 ? '#e53935' : '#fff') : (k % 3 ? '#1e63d6' : '#fff')}"/>`; }).join('')}<path d="M0 50 Q50 32 100 50" stroke="#e53935" stroke-width="3" fill="none"/><path d="M100 50 Q150 32 200 50" stroke="#1e63d6" stroke-width="3" fill="none"/>${[[76, '#fff', '#e53935', 'coracao'], [130, '#263238', '#1e63d6', 'estrela']].map(([x, cor, manto, sinal]) => `<g transform="translate(${x} 76) scale(.82)"><path d="M-22 -2 Q-24 -18 -8 -20 H14 Q24 -18 22 -2 L18 8 H-18Z" fill="${manto}" stroke="#ffd54f" stroke-width="1.6"/><path d="M-20 8 Q0 14 20 8" stroke="#ffd54f" stroke-width="2" fill="none"/>${[-14, -6, 2, 10].map((d) => `<path d="M${d} 8 v6" stroke="#ffd54f" stroke-width="1.4"/>`).join('')}<path d="M14 -18 q14 -10 16 -2 q-2 8 -10 6Z" fill="${cor}" stroke="#333" stroke-width=".6"/><path d="M22 -24 q-4 -8 -10 -6 M26 -24 q6 -6 10 -2" stroke="#f5f5f5" stroke-width="2.2" fill="none"/><circle cx="24" cy="-16" r="1" fill="${cor === '#fff' ? '#333' : '#fff'}"/>${sinal === 'estrela' ? '<path d="M22 -22 l1 2 2 .2 -1.5 1.4 .5 2 -2 -1 -2 1 .5 -2 -1.5 -1.4 2 -.2Z" fill="#ffd54f"/>' : '<path d="M22 -21 q-2 -2 -3 0 q0 2 3 4 q3 -2 3 -4 q-1 -2 -3 0Z" fill="#e53935"/>'}</g>`).join('')}`,
  caravela: () => `${mar(80)}${areia(96)}${coqueiro(18, 100, 1.3)}${coqueiro(184, 100, 1.2)}<path d="M150 80 Q170 50 200 56 V80Z" fill="#e0a96d"/><g transform="translate(86 78)"><path d="M-30 0 h62 l-8 12 h-46Z" fill="#8d5a2b"/><path d="M-30 0 l-4 -6 h10Z M32 0 l6 -8 v8Z" fill="#6d4c41"/><path d="M-8 0 V-44 M14 0 V-36" stroke="#5d4037" stroke-width="1.6"/><path d="M-20 -40 Q-8 -30 4 -40 V-14 Q-8 -8 -20 -14Z" fill="#fffde7" stroke="#bcaaa4" stroke-width=".6"/><path d="M-14 -34 h12 M-8 -38 v20" stroke="#e53935" stroke-width="3"/><path d="M4 -32 Q14 -24 24 -32 V-10 Q14 -6 4 -10Z" fill="#fffde7" stroke="#bcaaa4" stroke-width=".6"/><path d="M8 -26 h12 M14 -30 v16" stroke="#e53935" stroke-width="2.4"/><path d="M-8 -44 l8 3 l-8 3Z" fill="#1e88e5"/></g>`,
  enxaimel: () => `${grama(94, '#8bc97a')}${[[8, '#fff8e1', '#c62828'], [56, '#ffe0b2', '#6d4c41'], [104, '#fff3e0', '#c62828'], [152, '#fffde7', '#5d4037']].map(([x, c, t]) => `<rect x="${x}" y="50" width="42" height="44" fill="${c}"/><path d="M${x - 3} 52 L${x + 21} 22 L${x + 45} 52Z" fill="${t}"/><g stroke="#4e342e" stroke-width="2"><path d="M${x} 50 H${x + 42} M${x} 72 H${x + 42} M${x} 94 V50 M${x + 42} 94 V50 M${x + 21} 50 V94"/><path d="M${x} 50 L${x + 21} 72 M${x + 42} 50 L${x + 21} 72 M${x} 94 L${x + 21} 72" stroke-width="1.4"/></g><rect x="${x + 5}" y="56" width="8" height="9" fill="#90caf9" stroke="#4e342e"/><rect x="${x + 29}" y="56" width="8" height="9" fill="#90caf9" stroke="#4e342e"/><rect x="${x + 5}" y="64" width="8" height="3" fill="#e53935"/><rect x="${x + 29}" y="64" width="8" height="3" fill="#e53935"/>`).join('')}<path d="M0 30 Q100 44 200 30" stroke="#795548" stroke-width=".6" fill="none"/>${Array.from({ length: 12 }, (_, k) => `<path d="M${k * 17 + 6} ${32 + 9 * Math.sin((k / 11) * Math.PI)} h8 l-4 6Z" fill="${['#1e88e5', '#fff', '#e53935'][k % 3]}"/>`).join('')}`,
  chapada: () => `<path d="M0 60 L10 38 H54 L64 62 L80 50 H112 L122 64 V110 H0Z" fill="#c8794a"/><path d="M10 38 H54 L56 44 H8Z M80 50 H112 L114 55 H78Z" fill="#5c8f4a"/><path d="M120 66 L134 34 H188 L200 58 V110 H120Z" fill="#b5653d"/><path d="M134 34 H188 L190 40 H132Z" fill="#5c8f4a"/>${[[20, 60], [44, 64], [150, 54], [172, 60]].map(([x, y]) => `<path d="M${x} ${y} h10 M${x + 2} ${y + 8} h14" stroke="#8d4a2b" stroke-width="1.4"/>`).join('')}<path d="M156 34 q2 30 -2 58" stroke="#e3f6ff" stroke-width="3" fill="none"/>${grama(92, '#7cae5c')}<ellipse cx="156" cy="96" rx="18" ry="4" fill="#4fc3f7"/><path d="M30 100 Q70 94 100 104" stroke="#a0522d" stroke-width="6" fill="none" opacity=".6"/><g transform="translate(80 96)"><path d="M-5 0 L0 -7 L5 0 L0 4Z" fill="#f8bbd0" stroke="#d81b60" stroke-width=".8"/><path d="M8 -6 l1 -3 1 3 3 1 -3 1 -1 3 -1 -3 -3 -1Z" fill="#fff"/></g>`,
  flores: () => `${grama(66, '#8fd17c')}${['#e53935', '#ffd21f', '#ff7aa8', '#ab47bc', '#ff9800', '#e53935'].map((c, k) => `<path d="M0 ${70 + k * 7} Q100 ${64 + k * 7} 200 ${70 + k * 7} V${76 + k * 7} Q100 ${70 + k * 7} 0 ${76 + k * 7}Z" fill="${c}"/>`).join('')}<path d="M112 70 L116 30 H132 L136 70Z" fill="#8d6e63"/><path d="M112 30 h24 l-12 -12Z" fill="#5d4037"/><g transform="translate(124 30)" class="dt-pas2"><path d="M0 0 L-4 -26 L4 -26Z M0 0 L26 -4 L26 4Z M0 0 L4 26 L-4 26Z M0 0 L-26 4 L-26 -4Z" fill="#fff" stroke="#bcaaa4" stroke-width=".6"/><circle r="2.2" fill="#5d4037"/></g><rect x="120" y="52" width="8" height="18" fill="#5d4037"/><g transform="translate(46 0)"><rect x="20" y="44" width="34" height="24" fill="#fff3e0"/><path d="M16 44 L37 26 L58 44Z" fill="#e65100"/><path d="M30 32 h14 v12 h-14Z" fill="#fff3e0"/><rect x="26" y="50" width="8" height="8" fill="#90caf9"/><rect x="40" y="54" width="8" height="14" fill="#6d4c41"/></g>`,
  // --- Cidades novas do mundo ---
  gondola: () => `<path d="M0 74 H200 V110 H0Z" fill="#3e9fb5"/>${[[0, 30, 46, '#ef9a9a'], [46, 22, 40, '#ffcc80'], [86, 34, 30, '#fff59d'], [140, 26, 60, '#f8bbd0']].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${74 - y}" fill="${c}"/>${[0, 1, 2].map((i) => `<path d="M${x + 6 + i * (w - 12) / 2.5} ${y + 22} v-6 q3 -4 6 0 v6Z" fill="#5d4037"/>`).join('')}<rect x="${x}" y="${y}" width="${w}" height="3" fill="#a1887f"/>`).join('')}<path d="M116 74 V54 Q128 40 140 54 V74" fill="none" stroke="#efe6d2" stroke-width="5"/><path d="M0 80 q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#b2ebf2" stroke-width="1.2"/><g transform="translate(70 90)"><path d="M-36 -4 Q0 6 36 -6 Q40 -10 42 -16 Q40 -6 30 0 Q0 10 -32 2 Q-38 0 -40 -8 Q-38 -4 -36 -4Z" fill="#212121"/><path d="M36 -10 l6 -2 l-2 6Z" fill="#cfd8dc"/><g transform="translate(-14 -6)"><path d="M0 0 V-18" stroke="#3e2723" stroke-width="2"/><rect x="-4" y="-16" width="8" height="10" fill="#fff"/><path d="M-4 -14 h8 M-4 -11 h8 M-4 -8 h8" stroke="#e53935" stroke-width="1.2"/><circle cy="-20" r="3.4" fill="#ffcc80"/><path d="M-5 -22 h10 l-2 -3 h-6Z" fill="#fdd835"/><path d="M2 -14 L18 8" stroke="#5d4037" stroke-width="1.4"/></g></g>${[[90, 20], [110, 16]].map(([x, y]) => `<path d="M${x} ${y} q3 -3 6 0 q3 -3 6 0" stroke="#555" stroke-width="1" fill="none"/>`).join('')}`,
  urso: () => `${grama(92, '#cfc6b0')}<rect x="0" y="40" width="200" height="52" fill="#f5e6c8"/>${[0, 40, 80, 120, 160].map((x) => `<rect x="${x + 6}" y="48" width="12" height="18" fill="#90caf9" stroke="#bcaaa4"/><rect x="${x + 22}" y="48" width="12" height="18" fill="#90caf9" stroke="#bcaaa4"/><path d="M${x + 4} 68 h32" stroke="#455a64" stroke-width="2"/>`).join('')}<rect x="0" y="36" width="200" height="5" fill="#d7ccc8"/><rect x="82" y="80" width="36" height="12" fill="#bcaaa4"/><g transform="translate(118 80)"><path d="M0 0 V-40" stroke="#6d4c41" stroke-width="4"/><circle cy="-46" r="16" fill="#558b2f"/><circle cx="-10" cy="-40" r="9" fill="#689f38"/><circle cx="10" cy="-38" r="9" fill="#689f38"/>${[[-8, -48], [6, -52], [12, -40], [-12, -38], [0, -40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#e53935"/>`).join('')}</g><g transform="translate(96 80)"><path d="M-14 0 q-2 -14 4 -22 q10 -8 18 0 q6 10 2 22Z" fill="#6d4c41"/><path d="M8 -20 q8 -6 14 -14" stroke="#6d4c41" stroke-width="5" stroke-linecap="round"/><circle cx="2" cy="-28" r="8" fill="#6d4c41"/><circle cx="-3" cy="-34" r="2.6" fill="#5d4037"/><circle cx="7" cy="-34" r="2.6" fill="#5d4037"/><ellipse cx="4" cy="-25" rx="3.4" ry="2.4" fill="#8d6e63"/><circle cx="5" cy="-26" r="1" fill="#222"/></g>`,
  rodagigante: () => `${grama(94, '#9ccc65')}<g transform="translate(100 50)"><path d="M0 0 L-24 44 M0 0 L24 44" stroke="#c62828" stroke-width="3"/><circle r="38" fill="none" stroke="#c62828" stroke-width="2.4"/><circle r="30" fill="none" stroke="#e57373" stroke-width="1"/>${Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * Math.PI * 2; return `<path d="M0 0 L${38 * Math.cos(a)} ${38 * Math.sin(a)}" stroke="#e57373" stroke-width=".7"/><rect x="${38 * Math.cos(a) - 4}" y="${38 * Math.sin(a) - 1}" width="8" height="6" rx="1.4" fill="${k % 2 ? '#c62828' : '#ef5350'}"/>`; }).join('')}<circle r="3.4" fill="#7f0000"/></g>${arvore(28, 94, 1.5)}${arvore(176, 94, 1.5, '#43a047')}<path d="M140 94 h40 v-10 l-20 -8 l-20 8Z" fill="#fff8e1" stroke="#d7ccc8"/>`,
  relogio: () => `${grama(94, '#b0bec5')}<rect x="20" y="52" width="40" height="42" fill="#ffccbc"/><path d="M18 52 L40 34 L62 52Z" fill="#d84315"/><rect x="140" y="56" width="44" height="38" fill="#fff9c4"/><path d="M138 56 L162 36 L186 56Z" fill="#bf360c"/><rect x="72" y="30" width="56" height="64" fill="#efe6d2" stroke="#bcaaa4"/><path d="M70 30 L80 4 L90 30 M110 30 L120 4 L130 30" fill="#455a64"/><path d="M86 30 L100 12 L114 30Z" fill="#37474f"/><circle cx="100" cy="56" r="18" fill="#1e3a5f" stroke="#ffd54f" stroke-width="2.4"/><circle cx="100" cy="56" r="12" fill="#3e6ca8" stroke="#ffd54f" stroke-width=".8"/>${Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return `<circle cx="${100 + 15 * Math.cos(a)}" cy="${56 + 15 * Math.sin(a)}" r=".9" fill="#ffd54f"/>`; }).join('')}<path d="M100 56 L100 44 M100 56 L108 60" stroke="#ffd54f" stroke-width="1.6" stroke-linecap="round"/><circle cx="106" cy="50" r="2.4" fill="#ffd54f"/><rect x="80" y="78" width="8" height="10" fill="#8d6e63"/><rect x="112" y="78" width="8" height="10" fill="#8d6e63"/>`,
  pagode: () => `${grama(94, '#c5e1a5')}<rect x="20" y="80" width="160" height="14" fill="#fff8e1"/>${[[50, 44, 30], [100, 20, 40], [150, 44, 30]].map(([x, y, w]) => `<rect x="${x - w / 2}" y="${y + 24}" width="${w}" height="${56 - y}" fill="#fff3e0"/>${[0, 1, 2].map((i) => `<path d="M${x - w / 2 - 6 + i * 4} ${y + 24 - i * 8} L${x} ${y + 10 - i * 8} L${x + w / 2 + 6 - i * 4} ${y + 24 - i * 8} q-6 -1 -8 -4 L${x} ${y + 14 - i * 8} L${x - w / 2 + 2 + i * 4} ${y + 20 - i * 8} q-2 3 -8 4Z" fill="${i % 2 ? '#43a047' : '#e65100'}" stroke="#ffd54f" stroke-width=".8"/>`).join('')}<path d="M${x} ${y - 6} V${y - 22}" stroke="#ffd54f" stroke-width="2"/>`).join('')}<g transform="translate(30 98)"><rect x="-8" y="-10" width="18" height="8" rx="2" fill="#1e88e5"/><path d="M-8 -10 q8 -8 18 0" fill="#ffd54f"/><circle cx="-6" cy="-1" r="2.2" fill="#333"/><circle cx="8" cy="-1" r="2.2" fill="#333"/></g>`,
  seul: () => `<path d="M0 70 Q60 30 120 56 T200 50 V110 H0Z" fill="#6aa35c"/><path d="M100 46 V12" stroke="#eceff1" stroke-width="3"/><rect x="96" y="22" width="8" height="6" rx="2" fill="#eceff1"/><path d="M100 12 V2" stroke="#e53935" stroke-width="1"/>${grama(94, '#c5b48f')}<rect x="40" y="70" width="120" height="24" fill="#c62828"/>${[46, 62, 78, 94, 110, 126, 142].map((x) => `<rect x="${x}" y="72" width="5" height="22" fill="#2e7d32"/>`).join('')}<path d="M30 72 Q100 62 170 72 L160 60 Q100 52 40 60Z" fill="#455a64"/><path d="M30 72 q-6 -2 -8 -8 M170 72 q6 -2 8 -8" stroke="#455a64" stroke-width="2" fill="none"/><path d="M40 60 h120" stroke="#26a69a" stroke-width="2"/>${[[20, '#e53935'], [180, '#1e88e5']].map(([x, c]) => `<g transform="translate(${x} 96)"><path d="M-5 0 l2 -14 h6 l2 14Z" fill="${c}"/><circle cy="-17" r="3.4" fill="#ffcc80"/><path d="M-6 -19 h12 l-2 -4 h-8Z" fill="#212121"/></g>`).join('')}`,
  marina: () => `${mar(84)}${[[60, 30], [86, 28], [112, 30]].map(([x, y]) => `<path d="M${x} 84 L${x + 4} ${y} H${x + 16} L${x + 18} 84Z" fill="#cfd8dc"/>${janelas(x + 4, y, 14, 84 - y, '#e3f2fd')}`).join('')}<path d="M54 30 Q90 18 140 26 L136 32 H56Z" fill="#78909c"/><path d="M60 26 h70" stroke="#43a047" stroke-width="2"/>${[[172, 70], [186, 64], [198, 72]].map(([x, y]) => `<path d="M${x} 86 V${y}" stroke="#5d4037" stroke-width="2"/><path d="M${x - 8} ${y} Q${x} ${y - 10} ${x + 8} ${y}Z" fill="#7b1fa2"/><path d="M${x - 6} ${y - 2} l-4 -4 M${x + 6} ${y - 2} l4 -4" stroke="#ab47bc" stroke-width="1.2"/>`).join('')}<g transform="translate(146 84)"><rect x="-10" y="-6" width="20" height="8" fill="#eceff1"/><path d="M-6 -6 q-2 -14 6 -18 q8 -2 8 6 q-2 6 -6 6 q6 2 4 6Z" fill="#fafafa" stroke="#b0bec5" stroke-width=".6"/><path d="M-4 -22 q-4 -4 0 -6" stroke="#fafafa" stroke-width="2" fill="none"/><circle cx="3" cy="-20" r=".9" fill="#333"/><path d="M8 -18 q12 -2 16 6" stroke="#b3e5fc" stroke-width="1.6" fill="none"/></g>`,
  carros: () => `${mar(70)}<rect x="0" y="70" width="200" height="8" fill="#eceff1"/><path d="M0 78 H200 V110 H0Z" fill="#9e9e9e"/><path d="M0 94 H200" stroke="#fff" stroke-width="1.4" stroke-dasharray="10 8"/>${[[20, '#4dd0e1'], [60, '#ffb74d'], [100, '#f06292'], [140, '#ffd54f'], [176, '#81c784']].map(([x, c]) => `<rect x="${x - 16}" y="${40 - (x % 3) * 2}" width="30" height="30" fill="${c}"/><rect x="${x - 12}" y="${46 - (x % 3) * 2}" width="6" height="8" fill="#fff"/><rect x="${x}" y="${46 - (x % 3) * 2}" width="6" height="8" fill="#fff"/>`).join('')}${[[74, '#e91e63'], [128, '#00bcd4']].map(([x, c]) => `<g transform="translate(${x} 92) scale(.9)"><path d="M-24 0 v-8 q0 -4 6 -5 l8 -7 h18 l8 7 q8 1 8 5 v8Z" fill="${c}" stroke="#333" stroke-width=".6"/><path d="M-8 -19 h14 l5 6 h-24Z" fill="#b3e5fc"/><rect x="-24" y="-6" width="48" height="2" fill="#fff"/><circle cx="-14" cy="1" r="5" fill="#333"/><circle cx="14" cy="1" r="5" fill="#333"/><circle cx="-14" cy="1" r="2" fill="#eee"/><circle cx="14" cy="1" r="2" fill="#eee"/></g>`).join('')}`,
  monserrate: () => `<path d="M0 100 L60 30 Q80 14 100 26 L200 90 V110 H0Z" fill="#4f8f45"/><path d="M40 60 Q70 50 90 64" stroke="#2e7d32" stroke-width="6" fill="none" opacity=".5"/><rect x="74" y="14" width="18" height="12" fill="#fafafa"/><path d="M72 14 h22 l-11 -8Z" fill="#e53935"/><path d="M83 6 V0" stroke="#fafafa" stroke-width="1.2"/><path d="M84 22 L190 96" stroke="#555" stroke-width=".8"/><g transform="translate(140 60)"><path d="M0 -6 v6" stroke="#555"/><rect x="-6" y="0" width="12" height="9" rx="2" fill="#e53935"/><rect x="-4" y="2" width="8" height="3" fill="#b3e5fc"/></g>${[[10, 76, 12], [24, 70, 10], [160, 84, 12], [176, 78, 14]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${110 - y}" fill="#ffcc80"/>${janelas(x, y, w, 110 - y, '#fff')}`).join('')}`,
  golden: () => `<path d="M0 60 Q40 48 70 60 V110 H0Z" fill="#8d9e6a"/><path d="M150 64 Q180 50 200 58 V110 H150Z" fill="#8d9e6a"/>${mar(80)}<rect x="0" y="68" width="200" height="4" fill="#d84315"/>${[56, 146].map((x) => `<rect x="${x - 4}" y="14" width="8" height="70" fill="#e64a19"/><path d="M${x - 6} 30 h12 M${x - 6} 48 h12" stroke="#bf360c" stroke-width="2"/>`).join('')}<path d="M0 30 Q30 64 56 14 Q101 74 146 14 Q172 64 200 30" fill="none" stroke="#e64a19" stroke-width="2"/>${Array.from({ length: 15 }, (_, k) => { const x = 60 + k * 6; const t = (x - 101) / 45; return `<path d="M${x} 68 V${14 + 58 * (1 - t * t) * 0.95 + 1}" stroke="#ff8a65" stroke-width=".6"/>`; }).join('')}<g fill="#fff" opacity=".85"><ellipse cx="30" cy="62" rx="22" ry="5"/><ellipse cx="176" cy="64" rx="24" ry="5"/></g>`,
  letreiro: () => `<path d="M0 72 Q50 30 110 48 T200 40 V110 H0Z" fill="#a1887f"/><path d="M0 84 Q60 64 120 76 T200 72 V110 H0Z" fill="#8d6e63"/>${'HOLLYWOOD'.split('').map((l, k) => `<text x="${100 + (k - 4) * 11}" y="${54 - Math.cos((k - 4) / 3) * 4}" text-anchor="middle" font-size="12" font-weight="900" fill="#fff" font-family="system-ui, sans-serif" stroke="#9e9e9e" stroke-width=".4">${l}</text>`).join('')}${grama(96, '#c5e1a5')}${[[20, 100], [182, 100], [160, 102]].map(([x, y]) => `<path d="M${x} ${y} Q${x + 2} ${y - 30} ${x + 4} ${y - 52}" stroke="#8d6e63" stroke-width="2" fill="none"/><g fill="#43a047" transform="translate(${x + 4} ${y - 52})"><path d="M0 0 q-10 -2 -14 6 q6 -4 14 -6Z"/><path d="M0 0 q10 -3 14 4 q-6 -4 -14 -4Z"/><path d="M0 0 q-4 -8 -12 -8 q8 2 12 8Z"/><path d="M0 0 q4 -8 12 -6 q-8 1 -12 6Z"/></g>`).join('')}<g transform="translate(100 104)">${[0, 1, 2, 3, 4].map((k) => `<path d="M${-30 + k * 15} -2 l2 -5 l2 5 l5 0 l-4 3 l2 5 l-5 -3 l-5 3 l2 -5 l-4 -3Z" fill="#ff8a80"/>`).join('')}</g>`,
  minarete: () => `<path d="M0 86 H200 V110 H0Z" fill="#e2b07a"/><path d="M0 60 L40 30 L80 56 L120 26 L170 54 L200 40 V86 H0Z" fill="#b0a4c8" opacity=".6"/><path d="M34 34 L40 30 L46 34Z M114 30 L120 26 L126 30Z" fill="#fff"/><rect x="90" y="18" width="22" height="68" fill="#c86b3c"/><rect x="88" y="14" width="26" height="6" fill="#a95a32"/><rect x="95" y="6" width="12" height="9" fill="#c86b3c"/><circle cx="101" cy="3" r="2" fill="#ffd54f"/>${[30, 46, 62].map((y) => `<rect x="96" y="${y}" width="10" height="8" rx="5" fill="#7a3b1c"/>`).join('')}<rect x="10" y="58" width="70" height="28" fill="#d9825a"/><rect x="128" y="62" width="64" height="24" fill="#d9825a"/>${[[18, '#1e88e5'], [40, '#ffb300'], [60, '#43a047'], [136, '#e53935'], [158, '#8e24aa'], [178, '#00acc1']].map(([x, c]) => `<path d="M${x - 6} 70 h12 l-6 -6Z" fill="${c}"/><path d="M${x} 70 v8" stroke="${c}" stroke-width="1"/><ellipse cx="${x}" cy="80" rx="3.4" ry="4" fill="${c}" opacity=".85"/>`).join('')}${coqueiro(70, 98, 1.1)}<g transform="translate(150 100)"><path d="M-14 0 V-8 q2 -8 10 -6 q4 -8 10 -2 q6 0 8 6 V0" fill="#c49a5c"/><path d="M12 -8 q6 -2 6 -12 q4 0 4 4" stroke="#c49a5c" stroke-width="3" fill="none"/><path d="M-12 0 v6 M-4 0 v6 M4 0 v6 M10 0 v6" stroke="#a07838" stroke-width="2"/></g>`,
  canal: () => `<path d="M0 50 Q30 40 60 52 V110 H0Z" fill="#4f9a48"/><path d="M140 52 Q170 40 200 48 V110 H140Z" fill="#4f9a48"/><rect x="56" y="60" width="88" height="50" fill="#9e9e9e"/><rect x="60" y="64" width="80" height="46" fill="#3e9fb5"/><path d="M100 64 V110" stroke="#616161" stroke-width="3"/><rect x="60" y="64" width="40" height="10" fill="#4fc3f7" opacity=".6"/><g transform="translate(80 70)"><path d="M-18 0 h36 l-4 8 h-28Z" fill="#e53935"/>${[0, 1, 2, 3].map((k) => `<rect x="${-14 + k * 7}" y="-6" width="6" height="6" fill="${['#1e88e5', '#ffb300', '#43a047', '#8e24aa'][k]}"/>`).join('')}<rect x="10" y="-12" width="6" height="12" fill="#fff"/></g>${[[150, 30], [166, 22], [184, 36]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="${70 - y}" fill="#b0bec5"/>${janelas(x, y, 12, 70 - y, '#e3f2fd')}`).join('')}<path d="M0 104 H56 M144 104 H200" stroke="#ffd54f" stroke-width="2" stroke-dasharray="6 4"/>`,
  castelo: () => `<path d="M30 110 L50 60 Q70 44 100 48 Q140 44 160 62 L180 110Z" fill="#6d6d6d"/><path d="M50 60 Q70 44 100 48" stroke="#4caf50" stroke-width="3" fill="none"/>${grama(100, '#7cb862')}<rect x="60" y="30" width="80" height="22" fill="#9e9e9e"/>${Array.from({ length: 10 }, (_, k) => `<rect x="${60 + k * 8}" y="26" width="5" height="5" fill="#9e9e9e"/>`).join('')}${[[66, 12], [126, 16]].map(([x, y]) => `<rect x="${x - 6}" y="${y}" width="14" height="${40 - y + 12}" fill="#8a8a8a"/>${[0, 1, 2].map((i) => `<rect x="${x - 6 + i * 5}" y="${y - 4}" width="4" height="4" fill="#8a8a8a"/>`).join('')}<rect x="${x - 1}" y="${y + 8}" width="4" height="6" fill="#37474f"/>`).join('')}${[80, 96, 112].map((x) => `<rect x="${x}" y="36" width="5" height="8" rx="2.5" fill="#37474f"/>`).join('')}<path d="M126 16 V4" stroke="#5d4037" stroke-width="1"/><path d="M126 4 h10 v6 h-10Z" fill="#1565c0"/><path d="M126 4 l10 6 M136 4 l-10 6" stroke="#fff" stroke-width="1.2"/><g transform="translate(172 98)"><path d="M-8 0 q0 -12 8 -14 q8 2 8 14Z" fill="#fff"/><path d="M-4 -12 h-6 v4" stroke="#fafafa" stroke-width="2" fill="none"/><path d="M2 -14 l3 -8" stroke="#ffd54f" stroke-width="1.6"/><path d="M-8 -6 h16" stroke="#e1bee7" stroke-width="1"/></g>`,
  portas: () => `${mar(96)}<rect x="0" y="30" width="200" height="66" fill="#c0573a"/>${janelas(0, 30, 200, 30, '#fff8e1')}${[[16, '#e53935'], [56, '#1e88e5'], [96, '#ffd21f'], [136, '#43a047'], [176, '#8e24aa']].map(([x, c]) => `<rect x="${x - 10}" y="62" width="20" height="34" fill="#efe6d2"/><path d="M${x - 10} 62 a10 10 0 0 1 20 0Z" fill="#fff8e1" stroke="#efe6d2"/><path d="M${x - 8} 62 a8 8 0 0 1 16 0" stroke="#bcaaa4" stroke-width=".6" fill="none"/><rect x="${x - 7}" y="64" width="14" height="30" fill="${c}"/><circle cx="${x + 4}" cy="80" r="1.2" fill="#ffd54f"/>`).join('')}<path d="M40 104 Q100 88 160 104" fill="none" stroke="#fafafa" stroke-width="3"/><path d="M40 104 Q100 92 160 104" fill="none" stroke="#bdbdbd" stroke-width="1"/><g transform="translate(184 18)"><path d="M0 0 q-6 -6 0 -10 q6 4 0 10 q-6 4 -10 0 q4 -6 10 0 q6 4 10 0 q-4 -6 -10 0Z" fill="#43a047"/><path d="M0 0 q2 6 6 8" stroke="#43a047" stroke-width="1.4" fill="none"/></g>`,
  nyhavn: () => `${mar(84)}${[[0, '#ffb74d'], [26, '#e57373'], [52, '#4fc3f7'], [78, '#fff176'], [104, '#81c784'], [130, '#ff8a65'], [156, '#ba68c8'], [182, '#4db6ac']].map(([x, c], k) => `<rect x="${x}" y="${34 + (k % 3) * 6}" width="24" height="${50 - (k % 3) * 6}" fill="${c}"/><path d="M${x} ${34 + (k % 3) * 6} l12 -10 l12 10Z" fill="#8d4a2b"/>${[0, 1, 2].map((r) => `<rect x="${x + 4}" y="${44 + (k % 3) * 6 + r * 11}" width="5" height="6" fill="#fff"/><rect x="${x + 15}" y="${44 + (k % 3) * 6 + r * 11}" width="5" height="6" fill="#fff"/>`).join('')}`).join('')}<g transform="translate(60 92)"><path d="M-22 0 h44 l-6 8 h-32Z" fill="#5d4037"/><path d="M-4 0 V-26" stroke="#3e2723" stroke-width="1.4"/><path d="M-4 -24 L10 -4 H-4Z" fill="#fff"/></g><g transform="translate(160 98)"><ellipse cx="0" cy="6" rx="16" ry="5" fill="#757575"/><path d="M-4 4 q-2 -12 4 -16 q6 0 4 10 q6 2 12 -2 q-4 8 -16 8Z" fill="#558b2f"/><circle cx="1" cy="-14" r="3.4" fill="#558b2f"/></g>`,
  viking: () => `<path d="M0 50 L30 20 L60 46 L90 24 L120 50 L150 18 L200 52 V110 H0Z" fill="#5b7a8c"/><path d="M24 26 L30 20 L36 26Z M84 30 L90 24 L96 30Z M144 24 L150 18 L156 24Z" fill="#fff"/>${mar(70)}<g transform="translate(100 84)"><path d="M-50 -6 Q0 10 50 -6 Q58 -18 54 -28 Q52 -16 44 -12 Q0 0 -44 -12 Q-52 -16 -54 -28 Q-58 -18 -50 -6Z" fill="#8d5a2b" stroke="#5d4037" stroke-width="1"/><path d="M54 -28 q6 -4 4 -10 q-4 2 -4 10Z M-54 -28 q-6 -4 -4 -10 q4 2 4 10Z" fill="#5d4037"/>${[-30, -15, 0, 15, 30].map((x) => `<circle cx="${x}" cy="-8" r="5" fill="${['#e53935', '#ffd54f', '#1e88e5', '#ffd54f', '#e53935'][(x / 15 + 2)]}" stroke="#5d4037" stroke-width=".8"/>`).join('')}<path d="M0 -10 V-56" stroke="#5d4037" stroke-width="2"/><path d="M-24 -54 h48 v30 h-48Z" fill="#fff"/><path d="M-24 -50 h48 M-24 -42 h48 M-24 -34 h48 M-24 -26 h48" stroke="#e53935" stroke-width="3"/></g>`,
  torii: () => `${grama(94, '#9ccc65')}${[[30, 1], [70, 0.85], [104, 0.72], [134, 0.6], [158, 0.5]].map(([x, s]) => `<g transform="translate(${x + 20 * (1 - s)} ${94 - 6 * (1 - s)}) scale(${s})"><rect x="-20" y="-60" width="6" height="60" fill="#e53935"/><rect x="14" y="-60" width="6" height="60" fill="#e53935"/><path d="M-30 -64 Q0 -70 30 -64 L28 -58 H-28Z" fill="#212121"/><rect x="-26" y="-58" width="52" height="5" fill="#e53935"/><rect x="-22" y="-48" width="44" height="4" fill="#e53935"/><rect x="-20" y="-4" width="6" height="4" fill="#212121"/><rect x="14" y="-4" width="6" height="4" fill="#212121"/></g>`).join('')}${[178, 190].map((x) => `<path d="M${x} 94 V20" stroke="#7cb342" stroke-width="4"/><path d="M${x} 50 h-3 M${x} 70 h-3 M${x} 30 h3" stroke="#558b2f" stroke-width="1"/><path d="M${x} 30 q8 -4 12 -2 M${x} 46 q-8 -4 -12 -2" stroke="#8bc34a" stroke-width="2" fill="none"/>`).join('')}<g transform="translate(12 92)"><path d="M-4 0 h8 l-2 -6 h-4Z M-6 -6 h12 v-3 h-12Z M-3 -9 h6 v-5 h-6Z M-6 -14 h12 l-6 -5Z" fill="#9e9e9e"/></g>`,
  petronas: () => `${grama(96, '#9ccc65')}${[[78, '#cfd8dc'], [122, '#cfd8dc']].map(([x]) => `<path d="M${x - 10} 96 V40 L${x - 8} 30 L${x - 5} 22 L${x - 3} 14 L${x} 2 L${x + 3} 14 L${x + 5} 22 L${x + 8} 30 L${x + 10} 40 V96Z" fill="#cfd8dc" stroke="#90a4ae" stroke-width=".6"/>${[44, 52, 60, 68, 76, 84].map((y) => `<path d="M${x - 10} ${y} H${x + 10}" stroke="#90a4ae" stroke-width=".6"/>`).join('')}<path d="M${x} 2 V-6" stroke="#90a4ae" stroke-width="1"/>`).join('')}<rect x="88" y="52" width="24" height="4" fill="#90a4ae"/><path d="M88 56 L96 64 M112 56 L104 64" stroke="#90a4ae" stroke-width="1"/>${[[20, 60, 16], [40, 70, 14], [150, 66, 16], [172, 58, 14]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${96 - y}" fill="#90a4ae"/>${janelas(x, y, w, 96 - y, '#e3f2fd')}`).join('')}`,
  equador: () => `<path d="M0 60 L40 26 L70 50 L110 16 L150 48 L200 30 V110 H0Z" fill="#7986cb"/><path d="M34 32 L40 26 L46 32Z M104 22 L110 16 L116 22Z" fill="#fff"/>${grama(90, '#9ccc65')}<rect x="80" y="44" width="40" height="46" fill="#bcaaa4"/><path d="M76 44 h48 l-4 -6 h-40Z" fill="#a1887f"/><circle cx="100" cy="24" r="12" fill="#ffd54f" stroke="#a1887f" stroke-width="2"/><path d="M88 24 h24 M100 12 v24" stroke="#a1887f" stroke-width="1"/><rect x="98" y="34" width="4" height="10" fill="#a1887f"/><path d="M100 90 V110" stroke="#ffd21f" stroke-width="4"/><path d="M100 90 V110" stroke="#e53935" stroke-width="1.6" stroke-dasharray="3 2"/><text x="60" y="104" font-size="7" font-weight="800" fill="#4e342e" font-family="system-ui, sans-serif">N</text><text x="134" y="104" font-size="7" font-weight="800" fill="#4e342e" font-family="system-ui, sans-serif">S</text><g transform="translate(68 98) scale(.8)"><ellipse rx="12" ry="7" fill="#6d4c41"/><path d="M-8 -3 h16 M-4 -6 v6 M4 -6 v6" stroke="#4e342e" stroke-width=".8"/><circle cx="14" cy="-2" r="3.4" fill="#8d6e63"/><path d="M-8 5 v3 M8 5 v3" stroke="#8d6e63" stroke-width="2.6"/></g>`,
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

// ---------- Cenários dos lugares (o fundo da conversa) ----------
// Caixa de 200 × 120; a detetive e a testemunha ficam na frente, perto do chão (y ≈ 96).

const piso = (cor1, cor2, y = 92) => `<path d="M0 ${y} H200 V120 H0Z" fill="${cor1}"/>${Array.from({ length: 11 }, (_, k) => `<path d="M${k * 20 - 10} 120 L${100 + (k * 20 - 110) * 0.55} ${y}" stroke="${cor2}" stroke-width=".8"/>`).join('')}<path d="M0 ${y + 9} H200 M0 ${y + 19} H200" stroke="${cor2}" stroke-width=".7"/>`;
const quadro = (x, y, w, h, dentro, moldura = '#c49000') => `<rect x="${x - 2}" y="${y - 2}" width="${w + 4}" height="${h + 4}" rx="1" fill="${moldura}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffdf2"/><g transform="translate(${x} ${y})">${dentro}</g>`;
const lampada = (x, y = 0, c = '#ffe9a8') => `<path d="M${x} ${y} V${y + 10}" stroke="#555" stroke-width=".8"/><path d="M${x - 6} ${y + 16} Q${x} ${y + 6} ${x + 6} ${y + 16}Z" fill="#455a64"/><circle cx="${x}" cy="${y + 16.5}" r="2.4" fill="${c}"/><path d="M${x - 10} ${y + 40} L${x - 5} ${y + 16} H${x + 5} L${x + 10} ${y + 40}Z" fill="${c}" opacity=".18"/>`;

const LOCAIS = {
  mercado: () => `<rect width="200" height="120" fill="#ffe8c2"/><path d="M0 0 H200 V10 H0Z" fill="#c98a4b"/>${Array.from({ length: 9 }, (_, k) => `<path d="M${k * 24 - 6} 10 V30" stroke="#a86d36" stroke-width="2"/>`).join('')}<path d="M0 22 Q50 30 100 22 T200 22" stroke="#795548" stroke-width=".6" fill="none"/>${Array.from({ length: 16 }, (_, k) => `<path d="M${k * 13} ${22 + 3 * Math.sin(k)} h8 l-4 7Z" fill="${['#e53935', '#ffd21f', '#43a047', '#1e88e5'][k % 4]}"/>`).join('')}${lampada(60, 10)}${lampada(140, 10)}
    ${[[4, '#e53935'], [104, '#43a047']].map(([x, c]) => `<g transform="translate(${x} 0)"><path d="M0 40 h92 l-6 14 h-80Z" fill="${c}"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${6 + i * 14} 54 h7 l0 -14 h-7Z" fill="#fff" opacity=".85"/>`).join('')}<path d="M6 54 q7 6 14 0 q7 6 14 0 q7 6 14 0 q7 6 14 0 q7 6 14 0 q7 6 12 0" fill="${c}"/><rect x="8" y="54" width="3" height="40" fill="#8d5a2b"/><rect x="80" y="54" width="3" height="40" fill="#8d5a2b"/><rect x="4" y="76" width="84" height="18" fill="#a86d36"/><path d="M4 80 h84 M4 86 h84" stroke="#8d5a2b" stroke-width=".7"/></g>`).join('')}
    <g>${Array.from({ length: 7 }, (_, k) => `<circle cx="${14 + k * 10}" cy="72" r="5" fill="#ff9800"/><circle cx="${12 + k * 10}" cy="70" r="1.2" fill="#ffe0b2"/>`).join('')}${Array.from({ length: 6 }, (_, k) => `<circle cx="${18 + k * 11}" cy="66" r="4.6" fill="#e53935"/><path d="M${18 + k * 11} 61 v-2" stroke="#2e7d32" stroke-width="1"/>`).join('')}</g>
    <g>${[0, 1, 2].map((k) => `<ellipse cx="${122 + k * 22}" cy="70" rx="11" ry="7" fill="#2e7d32"/><path d="M${113 + k * 22} 68 q9 -4 18 0 M${113 + k * 22} 72 q9 -4 18 0" stroke="#81c784" stroke-width="1.2" fill="none"/>`).join('')}${[0, 1, 2].map((k) => `<path d="M${118 + k * 22} 62 q6 -10 14 -10 q-6 4 -8 12Z" fill="#fdd835" stroke="#c49000" stroke-width=".6"/>`).join('')}</g>
    ${piso('#d9b48a', '#c49a70', 94)}<g transform="translate(96 104)"><rect x="-12" y="-14" width="24" height="16" rx="2" fill="#a1683e"/><path d="M-12 -10 h24 M-12 -5 h24" stroke="#7a4a26" stroke-width=".8"/><circle cx="-5" cy="-16" r="4" fill="#7cb342"/><circle cx="4" cy="-16" r="4" fill="#fbc02d"/></g>`,
  museu: () => `<rect width="200" height="120" fill="#f3e2c7"/><rect width="200" height="12" fill="#e2c9a1"/><path d="M0 12 H200" stroke="#c9a876" stroke-width="2"/>${[8, 192].map((x) => `<rect x="${x - 6}" y="12" width="12" height="82" fill="#efe6d2" stroke="#d6caae"/><rect x="${x - 8}" y="12" width="16" height="5" fill="#e0d6c0"/><rect x="${x - 8}" y="89" width="16" height="5" fill="#e0d6c0"/>${[0, 1, 2].map((i) => `<path d="M${x - 3 + i * 3} 18 V88" stroke="#e0d6c0" stroke-width=".8"/>`).join('')}`).join('')}
    ${quadro(24, 24, 34, 26, '<rect width="34" height="26" fill="#8fd3ff"/><path d="M0 18 Q10 10 20 16 T34 12 V26 H0Z" fill="#66bb6a"/><circle cx="26" cy="7" r="4" fill="#ffd54f"/>')}
    ${quadro(72, 18, 26, 34, '<rect width="26" height="34" fill="#3e2c23"/><ellipse cx="13" cy="15" rx="7" ry="8.5" fill="#e0b48a"/><path d="M6 12 q7 -12 14 0 q-2 -8 -7 -8 q-5 0 -7 8Z" fill="#3e2723"/><path d="M3 34 q10 -14 20 0Z" fill="#4e342e"/><path d="M10 18 q3 2 6 0" stroke="#7a3b1c" stroke-width=".8" fill="none"/>')}
    ${quadro(112, 26, 30, 24, '<rect width="30" height="24" fill="#fff8e1"/><circle cx="9" cy="10" r="6" fill="#e53935"/><rect x="15" y="4" width="11" height="11" fill="#1e88e5"/><path d="M4 22 L14 14 L24 22Z" fill="#fbc02d"/>')}
    ${quadro(152, 22, 30, 30, '<rect width="30" height="30" fill="#1a237e"/>' + Array.from({ length: 6 }, (_, k) => `<path d="M${3 + k * 5} ${18 + (k % 2) * 4} q3 -6 6 0" stroke="#ffd54f" stroke-width="1.4" fill="none"/>`).join('') + '<circle cx="22" cy="8" r="4" fill="#fff59d"/>')}
    <g transform="translate(100 72)"><rect x="-10" y="6" width="20" height="18" fill="#efe6d2" stroke="#cbbfa6"/><rect x="-12" y="4" width="24" height="4" fill="#e0d6c0"/><ellipse cx="0" cy="-6" rx="7" ry="8" fill="#eceff1" stroke="#b0bec5" stroke-width=".7"/><path d="M-6 -10 q6 -8 12 0" fill="#cfd8dc"/><path d="M-9 4 q9 -10 18 0Z" fill="#eceff1" stroke="#b0bec5" stroke-width=".7"/><path d="M-3 -5 h1.6 M1.4 -5 h1.6" stroke="#90a4ae" stroke-width=".8"/></g>
    <g transform="translate(150 70)" fill="none" stroke="#f5f0e1" stroke-width="2.2" stroke-linecap="round"><path d="M-22 20 Q-10 -2 8 2 Q18 4 24 -8"/><path d="M24 -8 q4 -6 8 -2 q-2 6 -8 4"/>${[-16, -8, 0, 8].map((x) => `<path d="M${x} ${8 - (x + 16) / 4} v10"/>`).join('')}<path d="M-12 12 v12 M6 8 v16"/></g>
    <g fill="#c49000">${[34, 166].map((x) => `<rect x="${x - 1.4}" y="80" width="2.8" height="14"/><circle cx="${x}" cy="79" r="2.4"/>`).join('')}</g><path d="M34 82 Q100 92 166 82" stroke="#c62828" stroke-width="2.2" fill="none"/>
    ${piso('#b5835a', '#9c6b45')}<rect x="60" y="100" width="80" height="20" fill="#c62828" opacity=".55"/>`,
  aeroporto: () => `<rect width="200" height="120" fill="#e3eef6"/><rect x="0" y="8" width="200" height="66" fill="#8fd0ff"/><path d="M0 60 Q60 54 120 60 T200 58 V74 H0Z" fill="#9e9e9e"/><path d="M0 66 H200" stroke="#fff" stroke-width="1" stroke-dasharray="8 6"/>${nuvem(40, 22)}${nuvem(150, 30, 0.8)}<g transform="translate(130 44) scale(.9)"><path d="M-40 8 Q-40 0 -28 0 H30 Q44 1 48 8 Q44 14 32 14 H-28 Q-40 14 -40 8Z" fill="#fff" stroke="#8aa0b8"/><path d="M-36 2 L-44 -14 H-32 L-22 2Z" fill="#e5484d"/><path d="M-6 10 L8 10 L-2 26 H-12Z" fill="#d6dee8" stroke="#8aa0b8"/>${Array.from({ length: 8 }, (_, k) => `<circle cx="${-20 + k * 6}" cy="5" r="1.4" fill="#7cc8ff"/>`).join('')}<path d="M36 3 Q44 4 46 7 H38Z" fill="#3a6ea5"/></g><g transform="translate(30 30)"><rect x="-3" y="0" width="6" height="30" fill="#cfd8dc"/><path d="M-9 0 h18 l-3 -8 h-12Z" fill="#90caf9" stroke="#78909c"/></g>${Array.from({ length: 9 }, (_, k) => `<rect x="${k * 25 - 2}" y="8" width="4" height="66" fill="#607d8b"/>`).join('')}<rect x="0" y="6" width="200" height="4" fill="#607d8b"/><rect x="0" y="72" width="200" height="4" fill="#607d8b"/>
    <g transform="translate(66 14)"><rect width="68" height="24" rx="2" fill="#263238"/><text x="4" y="8" font-size="5" fill="#ffd54f" font-family="monospace" font-weight="700">PARTIDAS ✈</text>${['VOO 12  09:40  ✓', 'VOO 37  10:15  ✓', 'VOO 51  11:00  …'].map((t, k) => `<text x="4" y="${13.5 + k * 4.6}" font-size="3.8" fill="#b9f6ca" font-family="monospace">${t}</text>`).join('')}</g>
    ${piso('#cfd8dc', '#b0bec5', 92)}${[0, 1, 2, 3].map((k) => `<rect x="${8 + k * 14}" y="84" width="12" height="8" rx="2" fill="#1e88e5"/><rect x="${8 + k * 14}" y="80" width="12" height="5" rx="2" fill="#42a5f5"/>`).join('')}<g transform="translate(176 96)"><rect x="-8" y="-20" width="16" height="20" rx="3" fill="#ff7043"/><rect x="-3" y="-26" width="6" height="7" rx="1" fill="none" stroke="#5d4037" stroke-width="1.4"/><circle cx="-5" cy="1" r="1.6" fill="#333"/><circle cx="5" cy="1" r="1.6" fill="#333"/><path d="M-8 -12 h16" stroke="#ffd54f" stroke-width="2"/></g>`,
  porto: () => `<rect width="200" height="120" fill="#bfe6ff"/>${nuvem(40, 16)}${nuvem(160, 24, 0.7)}<circle cx="176" cy="12" r="7" fill="#fff59d"/><path d="M0 52 H200 V100 H0Z" fill="#3aa0e8"/>${[58, 66, 74].map((y) => `<path d="M0 ${y} q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#bfe6ff" stroke-width="1" opacity=".7"/>`).join('')}
    <g transform="translate(70 50)"><path d="M0 0 h100 l-10 14 h-82Z" fill="#c62828"/><rect x="0" y="-2" width="100" height="3" fill="#fff"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<rect x="${6 + k * 11}" y="${k % 2 ? -12 : -20}" width="10" height="${k % 2 ? 10 : 18}" fill="${['#1e88e5', '#ffb300', '#43a047', '#8e24aa', '#ef6c00', '#00acc1', '#e53935'][k]}" stroke="#263238" stroke-width=".4"/>`).join('')}<rect x="84" y="-28" width="12" height="26" fill="#fafafa"/><rect x="86" y="-24" width="8" height="3" fill="#90caf9"/><rect x="88" y="-36" width="4" height="8" fill="#e53935"/></g>
    <g transform="translate(24 54)"><path d="M-14 0 h28 l-4 6 h-20Z" fill="#fff"/><path d="M0 0 V-26 L14 -2Z" fill="#fff59d" stroke="#e0c050" stroke-width=".5"/><path d="M-2 -2 V-20 L-12 -2Z" fill="#fff"/></g>
    <g transform="translate(186 20)"><rect x="-5" y="0" width="10" height="34" fill="#fff"/><rect x="-5" y="8" width="10" height="6" fill="#e53935"/><rect x="-5" y="22" width="10" height="6" fill="#e53935"/><rect x="-6" y="-6" width="12" height="6" fill="#ffd54f"/><path d="M-6 -6 h12 l-6 -5Z" fill="#424242"/></g>
    ${[[100, 14], [120, 8], [40, 30]].map(([x, y]) => `<path d="M${x} ${y} q3 -3 6 0 q3 -3 6 0" stroke="#455a64" stroke-width="1.2" fill="none"/>`).join('')}
    <path d="M0 90 H200 V120 H0Z" fill="#a1683e"/>${Array.from({ length: 14 }, (_, k) => `<path d="M${k * 15} 90 V120" stroke="#7a4a26" stroke-width="1"/>`).join('')}<path d="M0 90 H200" stroke="#6d4325" stroke-width="2"/>${[20, 180].map((x) => `<rect x="${x - 4}" y="80" width="8" height="12" rx="2" fill="#5d4037"/><path d="M${x - 4} 84 h8" stroke="#ffd54f" stroke-width="1.2"/>`).join('')}<path d="M16 82 Q60 76 96 92" stroke="#d7b48a" stroke-width="1.6" fill="none"/><g transform="translate(150 106)"><circle r="7" fill="none" stroke="#e53935" stroke-width="3.4"/><circle r="7" fill="none" stroke="#fff" stroke-width="3.4" stroke-dasharray="5.5 5.5"/></g>`,
  biblioteca: () => `<rect width="200" height="120" fill="#e9d8bd"/>${[0, 136].map((x0) => `<g transform="translate(${x0} 0)"><rect width="64" height="94" fill="#8d5a2b"/>${[8, 30, 52, 74].map((y) => `<rect x="4" y="${y}" width="56" height="20" fill="#5d3a1e"/>${Array.from({ length: 11 }, (_, k) => `<rect x="${5 + k * 5}" y="${y + 3 + (k * 7) % 5}" width="4.4" height="${17 - (k * 7) % 5}" fill="${['#e53935', '#1e88e5', '#fbc02d', '#43a047', '#8e24aa', '#ef6c00', '#00897b'][(k + y) % 7]}"/>`).join('')}`).join('')}</g>`).join('')}
    <circle cx="100" cy="30" r="20" fill="#bfe6ff" stroke="#8d5a2b" stroke-width="3"/><path d="M80 30 H120 M100 10 V50" stroke="#8d5a2b" stroke-width="2"/>${nuvem(94, 26, 0.5)}
    <g transform="translate(140 6)"><path d="M0 0 L10 88 M16 0 L26 88" stroke="#a1683e" stroke-width="2"/>${[12, 26, 40, 54, 68, 82].map((y) => `<path d="M${y / 8.8} ${y} H${16 + y / 8.8}" stroke="#a1683e" stroke-width="1.8"/>`).join('')}</g>
    <g transform="translate(100 84)"><rect x="-26" y="0" width="52" height="5" fill="#6d4325"/><rect x="-22" y="5" width="3" height="12" fill="#6d4325"/><rect x="19" y="5" width="3" height="12" fill="#6d4325"/><path d="M-18 0 l8 -5 h10 l-2 5Z" fill="#fff" stroke="#bcaaa4" stroke-width=".5"/><path d="M14 0 V-14" stroke="#455a64" stroke-width="1"/><path d="M8 -14 h12 l-3 -6 h-6Z" fill="#43a047"/><circle cx="14" cy="-13" r="1.4" fill="#ffe082"/><g transform="translate(-4 -10)"><circle r="7" fill="#64b5f6"/><path d="M-5 -2 q4 -3 6 2 q2 3 5 1 M-4 4 q3 -1 5 1" stroke="#66bb6a" stroke-width="1.6" fill="none"/><path d="M0 7 v3 M-4 10 h8" stroke="#8d5a2b" stroke-width="1.4"/></g></g>
    ${piso('#a5774c', '#8d5f38', 94)}<ellipse cx="100" cy="110" rx="60" ry="8" fill="#7b1fa2" opacity=".35"/>`,
  hotel: () => `<rect width="200" height="120" fill="#f8e7d6"/>${Array.from({ length: 10 }, (_, k) => `<path d="M${k * 22 + 4} 0 V92" stroke="#efd3b8" stroke-width="6"/>`).join('')}<path d="M0 52 H200" stroke="#d7b48a" stroke-width="2"/>
    <g transform="translate(100 4)"><path d="M0 0 V8" stroke="#c49000"/><path d="M-20 14 Q0 4 20 14" stroke="#c49000" stroke-width="1.6" fill="none"/>${[-18, -9, 0, 9, 18].map((x) => `<path d="M${x} ${14 - Math.abs(x) / 3} v4" stroke="#c49000" stroke-width=".7"/><path d="M${x - 2} ${18 - Math.abs(x) / 3} l2 5 l2 -5Z" fill="#fffde7" stroke="#ffe082" stroke-width=".4"/>`).join('')}</g>
    <g transform="translate(150 22)"><rect width="40" height="58" fill="#cfd8dc" stroke="#90a4ae"/><path d="M20 0 V58" stroke="#90a4ae"/><rect x="12" y="-8" width="16" height="6" rx="2" fill="#263238"/><text x="20" y="-3.4" font-size="4.6" text-anchor="middle" fill="#ffd54f" font-family="monospace">▲ 3</text></g>
    <g transform="translate(24 26)"><rect width="38" height="22" fill="#8d5a2b"/>${Array.from({ length: 8 }, (_, k) => `<path d="M${5 + (k % 4) * 9} ${5 + Math.floor(k / 4) * 10} v4" stroke="#ffd54f" stroke-width="1.4"/><circle cx="${5 + (k % 4) * 9}" cy="${10 + Math.floor(k / 4) * 10}" r="1.6" fill="#ffd54f"/>`).join('')}</g>
    <g transform="translate(76 22)"><rect width="52" height="18" rx="2" fill="#c62828"/><text x="26" y="12.5" font-size="8" text-anchor="middle" fill="#fff" font-weight="800" font-family="system-ui, sans-serif">HOTEL ★★★</text></g>
    <g transform="translate(14 92)"><path d="M-6 0 q-2 -12 6 -14 q8 2 6 14Z" fill="#8d6e63"/><path d="M0 -14 q-12 -14 -4 -26 M0 -14 q10 -16 4 -28 M0 -14 q2 -18 -8 -22" stroke="#43a047" stroke-width="4" fill="none" stroke-linecap="round"/></g>
    ${piso('#d9a679', '#c08a5c', 92)}<g transform="translate(60 62)"><rect width="80" height="30" fill="#6d4325"/><rect x="-3" y="-4" width="86" height="5" rx="2" fill="#4e2e17"/><path d="M6 8 h68 M6 18 h68" stroke="#8d5a2b" stroke-width="1.2"/><g transform="translate(22 -4)"><path d="M-6 0 a6 6 0 0 1 12 0Z" fill="#ffd54f" stroke="#c49000" stroke-width=".6"/><circle cy="-6.6" r="1.2" fill="#c49000"/><rect x="-7" y="-.6" width="14" height="1.6" fill="#c49000"/></g><path d="M48 -4 l12 -2 v-6 h-12Z" fill="#fffdf2" stroke="#bcaaa4" stroke-width=".5"/></g>
    <g transform="translate(178 108)"><rect x="-14" y="-4" width="28" height="3" fill="#c49000"/><path d="M-12 -4 V-30 Q0 -38 12 -30 V-4" stroke="#c49000" stroke-width="1.6" fill="none"/><rect x="-10" y="-20" width="12" height="16" rx="2" fill="#5c6bc0"/><rect x="3" y="-15" width="8" height="11" rx="2" fill="#ef5350"/><circle cx="-10" cy="0" r="2" fill="#555"/><circle cx="10" cy="0" r="2" fill="#555"/></g>`,
  praca: () => `<rect width="200" height="120" fill="#bfe6ff"/>${nuvem(30, 18)}${nuvem(130, 12, 0.8)}<circle cx="178" cy="16" r="8" fill="#fff59d"/>${[[0, 46, '#90a4ae'], [22, 34, '#b0bec5'], [150, 40, '#a7b6be'], [176, 30, '#90a4ae']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="22" height="${70 - y}" fill="${c}"/>${janelas(x, y, 22, 70 - y)}`).join('')}<path d="M0 66 Q100 58 200 66 V120 H0Z" fill="#8fd17c"/>${arvore(52, 70, 2.2)}${arvore(150, 70, 2.4, '#43a047')}${arvore(18, 74, 1.6, '#66bb6a')}
    <path d="M60 120 Q100 80 140 120Z" fill="#e8d7a8"/><g transform="translate(100 82)"><ellipse rx="26" ry="6" fill="#90a4ae"/><ellipse cy="-2" rx="24" ry="5" fill="#4fc3f7"/><rect x="-3" y="-18" width="6" height="16" fill="#b0bec5"/><ellipse cy="-18" rx="10" ry="3" fill="#90a4ae"/><path d="M0 -20 q-8 -10 -14 0 M0 -20 q8 -10 14 0 M0 -20 v-10" stroke="#b3e5fc" stroke-width="1.6" fill="none"/></g>
    <g transform="translate(176 76)"><path d="M0 30 V0" stroke="#37474f" stroke-width="2"/><path d="M-5 0 h10 l-2 -7 h-6Z" fill="#37474f"/><circle cy="-3" r="2" fill="#ffe082"/></g>
    <g transform="translate(30 98)"><rect x="-20" y="-10" width="40" height="3" rx="1" fill="#8d5a2b"/><rect x="-20" y="-4" width="40" height="3" rx="1" fill="#8d5a2b"/><rect x="-20" y="-16" width="40" height="3" rx="1" fill="#a1683e"/><path d="M-16 -1 v8 M16 -1 v8" stroke="#37474f" stroke-width="2"/></g>
    ${[[70, 108], [80, 112], [132, 110]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse rx="5" ry="3.4" fill="#90a4ae"/><circle cx="4" cy="-3" r="2.4" fill="#78909c"/><path d="M6 -3 l2 .6 -2 .6Z" fill="#ff9800"/><circle cx="4.6" cy="-3.4" r=".5" fill="#111"/></g>`).join('')}
    ${Array.from({ length: 10 }, (_, k) => `<circle cx="${6 + k * 20 + (k > 4 ? 6 : 0)}" cy="${116 - (k % 2) * 3}" r="2.6" fill="${['#ff7aa8', '#ffd21f', '#e53935', '#ab47bc'][k % 4]}"/>`).join('')}`,
  sorveteria: () => `<rect width="200" height="120" fill="#ffe4ef"/>${Array.from({ length: 12 }, (_, k) => `<rect x="${k * 18}" y="0" width="9" height="92" fill="#ffd1e3"/>`).join('')}<path d="M0 0 H200 V14 H0Z" fill="#ff7aa8"/>${Array.from({ length: 14 }, (_, k) => `<path d="M${k * 15} 14 a7.5 7.5 0 0 0 15 0Z" fill="${k % 2 ? '#ff7aa8' : '#fff'}"/>`).join('')}
    <g transform="translate(24 24)"><rect width="56" height="38" rx="3" fill="#4e342e"/><text x="28" y="9" text-anchor="middle" font-size="6" font-weight="800" fill="#fff" font-family="system-ui, sans-serif">SABORES</text>${['Morango', 'Chocolate', 'Creme', 'Limão'].map((t, k) => `<circle cx="7" cy="${15 + k * 6.4}" r="2" fill="${['#ff7aa8', '#6d4c41', '#fff3c4', '#c5e1a5'][k]}"/><text x="12" y="${17 + k * 6.4}" font-size="4.6" fill="#fff" font-family="system-ui, sans-serif">${t}</text>`).join('')}</g>
    <g transform="translate(168 18)"><path d="M-10 26 L0 60 L10 26Z" fill="#e0a96d"/><path d="M-8 30 L6 44 M-4 26 L8 38 M8 30 L-6 44" stroke="#c4884a" stroke-width=".8"/><circle cx="0" cy="22" r="11" fill="#ff7aa8"/><circle cx="-6" cy="12" r="9" fill="#fff3c4"/><circle cx="6" cy="8" r="9" fill="#8d6e63"/><circle cx="2" cy="-2" r="3" fill="#e53935"/>${[[-8, 18], [4, 20], [-2, 10], [8, 6]].map(([x, y], k) => `<rect x="${x}" y="${y}" width="3" height="1.2" rx=".6" fill="${['#1e88e5', '#ffd21f', '#43a047', '#fff'][k]}" transform="rotate(${k * 40} ${x} ${y})"/>`).join('')}</g>
    ${piso('#f8bbd0', '#f48fb1', 94)}<g transform="translate(40 66)"><rect width="120" height="30" fill="#fff" stroke="#f48fb1" stroke-width="1.4"/><rect x="2" y="2" width="116" height="12" fill="#e1f5fe" opacity=".8"/>${['#ff7aa8', '#6d4c41', '#fff3c4', '#c5e1a5', '#ffcc80', '#b39ddb'].map((c, k) => `<rect x="${5 + k * 19}" y="6" width="16" height="7" rx="1" fill="#cfd8dc"/><ellipse cx="${13 + k * 19}" cy="7" rx="7" ry="3" fill="${c}"/>`).join('')}<path d="M0 16 H120" stroke="#f48fb1" stroke-width="1.4"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M${k * 20} 30 V16" stroke="#ffd1e3" stroke-width="10"/>`).join('')}</g>`,
  estacao: () => `<rect width="200" height="120" fill="#dde7ee"/><path d="M0 34 Q100 -6 200 34 V40 H0Z" fill="#78909c"/>${Array.from({ length: 9 }, (_, k) => `<path d="M${k * 25} 40 Q${k * 25 + 12} ${6 + Math.abs(k - 4) * 3} ${k * 25 + 25} 40" stroke="#607d8b" stroke-width="1.2" fill="none"/>`).join('')}<path d="M0 36 Q100 0 200 36" fill="none" stroke="#546e7a" stroke-width="3"/>${Array.from({ length: 8 }, (_, k) => `<rect x="${k * 28 + 4}" y="12" width="14" height="${14 + (k % 2) * 2}" fill="#bfe6ff" opacity=".6"/>`).join('')}
    <g transform="translate(100 44)"><path d="M0 -8 V-2" stroke="#37474f" stroke-width="1.2"/><circle r="9" fill="#fffdf2" stroke="#37474f" stroke-width="2"/><path d="M0 0 V-6 M0 0 H4" stroke="#263238" stroke-width="1.4" stroke-linecap="round"/></g>
    <g transform="translate(0 50)"><rect x="6" y="10" width="190" height="30" rx="6" fill="#1e88e5"/><path d="M196 16 q8 10 0 24" fill="#1565c0"/><rect x="6" y="28" width="190" height="4" fill="#ffd21f"/>${Array.from({ length: 8 }, (_, k) => `<rect x="${14 + k * 22}" y="14" width="14" height="10" rx="2" fill="#bfe6ff"/>`).join('')}<rect x="94" y="14" width="12" height="22" rx="1" fill="#90caf9" stroke="#1565c0"/></g>
    <path d="M0 92 H200 V120 H0Z" fill="#b0bec5"/><path d="M0 92 H200 V96 H0Z" fill="#ffd21f"/>${Array.from({ length: 20 }, (_, k) => `<rect x="${k * 10}" y="92" width="5" height="4" fill="#263238" opacity=".5"/>`).join('')}${Array.from({ length: 8 }, (_, k) => `<path d="M${k * 28} 120 L${k * 28 + 10} 96" stroke="#90a4ae" stroke-width=".8"/>`).join('')}
    <g transform="translate(176 76)"><rect x="-1.4" y="0" width="2.8" height="16" fill="#37474f"/><rect x="-10" y="-8" width="20" height="9" rx="1.4" fill="#2e7d32"/><text x="0" y="-1.6" font-size="6" text-anchor="middle" fill="#fff" font-weight="800" font-family="system-ui, sans-serif">2</text></g>`,
};

function cenarioLugar(id) {
  const k = ++serie;
  return `<svg class="dt-local-fundo" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-k="${k}">${(LOCAIS[id] ?? LOCAIS.praca)()}</svg>`;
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

// Quem investiga: escolhida na tela inicial do jogo (a Antonella, se ninguém escolheu).
const DETETIVES = { antonella: 'Antonella', ness: 'Ness' };
const quemInvestiga = () => (Object.hasOwn(DETETIVES, prefs.detetive) ? prefs.detetive : 'antonella');
const retratoDetetive = (sorriso = 'feliz') => (quemInvestiga() === 'ness' ? `arte/ness-rosto-${sorriso}.webp` : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(retrato({ ...(prefs.personagem ?? {}), estilo: prefs.carteira?.estilo, sorriso }))}`);

// A detetive de corpo inteiro: quadros do modelo 3D (scripts/tripo/poses), um por humor.
const POSES = { feliz: 'parada', brava: 'parada', alegre: 'acenar', rindo: 'dancar', uau: 'surpresa', correndo: 'correr' };
const calma = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const poseDetetive = (humor = 'feliz', quem = quemInvestiga()) => `arte/${quem}-${POSES[humor] ?? 'parada'}${calma?.matches ? '-parado' : ''}.webp`;

// ---------- Novelinha: personagens e objetos das cenas ----------

// O trapalhão disfarçado (chapéu, gola levantada e capa): só se vê o vulto e os olhos,
// para não entregar quem é antes do caderno.
function vulto(classe = '') {
  const perna = (c) => `<g class="dt-perna ${c}"><path d="M33 56 L31 70" stroke="#1d1530" stroke-width="6" stroke-linecap="round"/><path d="M27 72 h9 q3 0 3 -3 h-10Z" fill="#120c1f"/></g>`;
  return `<svg class="dt-vulto ${classe}" viewBox="0 -8 64 84" aria-hidden="true">
    <ellipse cx="34" cy="74" rx="18" ry="2.6" fill="#000" opacity=".22"/>
    <g class="dt-vulto-corpo">
      ${perna('dt-perna-b')}
      <g class="dt-saco"><path d="M14 22 q-12 8 -6 22 q8 9 18 0 q4 -12 -6 -21Z" fill="#d9b25f" stroke="#7a5a26" stroke-width="1.6"/><path d="M13 22 q4 -4 8 0" fill="none" stroke="#7a5a26" stroke-width="2.2"/><path d="M13 35 l2 -4 l2 4 l4 1 l-4 1 l-2 4 l-2 -4 l-4 -1Z" fill="#fff6c2"/></g>
      <path d="M22 22 Q36 15 46 23 L52 56 Q36 63 18 57Z" fill="#43356b" stroke="#1d1530" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M36 21 L38 58" stroke="#1d1530" stroke-width="1.2"/><circle cx="41" cy="33" r="1.4" fill="#ffd54f"/><circle cx="41.6" cy="43" r="1.4" fill="#ffd54f"/>
      <path d="M44 28 Q56 30 58 40" fill="none" stroke="#43356b" stroke-width="6" stroke-linecap="round"/><circle cx="58.5" cy="41" r="3" fill="#1d1530"/>
      <path d="M22 23 Q35 30 47 22 L49 9 Q35 17 20 10Z" fill="#54468a" stroke="#1d1530" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="36" cy="12" rx="11" ry="7.5" fill="#1d1530"/>
      <g class="dt-olhos"><ellipse cx="38.5" cy="12" rx="2.3" ry="1.7" fill="#ffe14d"/><ellipse cx="44.5" cy="12" rx="2.3" ry="1.7" fill="#ffe14d"/></g>
      <ellipse cx="35" cy="5" rx="19" ry="4.2" fill="#2a2140"/><path d="M24 5 Q24 -7 35 -6.5 Q46 -7 46 5Z" fill="#2a2140"/><path d="M24.4 1.5 Q35 3.5 45.6 1.5 L45.8 4 Q35 6 24.2 4Z" fill="#e5484d"/>
      ${perna('dt-perna-a')}
    </g>
  </svg>`;
}

// Dona Coruja, a chefe da Agência Lupa Mirim.
function coruja() {
  return `<g class="dt-coruja">
    <path d="M26 30 L22 8 L40 22Z M74 30 L78 8 L60 22Z" fill="#6d4c41" stroke="#3e2723" stroke-width="1.6" stroke-linejoin="round"/>
    <ellipse cx="50" cy="66" rx="36" ry="40" fill="#8d6e63" stroke="#3e2723" stroke-width="1.8"/>
    <ellipse cx="18" cy="74" rx="9" ry="22" fill="#6d4c41" transform="rotate(14 18 74)"/><ellipse cx="82" cy="74" rx="9" ry="22" fill="#6d4c41" transform="rotate(-14 82 74)"/>
    <ellipse cx="50" cy="82" rx="22" ry="22" fill="#e8d5b9"/>
    <path d="M36 78 q4 4 8 0 q4 4 8 0 q4 4 8 0 M40 88 q4 4 8 0 q4 4 8 0" fill="none" stroke="#c4a882" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="36" cy="44" r="15" fill="#f3e5cf"/><circle cx="64" cy="44" r="15" fill="#f3e5cf"/>
    <circle cx="36" cy="44" r="9.5" fill="#fff"/><circle cx="64" cy="44" r="9.5" fill="#fff"/>
    <circle cx="37" cy="45" r="6.5" fill="#ffb300"/><circle cx="63" cy="45" r="6.5" fill="#ffb300"/>
    <circle cx="37.4" cy="45.4" r="3.6" fill="#2b1d14"/><circle cx="62.6" cy="45.4" r="3.6" fill="#2b1d14"/>
    <circle cx="39" cy="43.4" r="1.4" fill="#fff"/><circle cx="64.4" cy="43.4" r="1.4" fill="#fff"/>
    <g class="dt-palpebras"><ellipse cx="36" cy="44" rx="10.5" ry="10.5" fill="#8d6e63"/><ellipse cx="64" cy="44" rx="10.5" ry="10.5" fill="#8d6e63"/></g>
    <circle cx="36" cy="44" r="12.5" fill="none" stroke="#5d4037" stroke-width="2.6"/><circle cx="64" cy="44" r="12.5" fill="none" stroke="#5d4037" stroke-width="2.6"/><path d="M48.5 43 Q50 41 51.5 43" fill="none" stroke="#5d4037" stroke-width="2.4"/>
    <path d="M26 31 Q34 27 42 31 M58 31 Q66 27 74 31" fill="none" stroke="#3e2723" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M45 54 L55 54 L50 63Z" fill="#ff9800" stroke="#c66900" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M38 66 L50 71 L62 66 L62 74 L50 70 L38 74Z" fill="#6b5cf0"/><circle cx="50" cy="70.4" r="2.6" fill="#4a3ec4"/>
  </g>`;
}

// Os capangas do Bando: um pato de chapéu e um sapo de bigode falso.
function capangaArte(id) {
  if (id === 'sapo') {
    return `<svg viewBox="0 0 80 84" aria-hidden="true"><ellipse cx="40" cy="80" rx="22" ry="3" fill="#000" opacity=".2"/>
      <path d="M12 44 Q2 30 8 22 M68 44 Q78 30 72 22" fill="none" stroke="#43a047" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="40" cy="56" rx="26" ry="22" fill="#66bb6a" stroke="#2e7d32" stroke-width="1.8"/><ellipse cx="40" cy="62" rx="16" ry="13" fill="#c5e1a5"/>
      <circle cx="26" cy="30" r="10" fill="#66bb6a" stroke="#2e7d32" stroke-width="1.8"/><circle cx="54" cy="30" r="10" fill="#66bb6a" stroke="#2e7d32" stroke-width="1.8"/>
      <circle cx="26" cy="30" r="6" fill="#fff"/><circle cx="54" cy="30" r="6" fill="#fff"/><circle cx="27.5" cy="31" r="3.2" fill="#1b1b1b"/><circle cx="52.5" cy="31" r="3.2" fill="#1b1b1b"/>
      <path d="M18 22 L32 25 M62 22 L48 25" stroke="#1b5e20" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M40 46 q-6 -4 -12 0 q-6 4 -10 -2 q4 8 12 5 q6 -2 10 -1 q4 -1 10 1 q8 3 12 -5 q-4 6 -10 2 q-6 -4 -12 0Z" fill="#3e2723"/>
      <path d="M30 52 Q40 58 50 52" fill="none" stroke="#1b5e20" stroke-width="2" stroke-linecap="round"/>
      <circle cx="22" cy="48" r="3.4" fill="#ff8a80" opacity=".6"/><circle cx="58" cy="48" r="3.4" fill="#ff8a80" opacity=".6"/>
      <path d="M22 76 h-8 M58 76 h8" stroke="#2e7d32" stroke-width="5" stroke-linecap="round"/></svg>`;
  }
  return `<svg viewBox="0 0 80 84" aria-hidden="true"><ellipse cx="40" cy="80" rx="22" ry="3" fill="#000" opacity=".2"/>
    <path d="M14 50 Q0 38 6 26 M66 50 Q80 38 74 26" fill="none" stroke="#f5f5f5" stroke-width="9" stroke-linecap="round"/><path d="M14 50 Q0 38 6 26 M66 50 Q80 38 74 26" fill="none" stroke="#bdbdbd" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="40" cy="58" rx="24" ry="20" fill="#fafafa" stroke="#9e9e9e" stroke-width="1.6"/>
    <circle cx="40" cy="32" r="15" fill="#fafafa" stroke="#9e9e9e" stroke-width="1.6"/>
    <path d="M30 38 Q40 33 52 37 Q50 46 40 44 Q31 44 30 38Z" fill="#ff9800" stroke="#e65100" stroke-width="1.2"/><path d="M31 39.5 Q41 41 51 38.5" fill="none" stroke="#e65100" stroke-width="1"/>
    <circle cx="34" cy="29" r="2.6" fill="#1b1b1b"/><circle cx="46" cy="29" r="2.6" fill="#1b1b1b"/><path d="M29 24 L37 26.5 M51 24 L43 26.5" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="40" cy="19" rx="17" ry="3.6" fill="#263238"/><path d="M30 19 Q30 6 40 6 Q50 6 50 19Z" fill="#263238"/><rect x="30.4" y="14" width="19.2" height="3" fill="#e5484d"/>
    <path d="M28 76 l-8 3 h10Z M52 76 l8 3 h-10Z" fill="#ff9800" stroke="#e65100" stroke-width="1"/></svg>`;
}

// O que o trapalhão deixa cair quando passa correndo.
function objetoArte(id) {
  if (id === 'pena') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 36 Q2 16 30 4 Q34 22 8 36Z" fill="#ff6fb1" stroke="#b03a78" stroke-width="1.4"/><path d="M8 36 L26 10" stroke="#b03a78" stroke-width="1.4"/><path d="M14 26 l-4 -3 M18 20 l-4 -4 M21 15 l-3 -4" stroke="#ffd1e6" stroke-width="1.2"/></svg>';
  if (id === 'bala') return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 20 L2 12 L4 28Z M28 20 L38 12 L36 28Z" fill="#ffd54f" stroke="#c49000" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="20" cy="20" rx="10" ry="8" fill="#ff5a5a" stroke="#b71c1c" stroke-width="1.4"/><path d="M14 16 q6 8 12 0" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/></svg>';
  if (id === 'botao') return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="#ffd54f" stroke="#c49000" stroke-width="2"/><circle cx="20" cy="20" r="9" fill="none" stroke="#c49000" stroke-width="1"/><g fill="#8a6100"><circle cx="16.5" cy="16.5" r="1.8"/><circle cx="23.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="23.5" r="1.8"/><circle cx="23.5" cy="23.5" r="1.8"/></g></svg>';
  return pegadaArte();
}
const pegadaArte = () => '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#6d4c41"><ellipse cx="20" cy="26" rx="8" ry="7"/><ellipse cx="10" cy="15" rx="3.4" ry="4.4"/><ellipse cx="17" cy="10" rx="3.4" ry="4.4"/><ellipse cx="24" cy="10" rx="3.4" ry="4.4"/><ellipse cx="31" cy="15" rx="3.4" ry="4.4"/></g></svg>';

// Avião de lado, virado para a direita.
const AVIAO = `<svg viewBox="0 0 100 40" aria-hidden="true">
  <path d="M10 15 L3 2 H14 L26 15Z" fill="#e5484d" stroke="#a3262a" stroke-width="1"/><circle cx="11" cy="8" r="2.6" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M13 10 l2 2" stroke="#fff" stroke-width="1.2"/>
  <path d="M8 21 Q8 14 20 14 H78 Q94 15 98 22 Q94 28 80 28 H18 Q8 28 8 21Z" fill="#fff" stroke="#8aa0b8" stroke-width="1.2"/>
  <path d="M84 17 Q92 18 95 21 H86Z" fill="#3a6ea5"/>
  <rect x="18" y="23" width="64" height="2.2" fill="#e5484d"/>
  ${Array.from({ length: 7 }, (_, k) => `<circle cx="${30 + k * 7.5}" cy="19.5" r="1.9" fill="#7cc8ff"/>`).join('')}
  <path d="M42 23 L60 23 L49 37 H40Z" fill="#d6dee8" stroke="#8aa0b8" stroke-width="1"/>
  <g class="dt-trem"><path d="M44 28 v5 M78 28 v5" stroke="#555" stroke-width="1.4"/><circle cx="44" cy="34" r="2.6" fill="#333"/><circle cx="78" cy="34" r="2.6" fill="#333"/></g>
</svg>`;

// Nuvenzinha de fumaça (o “puf” do tesouro sumindo e a poeira da corrida).
const PUF = '<svg viewBox="0 0 40 30" aria-hidden="true"><g fill="#fff" stroke="#cfd8dc" stroke-width="1"><circle cx="12" cy="18" r="8"/><circle cx="22" cy="12" r="9"/><circle cx="30" cy="19" r="7"/><circle cx="20" cy="21" r="7"/></g></svg>';

// O tesouro de ouro brilhando no pedestal do monumento.
const PEDESTAL = `<svg viewBox="0 0 40 46" aria-hidden="true">
  <g class="dt-nv-tesouro"><path d="M20 4 L30 14 L20 30 L10 14Z" fill="#ffd54f" stroke="#c49000" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 14 H30 M16 14 L20 30 L24 14 L20 4" fill="none" stroke="#c49000" stroke-width="1"/><path d="M33 6 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5Z M5 20 l1 -3 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1Z" fill="#fff"/></g>
  <path class="dt-nv-sumiu" d="M20 6 L30 15 L20 30 L10 15Z" fill="none" stroke="#e5484d" stroke-width="1.6" stroke-dasharray="3 2.4"/>
  <text class="dt-nv-sumiu" x="20" y="21" text-anchor="middle" font-size="10" font-weight="900" fill="#e5484d">?</text>
  <path d="M8 31 H32 L30 35 H10Z" fill="#eceff1" stroke="#90a4ae" stroke-width="1"/><rect x="11" y="35" width="18" height="9" fill="#cfd8dc" stroke="#90a4ae" stroke-width="1"/>
</svg>`;

// Escritório da Agência Lupa Mirim, com a chefe atrás da mesa.
function escritorio(c) {
  const k = ++serie;
  return `<svg class="dt-nv-sala" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="dt-p${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7b8"/><stop offset="1" stop-color="#ffd08a"/></linearGradient><linearGradient id="dt-m${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a1683e"/><stop offset="1" stop-color="#7a4a26"/></linearGradient></defs>
    <rect width="160" height="100" fill="url(#dt-p${k})"/>
    <path d="M0 0 H160 V6 H0Z" fill="#f0b968" opacity=".6"/>
    <g transform="translate(100 12)"><rect width="50" height="34" rx="2" fill="#e8f4ff" stroke="#8d6e63" stroke-width="2"/><path d="M5 28 Q14 18 22 24 T45 20" fill="none" stroke="#7cb862" stroke-width="5" stroke-linecap="round" opacity=".7"/><path d="M8 10 Q14 6 20 11 M30 8 q6 -3 10 2" fill="none" stroke="#a5c9a0" stroke-width="3" stroke-linecap="round"/>
      <path d="M12 12 L24 22 L38 10" fill="none" stroke="#e5484d" stroke-width=".8" stroke-dasharray="1.6 1"/><circle cx="12" cy="12" r="1.8" fill="#e5484d"/><circle cx="24" cy="22" r="1.8" fill="#e5484d"/><circle cx="38" cy="10" r="1.8" fill="#e5484d"/>
</g>
    <g transform="translate(12 10)"><rect width="34" height="26" rx="2" fill="#bfe6ff" stroke="#fff" stroke-width="2.4"/><path d="M0 26 V18 h5 V12 h5 v6 h4 V8 h6 v18Z M22 26 V14 h5 v-3 h4 v15Z" fill="${c.cor}" opacity=".55"/><path d="M17 0 V26 M0 13 H34" stroke="#fff" stroke-width="1.6"/></g>
    <g transform="translate(10 6) scale(.7)">${coruja()}</g>
    <path d="M0 70 H160 V100 H0Z" fill="url(#dt-m${k})"/><path d="M0 70 H160 V73 H0Z" fill="#c08452"/>
    <g transform="translate(66 60)"><rect x="0" y="4" width="18" height="7" rx="2" fill="#e5484d"/><path d="M2 4 Q9 -3 16 4" fill="none" stroke="#b71c1c" stroke-width="3" stroke-linecap="round"/></g>
    <g class="dt-nv-pasta"><path d="M88 62 h26 l2 3 h-30Z" fill="#f2c14e"/><rect x="86" y="64" width="30" height="10" rx="1.4" fill="#ffd166" stroke="#c49000" stroke-width=".8"/><text x="101" y="71.4" text-anchor="middle" font-size="5" font-weight="900" fill="#8a4b1f">CASO</text></g>
    <g transform="translate(134 52)"><path d="M4 18 L8 4 L12 18Z" fill="#455a64"/><path d="M-2 4 Q8 -6 18 4Z" fill="#26a69a"/><ellipse cx="8" cy="19" rx="7" ry="2" fill="#37474f"/></g>
  </svg>`;
}

// ---------- Mais personagens e objetos das cenas ----------

// O relógio-comunicador da detetive, com a Dona Coruja na tela.
function relogioComunicador(urgente) {
  const k = ++serie;
  const furos = [12, 22, 118, 128].map((y) => `<circle cx="60" cy="${y}" r="2.4" fill="#4a3ec4"/>`).join('');
  return `<svg class="dt-nv-relogio-arte" viewBox="0 0 120 140" aria-hidden="true">
    <defs><clipPath id="dt-rc${k}"><circle cx="60" cy="70" r="35"/></clipPath><radialGradient id="dt-rt${k}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${urgente ? '#ffcdd2' : '#e3f2fd'}"/><stop offset="1" stop-color="${urgente ? '#ef9a9a' : '#90caf9'}"/></radialGradient></defs>
    <rect x="38" y="0" width="44" height="140" rx="12" fill="#6b5cf0" stroke="#4a3ec4" stroke-width="2"/>${furos}
    <rect x="102" y="62" width="9" height="16" rx="3" fill="#c49000"/><rect x="9" y="58" width="9" height="10" rx="3" fill="#c49000"/><rect x="9" y="72" width="9" height="10" rx="3" fill="#c49000"/>
    <circle cx="60" cy="70" r="46" fill="#ffd166" stroke="#c49000" stroke-width="3"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<circle cx="${60 + Math.sin(a) * 41}" cy="${70 - Math.cos(a) * 41}" r="${i % 3 ? 1.1 : 1.9}" fill="#8a5a00"/>`; }).join('')}
    <circle cx="60" cy="70" r="36" fill="url(#dt-rt${k})" stroke="#3e2723" stroke-width="2"/>
    <g clip-path="url(#dt-rc${k})"><g transform="translate(31 42) scale(.58)">${coruja()}</g></g>
    <circle cx="60" cy="70" r="36" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="20 200" transform="rotate(-140 60 70)"/>
    <g class="dt-nv-ponteiro"><path d="M60 70 V36" stroke="#e5484d" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="60" cy="70" r="3" fill="#e5484d"/>
  </svg>`;
}

// O galo que acorda a detetive.
const GALO = `<svg viewBox="0 0 70 70" aria-hidden="true">
  <path d="M14 34 Q2 22 8 8 Q14 20 20 22 Q12 8 22 2 Q22 18 28 26Z" fill="#2e7d32"/><path d="M16 36 Q4 30 6 18 Q14 28 22 30Z" fill="#1565c0"/><path d="M20 30 Q12 18 18 8 Q22 22 28 28Z" fill="#e65100"/>
  <ellipse cx="34" cy="42" rx="18" ry="15" fill="#fff8e1" stroke="#8d6e63" stroke-width="1.6"/>
  <path d="M24 40 Q34 52 46 42" fill="none" stroke="#d7ccc8" stroke-width="2"/>
  <path d="M40 30 Q42 14 52 14 Q60 16 58 30 Q54 38 46 38Z" fill="#fff8e1" stroke="#8d6e63" stroke-width="1.6"/>
  <path d="M46 14 q2 -8 6 -3 q3 -7 6 0 q5 -4 4 4 q-6 2 -16 -1Z" fill="#e53935" stroke="#b71c1c" stroke-width="1"/>
  <path d="M58 22 L68 25 L58 28Z" fill="#ffb300" stroke="#e08a12" stroke-width="1" stroke-linejoin="round"/>
  <path d="M56 30 q3 8 -2 9 q-3 -4 0 -8Z" fill="#e53935"/>
  <circle cx="53" cy="21" r="2.4" fill="#1d1b18"/><circle cx="53.8" cy="20.2" r=".8" fill="#fff"/>
  <path d="M30 56 V66 M38 56 V66 M26 66 h8 M34 66 h8" stroke="#ffb300" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

// Grilo verde (cri-cri).
const GRILO = '<svg viewBox="0 0 40 26" aria-hidden="true"><path d="M8 20 L2 25 M16 20 L13 25 M26 18 L36 4 L39 24" fill="none" stroke="#33691e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="18" cy="15" rx="13" ry="6" fill="#7cb342" stroke="#33691e" stroke-width="1.2"/><path d="M8 13 Q18 6 28 12" fill="none" stroke="#558b2f" stroke-width="1.2"/><circle cx="6" cy="13" r="4.4" fill="#8bc34a" stroke="#33691e" stroke-width="1.2"/><circle cx="4.6" cy="12" r="1.3" fill="#1b1b1b"/><path d="M4 9 Q-2 0 -6 2 M6 9 Q4 -2 10 -4" fill="none" stroke="#33691e" stroke-width="1"/></svg>';

// Folha seca voando com o vento.
const FOLHA = (cor) => `<svg viewBox="0 0 30 20" aria-hidden="true"><path d="M2 10 Q12 -4 28 10 Q12 24 2 10Z" fill="${cor}" stroke="#6d4c41" stroke-width="1"/><path d="M2 10 H26" stroke="#6d4c41" stroke-width=".9"/></svg>`;

// Bola de capim seco rolando (cidade sem ninguém suspeito).
const CAPIM = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#d7b46a" opacity=".55"/><g fill="none" stroke="#8d6e3a" stroke-width="1.6" stroke-linecap="round"><path d="M4 20 Q20 2 36 20 Q20 38 4 20"/><path d="M20 3 Q38 20 20 37 Q2 20 20 3"/><path d="M8 9 Q30 14 32 31"/><path d="M32 9 Q10 14 8 31"/><path d="M6 26 Q20 16 34 26"/></g></svg>';

// A Juíza Tartaruga, que assina os mandados.
const JUIZA = `<svg viewBox="0 0 100 110" aria-hidden="true">
  <path d="M18 108 Q16 64 50 58 Q84 64 82 108Z" fill="#212121" stroke="#000" stroke-width="1.4"/>
  <path d="M40 60 L50 78 L60 60Z" fill="#fff"/><path d="M44 62 l6 10 6 -10" fill="none" stroke="#bdbdbd" stroke-width="1"/>
  <path d="M30 66 Q50 74 70 66" fill="none" stroke="#c49000" stroke-width="2"/>
  <ellipse cx="50" cy="38" rx="25" ry="23" fill="#9ccc65" stroke="#33691e" stroke-width="1.8"/>
  <path d="M32 22 Q50 8 68 22" fill="none" stroke="#7cb342" stroke-width="5" stroke-linecap="round"/>
  <circle cx="41" cy="38" r="7.5" fill="#fff" stroke="#5d4037" stroke-width="2"/><circle cx="59" cy="38" r="7.5" fill="#fff" stroke="#5d4037" stroke-width="2"/><path d="M48.5 38 h3" stroke="#5d4037" stroke-width="2"/>
  <circle cx="42" cy="39" r="3" fill="#1d1b18"/><circle cx="58" cy="39" r="3" fill="#1d1b18"/><circle cx="43" cy="38" r="1" fill="#fff"/><circle cx="59" cy="38" r="1" fill="#fff"/>
  <path d="M42 50 Q50 56 58 50" fill="none" stroke="#33691e" stroke-width="2" stroke-linecap="round"/>
  <circle cx="34" cy="48" r="3.4" fill="#ff8a80" opacity=".5"/><circle cx="66" cy="48" r="3.4" fill="#ff8a80" opacity=".5"/>
</svg>`;
const MARTELO = '<svg viewBox="0 0 60 40" aria-hidden="true"><rect x="22" y="14" width="34" height="5" rx="2.5" fill="#8d5a2b" stroke="#4e2e17" stroke-width="1"/><rect x="6" y="4" width="18" height="25" rx="4" fill="#a1683e" stroke="#4e2e17" stroke-width="1.4"/><rect x="6" y="9" width="18" height="3" fill="#c49000"/><rect x="6" y="21" width="18" height="3" fill="#c49000"/></svg>';

// O tucano repórter do plantão.
const TUCANO = `<svg viewBox="0 0 80 100" aria-hidden="true">
  <ellipse cx="36" cy="96" rx="20" ry="3" fill="#000" opacity=".2"/>
  <path d="M22 50 Q14 80 30 94 H44 Q56 78 48 50Z" fill="#1d1f26"/>
  <path d="M26 52 Q24 66 32 70 Q42 66 42 52Z" fill="#fff8e1"/><path d="M28 70 Q36 74 42 68" fill="none" stroke="#e53935" stroke-width="3"/>
  <circle cx="34" cy="38" r="15" fill="#1d1f26"/><path d="M24 36 Q26 26 36 28 Q38 40 28 44Z" fill="#fff8e1"/>
  <circle cx="38" cy="32" r="5.6" fill="#4fc3f7"/><circle cx="38.6" cy="32" r="2.6" fill="#1d1b18"/><circle cx="39.4" cy="31" r=".9" fill="#fff"/>
  <path d="M44 28 Q72 24 78 34 Q66 46 44 40Z" fill="#ffb300" stroke="#e65100" stroke-width="1.2" stroke-linejoin="round"/><path d="M44 34 Q62 34 77 35" fill="none" stroke="#e65100" stroke-width="1"/><path d="M70 28 Q78 30 78 34 Q74 32 70 32Z" fill="#1d1f26"/>
  <path d="M30 94 v4 M42 94 v4" stroke="#90a4ae" stroke-width="2.4" stroke-linecap="round"/>
  <g class="dt-nv-microfone"><path d="M46 62 L58 54" stroke="#37474f" stroke-width="3.4" stroke-linecap="round"/><circle cx="60" cy="52" r="5" fill="#546e7a" stroke="#263238" stroke-width="1"/><rect x="47" y="58" width="8" height="5" rx="1" fill="#e5484d" transform="rotate(-34 51 60)"/></g>
  <path d="M42 60 Q48 64 48 58" fill="#1d1f26"/>
</svg>`;

// Medalha (cor conforme o nível) e o distintivo do posto.
function medalhaArte(m) {
  return `<svg viewBox="0 0 60 84" aria-hidden="true"><path d="M14 0 H28 L36 34 H22Z" fill="#e5484d"/><path d="M46 0 H32 L24 34 H38Z" fill="#3e8bff"/><path d="M20 0 H24 L30 30 M40 0 H36" stroke="#fff" stroke-width="1.6" opacity=".6"/>
    <circle cx="30" cy="54" r="22" fill="${m.cor}" stroke="#5d4037" stroke-width="1.6"/><circle cx="30" cy="54" r="16" fill="${m.claro}" stroke="${m.cor}" stroke-width="2"/>
    <path d="M30 42 L33.5 50 L42 50.5 L35.5 56 L37.5 64.5 L30 60 L22.5 64.5 L24.5 56 L18 50.5 L26.5 50Z" fill="${m.cor}" stroke="#5d4037" stroke-width="1"/><path d="M18 46 a14 14 0 0 1 8 -6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>`;
}
function distintivo(p) {
  const estrelas = Array.from({ length: p.estrelas }, (_, i) => { const x = 50 + (i - (p.estrelas - 1) / 2) * 15; return `<path transform="translate(${x} 84) scale(.55)" d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.3 L6.5 8.5 L0 4.2 L-6.5 8.5 L-4.3 1.3 L-10 -3.1 L-2.9 -3.1Z" fill="#fff59d" stroke="#8a5a00" stroke-width="1.6"/>`; }).join('');
  return `<svg viewBox="0 0 100 110" aria-hidden="true">
    <path d="M50 4 L62 14 L78 12 L82 28 L96 36 L88 50 L94 66 L80 72 L76 88 L60 86 L50 98 L40 86 L24 88 L20 72 L6 66 L12 50 L4 36 L18 28 L22 12 L38 14Z" fill="#ffd166" stroke="#c49000" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="50" cy="48" r="28" fill="#6b5cf0" stroke="#fff" stroke-width="3"/>
    <g transform="translate(50 46)"><circle r="12" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-width="4"/><path d="M9 9 L17 17" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
    ${estrelas}
  </svg>`;
}

// Quarto do hotel à noite (com a janela que amanhece).
function quartoHotel() {
  const k = ++serie;
  return `<svg class="dt-nv-quarto" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="dt-qn${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1445"/><stop offset="1" stop-color="#3949ab"/></linearGradient><linearGradient id="dt-qd${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcc80"/><stop offset="1" stop-color="#fff3e0"/></linearGradient><clipPath id="dt-qj${k}"><rect x="96" y="12" width="50" height="40" rx="2"/></clipPath></defs>
    <rect width="160" height="100" fill="#f3d9b1"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 20 + 6} 0 V70" stroke="#ecc995" stroke-width="5"/>`).join('')}
    <g clip-path="url(#dt-qj${k})"><rect x="96" y="12" width="50" height="40" fill="url(#dt-qn${k})"/>
      ${[[102, 18], [112, 30], [138, 20], [128, 40], [142, 34], [106, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff"/>`).join('')}
      <g class="dt-nv-lua"><circle cx="126" cy="24" r="7" fill="#fff9c4"/><circle cx="129" cy="22" r="6" fill="#1a237e"/></g>
      <g class="dt-nv-amanhece"><rect x="96" y="12" width="50" height="40" fill="url(#dt-qd${k})"/><circle class="dt-nv-sol" cx="121" cy="50" r="9" fill="#ffb300"/><path d="M96 46 Q112 40 128 46 T146 44 V52 H96Z" fill="#81c784"/></g></g>
    <rect x="94" y="10" width="54" height="44" rx="3" fill="none" stroke="#8d5a2b" stroke-width="3"/><path d="M121 12 V52 M96 32 H146" stroke="#8d5a2b" stroke-width="2"/>
    <path d="M90 6 Q100 30 92 58 L88 58 Q94 30 86 6Z M152 6 Q142 30 150 58 L154 58 Q148 30 156 6Z" fill="#e57373"/>
    <rect x="0" y="70" width="160" height="30" fill="#a1683e"/><path d="M0 70 H160" stroke="#7a4a26" stroke-width="2"/>
    <g transform="translate(66 46)"><rect width="16" height="26" fill="#8d5a2b"/><rect x="-2" y="-3" width="20" height="4" rx="1" fill="#6d4325"/><path d="M8 -3 V-12" stroke="#c49000" stroke-width="1.4"/><path d="M1 -12 h14 l-3 -8 h-8Z" fill="#ffe082"/><circle class="dt-nv-abajur" cx="8" cy="-14" r="10" fill="#fff59d" opacity=".25"/></g>
    <g transform="translate(4 40)"><rect x="0" y="0" width="8" height="40" rx="3" fill="#6d4325"/><rect x="0" y="18" width="62" height="18" rx="4" fill="#8d5a2b"/>
      <rect x="6" y="22" width="22" height="10" rx="5" fill="#fff"/>
      <path d="M22 16 Q40 10 62 16 L62 30 Q40 34 22 30Z" fill="#7e57c2"/><path d="M22 16 Q40 10 62 16" fill="none" stroke="#b39ddb" stroke-width="2"/>${[30, 40, 50].map((x) => `<circle cx="${x}" cy="${22 + (x % 20) / 5}" r="1.4" fill="#fff59d"/>`).join('')}</g>
  </svg>`;
}

// Faixa de “Bem-vinda”: “ao Rio de Janeiro”, “à Cidade do Cabo”, “a Paris”.
const bemVinda = (c) => `Bem-vinda ${prep(c)}`;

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
  let fala = null; // índice do último lugar em que a detetive conversou
  let carimbar = false;
  let ultimoMandado = null;

  const salvar = () => { if (caso && !est.fim) ctl.salvar({ v: 1, caso, est }); };
  const C = (id) => dt.cidade(caso.modo, id);
  const nivelAtual = () => (dt.NIVEIS[ctl.nivel()] ? ctl.nivel() : 'medio');

  function trocar(...filhos) {
    voz.calar();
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

  // O posto da detetive, pelos casos resolvidos no histórico.
  function seloPosto() {
    const n = dt.casosResolvidos(prefs.historico);
    const p = dt.posto(n);
    const prox = dt.proximoPosto(n);
    const falta = prox ? prox.casos - n : 0;
    return `<span class="dt-posto" title="${n} ${n === 1 ? 'caso resolvido' : 'casos resolvidos'}"><b>${p.icone} ${esc(p.nome)}</b><small>${prox ? `${falta === 1 ? 'falta 1 caso' : `faltam ${falta} casos`} para ${esc(prox.nome)}` : 'o posto mais alto!'}</small></span>`;
  }

  // ----- Tela inicial: escolher a viagem -----
  function inicio() {
    caso = null; est = null; fala = null; acabando = false;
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
      <img class="dt-capa-menina" alt="" src="${poseDetetive('alegre')}">
      <div class="dt-capa-texto"><small>Agência Lupa Mirim</small><strong>Detetive pelo Mundo</strong><span>Um trapalhão do Bando da Bagunça roubou um tesouro! Para onde vamos?</span>${seloPosto()}</div>`);
    const quem = el('div', 'dt-quem', '<strong>Quem vai investigar?</strong>');
    for (const [id, nome] of Object.entries(DETETIVES)) {
      const b = el('button', 'dt-quem-bt', `<img alt="" src="arte/${id}-parada-parado.webp"><span>${nome}</span>`);
      b.setAttribute('aria-pressed', String(id === quemInvestiga()));
      b.onclick = () => {
        ctl.som('clique'); prefs.detetive = id; guardar();
        for (const o of quem.querySelectorAll('.dt-quem-bt')) o.setAttribute('aria-pressed', String(o === b));
        capa.querySelector('.dt-capa-menina').src = poseDetetive('alegre');
      };
      quem.append(b);
    }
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
    trocar(capa, quem, modos, info, linha);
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

  // ----- Novelinha: cenas curtas entre as partes do caso -----
  // Cada parte: { classe, html, legenda, dur, sons: [[ms, nome]] }. Tocar na cena passa para a
  // próxima; “Pular ▶” pula todas. Com movimento reduzido, cada cena é um quadro parado.
  // Devolve false se a partida foi trocada no meio.
  async function novela(partes) {
    const ativa = ctl.ativa();
    for (const parte of partes) {
      const parado = reduzido();
      const dur = parado ? Math.max(parte.dur, 4200) : parte.dur;
      const caixa = el('div', `dt-novela ${parte.classe ?? ''}`, `<div class="dt-nv-palco">${parte.html}<i class="dt-nv-tempo" style="--dur:${dur}ms"></i></div><div class="dt-nv-rodape"><p class="dt-nv-legenda">${parte.legenda ?? ''}</p></div>`);
      caixa.setAttribute('role', 'button');
      caixa.setAttribute('aria-label', 'Cena: toque para continuar');
      const pular = el('button', 'dt-nv-pular', 'Pular ▶');
      pular.setAttribute('aria-label', 'Pular as cenas');
      caixa.lastChild.append(pular);
      trocar(caixa);
      if (parte.status) ctl.status(parte.status, 'voce');
      const timers = (parte.sons ?? []).map(([ms, nome]) => setTimeout(() => { if (caixa.isConnected && ativa()) ctl.som(nome); }, parado ? 0 : ms));
      const como = await new Promise((fim) => {
        // a cena espera a fala terminar
        const dito = parte.vozes ? new Promise((ok) => { setTimeout(() => ok(caixa.isConnected && ativa() ? voz.contar(parte.vozes) : false), 500); }) : Promise.resolve();
        const t = setTimeout(() => dito.then(() => fim('tempo')), dur);
        caixa.onclick = (e) => { clearTimeout(t); voz.calar(); fim(e.target.closest('.dt-nv-pular') ? 'pular' : 'toque'); };
      });
      timers.forEach(clearTimeout);
      if (!ativa()) return false;
      if (como !== 'tempo') ctl.som('clique');
      if (como === 'pular') break;
    }
    return ativa();
  }

  const menina = (sorriso, classe) => `<img class="dt-nv-menina ${classe}" alt="" src="${poseDetetive(sorriso)}">`;
  const oA = (s) => (s.pronome === 'ela' ? 'a' : 'o');

  function cenaPlantao() {
    const c = C(caso.rota[0]);
    const tesouro = esc(caso.tesouro);
    const versao = dt.planoExtra(caso).plantao;
    if (versao === 'camera') {
      return {
        status: `Alarme em ${c.nome}!`, vozes: CENAS.plantao(caso.tesouro), classe: 'dt-nv-plantao dt-nv-camera', dur: 3900, sons: [[0, 'suspense'], [1500, 'sirene']],
        html: `<div class="dt-nv-tv dt-nv-monitor"><div class="dt-nv-tela">${cena(c)}
          <div class="dt-nv-pedestal">${PEDESTAL}</div><div class="dt-nv-puf">${PUF}</div>
          <div class="dt-nv-corre dt-nv-corre-pe">${vulto()}</div>
          <div class="dt-nv-rec">● REC</div><div class="dt-nv-cam">CÂMERA 3 · 02:14</div>
          <div class="dt-nv-alarme">ALARME!</div>
          <div class="dt-nv-chuvisco"></div></div></div>
          ${menina('uau', 'dt-nv-menina-tv')}`,
        legenda: `📹 A câmera de segurança filmou tudo: sumiu <b>${tesouro}</b> em ${esc(c.nome)}!`,
      };
    }
    if (versao === 'reporter') {
      return {
        status: `Plantão ao vivo de ${c.nome}!`, vozes: CENAS.plantao(caso.tesouro), classe: 'dt-nv-plantao dt-nv-reporter', dur: 4000, sons: [[0, 'plantao'], [1100, 'balao'], [1700, 'sirene']],
        html: `<div class="dt-nv-tv"><div class="dt-nv-tela">${cena(c)}
          <i class="dt-nv-giroflex"></i><i class="dt-nv-giroflex g2"></i>
          <div class="dt-nv-pedestal dt-nv-pedestal-lado">${PEDESTAL}</div>
          <div class="dt-nv-tucano">${TUCANO}</div>
          <div class="dt-nv-fala dt-nv-fala-tucano">Sumiu ${tesouro}!</div>
          <div class="dt-nv-aovivo">● AO VIVO</div>
          <div class="dt-nv-letreiro"><span>TUCANO NEWS · Sumiu ${tesouro} em ${esc(c.nome)} · Testemunhas viram um vulto de chapéu e capa · A Agência Lupa Mirim já está no caso ·</span></div>
          <div class="dt-nv-chuvisco"></div></div><i class="dt-nv-botao-tv"></i><i class="dt-nv-botao-tv b2"></i></div>
          ${menina('uau', 'dt-nv-menina-tv')}`,
        legenda: `🎤 O Tucano Repórter conta, ao vivo: sumiu <b>${tesouro}</b> em ${esc(c.nome)}!`,
      };
    }
    return {
      status: `Plantão urgente em ${c.nome}!`, vozes: CENAS.plantao(caso.tesouro), classe: 'dt-nv-plantao', dur: 3800, sons: [[0, 'plantao'], [1300, 'sirene']],
      html: `<div class="dt-nv-tv"><div class="dt-nv-tela">${cena(c)}
        <div class="dt-nv-pedestal">${PEDESTAL}</div><div class="dt-nv-puf">${PUF}</div>
        <div class="dt-nv-corre dt-nv-corre-tv">${vulto()}</div>
        <div class="dt-nv-selo-tv">PLANTÃO!</div><div class="dt-nv-aovivo">● AO VIVO</div>
        <div class="dt-nv-letreiro"><span>URGENTE · Sumiu ${tesouro} em ${esc(c.nome)} · Um trapalhão disfarçado fugiu correndo · A Agência Lupa Mirim já está no caso ·</span></div>
        <div class="dt-nv-chuvisco"></div></div><i class="dt-nv-botao-tv"></i><i class="dt-nv-botao-tv b2"></i></div>
        ${menina('uau', 'dt-nv-menina-tv')}`,
      legenda: `📺 Plantão! Sumiu <b>${tesouro}</b> em ${esc(c.nome)}!`,
    };
  }

  function cenaChefe() {
    const c = C(caso.rota[0]);
    const prazo = dt.horario(caso.prazo);
    return {
      status: 'Uma missão para você, detetive!', vozes: CENAS.chefe(dt.planoExtra(caso).chefe), classe: 'dt-nv-chefe', dur: 4400, sons: [[300, 'coruja'], [2300, 'balao']],
      html: `${escritorio(c)}${menina('alegre', 'dt-nv-menina-chefe')}
        <div class="dt-nv-fala dt-nv-fala-chefe">${CHEFE[dt.planoExtra(caso).chefe]}</div>
        <div class="dt-nv-fala dt-nv-fala-eu">Pode deixar, chefe! 🔎</div>`,
      legenda: `<b>Dona Coruja</b>, a chefe da Agência Lupa Mirim, passa a missão: trazer de volta o tesouro até <b>${prazo.nomeDia}, ${prazo.hora}h</b>.`,
    };
  }

  function cenaChegada(c) {
    const [ceu1, ceu2] = c.cena === 'aurora' ? CEUS.noite : CEUS.dia;
    const de = caso.modo === 'brasil' ? c.uf : c.bandeira;
    return {
      status: `Chegando ${prep(c)} ${c.nome}!`, vozes: CENAS.chegada(c), classe: 'dt-nv-chegada', dur: 3500, sons: [[0, 'pouso'], [2350, 'carimbo']],
      html: `<div class="dt-nv-ceu" style="--c1:${ceu1};--c2:${ceu2}">${['', ' n2', ' n3'].map((n) => `<i class="dt-nv-nuvem${n}">${PUF}</i>`).join('')}<i class="dt-nv-pista"></i></div>
        <div class="dt-nv-aviao">${AVIAO}</div>
        <div class="dt-nv-revela">${cena(c)}</div>
        <div class="dt-nv-faixa">${bemVinda(c)} <b>${esc(c.nome)}</b>! <small>${esc(de)}</small></div>
        <div class="dt-nv-passaporte"><span>PASSAPORTE</span>${carimbo(c, dt.horario(est.tempo).texto)}</div>
        ${menina('feliz', 'dt-nv-menina-canto')}`,
      legenda: `✈️ Pouso em <b>${esc(c.nome)}</b>: carimbo no passaporte!`,
    };
  }

  function cenaEvento(ev) {
    const c = C(est.onde);
    if (ev.tipo === 'capanga') {
      const k = dt.capanga(ev.capanga);
      return {
        status: `Um capanga do Bando! −${ev.horas} h`, vozes: CENAS.capanga(k), classe: 'dt-nv-capanga', dur: 3400, sons: [[150, 'capanga'], [1200, 'capanga']],
        html: `${cena(c)}<div class="dt-nv-corre dt-nv-corre-longe">${vulto()}</div>
          <div class="dt-nv-capanga-arte dt-nv-${ev.capanga}">${capangaArte(ev.capanga)}</div>
          <div class="dt-nv-menos">−${ev.horas} h ⏰</div>${menina('brava', 'dt-nv-menina-canto')}`,
        legenda: `${esc(k.texto)} <b>−${ev.horas} h</b>. Isso é coisa do Bando: você está na pista certa!`,
      };
    }
    const o = dt.objeto(ev.objeto);
    const cai = ev.objeto === 'pegada'
      ? `<div class="dt-nv-pegadas">${[0, 1, 2, 3, 4].map((k) => `<i style="--k:${k}">${pegadaArte()}</i>`).join('')}</div>`
      : `<div class="dt-nv-cai">${objetoArte(ev.objeto)}</div>`;
    return {
      status: 'O trapalhão passou correndo!', vozes: CENAS.correndo(o), classe: 'dt-nv-correndo', dur: 3400, sons: [[150, 'sirene'], [1450, 'pista']],
      html: `${cena(c)}<div class="dt-nv-velocidade"></div>${cai}
        <div class="dt-nv-corre dt-nv-corre-rua">${vulto()}<i class="dt-nv-poeira">${PUF}</i></div>
        <div class="dt-nv-exclama">!</div>${menina('uau', 'dt-nv-menina-canto')}`,
      legenda: `👀 Olha lá! Um vulto disfarçado passou correndo e ${ev.objeto === 'pegada' ? 'deixou' : 'deixou cair'} <b>${esc(o.nome)}</b>. Você está no caminho certo!`,
    };
  }

  function cenaSuspense() {
    const c = C(est.onde);
    return {
      status: 'Ele está por perto!', vozes: CENAS.suspense(), classe: 'dt-nv-suspense', dur: 3200, sons: [[200, 'suspense']],
      html: `${cena(c)}<div class="dt-nv-escuro"></div>
        <div class="dt-nv-olhos"><svg viewBox="0 0 30 12" aria-hidden="true"><ellipse cx="8" cy="6" rx="4" ry="3" fill="#ffe14d"/><ellipse cx="22" cy="6" rx="4" ry="3" fill="#ffe14d"/><circle cx="9" cy="6" r="1.4" fill="#1d1530"/><circle cx="23" cy="6" r="1.4" fill="#1d1530"/></svg></div>
        <div class="dt-nv-pegadas dt-nv-pegadas-noite">${[0, 1, 2, 3].map((k) => `<i style="--k:${k}">${pegadaArte()}</i>`).join('')}</div>
        <div class="dt-nv-grande">Ele está por perto!…</div>${menina('uau', 'dt-nv-menina-canto')}`,
      legenda: `🤫 Psiu… o trapalhão está escondido em algum lugar de <b>${esc(c.nome)}</b>!`,
    };
  }

  function cenaPerseguicao() {
    const c = C(est.onde);
    return {
      status: 'Pega, detetive!', vozes: CENAS.perseguicao(), classe: 'dt-nv-persegue', dur: 2700, sons: [[0, 'passos'], [700, 'sirene'], [1400, 'passos']],
      html: `<div class="dt-nv-rolagem">${cena(c)}${cena(c)}</div><i class="dt-nv-chao"></i><div class="dt-nv-velocidade"></div>
        <div class="dt-nv-corre dt-nv-corre-fixo">${vulto()}<i class="dt-nv-poeira">${PUF}</i></div>
        <div class="dt-nv-cacadora">${menina('correndo', '')}<i class="dt-nv-poeira">${PUF}</i></div>
        <div class="dt-nv-grande dt-nv-pega">Pega!</div>`,
      legenda: '🏃‍♀️ Achou o esconderijo! Corre, detetive!',
    };
  }

  function cenaDesfecho() {
    const c = C(est.onde);
    const s = dt.suspeito(caso.vilao);
    const disfarce = `<div class="dt-nv-disfarce"><svg viewBox="0 0 60 40" aria-hidden="true"><ellipse cx="30" cy="30" rx="22" ry="5" fill="#2a2140"/><path d="M17 30 Q17 12 30 12 Q43 12 43 30Z" fill="#2a2140"/><path d="M17.4 25 Q30 28 42.6 25 L42.8 28.6 Q30 31.6 17.2 28.6Z" fill="#e5484d"/></svg></div>`;
    if (est.fim === 'preso') {
      return {
        status: `Peguei ${oA(s)} ${s.nome}!`, vozes: CENAS.preso(s), classe: 'dt-nv-captura', dur: 3200, sons: [[200, 'jaula'], [900, 'apito']],
        html: `${cena(c)}<div class="dt-nv-zap"><svg viewBox="0 0 100 70" aria-hidden="true"><path d="M50 2 L58 20 L78 8 L72 28 L98 30 L76 42 L90 62 L66 54 L60 70 L50 54 L38 68 L36 50 L10 60 L24 42 L2 34 L26 28 L18 8 L40 20Z" fill="#ffd54f" stroke="#e65100" stroke-width="2.4" stroke-linejoin="round"/><text x="50" y="42" text-anchor="middle" font-size="17" font-weight="900" fill="#d84315" font-family="system-ui, sans-serif">PEGUEI!</text></svg></div>
          ${disfarce}<div class="dt-jaula dt-nv-jaula">${bicho(s)}<div class="dt-grades"></div></div>${menina('rindo', 'dt-nv-menina-canto')}`,
        legenda: `🎉 Era ${oA(s)} <b>${esc(s.nome)}</b>! Com o mandado certo, ${s.pronome} vai direto para a jaula!`,
      };
    }
    const porque = est.fim === 'semMandado' ? 'Sem mandado não dá para prender…' : `O mandado era para ${esc(dt.suspeito(dt.mandado(est.marcas))?.nome ?? 'outro trapalhão')}!`;
    return {
      status: `${s.nome} escapou!`, vozes: CENAS.escapou(s, est.fim), classe: 'dt-nv-escapa', dur: 3200, sons: [[200, 'sirene'], [900, 'risada']],
      html: `${cena(c)}${disfarce}<div class="dt-nv-ri">${bicho(s)}<span class="dt-nv-haha">Rá, rá, rá!</span><i class="dt-nv-poeira">${PUF}</i></div>${menina('brava', 'dt-nv-menina-canto')}`,
      legenda: `💨 ${porque} ${oA(s).toUpperCase()} <b>${esc(s.nome)}</b> tirou o disfarce e escapou rindo!`,
    };
  }

  function cenaJornal() {
    const s = dt.suspeito(caso.vilao);
    const c = C(est.onde);
    const venceu = est.fim === 'preso';
    const h = dt.horario(Math.min(est.tempo, caso.prazo));
    const tesouro = caso.tesouro[0].toUpperCase() + caso.tesouro.slice(1);
    const manchete = venceu ? `Detetive ${DETETIVES[quemInvestiga()]} recupera ${esc(caso.tesouro)}!` : est.fim === 'tempo' ? 'Trapalhão escapa por pouco!' : `${esc(s.nome)} escapa rindo!`;
    const linha = venceu
      ? `${esc(tesouro)} volta para ${esc(C(caso.rota[0]).nome)}. ${oA(s).toUpperCase()} ${esc(s.nome)} foi pego em ${esc(c.nome)}.`
      : `Mas a detetive ${DETETIVES[quemInvestiga()]} já avisou: “Na próxima eu pego!” A Agência Lupa Mirim confia nela.`;
    const foto = venceu
      ? `${cena(c)}<div class="dt-jaula">${bicho(s)}<div class="dt-grades"></div></div>${menina('rindo', 'dt-nv-menina-foto')}`
      : `${cena(c)}<div class="dt-nv-ri dt-nv-ri-foto">${bicho(s)}</div>${menina('feliz', 'dt-nv-menina-foto')}`;
    return {
      status: 'Saiu no jornal!', vozes: CENAS.jornal(venceu), classe: `dt-nv-jornal ${venceu ? 'venceu' : 'perdeu'}`, dur: 4200, sons: [[0, 'jornal'], [900, venceu ? 'presente' : 'risada']],
      html: `<div class="dt-jornal">
        <div class="dt-jornal-topo"><small>Edição extra</small><b>O Diário da Lupa</b><small>${esc(h.nomeDia)}</small></div>
        <h4 class="dt-jornal-manchete">${manchete}</h4>
        <div class="dt-jornal-corpo"><div class="dt-jornal-foto">${foto}</div>
        <div class="dt-jornal-texto"><p>${linha}</p><i></i><i></i><i></i><i class="curta"></i></div></div></div>`,
      legenda: venceu ? '📰 Saiu no jornal!' : '📰 Saiu no jornal… mas a aventura continua!',
    };
  }

  // ----- Mais cenas: decolagem, cidade errada, chamadas, noite, bilhete, mandado e medalha -----

  function cenaDecolagem(de, para) {
    const [ceu1, ceu2] = de.cena === 'aurora' ? CEUS.noite : CEUS.dia;
    return {
      status: `Decolando para ${para.nome}!`, vozes: CENAS.decolagem(), classe: 'dt-nv-decola', dur: 2800, sons: [[0, 'decolagem']],
      html: `<div class="dt-nv-ceu" style="--c1:${ceu1};--c2:${ceu2}"></div>
        <div class="dt-nv-embaixo">${cena(de)}<i class="dt-nv-pista"></i></div>
        ${['', ' n2', ' n3'].map((n) => `<i class="dt-nv-nuvem-sobe${n}">${PUF}</i>`).join('')}
        <div class="dt-nv-decola-aviao">${AVIAO}<i class="dt-nv-rastro"></i></div>
        <div class="dt-nv-faixa dt-nv-tchau">Tchau, <b>${esc(de.nome)}</b>!</div>
        ${menina('alegre', 'dt-nv-menina-janela')}`,
      legenda: `✈️ Decolando de ${esc(de.nome)} rumo a <b>${esc(para.nome)}</b>!`,
    };
  }

  function cenaErrada() {
    const c = C(est.onde);
    const rostos = dt.lugaresAqui(caso, est).map((id) => dt.lugar(id));
    return {
      status: 'Ninguém viu nada por aqui…', vozes: CENAS.errada(), classe: 'dt-nv-errada', dur: 3800, sons: [[0, 'vento'], [900, 'grilos'], [2400, 'nada']],
      html: `${cena(c)}<div class="dt-nv-vazio"></div><div class="dt-nv-vento"></div>
        ${['#e0a040', '#c0602b', '#9ccc65', '#d4883a'].map((cor, k) => `<i class="dt-nv-folha" style="--k:${k}">${FOLHA(cor)}</i>`).join('')}
        <i class="dt-nv-capim">${CAPIM}</i>
        <div class="dt-nv-grilo">${GRILO}<span>cri-cri…</span></div>
        <div class="dt-nv-testemunhas">${rostos.map((L, k) => `<span style="--k:${k}"><b aria-hidden="true">${L.rosto}</b><i>?</i></span>`).join('')}</div>
        <div class="dt-nv-pensa">Hum… acho que errei o caminho!</div>
        ${menina('uau', 'dt-nv-menina-canto dt-nv-menina-pensa')}`,
      legenda: `🍂 Em ${esc(c.nome)} ninguém viu o trapalhão… Volte e leia as pistas de novo!`,
    };
  }

  function cenaChamada(e) {
    const c = C(est.onde);
    const pressa = e.quando === 'pressa';
    const fim = dt.horario(caso.prazo);
    return {
      status: pressa ? 'Corra, detetive!' : 'Chamada da Dona Coruja!', vozes: CENAS.chamada(pressa), classe: `dt-nv-chamada${pressa ? ' pressa' : ''}`, dur: 3900,
      sons: pressa ? [[0, 'chamada'], [700, 'coruja'], [1300, 'tiquetaque']] : [[0, 'chamada'], [700, 'coruja'], [1500, 'balao'], [2200, 'tiquetaque']],
      html: `${cena(c)}<div class="dt-nv-desfoque"></div>
        <div class="dt-nv-relogio">${relogioComunicador(pressa)}<i class="dt-nv-onda"></i><i class="dt-nv-onda o2"></i></div>
        <div class="dt-nv-fala dt-nv-fala-relogio">${pressa ? 'Corra, detetive! O tempo está acabando!' : 'Detetive, já passou da metade do prazo! Continue firme na pista!'}</div>
        <div class="dt-nv-restam">⏰ faltam ${e.resta} h</div>
        ${menina(pressa ? 'brava' : 'uau', 'dt-nv-menina-canto')}`,
      legenda: pressa
        ? `⌚ <b>Dona Coruja</b> no relógio-comunicador: <b>corra!</b> O prazo acaba ${esc(fim.nomeDia)}, ${fim.hora}h.`
        : `⌚ <b>Dona Coruja</b> chamando no relógio-comunicador: metade do prazo já passou!`,
    };
  }

  function cenaNoite(e) {
    const dia = (e.dia ?? dt.horario(est.tempo).nomeDia).replace('-feira', '');
    return {
      status: 'Boa noite, detetive!', vozes: CENAS.noite(), classe: 'dt-nv-noite', dur: 4400, sons: [[150, 'ronco'], [2700, 'galo']],
      html: `${quartoHotel()}<div class="dt-nv-escurinho"></div>
        <div class="dt-nv-dorme"><img class="dt-nv-dorme-rosto" alt="" src="${retratoDetetive('feliz')}"><img class="dt-nv-acorda-rosto" alt="" src="${retratoDetetive('rindo')}"><i class="dt-nv-mascara"></i></div>
        <div class="dt-nv-zzz"><b>z</b><b>z</b><b>Z</b></div>
        <div class="dt-nv-galo">${GALO}<span>Cocoricó!</span></div>`,
      legenda: `🌙 Já é madrugada de ${esc(dia)}: soninho no hotel… 🐓 Cocoricó! Bom dia, detetive!`,
    };
  }

  function cenaBilhete() {
    const c = C(est.onde);
    return {
      status: 'Um bilhete do trapalhão!', vozes: CENAS.bilhete(), classe: 'dt-nv-bilhete', dur: 4000, sons: [[200, 'carta'], [1300, 'pista'], [2200, 'risada']],
      html: `${cena(c)}<div class="dt-nv-desfoque"></div>
        <div class="dt-nv-espia">${vulto()}<span class="dt-nv-haha">Rá, rá, rá!</span></div>
        <div class="dt-nv-papel"><p>Você nunca vai me pegar!</p><small>— Assinado: <b>?</b></small><i class="dt-nv-pegadinha">${pegadaArte()}</i></div>
        ${menina('brava', 'dt-nv-menina-canto')}`,
      legenda: '📝 Um bilhete do trapalhão! Ele quer provocar… mas é sinal de que você está na pista certa!',
    };
  }

  function cenaMandado(id) {
    const s = dt.suspeito(id);
    return {
      status: `Mandado emitido: ${s.nome}!`, vozes: CENAS.mandado(s), classe: 'dt-nv-mandado', dur: 3900, sons: [[250, 'martelo'], [1600, 'carimbo'], [1900, 'premio']],
      html: `<div class="dt-nv-tribunal"></div>
        <div class="dt-nv-juiza">${JUIZA}<div class="dt-nv-bancada"><span>JUÍZA TARTARUGA</span></div><i class="dt-nv-martelo">${MARTELO}</i></div>
        <div class="dt-nv-ordem"><small>MANDADO DE PRISÃO</small><div class="dt-nv-ordem-foto">${bicho(s)}</div><strong>${esc(s.nome)}</strong><i></i><i class="curta"></i><span class="dt-nv-aprovado">APROVADO ✓</span></div>
        ${menina('rindo', 'dt-nv-menina-canto')}`,
      legenda: `📜 A Juíza Tartaruga assinou o <b>mandado de prisão</b> para ${oA(s)} <b>${esc(s.nome)}</b>! Agora é achar o esconderijo.`,
    };
  }

  function cenaCerimonia(casos) {
    const m = dt.medalha(caso.nivel);
    const p = dt.posto(casos);
    return {
      status: 'Cerimônia na Agência Lupa Mirim!', vozes: CENAS.cerimonia(m), classe: 'dt-nv-cerimonia', dur: 4300, sons: [[0, 'fanfarra'], [2000, 'premio']],
      html: `<div class="dt-nv-palcoagencia"><i class="dt-nv-luz"></i><i class="dt-nv-luz l2"></i></div>
        <div class="dt-nv-faixa-agencia">Agência Lupa Mirim</div><i class="dt-nv-cortina"></i><i class="dt-nv-cortina c2"></i>
        <svg class="dt-nv-coruja-palco" viewBox="0 0 100 108" aria-hidden="true">${coruja()}</svg>
        <div class="dt-nv-heroina">${menina('rindo', '')}<i class="dt-nv-medalha">${medalhaArte(m)}</i></div>
        <div class="dt-nv-fala dt-nv-fala-coruja">Parabéns, ${esc(p.nome.toLowerCase())}!</div>
        <div class="dt-confete">${Array.from({ length: 18 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${1.2 + (k % 6) * 0.15}s;--c:${['#ff5c8a', '#ffd21f', '#3e8bff', '#2fbf71', '#a35cff'][k % 5]}"></i>`).join('')}</div>`,
      legenda: `🏅 Dona Coruja entrega a <b>${esc(m.nome)}</b>! Casos resolvidos: <b>${casos}</b>.`,
    };
  }

  function cenaPromocao(p, casos) {
    const prox = dt.proximoPosto(casos);
    return {
      status: `Promovida a ${p.nome}!`, vozes: CENAS.promocao(p), classe: 'dt-nv-promocao', dur: 4200, sons: [[0, 'presente'], [600, 'fanfarra']],
      html: `<div class="dt-nv-raios"></div>
        <div class="dt-nv-distintivo">${distintivo(p)}</div>
        ${menina('uau', 'dt-nv-menina-promo')}
        <div class="dt-nv-grande dt-nv-promovida">Promovida!</div>
        <div class="dt-nv-fita"><span>${esc(p.nome)}</span></div>
        ${Array.from({ length: 8 }, (_, k) => `<i class="dt-nv-brilho" style="--k:${k}">✦</i>`).join('')}`,
      legenda: `⭐ Promoção! Agora você é <b>${esc(p.nome)}</b>.${prox ? ` Próximo posto: ${esc(prox.nome)} (${prox.casos} casos).` : ' O posto mais alto da agência!'}`,
    };
  }

  // A cena de cada extra que a lógica mandou mostrar.
  const cenaExtra = (e) => (e.tipo === 'noite' ? cenaNoite(e) : e.tipo === 'chamada' ? cenaChamada(e) : e.tipo === 'bilhete' ? cenaBilhete() : cenaErrada());

  // Quando o caderno chega a um suspeito só (pela primeira vez para ele), a cena do mandado.
  function mandadoPendente(depois) {
    if (!caso || est.fim) return false;
    const m = dt.mandadoNovo(est);
    if (!m) return false;
    ultimoMandado = m;
    salvar();
    novela([cenaMandado(m)]).then((ok) => { if (ok && caso) depois(); });
    return true;
  }

  // ----- Começo do caso -----
  // As falas do caso: as gerais e as das cidades da rota (cada uma é um arquivo pequeno).
  function trazerFalas(mais = [], soltar = false) {
    if (!voz.vozLigada()) return; const l = [...new Set([...caso.rota, ...mais])].map((id) => pacoteDaCidade(caso.modo, id)); if (soltar) voz.soltarFalas('detetive/', l); voz.carregarFalas('detetive'); l.forEach(voz.carregarFalas);
  }
  async function novoCaso(modo) {
    caso = dt.gerarCaso(modo, nivelAtual()); trazerFalas([], true);
    est = dt.novoEstado(caso);
    fala = null;
    salvar();
    const c = C(caso.rota[0]);
    ctl.status(`Plantão urgente em ${c.nome}!`, 'voce');
    if (!await novela([cenaPlantao(), cenaChefe()])) return;
    const prazo = dt.horario(caso.prazo);
    const card = el('div', 'dt-alerta', `
      <div class="dt-alerta-topo">📋 Sua missão, da Agência Lupa Mirim</div>
      <div class="dt-cartao-cidade">${cena(c)}<div class="dt-nome-cidade">${esc(c.nome)} <small>${esc(caso.modo === 'brasil' ? c.uf : `${c.bandeira} ${c.pais}`)}</small></div></div>
      <p>Sumiu <b>${esc(caso.tesouro)}</b>, em ${esc(c.nome)}!</p>
      <p>As testemunhas viram um trapalhão do <b>Bando da Bagunça</b> fugindo. Siga as pistas, descubra quem é no caderno e prenda o trapalhão até <b>${prazo.nomeDia}, ${prazo.hora}h</b>.</p>`);
    const b = el('button', 'botao dt-comecar', '🔎 Começar a investigação');
    b.onclick = () => { ctl.som('clique'); chegar(); };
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
    if (mandadoPendente(telaCidade)) return;
    const c = C(est.onde);
    const i = dt.indiceNaRota(caso, est);
    const final = dt.naCidadeFinal(caso, est);
    const cartao = el('div', 'dt-cartao-cidade', `${cena(c)}<div class="dt-nome-cidade">${esc(c.nome)} <small>${esc(caso.modo === 'brasil' ? c.uf : `${c.bandeira} ${c.pais}`)}</small></div>`);
    if (carimbar) {
      // Depois da cena da chegada o carimbo já está batido: só aparece, sem som.
      cartao.insertAdjacentHTML('beforeend', carimbo(c, dt.horario(est.tempo).texto));
      if (carimbar === 'fixo') cartao.lastElementChild.classList.add('fixo'); else ctl.som('carimbo');
      carimbar = false;
    }
    const lugares = el('div', 'dt-lugares');
    dt.lugaresAqui(caso, est).forEach((id, k) => {
      const L = dt.lugar(id);
      const visto = dt.jaViu(est, k);
      const b = el('button', `dt-lugar${visto ? ' visto' : ''}${fala === k ? ' atual' : ''}`, `<span class="dt-lugar-ic">${L.icone}</span><strong>${L.nome}</strong><small>${visto ? '💬 conversar' : `🕑 ${dt.HORAS.investigar} h`}</small>`);
      b.setAttribute('aria-label', `${L.nome}${visto ? ', já investigado: conversar de novo' : `, investigar gasta ${dt.HORAS.investigar} horas`}`);
      b.onclick = () => investigar(k);
      lugares.append(b);
    });
    // O que as testemunhas desta cidade já contaram (ou o convite para investigar).
    const balao = el('div', 'dt-conversa');
    const reveladas = dt.revelacoesAqui(caso, est);
    if (reveladas.length) {
      const nota = el('div', 'dt-balao dt-balao-notas', '<small>📝 O que descobri aqui:</small>');
      const lista = el('ul', 'dt-notas');
      for (const r of reveladas) {
        const L = dt.lugar(dt.lugaresAqui(caso, est)[r.k]);
        const li = el('li', r.tipo === 'traco' ? 'traco' : '', `<span aria-hidden="true">${L.icone}</span><span>${esc(r.texto)}</span>`);
        if (r.tipo === 'traco' && dt.NIVEIS[caso.nivel].tracoDireto) li.querySelector('span:last-child').append(botaoAnotar(r, () => telaCidade()));
        lista.append(li);
      }
      nota.append(lista);
      balao.append(el('span', 'dt-rosto dt-rosto-eu', `<img alt="" src="${retratoDetetive('alegre')}">`), nota);
    } else {
      const visitou = [0, 1, 2].some((k) => dt.jaViu(est, k));
      const texto = final ? 'Chegamos! Sinto cheiro de trapalhada… Onde ele se escondeu?'
        : visitou ? (i < 0 ? 'Hum… ninguém viu nada por aqui. Será que errei o caminho?' : 'Vamos perguntar mais! Toque num lugar para conversar.')
        : i === 0 && est.passo === 0 && !Object.keys(est.vistos).length ? 'Vamos perguntar por aí para onde o trapalhão fugiu.' : 'Vamos investigar! Toque num lugar para conversar com as testemunhas.';
      balao.innerHTML = `<span class="dt-rosto dt-rosto-eu"><img alt="" src="${retratoDetetive(final ? 'brava' : est.passo > 0 ? 'alegre' : 'feliz')}"></span><div class="dt-balao dt-balao-eu"><p>${texto}</p></div>`;
    }
    const acoes = el('div', 'dt-acoes');
    const voar = el('button', 'dt-acao dt-acao-voar', `✈️<span>Viajar<small>🕑 ${dt.HORAS.viajar} h</small></span>`);
    voar.onclick = () => { ctl.som('clique'); telaMapa(); };
    acoes.append(voar, botaoCaderno());
    trocar(hud(), cartao, lugares, balao, acoes);
    if (fala === null) ctl.status(final ? `Você chegou a ${c.nome}. O trapalhão está por perto!` : `Investigue os lugares de ${c.nome}`, 'voce');
  }

  // Chegada numa cidade: avião pousando, carimbo e, às vezes, o trapalhão passando correndo.
  async function chegar() {
    const partes = [];
    const extras = est.extras ?? [];
    if (!est.fim) partes.push(cenaChegada(C(est.onde)));
    for (const e of extras) if (e.tipo === 'noite') partes.push(cenaExtra(e));
    if (est.evento) partes.push(cenaEvento(est.evento));
    for (const e of extras) if (e.tipo !== 'noite') partes.push(cenaExtra(e));
    if (!est.fim && dt.naCidadeFinal(caso, est)) partes.push(cenaSuspense());
    delete est.evento;
    delete est.extras;
    salvar();
    if (partes.length && !await novela(partes)) return;
    if (est.fim) return acabar();
    carimbar = 'fixo';
    telaCidade();
  }

  let acabando = false;
  async function acabar() {
    if (acabando) return;
    acabando = true;
    const partes = est.fim === 'tempo' ? [] : [cenaPerseguicao(), cenaDesfecho()];
    partes.push(cenaJornal());
    if (est.fim === 'preso') {
      // A cerimônia com a medalha e, se for a hora, a promoção (casos contados pelo histórico).
      const antes = dt.casosResolvidos(prefs.historico);
      partes.push(cenaCerimonia(antes + 1));
      const p = dt.promocao(antes);
      if (p) partes.push(cenaPromocao(p, antes + 1));
    }
    const ok = await novela(partes);
    acabando = false;
    if (ok) terminar();
  }

  async function investigar(k) {
    if (est.fim || acabando) return;
    const nova = !dt.jaViu(est, k);
    const f = dt.investigar(caso, est, k);
    const evento = f?.evento;
    const extras = f?.extras ?? [];
    if (f) { delete f.evento; delete f.extras; }
    fala = k;
    // Ordem: a noite (o tempo passou), o trapalhão ou o capanga, o bilhete ou a cidade errada e,
    // por último, a chamada da chefe.
    const ordem = { noite: 0, errada: 2, bilhete: 2, chamada: 3 };
    const partes = [...extras.map((e) => [ordem[e.tipo] ?? 2, cenaExtra(e)]), ...(evento ? [[1, cenaEvento(evento)]] : [])]
      .sort((a, b) => a[0] - b[0]).map(([, cenaX]) => cenaX);
    if (partes.length) {
      salvar();
      if (!await novela(partes)) return;
    }
    if (est.fim) return acabar();
    ctl.som('clique');
    salvar();
    telaLugar(k, nova);
  }

  // ----- Conversa com a testemunha, com o lugar desenhado atrás -----
  // Balões alternados que andam sozinhos: a detetive faz as perguntas e a testemunha responde
  // em etapas, com “digitando…” antes de cada balão; a criança só acompanha. Tocar na conversa
  // acelera e “Pular conversa” mostra tudo de uma vez.
  function botaoAnotar(r, depois) {
    const v = dt.valor(r.cat, r.valor);
    const marcado = est.marcas[r.cat] === r.valor;
    const ba = el('button', `dt-anotar${marcado ? ' feito' : ''}`, marcado ? `✓ Anotado: ${v.icone} ${v.nome}` : `📒 Anotar: ${v.icone} ${v.nome}`);
    ba.onclick = (e) => {
      e.stopPropagation();
      if (est.marcas[r.cat] !== r.valor) { dt.anotar(est, r.cat, r.valor); ctl.som('pista'); } else ctl.som('clique');
      salvar();
      depois(ba);
    };
    return ba;
  }

  function telaLugar(k, nova) {
    const c = C(est.onde);
    const id = dt.lugaresAqui(caso, est)[k];
    const L = dt.lugar(id);
    const ativa = ctl.ativa();
    const palco = el('div', 'dt-local-palco', `${cenarioLugar(id)}
      <div class="dt-local-placa"><span aria-hidden="true">${L.icone}</span> ${esc(L.nome)} <small>· ${esc(c.nome)}</small></div>
      <img class="dt-local-eu" alt="" src="${poseDetetive('feliz')}">
      <div class="dt-local-testemunha"><span class="dt-local-rosto" aria-hidden="true">${L.rosto}</span><small>${esc(L.quem)}</small></div>`);
    const eu = palco.querySelector('.dt-local-eu');
    const testemunha = palco.querySelector('.dt-local-testemunha');
    const chat = el('div', 'dt-chat');
    chat.setAttribute('aria-live', 'polite');
    chat.setAttribute('aria-label', `Conversa com ${L.quem}`);
    const perguntas = el('div', 'dt-perguntas');
    const sair = el('button', 'botao secundario dt-sair', '‹ Voltar para a cidade');
    sair.onclick = () => { ctl.som('clique'); telaCidade(); };
    const rodape = el('div', 'dt-linha-botoes'); rodape.append(sair);
    rodape.hidden = true; // o botão de voltar só aparece quando a conversa acaba
    const caixa = el('div', 'dt-local');
    caixa.append(palco, chat, perguntas, rodape);
    trocar(hud(), caixa);

    // Espera que um toque na conversa (ou no palco) encurta.
    let pressa = null;
    let pulando = false;
    caixa.addEventListener('click', (e) => { if (!e.target.closest('button') && pressa) pressa(); });
    const esperar = (ms) => new Promise((fim) => {
      const t = setTimeout(() => { pressa = null; fim(); }, pulando ? 0 : reduzido() ? Math.min(ms, 250) : ms);
      pressa = () => { clearTimeout(t); pressa = null; fim(); };
    });
    // Fala um balão em voz alta e espera acabar (um toque passa adiante). Devolve false se não houve voz.
    const dizer = async (papel, texto, semVoz) => {
      if (pulando) return; let tocou = false;
      const falou = await Promise.race([voz.contar([[papel, texto]]), new Promise((ok) => { pressa = () => { pressa = null; tocou = true; voz.calar(); ok(true); }; })]); pressa = null;
      if (!tocou && vivo()) await esperar(falou ? 260 : semVoz);
    };
    trazerFalas([est.onde]);
    const vozDela = VOZ_DO_LUGAR[id] ?? 'homem';
    const rosto = (sorriso) => { eu.src = poseDetetive(sorriso); };
    const rolar = () => { chat.scrollTop = chat.scrollHeight; };
    const vivo = () => ativa() && caixa.isConnected;

    function balaoDe(lado, texto, { pista = null, instante = false } = {}) {
      const b = el('div', `dt-msg dt-msg-${lado}${pista ? ` dt-msg-pista dt-msg-${pista.tipo}` : ''}${instante ? ' instante' : ''}`);
      const av = lado === 'eu' ? `<img class="dt-msg-av" alt="" src="${retratoDetetive('feliz')}">` : `<span class="dt-msg-av" aria-hidden="true">${L.rosto}</span>`;
      b.innerHTML = `${av}<p>${pista ? `<b class="dt-msg-selo">${pista.tipo === 'traco' ? '📒 Como era' : '🧭 Pista'}</b>` : ''}${esc(texto)}</p>`;
      if (pista?.tipo === 'traco' && dt.NIVEIS[caso.nivel].tracoDireto) {
        // a característica vai sozinha para o caderno (só na primeira vez em que aparece)
        if (!instante && est.marcas[pista.cat] !== pista.valor) { dt.anotar(est, pista.cat, pista.valor); salvar(); }
        b.querySelector('p').append(botaoAnotar(pista, (bt) => bt.replaceWith(botaoAnotar(pista, () => {}))));
      }
      chat.append(b);
      rolar();
      return b;
    }
    async function digitar(texto, opcoes = {}) {
      const d = el('div', 'dt-msg dt-msg-ela dt-digitando', `<span class="dt-msg-av" aria-hidden="true">${L.rosto}</span><p><i></i><i></i><i></i></p>`);
      d.setAttribute('aria-label', `${L.quem} está digitando`);
      chat.append(d); rolar();
      testemunha.classList.add('falando');
      ctl.som('digitando');
      await esperar(voz.vozLigada() && prefs.som ? 500 : Math.min(1300, 520 + texto.length * 12));
      d.remove();
      if (!vivo()) return false;
      balaoDe('ela', texto, opcoes);
      if (!pulando) ctl.som(opcoes.pista ? 'pista' : opcoes.nada ? 'nada' : 'balao');
      // a voz lê o balão; sem voz, um tempo para ler antes do próximo
      await dizer(vozDela, semEle(texto), opcoes.pista ? 1600 : Math.min(2000, 700 + texto.length * 16));
      testemunha.classList.remove('falando');
      return vivo();
    }

    // Fim da conversa. Depois de uma conversa ao vivo, volta sozinha para a cidade em alguns
    // segundos (com contagem no botão); ao reabrir uma conversa já terminada, fica para reler.
    function acabou(voltarSozinha = false) {
      pulando = false;
      sair.classList.remove('secundario');
      sair.classList.add('dt-sair-pronto');
      rodape.hidden = false;
      if (!voltarSozinha) {
        perguntas.replaceChildren(el('p', 'dt-sub', 'A conversa acabou! Volte para a cidade para continuar a investigação.'));
        sair.scrollIntoView({ block: 'nearest', behavior: reduzido() ? 'auto' : 'smooth' });
        return;
      }
      perguntas.replaceChildren(el('p', 'dt-sub', 'A conversa acabou! Voltando para a cidade…'));
      sair.scrollIntoView({ block: 'nearest', behavior: reduzido() ? 'auto' : 'smooth' });
      let falta = 4;
      const mostrar = () => { sair.textContent = `‹ Voltar para a cidade (${falta})`; };
      mostrar();
      const relogio = setInterval(() => {
        if (!vivo()) { clearInterval(relogio); return; }
        falta -= 1;
        if (falta > 0) { mostrar(); return; }
        clearInterval(relogio);
        telaCidade();
      }, 1000);
      sair.addEventListener('click', () => clearInterval(relogio), { once: true });
    }
    // As perguntas que faltam, uma depois da outra, sem precisar tocar em nada.
    function mostrarPular() {
      const pular = el('button', 'botao secundario dt-pular-conversa', '⏩ Pular conversa');
      pular.onclick = () => { ctl.som('clique'); pulando = true; pular.disabled = true; if (pressa) pressa(); };
      perguntas.replaceChildren(el('p', 'dt-sub dt-toque', 'Toque na conversa para ir mais rápido'), pular);
    }
    async function conversarSozinho() {
      if (!pulando) mostrarPular();
      for (const p of dt.PERGUNTAS) {
        if (dt.perguntasFeitas(est, k).includes(p.id)) continue;
        if (!await perguntar(p.id)) return;
      }
      if (vivo()) acabou(true);
    }

    async function perguntar(pid) {
      const p = dt.PERGUNTAS.find((x) => x.id === pid);
      balaoDe('eu', p.texto);
      if (!pulando) ctl.som('balao');
      rosto(pid === 'tchau' ? 'alegre' : 'feliz');
      await dizer('crianca', p.texto, 800);
      if (!vivo()) return false;
      const r = dt.perguntar(caso, est, k, pid);
      salvar();
      testemunha.classList.toggle('triste', r.humor === 'nada');
      for (let n = 0; n < r.falas.length; n++) {
        const ultima = n === r.falas.length - 1;
        const pista = ultima && r.revela ? r.revela : null;
        if (!await digitar(r.falas[n], { pista, nada: r.humor === 'nada' && ultima })) return false;
      }
      rosto(r.revela ? 'uau' : r.humor === 'nada' ? 'brava' : r.humor === 'perto' ? 'uau' : 'alegre');
      if (r.revela) ctl.status(r.revela.tipo === 'traco' ? 'Pista sobre o trapalhão! 📒' : `Pista ${L.em} ${L.nome.toLowerCase()}!`, 'voce');
      else if (r.humor === 'nada') ctl.status('Ninguém viu nada por aqui…', 'robo');
      else if (r.humor === 'perto') ctl.status('Ele está por perto!', 'voce');
      return vivo();
    }

    // A conversa: de novo do começo (sem animação) ou começando agora.
    const ab = dt.abertura(caso, est, k);
    const feitas = dt.perguntasFeitas(est, k);
    ctl.status(`Conversando com ${L.quem}`, 'voce');
    if (!nova) {
      balaoDe('eu', ab.eu, { instante: true });
      balaoDe('ela', ab.testemunha, { instante: true });
      for (const pid of feitas) {
        const p = dt.PERGUNTAS.find((x) => x.id === pid);
        balaoDe('eu', p.texto, { instante: true });
        const r = dt.resposta(caso, est, k, pid);
        r.falas.forEach((t, n) => balaoDe('ela', t, { instante: true, pista: n === r.falas.length - 1 ? r.revela : null }));
      }
      if (dt.PERGUNTAS.every((p) => feitas.includes(p.id))) acabou(); else conversarSozinho();
      return;
    }
    (async () => {
      mostrarPular();
      balaoDe('eu', ab.eu);
      ctl.som('balao');
      await dizer('crianca', ab.eu, 900);
      if (!vivo() || !await digitar(ab.testemunha)) return;
      conversarSozinho();
    })();
  }

  // ----- Mapa e viagem -----
  function telaMapa() {
    const { destinos, anterior } = dt.opcoesDeViagem(caso, est); trazerFalas([est.onde, ...destinos, ...(anterior ? [anterior] : [])]);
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
    // Às vezes, antes do voo no mapa, a cena da decolagem (a lógica decide quando).
    if (dt.decolagem(caso, est)) {
      salvar();
      if (!await novela([cenaDecolagem(de, para)])) { voando = false; return; }
      telaMapa();
      mapa = raiz.querySelector('.dt-mapa');
      raiz.querySelectorAll('.dt-destino, .botao').forEach((b) => { b.disabled = true; });
    } else ctl.som('decolagem');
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
    chegar();
  }

  // ----- Caderno de suspeitos -----
  function cartaoSuspeito(s, aberto = true) {
    return el('div', `dt-suspeito${aberto ? '' : ' fora'}`, `${bicho(s)}<strong>${esc(s.nome)}</strong><span class="dt-tracos">${dt.CATEGORIAS.map((c) => { const v = dt.valor(c.id, s[c.id]); return `<i title="${esc(v.nome)}">${v.icone}</i>`; }).join('')}</span>`);
  }

  function telaCaderno() {
    const caixa = el('div', 'dt-caderno');
    const descobertos = dt.tracosDescobertos(caso, est);
    if (descobertos.length) {
      const dicas = el('div', 'dt-dicas', `<b>As testemunhas contaram:</b><ul>${descobertos.map((l) => `<li>“${esc(l.texto)}”</li>`).join('')}</ul>`);
      caixa.append(dicas);
    } else {
      caixa.append(el('div', 'dt-dicas', 'Ainda ninguém contou como o trapalhão é. Pergunte às testemunhas: “Como era o trapalhão?”'));
    }
    for (const cat of dt.CATEGORIAS) {
      const linha = el('div', 'dt-cat', `<span class="dt-cat-nome">${cat.icone} ${cat.nome}</span>`);
      const chips = el('div', 'dt-chips');
      for (const v of dt.VALORES[cat.id]) {
        const b = el('button', 'dt-chip', `${v.icone} ${v.nome}`);
        b.setAttribute('aria-pressed', String(est.marcas[cat.id] === v.id));
        b.onclick = () => { dt.anotar(est, cat.id, v.id); ctl.som('clique'); salvar(); if (!mandadoPendente(telaCaderno)) telaCaderno(); };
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
      ? `<div class="dt-fim-cena">${cena(c)}<div class="dt-jaula">${bicho(s)}<div class="dt-grades"></div></div><img class="dt-fim-menina" alt="" src="${poseDetetive('rindo')}"><div class="dt-confete">${Array.from({ length: 18 }, (_, k) => `<i style="--x:${(k * 37) % 100}%;--d:${(k % 6) * 0.15}s;--c:${['#ff5c8a', '#ffd21f', '#3e8bff', '#2fbf71', '#a35cff'][k % 5]}"></i>`).join('')}</div></div>`
      : `<div class="dt-fim-cena">${cena(c)}<div class="dt-fuga">${bicho(s)}<span class="dt-poeira">💨</span></div><img class="dt-fim-menina" alt="" src="${poseDetetive('feliz')}"></div>`;
    const posto = venceu ? dt.posto(dt.casosResolvidos(prefs.historico) + 1) : null;
    palco.innerHTML = `${cenaFim}<div class="dt-fim-texto"><strong>${venceu ? '🎉 Caso resolvido!' : est.fim === 'tempo' ? '⏰ O prazo acabou' : '💨 Escapou!'}</strong><p>${esc(texto)}</p>${venceu ? `<span class="dt-ganho">+${moedas} ${MOEDA}</span><p class="dt-fim-posto">${posto.icone} ${esc(dt.medalha(caso.nivel).nome[0].toUpperCase() + dt.medalha(caso.nivel).nome.slice(1))} · <b>${esc(posto.nome)}</b></p>` : ''}</div>`;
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
    else ctl.som('risada');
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
      delete est.evento; // salvamentos antigos não têm `novela`, `cenas` nem `semente`: a lógica se vira
      delete est.extras;
      if (!C(est.onde)) throw new Error('cidade');
      trazerFalas([est.onde], true);
      telaCidade();
      ctl.status('Caso retomado: continue a investigação!', 'voce');
      return true;
    } catch { caso = null; est = null; return false; }
  }

  if (!retomar(ctl.salvo())) inicio();
  return { reiniciar: () => inicio() };
}
