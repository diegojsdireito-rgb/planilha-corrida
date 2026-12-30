// Tela do Rota dos Portos: a tela inicial, os contratos, o guindaste carregando, a viagem e a entrega.
import { el, MOEDA } from '../comum.js';
import { prefs, guardar } from '../dados.js';
import * as N from '../navio.js';
import * as M from '../navio-mundo.js';
import * as voz from '../voz.js';
import { criarPesca, HEROI_PESCA } from './navio-pesca.js';
import * as PC from '../pesca.js';
const P_PORTO = PC.PORTO;

export const INFO = {
  id: 'navio', nome: 'Rota dos Portos', descricao: 'Carregue o navio e leve a carga entre as ilhas', solo: true, semNivel: true, rotuloNovo: '🎲 Viagem surpresa',
  regras: [
    'Você é o capitão. Em cada porto, as empresas oferecem três contratos: escolha um. O cartão mostra a carga, quantas caixas são e quanto paga.',
    'O guindaste pega as caixas no cais e põe no navio. Use 1×, 2× ou 4× para acelerar, ou "Pular" para terminar na hora.',
    'Toque em "🕹️ Eu controlo" para guiar o guindaste em até 5 caixas: segure as setas para levar a caixa até o alvo verde e toque em Soltar. Acertar bem no alvo dá 2 moedas a mais; perto, 1.',
    'Com as moedas, compre outros navios: o Marola é pequeno e rápido, e o Baleia leva até 40 caixas. Cumpra as missões e conquistas para ganhar mais moedas.',
    'Para navegar, gire o leme (arraste para os lados) e empurre a máquina para cima. Para baixo da linha tracejada é marcha a ré. Navio é pesado: ele demora para andar, virar e parar.',
    'A seta e o minimapa mostram para que lado fica o porto. A linha amarela é a rota que desvia das ilhas. O botão ⏩ faz a viagem passar 2 ou 4 vezes mais depressa. No computador: setas ou WASD, C troca a câmera e B toca a buzina.',
    'Chegando ao porto, passe entre as boias, diminua a máquina e chegue perto do cais devagar. Quando aparecer "Atracar", toque: o prático encosta o navio para você.',
    'São seis portos: Azul, Serrano, Coqueiral, Dunas, Baía do Farol e Vulcão. Viagem mais longa paga mais. Carga gelada tem prazo. Carga pesada deixa o navio mais lento. Carga frágil estraga mais se bater. Bater só arranha o navio e diminui o pagamento; ninguém se machuca.',
    'Temporada do Caranguejo: escolha qual caranguejo pescar e quantos precisa trazer em 4 dias. No mar gelado, o sonar mostra a profundidade, o tipo de fundo e sinais de bicho. Solte 3 ou 4 covos em lugares diferentes, espere umas 18 horas e puxe: o mapa guarda quantos vieram em cada um. Depois solte o resto no melhor lugar.',
    'Na mesa, só ficam os machos grandes da espécie do contrato. Fêmeas com ovos, pequenos e outras espécies voltam para o mar: separar certo dá bônus. Toque na placa da seta para ela mostrar o porto. Cada caranguejo tem a sua isca preferida.',
    'O Vento Sul, o barco azul, disputa a temporada com você. Ele para em cima dos cardumes: dá para seguir! Pescar mais que ele dá 20 moedas. Batendo metas, você libera os caranguejos raros, e com moedas melhora o barco. A temporada fica guardada se você sair no meio.',
    'Escolha a hora e o tempo. Com chuva e, principalmente, com tempestade as ondas ficam grandes e balançam o navio. Dentro dos portos o mar é calmo.',
    'O rádio do porto, o prático e o imediato falam em voz alta, em português. Para desligar a voz, toque em pausar.',
    'Arraste o dedo no mar para olhar em volta. O botão Câmera troca a vista, até a de dentro da ponte de comando.',
  ],
};
export const ICONE = '<svg viewBox="0 0 12 12"><defs><linearGradient id="nav-ic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb4f0"/><stop offset="1" stop-color="#ffe3b0"/></linearGradient></defs><rect width="12" height="12" rx="2.4" fill="url(#nav-ic)"/><path d="M5.5 7L9 3l3 3.4V7Z" fill="#5f8f6a"/><path d="M0 7h12v2.6a2.4 2.4 0 0 1-2.4 2.4H2.4A2.4 2.4 0 0 1 0 9.600Z" fill="#1a6f97"/><g><rect x="4" y="5" width="1.9" height="1.300" fill="#d9483b"/><rect x="6" y="5" width="1.900" height="1.300" fill="#e8a31f"/><rect x="4" y="3.600" width="1.900" height="1.300" fill="#2f9d6a"/><rect x="2" y="3" width="1.700" height="3.300" fill="#fffdf7"/><rect x="2.300" y="3.400" width="1.100" height=".7" fill="#33506e"/><path d="M1.400 6.300h8.800L9.200 8.700H2.200Z" fill="#23324a"/><path d="M1.900 7.700h7.600l-.4 1H2.200Z" fill="#c23a30"/></g><path d="M0 9.200q1.500-.8 3 0t3 0 3 0 3 0" stroke="#dff4ff" stroke-width=".5" fill="none"/></svg>';
const dados = () => (prefs.navio = N.normalizarDados(prefs.navio));
export function resumo() {
  const d = N.normalizarDados(prefs.navio);
  return { cartao: d.viagens ? `<b>${d.viagens}</b> ${d.viagens === 1 ? 'viagem' : 'viagens'} · ${d.estrelas} ★` : 'Novo! Seja o capitão', placar: `<span class="lado"><span class="avatar voce">🚢</span>Viagens <span class="num">${d.viagens}</span></span><span class="x">·</span><span class="lado">Estrelas <span class="num">${d.estrelas}</span></span>`, painel: { valor: String(d.viagens), rotulo: d.viagens === 1 ? 'viagem' : 'viagens', sub: `${d.caixas} caixas entregues` } };
}
const HEROI = `<svg viewBox="0 0 320 150" aria-hidden="true"><defs><linearGradient id="nav-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7fd6"/><stop offset=".7" stop-color="#bfe0f5"/><stop offset="1" stop-color="#ffe9c0"/></linearGradient><linearGradient id="nav-mar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3aa0b8"/><stop offset="1" stop-color="#0c4568"/></linearGradient></defs><rect width="320" height="92" fill="url(#nav-ceu)"/><g fill="#fff" opacity=".9"><ellipse cx="60" cy="30" rx="26" ry="7"/><circle cx="52" cy="25" r="9"/><circle cx="66" cy="22" r="11"/><ellipse cx="150" cy="20" rx="18" ry="5"/></g><path d="M190 92l32-36 14 12 24-36 28 34 32 26Z" fill="#5f8f6a"/><path d="M260 32l-12 18 8-3 5 6 6-7 7 3Z" fill="#fff"/><path d="M260 32l28 34 32 26h-52Z" fill="#000" opacity=".12"/><rect y="91" width="320" height="59" fill="url(#nav-mar)"/><g stroke="#e8a31f" stroke-width="3" fill="none"><path d="M20 92V38M46 92V38M10 38h92M30 38V22l68 16M30 22L10 38"/><path d="M20 70l26-32M46 70L20 38" stroke-width="1.400"/></g><rect y="88" width="62" height="10" fill="#8b9097"/><path d="M84 40v16M94 40v16" stroke="#333"/><rect x="80" y="56" width="18" height="9" fill="#2f77c9"/><g transform="translate(76 104)"><rect x="24" y="-10" width="18" height="9" fill="#d9483b"/><rect x="43" y="-10" width="18" height="9" fill="#e8a31f"/><rect x="62" y="-10" width="18" height="9" fill="#2f9d6a"/><rect x="24" y="-20" width="18" height="9" fill="#7b56b8"/><rect x="43" y="-20" width="18" height="9" fill="#2f77c9"/><rect x="2" y="-30" width="18" height="30" fill="#fffdf7"/><rect x="0" y="-36" width="23" height="8" fill="#f4f1ea"/><path d="M3-32h17" stroke="#33506e" stroke-width="3"/><rect x="6" y="-46" width="8" height="10" fill="#e8a31f"/><path d="M-4-1h138l-12 20H6Z" fill="#23324a"/><path d="M0 9h126l-6 10H6Z" fill="#a8322b"/></g><path d="M60 122q20-6 40 0t40 0 40 0 40 0M0 138q26-7 52 0t52 0 52 0 52 0 52 0 60 0" stroke="#dff4ff" stroke-width="2" fill="none" opacity=".7"/></svg>`;
const RODA = `<svg viewBox="-50 -50 100 100"><g data-roda>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a})"><path d="M0-10V-40" stroke="#8a5a2f" stroke-width="5"/><path d="M0-40V-47" stroke="${a ? '#b47a42' : '#ffd34d'}" stroke-width="7" stroke-linecap="round"/></g>`).join('')}<circle r="32" fill="none" stroke="#a86f3b" stroke-width="8"/><circle r="32" fill="none" stroke="#e0b57e" stroke-width="1.500"/><circle r="11" fill="#e8a31f" stroke="#8a5a2f" stroke-width="2"/></g></svg>`;
const fmtT = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

export function montar(area, ctl) {
  const raiz = el('div', 'navio'); const inicio = el('div'); const palco = el('div', 'nv-palco'); palco.hidden = true; raiz.append(inicio, palco); area.append(raiz);
  palco.innerHTML = `<canvas class="nv-3d" role="img" aria-label="Navio de carga no mar"></canvas>
    <div class="nv-topo"><button class="botao-icone" data-sair aria-label="Sair">‹</button><div class="nv-pil nv-hud" data-hud></div><div class="nv-pil" data-prazo hidden></div><button class="botao-icone" data-mapa aria-label="Mapa">🗺️</button><button class="botao-icone" data-pausa aria-label="Pausar">Ⅱ</button></div>
    <div class="nv-rota nv-pil" data-rota hidden><svg class="nv-seta" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10L8 8 0 4-8 8Z" fill="#ffd34d"/></svg><span></span></div><canvas class="nv-mini" width="208" height="208" data-mini hidden aria-hidden="true"></canvas>
    <div class="nv-msg" role="status" aria-live="polite"></div>
    <div data-ctl hidden><button class="nv-leme" data-leme aria-label="Leme: arraste para os lados">${RODA}</button><div class="nv-maq" data-maq role="slider" aria-label="Máquina" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"><span style="top:5px">FRENTE</span><hr><span style="bottom:5px">RÉ</span><i></i></div>
      <div class="nv-bts"><button data-rapido aria-pressed="false"><b>⏩</b>1×</button><button data-cam><b>🎥</b>Câmera</button><button data-buz><b>📯</b>Buzina</button><button data-isca hidden></button><button data-espera hidden><b>⏳</b>Esperar</button></div></div>
    <canvas class="nv-sonar" width="300" height="190" data-sonar hidden role="img" aria-label="Sonar: profundidade, tipo de fundo e sinais de caranguejo"></canvas><div class="nv-escuro" data-escuro></div>
    <button class="nv-grande" data-grande hidden></button><div class="nv-obra" data-obra hidden></div><div class="nv-camada" data-camada hidden></div>`;
  const $ = (q) => palco.querySelector(q); const tela = $('.nv-3d'); const camada = $('[data-camada]'); const msgEl = $('.nv-msg'); const grande = $('[data-grande]'); const obra = $('[data-obra]'); const mini = $('[data-mini]');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cena = null; let som = null; let n = null; let fase = 'fora'; let ct = null; let ondas = 1; let tempoAtual = 'sol'; let horaAtual = 'manha'; let t = 0; let viagem = 0; let rodando = false; let pausado = false; let ant = 0; let geracao = 0; let fundoMini = null; let vista = {}; const cmd = { maquina: 0, leme: 0 }; const teclas = new Set();
  let trab = null; let man = null; let rapido = 1; let velObra = 1; const olhar = { giro: 0, alto: 0, dedo: null, solto: 0 }; let msgAte = 0; let msgT = ''; let avisoRaso = 0; let hudAte = 0; let chegando = false; let podeJa = false; let devagarJa = false;

  // ---------- Tela inicial ----------
  function desenharInicio() {
    const d = dados(); const op = (nome, lista, val) => `<div class="nv-op" role="radiogroup" aria-label="${nome}">${[...lista, { id: 'sortear', nome: 'Sortear', icone: '🎲' }].map((o) => `<button role="radio" data-${nome}="${o.id}" aria-checked="${o.id === val}"><i>${o.icone}</i>${o.nome}</button>`).join('')}</div>`;
    inicio.innerHTML = `<div class="nv-heroi">${HEROI}</div><div class="nv-fichas"><span>⚓ <b>${M.porto(d.porto).nome}</b></span><span>🚢 <b>${d.viagens}</b> ${d.viagens === 1 ? 'viagem' : 'viagens'}</span><span>⭐ <b>${d.estrelas}</b></span><span>${MOEDA} <b>${(prefs.carteira?.moedas ?? 0).toLocaleString('pt-BR')}</b></span></div><h3 class="nv-t">Seu navio</h3><div class="nv-frota">${N.NAVIOS.map((q) => { const tem = d.navios.includes(q.id); return `<button data-navio="${q.id}" aria-pressed="${q.id === d.navio}"><i>${q.icone}</i><b>${q.nome}</b><small>${q.tipo} · ${q.lugares} caixas</small><small>${q.texto}</small><span class="${tem ? '' : 'preco'}">${q.id === d.navio ? '✓ Em uso' : tem ? 'Usar' : `${q.preco} ${MOEDA}`}</span></button>`; }).join('')}</div><p class="nv-aviso" role="status" hidden></p><h3 class="nv-t">Hora</h3>${op('hora', M.HORAS, d.hora)}<h3 class="nv-t">Tempo</h3>${op('tempo', M.TEMPOS, d.tempo)}<button class="botao nv-ir" data-ir>⚓ Ir para o porto</button>${oficina(d.pesca, 0)}<button class="nv-pesca" data-ir-pesca>${HEROI_PESCA}<span><b>🦀 Temporada do Caranguejo</b><small>Vá ao mar gelado com sonar e covos e volte com a meta cumprida.${d.pesca.temporadas ? ` Já pescou ${d.pesca.caranguejos} caranguejos em ${d.pesca.temporadas} ${d.pesca.temporadas === 1 ? 'temporada' : 'temporadas'}.` : ''}</small></span></button>${oficina(d.pesca, 1)}<details class="nv-conq"${conqAberto ? ' open' : ''}><summary>🏆 Missões e conquistas <b>${d.feitas.length}/${N.CONQUISTAS.length}</b></summary>${[['missao', 'Missões', 'Cumpra numa viagem só.'], ['conquista', 'Conquistas', 'Vá juntando aos poucos.']].map(([tp, nome, sub]) => `<h4>${nome} <small>${sub}</small></h4>${N.CONQUISTAS.filter((c) => c.tipo === tp).map((c) => { const ok = d.feitas.includes(c.id); const [a, b] = c.de ? c.de(d) : [0, 0]; return `<div class="nv-cq${ok ? ' ok' : ''}"><i>${c.icone}</i><span><b>${c.nome}</b><small>${c.texto}${c.de && !ok ? ` <em>${Math.min(a, b)} de ${b}</em>` : ''}</small></span><span class="pg">${ok ? '✓' : `+${c.moedas} ${MOEDA}`}</span></div>`; }).join('')}`).join('')}</details>`;
    inicio.querySelector('.nv-conq').ontoggle = (e) => { conqAberto = e.currentTarget.open; };
    for (const b of inicio.querySelectorAll('[data-navio]')) b.onclick = () => escolherNavio(b.dataset.navio);
    for (const k of ['hora', 'tempo']) for (const b of inicio.querySelectorAll(`[data-${k}]`)) b.onclick = () => { ctl.som('clique'); dados()[k] = b.dataset[k]; guardar(); desenharInicio(); };
    inicio.querySelector('[data-ir]').onclick = () => { ctl.som('clique'); entrar(); }; inicio.querySelector('[data-ir-pesca]').onclick = () => { ctl.som('clique'); entrar(true); }; const bc = inicio.querySelector('[data-continuar]'); if (bc) bc.onclick = () => { ctl.som('clique'); entrar(true, true); };
    inicio.querySelector('.nv-of').ontoggle = (e) => { ofAberto = e.currentTarget.open; }; for (const b of inicio.querySelectorAll('[data-mel]')) b.onclick = () => melhorar(b.dataset.mel);
  }
  // a parte da pesca na tela inicial: continuar a temporada (antes do cartão) e, depois dele, melhorias e conquistas
  let ofAberto = false; let msgOf = '';
  function oficina(p, parte) {
    if (!parte) { const q = p.salva; return q ? `<button class="botao nv-ir nv-cont" data-continuar>▶ Continuar a pesca<small>${PC.especie(q.especie).nome} · ${PC.relogio(q.hora)} · ${q.tanque} de ${q.alvo}</small></button>` : ''; }
    return `<details class="nv-conq nv-of"${ofAberto ? ' open' : ''}><summary>🔧 Barco de pesca e prêmios <b>${p.mel.length + p.feitas.length}/${PC.MELHORIAS.length + PC.CONQUISTAS.length}</b></summary><h4>Melhorias <small>Valem a partir da próxima temporada.</small></h4>${msgOf ? `<p class="nv-aviso" style="margin:6px 0" role="status">${msgOf}</p>` : ''}${PC.MELHORIAS.map((m) => { const ok = p.mel.includes(m.id); return `<div class="nv-cq${ok ? ' ok' : ''}"><i style="filter:none;opacity:1">${m.icone}</i><span><b>${m.nome}</b><small>${m.texto}</small></span>${ok ? '<span class="pg">✓ No barco</span>' : `<button class="nv-compra" data-mel="${m.id}">${m.preco} ${MOEDA}</button>`}</div>`; }).join('')}${[['missao', 'Missões', 'Cumpra numa temporada só.'], ['conquista', 'Conquistas', 'Vá juntando aos poucos.']].map(([tp, nome, sub]) => `<h4>${nome} <small>${sub}</small></h4>${PC.CONQUISTAS.filter((c) => c.tipo === tp).map((c) => { const ok = p.feitas.includes(c.id); const [a, b] = c.de ? c.de(p) : [0, 0]; return `<div class="nv-cq${ok ? ' ok' : ''}"><i>${c.icone}</i><span><b>${c.nome}</b><small>${c.texto}${c.de && !ok ? ` <em>${Math.min(a, b)} de ${b}</em>` : ''}</small></span><span class="pg">${ok ? '✓' : `+${c.moedas} ${MOEDA}`}</span></div>`; }).join('')}`).join('')}</details>`;
  }
  function melhorar(id) {
    const p = dados().pesca; const m = PC.MELHORIAS.find((q) => q.id === id); const tenho = prefs.carteira?.moedas ?? 0; if (p.mel.includes(id)) return;
    if (tenho < m.preco) { ctl.som('erro'); msgOf = `Faltam ${m.preco - tenho} moedas para: ${m.nome}.`; certeza = null; }
    else if (certeza !== `mel-${id}`) { certeza = `mel-${id}`; ctl.som('clique'); msgOf = `Comprar ${m.nome} por ${m.preco} moedas? Toque de novo para confirmar.`; }
    else { certeza = null; p.mel.push(id); prefs.carteira = { ...prefs.carteira, moedas: tenho - m.preco }; const g = premiar(PC.conferir(p)); ctl.som('vitoria'); msgOf = `${m.nome}: instalado no Estrela do Norte!${g.length ? ` 🏆 ${g.map((c) => c.nome).join(', ')}!` : ''}`; }
    ofAberto = true; guardar(); desenharInicio();
  }
  let conqAberto = false; let certeza = null;
  // Usar um navio que já é seu, ou comprar (com um segundo toque para confirmar).
  function escolherNavio(id) {
    const d = dados(); const q = N.navioDe(id); const tenho = prefs.carteira?.moedas ?? 0; let msg = '';
    if (d.navios.includes(id)) { d.navio = id; certeza = null; ctl.som('clique'); }
    else if (tenho < q.preco) { ctl.som('erro'); msg = `Faltam ${q.preco - tenho} moedas para o ${q.nome}. Entregue cargas para juntar!`; }
    else if (certeza !== id) { certeza = id; ctl.som('clique'); msg = `Comprar o ${q.nome} por ${q.preco} moedas? Toque nele de novo para confirmar.`; }
    else { certeza = null; d.navios.push(id); d.navio = id; prefs.carteira = { ...prefs.carteira, moedas: tenho - q.preco }; const g = premiar(N.conferirConquistas(d)); ctl.som('vitoria'); msg = `O ${q.nome} é seu! Boa navegação, capitão.${g.length ? ` 🏆 ${g.map((c) => c.nome).join(', ')}!` : ''}`; }
    guardar(); desenharInicio(); if (msg) { const p = inicio.querySelector('.nv-aviso'); p.textContent = msg; p.hidden = false; }
  }
  function premiar(novas) { const m = novas.reduce((a, c) => a + c.moedas, 0); if (m) prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + m }; return novas; }
  const sortear = (lista, v) => (v === 'sortear' ? lista[Math.floor(Math.random() * lista.length)].id : v);
  async function entrar(pescar = false, continua = false) {
    if (fase !== 'fora') return; naPesca = pescar; voz.liberarVoz(); const g = ++geracao; fase = 'carregando'; voz.carregarFalas('navio'); palco.hidden = false; inicio.hidden = true; document.documentElement.classList.add('jogo-tela-cheia'); abrir('<h2>⚓ Preparando o porto…</h2><p>Enchendo o mar e acendendo o farol.</p>');
    som ??= (await import('../navio-som.js')).criarSomDoNavio(); som.ligar();
    try { const m3 = await import('../navio3d.js'); vista.cameras = m3.CAMERAS; await new Promise((r) => setTimeout(r, 60)); if (g !== geracao) return; cena ??= m3.criarCena(tela3, { reduzirMovimento: reduzir }); } catch { cena = null; }
    if (g !== geracao) return;
    if (!cena) { abrir('<h2>Não deu para abrir o 3D</h2><p>Este aparelho não conseguiu montar o cenário. Feche outros aplicativos e tente de novo.</p>', [['Voltar', sair]]); return; }
    medir(); montarMini(); N.prepararRotas(); ambiente(); if (continua) voltarAPescar(); else noPorto(); rodando = true; ant = performance.now(); requestAnimationFrame(quadro);
  }
  function ambiente() { const d = dados(); N.usarNavio(naPesca ? N.PESQUEIRO.id : d.navio); horaAtual = naPesca ? 'manha' : sortear(M.HORAS, d.hora); tempoAtual = sortear(M.TEMPOS, d.tempo); ondas = M.TEMPOS.find((q) => q.id === tempoAtual).onda; pintar(); }
  const pintar = () => cena.montar({ hora: horaAtual, tempo: tempoAtual, semente: dados().viagens + 1, frio: naPesca });
  // na pesca o relógio corre: a tela escurece um instante e o céu muda
  let virando = false; function periodo(q) { if (q === horaAtual || virando) return; virando = true; const e = $('[data-escuro]'); e.classList.add('ver'); setTimeout(() => { if (cena && fase !== 'fora') { horaAtual = q; pintar(); } e.classList.remove('ver'); virando = false; }, 380); }
  function abrir(html, bts = []) { camada.innerHTML = ''; const c = el('div', 'nv-caixa', html); if (bts.length) { const l = el('div', 'linha'); bts.forEach(([tx, f], k) => { const b = el('button', k ? '' : 'p', tx); b.onclick = () => { ctl.som('clique'); f(); }; l.append(b); }); c.append(l); } camada.append(c); camada.hidden = false; return c; }
  const fechar = () => { camada.hidden = true; camada.innerHTML = ''; };
  // qualVoz: fala mesmo com uma janela aberta por cima (a mensagem não apareceria)
  // quem fala: o rádio do porto, o prático (os dois pelo rádio) ou o imediato, que está na ponte
  function dizer(tx, seg = 5, quem = null, soVoz = false) {
    if (soVoz) { if (prefs.som) som.radio(); voz.falar(tx, 'radio'); return; } if (tx === msgT && performance.now() < msgAte) return; msgT = tx; msgEl.textContent = ''; if (quem) msgEl.append(el('small', '', `${quem === 'Imediato' ? '🧑‍✈️' : '📻'} ${quem}`)); msgEl.append(tx); msgEl.classList.add('ver'); msgAte = performance.now() + Math.max(seg, quem ? 2.5 + tx.length * 0.07 : 0) * 1000;
    if (quem) { const r = quem !== 'Imediato'; if (r && prefs.som) som.radio(); voz.falar(tx, quem === 'Vento Sul' ? 'mulher' : r ? 'radio' : 'bordo'); }
  }
  const radioDe = (id) => `Rádio ${M.porto(id).nome}`;

  // ---------- A temporada do caranguejo ----------
  let naPesca = false; const aqui = () => (naPesca ? P_PORTO : dados().porto);
  // volta para o meio da temporada guardada, no mesmo lugar e na mesma hora
  function voltarAPescar() {
    n = N.novoNavio(P_PORTO); trab = null; man = null; viagem = 0; cmd.maquina = cmd.leme = 0; olhar.giro = olhar.alto = 0; if (!pesca.continuar(n)) return noPorto();
    const T = pesca.temporada(); tempoAtual = M.TEMPOS.some((q) => q.id === T.clima) ? T.clima : tempoAtual; ondas = M.TEMPOS.find((q) => q.id === tempoAtual).onda; horaAtual = PC.horaDoDia(T.hora); pintar(); ct = { de: P_PORTO, para: P_PORTO, caixas: 0, prazo: 1 }; cena.porCarga(0, 1, '#fff'); fase = 'mar'; fechar(); mostrar(); dizer(PC.FALAS.continua, 4, 'Imediato');
  }
  const pesca = criarPesca({ n: () => n, guardar, clima: () => tempoAtual, rival: (tx) => dizer(tx, 6, 'Vento Sul'), falaRival: (tx) => voz.falar(tx, 'mulher'), $, dizer, dados, cmd, grande, abrir, fechar: () => fechar(), sair: () => sair(), trocarRapido: (v) => trocarRapido(v), periodo, atracar: () => atracar(), som: (q) => ctl.som(q), golpe: (f) => som.golpe(f), espirrar: () => som?.espirrar(), pancada: () => pancada(),
    parar(v) { pausado = v; ant = performance.now(); }, pagar(m) { prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + m }; guardar(); }, denovo() { fechar(); ambiente(); noPorto(); },
    pronto() { ct = { de: P_PORTO, para: P_PORTO, caixas: 0, prazo: 1 }; fase = 'pronto'; mostrar(); grande.textContent = '⚓ Zarpar!'; grande.disabled = false; grande.hidden = false; } });

  // ---------- No porto ----------
  function noPorto() {
    const d = dados(); fase = 'porto'; ct = null; trab = null; n = N.novoNavio(aqui()); cmd.maquina = cmd.leme = 0; olhar.giro = olhar.alto = 0; cena.porCarga(0, 1, '#fff'); cena.porGuindaste(aqui(), N.guindaste(0, 0), 0, 1, '#fff'); cena.soltarCamera(); pesca.limpar(); mostrar(); if (naPesca) pesca.contratos(); else contratos();
  }
  function contratos() {
    const d = dados(); const P = M.porto(d.porto); const c = abrir(`<h2>📋 Contratos em ${P.nome}</h2><p>Qual carga o ${N.NAVIO.nome} vai levar?</p><div data-l></div>`, [['Sair do porto', sair]]); c.querySelector('.linha button').className = ''; som.radio(); voz.falar(N.FALAS.contratos(d.porto), 'radio');
    for (const o of N.ofertas(d.porto, d.viagens)) { const e = N.empresa(o.empresa); const b = el('button', 'nv-ct', `<span class="ic" style="background:${e.cor}33">${e.icone}</span><span><b>${e.nome}</b><small>${o.caixas} caixas de ${e.carga} → <b style="display:inline;font-size:inherit">${M.porto(o.para).nome}</b> · ${o.km.toFixed(1).replace('.', ',')} km</small><small class="d">${e.dica}</small></span><span class="pg">+${o.paga} ${MOEDA}</span>`); b.dataset.contrato = o.empresa; b.onclick = () => { ctl.som('clique'); ct = { ...o, bonus: 0, perfeitos: 0 }; fechar(); trabalhar(false); }; c.querySelector('[data-l]').append(b); }
  }
  function trabalhar(descarga) { fase = descarga ? 'descarregar' : 'carregar'; trab = { descarga, k: descarga ? ct.caixas - 1 : 0, feitas: 0, t: 0, pousou: false }; cena.porCarga(descarga ? ct.caixas : 0, dados().viagens, N.empresa(ct.empresa).cor); cena.soltarCamera(); mostrar(); desenharObra(); dizer(descarga ? N.FALAS.bemVindo(ct.para) : N.FALAS.fechado(ct.caixas, ct.empresa), 4, radioDe(dados().porto)); }
  // os botões ficam sempre os mesmos (só o texto e a barra mudam), para nenhum toque se perder
  obra.innerHTML = `<b></b><div class="nv-barra"><i></i></div><div class="nv-vel">${[1, 2, 4].map((v) => `<button data-v="${v}">${v}×</button>`).join('')}<button data-v="0">Pular ⏭</button></div><button class="nv-mao" data-mao>🕹️ Eu controlo</button><div class="nv-joy" hidden><div class="nv-regua" aria-hidden="true"><u></u><i></i></div><div><button data-lado="-1" aria-label="Levar para a esquerda">◀</button><button data-solta>⬇ Soltar</button><button data-lado="1" aria-label="Levar para a direita">▶</button></div></div>`;
  const joy = obra.querySelector('.nv-joy'); const bMao = obra.querySelector('[data-mao]'); let lado = 0;
  for (const b of joy.querySelectorAll('[data-lado]')) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); lado = Number(b.dataset.lado); try { b.setPointerCapture(e.pointerId); } catch { /* evento de teste */ } }); for (const f of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(f, () => { lado = 0; }); }
  bMao.onclick = () => { if (!trab || trab.mao || trab.naMao >= N.NA_MAO) return; ctl.som('clique'); trab.quer = true; bMao.disabled = true; bMao.textContent = 'Já vai ser sua vez…'; };
  function soltar() { const g = trab?.mao; if (!g) return; const q = N.soltarGancho(g); if (!q) return; ct.bonus += q.moedas; if (q.id === 'perfeito') { ct.perfeitos++; dados().perfeitas++; guardar(); } ctl.som(q.moedas ? 'acerto' : 'clique'); lado = 0; dizer(`${N.FALAS[q.id]}`, 1.8, radioDe(dados().porto)); }
  joy.querySelector('[data-solta]').onclick = soltar;
  // a vez da pessoa: traz a próxima caixa pendurada e mostra o alvo
  function pegarNaMao() { trab.quer = false; trab.mao = N.novoGancho(trab.k, trab.descarga); trab.t = 0; trab.pousou = trab.pegou = false; if (!trab.naMao) dizer(N.FALAS.naMao, 5, radioDe(dados().porto)); trab.naMao = (trab.naMao ?? 0) + 1; cena.soltarCamera(); desenharObra(); }
  function andarNaMao(dt) {
    const g = trab.mao; const cor = N.empresa(ct.empresa).cor; const v = dados().viagens; const tec = teclas.has('ArrowLeft') ? -1 : teclas.has('ArrowRight') ? 1 : 0; const ev = N.moverGancho(g, lado || tec, dt);
    if (ev === 'pegou') { som.golpe(0.25); if (g.descarga) cena.porCarga(g.k, v, cor); }
    if (ev === 'pousou') { trab.feitas++; if (!g.descarga) cena.porCarga(g.k + 1, v, cor); som.golpe(0.45); desenharObra(); }
    const leva = g.pegou && g.fase !== 'fim'; cena.porGuindaste(dados().porto, { f: g.f, y: g.y, a: g.a, leva }, g.k, v, cor); cena.porAlvo(dados().porto, g.fase === 'fim' ? null : g);
    const pct = (f) => ((f - N.GANCHO.min) / (N.GANCHO.max - N.GANCHO.min)) * 100; const u = joy.querySelector('u'); u.style.left = `${pct(g.alvo - 1.7)}%`; u.style.width = `${pct(g.alvo + 1.7) - pct(g.alvo - 1.7)}%`; const i = joy.querySelector('.nv-regua i'); i.style.left = `${pct(g.f)}%`; i.classList.toggle('bom', Math.abs(g.f - g.alvo) < 1.7); joy.querySelector('[data-solta]').disabled = g.fase !== 'leva';
    if (g.fase === 'fim' && g.t > 0.7) { trab.k += g.descarga ? -1 : 1; trab.mao = null; cena.porAlvo(null, null); if (trab.feitas >= ct.caixas) return fimDaObra(); if (trab.naMao >= N.NA_MAO) { trab.t = 0; trab.pousou = trab.pegou = false; lado = 0; cena.soltarCamera(); dizer(N.FALAS.resto, 3, radioDe(dados().porto)); desenharObra(); } else pegarNaMao(); }
  }
  for (const b of obra.querySelectorAll('[data-v]')) b.onclick = () => { if (!trab) return; ctl.som('clique'); const v = Number(b.dataset.v); if (v) { velObra = v; desenharObra(); } else fimDaObra(); };
  function desenharObra() {
    const e = N.empresa(ct.empresa); obra.querySelector('b').textContent = `${e.icone} ${trab.descarga ? 'Descarregando' : 'Carregando'}: ${trab.feitas} de ${ct.caixas}`; obra.querySelector('i').style.width = `${(trab.feitas / ct.caixas) * 100}%`;
    for (const b of obra.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', String(Number(b.dataset.v) === velObra));
    obra.classList.toggle('na-mao', !!trab.mao); joy.hidden = !trab.mao; bMao.hidden = !!trab.mao || (trab.naMao ?? 0) >= N.NA_MAO; bMao.disabled = !!trab.quer; if (!trab.quer) bMao.textContent = '🕹️ Eu controlo'; obra.querySelector('.nv-vel').hidden = !!trab.mao;
    if (trab.mao) obra.querySelector('b').textContent += `  ·  sua caixa ${trab.naMao} de ${N.NA_MAO}  ·  bônus +${ct.bonus}`;
  }
  function andarObra(dt) {
    if (trab.mao) return andarNaMao(dt); if (trab.quer && trab.t < 0.1) return pegarNaMao();
    trab.t += (dt * velObra) / N.SEGUNDOS_POR_CAIXA; const g = N.guindaste(trab.k, trab.t, trab.descarga, ct.caixas); const cor = N.empresa(ct.empresa).cor; const v = dados().viagens;
    if (trab.descarga && g.leva && !trab.pegou) { trab.pegou = true; cena.porCarga(trab.k, v, cor); som.golpe(0.25); }
    if (g.pousou && !trab.pousou) { trab.pousou = true; trab.feitas++; if (!trab.descarga) cena.porCarga(trab.k + 1, v, cor); som.golpe(0.45); desenharObra(); }
    cena.porGuindaste(dados().porto, g, trab.k, v, cor);
    if (trab.t >= 1) { trab.k += trab.descarga ? -1 : 1; trab.t = 0; trab.pousou = trab.pegou = false; if (trab.feitas >= ct.caixas) fimDaObra(); }
  }
  function fimDaObra() {
    const cor = N.empresa(ct.empresa).cor; const desc = trab.descarga; trab = null; lado = 0; cena.porAlvo(null, null); cena.porCarga(desc ? 0 : ct.caixas, dados().viagens, cor); cena.porGuindaste(dados().porto, N.guindaste(0, 0), 0, 1, cor); som.golpe(0.6);
    if (desc) return entregar(); fase = 'pronto'; mostrar(); grande.textContent = '⚓ Zarpar!'; grande.disabled = false; grande.hidden = false; dizer(N.FALAS.pronto(ct.para), 8, radioDe(ct.de));
  }
  function zarpar() { const P = M.porto(ct.de); som.buzina(); fase = 'saindo'; n.peso = naPesca ? 0 : N.pesoDaCarga(ct, ct.caixas); man = { de: { x: n.x, z: n.z, rumo: n.rumo }, para: N.saida(P), t: 0, dura: 7 }; viagem = 0; chegando = podeJa = devagarJa = false; mostrar(); cena.soltarCamera(); dizer(N.FALAS.rebocador, 6, 'Prático'); }
  function atracar() { const P = M.porto(ct.para); som.buzina(); fase = 'chegando'; const v = M.vaga(P, N.NAVIO.boca); man = { de: { x: n.x, z: n.z, rumo: n.rumo }, para: v, t: 0, dura: 6 + Math.hypot(v.x - n.x, v.z - n.z) / 14 }; mostrar(); dizer(N.FALAS.encostar, 5, 'Prático'); }
  function entregar() {
    const d = dados(); const p = N.pagamento(ct, { batidas: n.batidas, tempo: viagem }); p.moedas += ct.bonus; if (!d.portos.includes(ct.para)) d.portos.push(ct.para); if (horaAtual === 'noite') d.noite++; d.viagens++; d.estrelas += p.estrelas; d.caixas += ct.caixas; prefs.carteira = { ...prefs.carteira, moedas: (prefs.carteira?.moedas ?? 0) + p.moedas }; const novas = premiar(N.conferirConquistas(d, { ...ct, estrelas: p.estrelas, batidas: n.batidas, tempo: viagem, hora: horaAtual, clima: tempoAtual, navio: d.navio })); guardar(); fase = 'entregue'; mostrar(); ctl.som('vitoria'); voz.falar(N.FALAS.entregue(p.moedas, p.estrelas === 3), 'radio'); if (novas.length) voz.falar(N.FALAS.missao, 'bordo');
    const e = N.empresa(ct.empresa); abrir(`<h2>📦 Entrega feita!</h2><div class="nv-est">${[1, 2, 3].map((k) => (k <= p.estrelas ? '⭐' : '<span>⭐</span>')).join('')}</div><div class="nv-ganho">+${p.moedas} ${MOEDA}</div><ul class="nv-lista"><li>${e.icone} ${ct.caixas} caixas de ${e.carga} para ${e.nome}</li><li>⏱️ Viagem de ${fmtT(viagem)}${p.atrasou ? ' (passou do prazo)' : ct.prazo ? ' (dentro do prazo)' : ''}</li><li>${n.batidas ? `🩹 ${n.batidas} ${n.batidas === 1 ? 'batida' : 'batidas'}: chegou ${Math.round(p.firme * 100)}% da carga` : '✨ Carga perfeita, sem nenhuma batida'}</li>${ct.bonus ? `<li>🏗️ Guindaste na mão${ct.perfeitos ? `: ${ct.perfeitos} ${ct.perfeitos === 1 ? 'caixa perfeita' : 'caixas perfeitas'}` : ''}, bônus de ${ct.bonus} ${MOEDA}</li>` : ''}</ul>${novas.map((c) => `<div class="nv-cq ok"><i>${c.icone}</i><span><b>${c.tipo === 'missao' ? 'Missão cumprida' : 'Conquista'}: ${c.nome}</b><small>${c.texto}</small></span><span class="pg">+${c.moedas} ${MOEDA}</span></div>`).join('')}`, [['Próximo contrato', () => { fechar(); ambiente(); noPorto(); }], ['Sair', sair]]);
  }

  // ---------- O que aparece em cada momento ----------
  function mostrar() { const mar = fase === 'mar'; palco.classList.toggle('na-pesca', naPesca); for (const q of ['isca', 'espera', 'sonar']) $(`[data-${q}]`).hidden = !(mar && naPesca); $('[data-buz]').hidden = naPesca; $('[data-ctl]').hidden = !mar; $('[data-rota]').hidden = !mar; mini.hidden = !mar; $('[data-mapa]').hidden = !mar; $('[data-prazo]').hidden = !(mar && ct?.prazo); obra.hidden = !(fase === 'carregar' || fase === 'descarregar'); if (fase !== 'pronto') grande.hidden = true; if (!mar) trocarRapido(1); hud(); desenharCmd(); }
  function hud() { if (naPesca) { $('[data-hud]').textContent = pesca.hud(n); return; } const d = dados(); const card = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(N.graus(n) / 45) % 8]; $('[data-hud]').textContent = fase === 'mar' || fase === 'saindo' || fase === 'chegando' ? `🧭 ${card}  ⚡ ${Math.round(N.nos(n))} nós  📦 ${ct.caixas}${n.batidas ? `  🩹 ${n.batidas}` : ''}` : `⚓ ${M.porto(d.porto).nome}`; }
  function desenharCmd() { $('[data-roda]').setAttribute('transform', `rotate(${(cmd.leme * 130).toFixed(1)})`); $('[data-maq] i').style.top = `${cmd.maquina >= 0 ? 71.4 - cmd.maquina * 63 : 71.4 - cmd.maquina * 21}%`; $('[data-maq]').setAttribute('aria-valuenow', String(Math.round(cmd.maquina * 100))); }
  function montarMini() {
    if (fundoMini) return; const { x0, x1, z0, z1 } = M.MAPA; const e = 0.075; const w = Math.round((x1 - x0) * e); const h = Math.round((z1 - z0) * e); fundoMini = document.createElement('canvas'); fundoMini.width = w; fundoMini.height = h; const x = fundoMini.getContext('2d'); const im = x.createImageData(w, h);
    const ilhaDe = (px, pz) => M.ILHAS.find((q) => Math.hypot(px - q.x, pz - q.z) < q.raio * 1.25)?.id;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = M.altura(x0 + i / e, z0 + j / e); const qual = a > 3.6 ? ilhaDe(x0 + i / e, z0 + j / e) : ''; const c = qual === 'dunas' ? (a > 24 ? [226, 192, 122] : [236, 210, 150]) : qual === 'vulcao' && a > 120 ? (Math.hypot(x0 + i / e - M.CRATERA.x, z0 + j / e - M.CRATERA.z) < 105 ? [240, 96, 32] : [92, 82, 78]) : a < -18 ? [31, 109, 140] : a < 0 ? [74, 158, 176] : a < 3.6 ? [236, 217, 165] : a < 120 ? [126, 176, 98] : a < 430 ? [140, 130, 108] : [238, 242, 246]; im.data.set([...c, 255], (j * w + i) * 4); } x.putImageData(im, 0, 0);
    fundoMini.e = e;
  }
  const noMapa = (x, z) => [(x - M.MAPA.x0) * fundoMini.e, (z - M.MAPA.z0) * fundoMini.e];
  function desenharMini() {
    const c = mini.getContext('2d'); if (naPesca) { pesca.mini(c, n); return barquinho(c); } const k = 0.95; const pts = [...N.guiar(n, ct.para).pts, M.porto(ct.para)]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1f6d8c'; c.fillRect(0, 0, 208, 208); c.translate(104, 104); c.scale(k, k); c.rotate(-n.rumo); const [mx, my] = noMapa(n.x, n.z); c.translate(-mx, -my); c.drawImage(fundoMini, 0, 0);
    const [dx, dy] = noMapa(M.porto(ct.para).x, M.porto(ct.para).z); c.lineJoin = 'round'; c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(mx, my); for (const p of pts) c.lineTo(...noMapa(p.x, p.z)); c.stroke(); c.setLineDash([]); c.fillStyle = '#e8453c'; c.beginPath(); c.arc(dx, dy, 7, 0, 7); c.fill();
    barquinho(c);
  }
  function barquinho(c) {
    c.setTransform(1, 0, 0, 1, 104, 104); c.fillStyle = '#fff'; c.strokeStyle = '#16324a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -17); c.quadraticCurveTo(11, -2, 8, 15); c.lineTo(-8, 15); c.quadraticCurveTo(-11, -2, 0, -17); c.fill(); c.stroke(); c.rotate(-n.rumo); c.fillStyle = '#ff5a4a'; c.font = '800 22px sans-serif'; c.textAlign = 'center'; c.translate(0, -84); c.rotate(n.rumo); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeText('N', 0, 8); c.fillText('N', 0, 8);
  }
  function mapa() {
    if (fase !== 'mar' || pausado) return; pausado = true; const c = abrir('<h2>🗺️ Mapa</h2>', [['Continuar', continuar]]); c.classList.add('com-mapa'); if (naPesca) { c.querySelector('h2').after(...pesca.mapa(n)); return; } const m = el('canvas', 'nv-carta'); m.width = fundoMini.width; m.height = fundoMini.height; const x = m.getContext('2d'); x.drawImage(fundoMini, 0, 0); const a = noMapa(n.x, n.z); x.lineJoin = 'round'; x.strokeStyle = '#ffd34d'; x.lineWidth = 4; x.setLineDash([11, 8]); x.beginPath(); x.moveTo(...a); for (const p of [...N.guiar(n, ct.para).pts, M.porto(ct.para)]) x.lineTo(...noMapa(p.x, p.z)); x.stroke(); x.setLineDash([]); x.textAlign = 'center'; x.font = '800 21px sans-serif'; x.lineWidth = 5; x.strokeStyle = '#16405c'; x.fillStyle = '#fff';
    for (const i of M.ILHAS) if (!M.PORTOS.some((p) => p.ilha === i.id)) { x.font = '700 16px sans-serif'; const [px, py] = noMapa(i.x, i.z + i.raio + 210); x.strokeText(i.nome, px, py); x.fillText(i.nome, px, py); } x.font = '800 21px sans-serif'; for (const p of M.PORTOS) { const [px, py] = noMapa(p.x, p.z); const vai = p.id === ct.para; x.fillStyle = vai ? '#e8453c' : '#2f77c9'; x.beginPath(); x.arc(px, py, vai ? 9 : 7, 0, 7); x.lineWidth = 3; x.stroke(); x.fill(); x.lineWidth = 5; x.fillStyle = vai ? '#ffd34d' : '#fff'; const lx = px - p.s * 45; x.strokeText(p.nome, lx, py - 16); x.fillText(p.nome, lx, py - 16); }
    x.translate(...a); x.rotate(n.rumo); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -20); x.lineTo(10, 14); x.lineTo(-10, 14); x.closePath(); x.lineWidth = 4; x.stroke(); x.fill(); c.querySelector('h2').after(m);
  }
  function pausar() { if (pausado || !['carregar', 'descarregar', 'pronto', 'saindo', 'mar', 'chegando'].includes(fase)) return; pausado = true; voz.calar(); cartaoPausa(); }
  function cartaoPausa() { abrir(`<h2>⏸️ Pausado</h2><p>${naPesca ? 'A temporada fica guardada: se sair, dá para continuar depois.' : 'O navio espera por você.'}</p>`, [['Continuar', continuar], ...(voz.temVoz() ? [[`🗣️ Voz: ${voz.vozLigada() ? 'ligada' : 'desligada'}`, () => { voz.trocarVoz(); cartaoPausa(); }]] : []), ['Sair do jogo', sair]]); }
  function continuar() { pausado = false; fechar(); ant = performance.now(); }
  function sair() {
    if (naPesca && fase === 'mar') pesca.salvar(n);
    geracao++; rodando = false; fase = 'fora'; pausado = false; voz.calar(); fechar(); som?.desligar(); cena?.destruir(); cena = null; palco.hidden = true; inicio.hidden = false; document.documentElement.classList.remove('jogo-tela-cheia'); desenharInicio();
    trocarTela();
  }
  // o canvas perde o 3D ao sair; um novo entra no lugar para a próxima vez
  let tela3 = tela; function trocarTela() { const c = tela3.cloneNode(false); tela3.replaceWith(c); tela3 = c; ligarOlhar(c); }

  // ---------- A viagem ----------
  function pancada() { som.golpe(1); if (!reduzir) palco.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-3px)' }, { transform: 'translate(0,0)' }], 320); try { navigator.vibrate?.(80); } catch { /* sem vibração */ } }
  function navegar(dt) {
    const tec = (a, b) => (teclas.has(a) || teclas.has(b)); if (tec('ArrowLeft', 'a')) cmd.leme = Math.max(-1, cmd.leme - dt * 1.6); else if (tec('ArrowRight', 'd')) cmd.leme = Math.min(1, cmd.leme + dt * 1.6); else if (!leme.dedo) cmd.leme *= Math.exp(-dt * 1.5); if (tec('ArrowUp', 'w')) cmd.maquina = Math.min(1, cmd.maquina + dt * 0.7); if (tec('ArrowDown', 's')) cmd.maquina = Math.max(-1, cmd.maquina - dt * 0.7); if (Math.abs(cmd.leme) < 0.004) cmd.leme = 0;
    for (const e of N.passo(n, cmd, dt, ondas, t)) if (e.tipo === 'batida') { pancada(); dizer(N.FALAS.encostou, 5, 'Imediato'); }
    viagem += dt; if (naPesca) return pesca.navegar(dt, n); const r = N.guiar(n, ct.para, dt); avisoRaso -= dt; const s = Math.sin(n.rumo); const c = Math.cos(n.rumo); const f = 55 + Math.abs(n.vel) * 9; if (avisoRaso < 0 && n.vel > 3 && (M.altura(n.x + s * f, n.z - c * f) > -5 || M.dentroDoMuro(n.x + s * f, n.z - c * f) > 0) && n.descanso === 0) { avisoRaso = 9; dizer(N.FALAS.raso, 3.5, 'Imediato'); }
    const p = N.podeAtracar(n, ct.para);
    if (r.dist < 700 && !chegando) { chegando = true; if (rapido > 1) trocarRapido(1); dizer(N.FALAS.chegando(ct.para), 7, radioDe(ct.para)); }
    if (p.ok && !podeJa) { podeJa = true; dizer(N.FALAS.boa, 4, 'Imediato'); } else if (p.perto && !p.ok && !devagarJa) { devagarJa = true; dizer(N.FALAS.devagar, 4, 'Imediato'); }
    grande.hidden = !p.perto; grande.disabled = !p.ok; grande.textContent = p.ok ? '⚓ Atracar' : 'Mais devagar para atracar';
  }
  function trocarRapido(v = { 1: 2, 2: 4, 4: 1 }[rapido]) { rapido = v; const b = $('[data-rapido]'); b.setAttribute('aria-pressed', String(v > 1)); b.innerHTML = `<b>⏩</b>${v}×`; }
  function trocarCamera() { const d = dados(); const L = vista.cameras; const k = (L.findIndex((q) => q.id === d.camera) + 1) % L.length; d.camera = L[k].id; guardar(); olhar.giro = olhar.alto = 0; dizer(`${L[k].icone} ${L[k].nome}`, 1.6); }
  function avancar(dt) {
    if (fase === 'mar') navegar(dt);
    else {
      if (man && (fase === 'saindo' || fase === 'chegando')) { man.t += dt / man.dura; N.manobra(n, man.de, man.para, Math.min(1, man.t)); if (man.t >= 1) { const era = fase; man = null; if (era === 'saindo') { fase = 'mar'; mostrar(); if (naPesca) pesca.noMar(); else dizer(N.FALAS.seuNavio(ct.para, ondas > 1.8), 9, 'Imediato'); } else if (naPesca) { fase = 'entregue'; mostrar(); pesca.entregar(); } else { dados().porto = ct.para; guardar(); trabalhar(true); } } }
      else if (trab) andarObra(dt); N.balancar(n, dt, ondas, t);
    }
    t += dt;
  }
  function quadro(agora) {
    if (!rodando) return; requestAnimationFrame(quadro); const real = Math.min(0.25, (agora - ant) / 1000); ant = agora; const vezes = pausado ? 0 : fase === 'mar' ? rapido : 1;
    let resto = Math.min(real, 0.12) * vezes; while (resto > 1e-6) { const p = Math.min(resto, 1 / 30); avancar(p); resto -= p; if (!rodando) return; }
    if (!olhar.dedo && (olhar.solto += real) > 3.5) { const k = Math.exp(-real * 1.8); olhar.giro *= k; olhar.alto *= k; }
    const cais = ['porto', 'carregar', 'descarregar', 'pronto', 'entregue'].includes(fase); const d = dados();
    const v = cena.quadro(n, pausado ? 0 : real * Math.max(1, vezes), { t, camera: fase === 'saindo' || fase === 'chegando' ? 'perto' : (naPesca && fase === 'mar' && pesca.camera()) || d.camera, pesca: naPesca ? pesca.cena() : undefined, porto: cais ? aqui() : null, mao: trab?.mao ?? null, giroPorto: Math.sin(t * 0.05) * 0.25, giro: olhar.giro, alto: olhar.alto }); if (v.evento === 'trovao') som.trovao();
    if (fase === 'mar' && naPesca) { const r = pesca.alvo(n); $('.nv-seta').style.transform = `rotate(${(r.dir - v.rumoCamera).toFixed(1)}deg)`; if (agora > hudAte) { $('[data-rota] span').textContent = `${r.nome} · ${r.dist > 950 ? `${(r.dist / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(r.dist / 10) * 10} m`}`; const p = pesca.prazo(); const q = $('[data-prazo]'); q.textContent = p.tx; q.style.background = p.pouco ? '#a8322bcc' : ''; pesca.desenharSonar(); desenharMini(); } desenharCmd(); }
    else if (fase === 'mar') { const r = N.guiar(n, ct.para); $('.nv-seta').style.transform = `rotate(${(r.dir - v.rumoCamera).toFixed(1)}deg)`; if (agora > hudAte) { $('[data-rota] span').textContent = `${M.porto(ct.para).nome} · ${r.dist > 950 ? `${(r.dist / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(r.dist / 10) * 10} m`}`; if (ct.prazo) { const f = ct.prazo - viagem; const q = $('[data-prazo]'); q.textContent = f > 0 ? `⏱️ ${fmtT(f)}` : '⏱️ atrasou'; q.style.background = f < 60 ? '#a8322bcc' : ''; } desenharMini(); } desenharCmd(); }
    if (agora > hudAte) { hudAte = agora + 160; hud(); som.atualizar({ maquina: fase === 'mar' ? cmd.maquina : man ? 0.3 : 0.05, vel: n.vel, onda: ondas * (cais ? 0.4 : 1), chuva: tempoAtual === 'tempestade' ? 1 : tempoAtual === 'chuva' ? 0.6 : 0, vento: { sol: 0.3, nuvens: 0.5, chuva: 0.65, tempestade: 1 }[tempoAtual] ?? 0.4, gaivotas: horaAtual === 'noite' || tempoAtual === 'tempestade' ? 0 : cais ? 1 : Math.max(0.15, 1 - Math.min(...M.PORTOS.map((p) => Math.hypot(p.x - n.x, p.z - n.z))) / 2200), guindaste: trab && trab.t < 0.86 ? (trab.t > 0.36 && trab.t < 0.62 ? 0.6 : 1) : 0, fala: voz.falando(), mudo: pausado || !prefs.som }); }
    if (agora > msgAte) msgEl.classList.remove('ver');
  }

  // ---------- Dedos e teclado ----------
  const leme = { dedo: null }; const maq = { dedo: null };
  const arrastar = (alvo, est, mover, soltar) => { alvo.addEventListener('pointerdown', (e) => { e.preventDefault(); est.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { alvo.setPointerCapture(e.pointerId); } catch { /* evento de teste */ } est.ini?.(e); mover(e); }); alvo.addEventListener('pointermove', (e) => { if (est.dedo?.id === e.pointerId) mover(e); }); for (const f of ['pointerup', 'pointercancel']) alvo.addEventListener(f, (e) => { if (est.dedo?.id === e.pointerId) { est.dedo = null; soltar?.(); } }); };
  const bLeme = $('[data-leme]'); leme.ini = () => { leme.de = cmd.leme; }; arrastar(bLeme, leme, (e) => { cmd.leme = Math.max(-1, Math.min(1, leme.de + (e.clientX - leme.dedo.x) / 75)); });
  const bMaq = $('[data-maq]'); arrastar(bMaq, maq, (e) => { const r = bMaq.getBoundingClientRect(); const y = ((e.clientY - r.top) / r.height) * 100; let v = y < 71.4 ? (71.4 - y) / 63 : (71.4 - y) / 21; if (Math.abs(v) < 0.09) v = 0; cmd.maquina = Math.max(-1, Math.min(1, v)); desenharCmd(); });
  function ligarOlhar(c) { arrastar(c, olhar, (e) => { olhar.giro = Math.max(-3.1, Math.min(3.1, olhar.giro - (e.clientX - olhar.dedo.x) * 0.006)); olhar.alto = Math.max(-0.2, Math.min(1, olhar.alto + (e.clientY - olhar.dedo.y) * 0.004)); olhar.dedo.x = e.clientX; olhar.dedo.y = e.clientY; }, () => { olhar.solto = 0; }); }
  ligarOlhar(tela);
  $('[data-sair]').onclick = () => { if (fase === 'porto' || fase === 'entregue' || fase === 'carregando') sair(); else pausar(); }; $('[data-pausa]').onclick = pausar; $('[data-mapa]').onclick = mapa; mini.onclick = mapa; $('[data-cam]').onclick = trocarCamera; $('[data-rapido]').onclick = () => { ctl.som('clique'); trocarRapido(); }; $('[data-buz]').onclick = () => som.buzina(); grande.onclick = () => { if (fase === 'pronto') zarpar(); else if (fase === 'mar' && naPesca) { if (!pausado) pesca.acao(n); } else if (fase === 'mar' && N.podeAtracar(n, ct.para).ok) atracar(); };
  const tecla = (e) => { if (fase === 'fora' || pausado) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (e.type === 'keydown') { if (/^Arrow/.test(k)) e.preventDefault(); teclas.add(k); if (!e.repeat && fase === 'mar') { if (k === 'c') trocarCamera(); if (k === ' ' && naPesca) { e.preventDefault(); pesca.acao(n); } if (k === 'b') som.buzina(); } if (k === ' ' && trab?.mao) { e.preventDefault(); soltar(); } if (k === 'Escape') pausar(); } else teclas.delete(k); };
  const some = () => { if (document.hidden) { teclas.clear(); if (naPesca && fase === 'mar') pesca.salvar(n); pausar(); } }; const medir = () => { if (cena && !palco.hidden) cena.redimensionar(palco.clientWidth, palco.clientHeight, devicePixelRatio); };
  document.addEventListener('keydown', tecla); document.addEventListener('keyup', tecla); document.addEventListener('visibilitychange', some); const obs = new ResizeObserver(medir); obs.observe(palco);
  desenharInicio(); if (voz.vozLigada()) voz.carregarFalas('navio'); // a voz já vem vindo enquanto a pessoa escolhe
  if (location.search.includes('demo')) window.navioDemo = { anima: () => pesca.cena()?.cena?.t ?? 0, estado: () => ({ fase, trab: trab && { ...trab }, n: { ...n }, ct, viagem, info: cena?.info(), rota: ct && n ? (naPesca ? pesca.alvo(n) : N.guiar(n, ct.para)) : null, pesca: pesca.temporada(), cmd: { ...cmd } }), comando: (c) => Object.assign(cmd, c), mover: (o) => Object.assign(n, o), olhar: (o) => Object.assign(olhar, o, { solto: -99 }), adiantar(s) { for (let k = 0; k < s * 30; k++) avancar(1 / 30); } };
  // ao sair do jogo pelo app, solta o 3D, os sons e os ouvintes
  const vigia = setInterval(() => {
    if (raiz.isConnected) return; clearInterval(vigia); voz.calar(); geracao++; rodando = false; document.removeEventListener('keydown', tecla); document.removeEventListener('keyup', tecla); document.removeEventListener('visibilitychange', some); obs.disconnect(); som?.desligar(); cena?.destruir(); cena = null; if (!document.querySelector('.tela-cheia, .nv-palco:not([hidden])')) document.documentElement.classList.remove('jogo-tela-cheia');
  }, 1000);
  return { reiniciar() { Object.assign(dados(), { hora: 'sortear', tempo: 'sortear' }); guardar(); desenharInicio(); entrar(); } };
}
