// Céu Aberto: os cinco aviões (como se liberam e o que cada um tem) e as panes do voo livre (as
// "panes surpresa": motor parando, vazamento de combustível, flaps travados, trem que não baixa e
// velocímetro travado), com o que a torre fala e as moedas extras de quem pousa inteiro. Sem 3D e
// sem tela, para dar para testar; os números de voo de cada avião ficam em voo.js (TIPOS).
import * as V from './voo.js';

// ---------- Os aviões ----------
// libera: a lição que abre o avião (com pelo menos 1 estrela), ou todas as 12 (a Carteira).
export const AVIOES = [
  { id: 'sabia', nome: 'Sabiá', sub: 'treinador', resumo: 'Monomotor de asa alta, calmo e fácil de pousar.', libera: null },
  { id: 'gaviao', nome: 'Gavião', sub: 'acrobático', resumo: 'Asa baixa, leve e muito ágil: looping, tonneau e fumaça colorida.', libera: { licao: 6 } },
  { id: 'albatroz', nome: 'Albatroz', sub: 'hidroavião', resumo: 'Flutuadores: decola e pousa na água (mar, baía e lagoa).', libera: { licao: 9 } },
  { id: 'condor', nome: 'Condor', sub: 'bimotor', resumo: 'Dois motores, trem retrátil e mais rápido. Precisa de pista longa.', libera: { todas: true } },
  { id: 'falcao', nome: 'Falcão', sub: 'jato', resumo: 'Jato esportivo, o mais rápido de todos: fogo no motor e rastro branco no céu. Reduza a potência bem antes de pousar!', libera: null },
];
export const aviao = (id) => AVIOES.find((a) => a.id === id) ?? AVIOES[0];

// O texto do cadeado: "Complete a lição 6" ou "Complete as 12 lições".
export function textoCadeado(id) {
  const a = aviao(id);
  if (!a.libera) return '';
  return a.libera.todas ? 'Complete as 12 lições' : `Complete a lição ${a.libera.licao}`;
}
export function aviaoLiberado(id, licoes) {
  const a = aviao(id);
  if (!a.libera) return true;
  const l = V.normalizarLicoes(licoes);
  if (a.libera.todas) return Object.keys(l).length >= 12;
  return (l[a.libera.licao] ?? 0) >= 1;
}
// O avião do voo: o guardado, se estiver liberado (senão, o Sabiá).
export const aviaoDoVoo = (opcoes) => (aviaoLiberado(opcoes?.aviao, opcoes?.licoes) ? aviao(opcoes?.aviao).id : 'sabia');
// Os aviões que acabaram de abrir com uma lição nova (para a festa no fim da lição).
export function avioesNovos(antes, depois) {
  return AVIOES.filter((a) => a.libera && !aviaoLiberado(a.id, antes) && aviaoLiberado(a.id, depois)).map((a) => a.id);
}

// ---------- Trem de pouso ----------
// O aviso de trem (Condor): perto do chão, descendo, com pouca potência ou flaps baixados e o trem
// ainda recolhido. É o "pi-pi-pi" que evita o pouso de barriga.
export function avisoDoTrem(av, info, cmd = {}) {
  const S = V.tipoDe(av);
  if (!S.tremRetratil || av.noChao || av.trem >= 0.99) return false;
  return info.alturaSolo < 600 && info.vs < 150 && ((cmd.potencia ?? 1) < 0.4 || info.flaps >= 19);
}

// ---------- Panes surpresa ----------
export const PANES = {
  motor: { nome: 'Motor parando', icone: '🔧' },
  combustivel: { nome: 'Vazamento de combustível', icone: '⛽' },
  flaps: { nome: 'Flaps travados', icone: '🪶' },
  trem: { nome: 'Trem que não baixa', icone: '⚙️' },
  velocimetro: { nome: 'Velocímetro travado', icone: '🧭' },
};
export const BONUS_PANE = 10; // moedas extras por pousar inteiro depois de uma pane
export const MINUTOS_VAZAMENTO = 3; // o combustível que sobra acaba nesse tempo

// As panes que podem acontecer agora com este avião (o trem só no Condor, com o trem recolhido).
export function panesPossiveis(av) {
  const S = V.tipoDe(av);
  const l = ['motor', 'combustivel', 'flaps', 'velocimetro'];
  if (S.tremRetratil && av.trem < 0.5) l.push('trem');
  return l;
}

// Faz a pane acontecer no avião. Devolve o que a torre fala (com a dica).
export function aplicarPane(av, id, rnd = Math.random) {
  const S = V.tipoDe(av);
  const nome = S.nome;
  switch (id) {
    case 'motor':
      if (S.motores.length > 1) {
        av.motorFalho = rnd() < 0.5 ? 0 : 1;
        const lado = av.motorFalho === 0 ? 'esquerdo' : 'direito';
        const leme = av.motorFalho === 0 ? 'direito' : 'esquerdo';
        return { torre: `${nome}, o motor ${lado} parou! Ele vai puxar para o lado ${lado}: pise no LEME ${leme.toUpperCase()}, potência toda no outro e volte para pousar.`, lado };
      }
      av.motorParado = true;
      return { torre: `${nome}, o motor parou! Calma: baixe o nariz, segure a velocidade de planeio (uns ${S.nos.aprox + 2} nós) e aponte para a pista mais perto. Pode pousar em qualquer pista!` };
    case 'combustivel':
      av.vazamento = Math.max(0, av.combustivel - 0.01) / (MINUTOS_VAZAMENTO * 60);
      return { torre: `${nome}, vazamento de combustível! O ponteiro vai cair rápido: você tem uns ${MINUTOS_VAZAMENTO} minutos. Vá direto para a pista mais perto e pouse.` };
    case 'flaps':
      av.flapsTravados = true;
      return { torre: `${nome}, seus flaps travaram em ${Math.round(av.flapsGraus)}°. Com os flaps presos, o pouso fica mais rápido: chegue uns 10 nós mais rápido e use a pista toda.` };
    case 'trem':
      av.tremTravado = true;
      return { torre: `${nome}, o trem de pouso travou e não baixa! Use a manivela de emergência: segure o botão MANIVELA por ${V.TEMPO_MANIVELA} segundos até as três luzes ficarem verdes.` };
    case 'velocimetro':
      av.velocimetroTravado = Math.round(V.leitura(av).velocidadeReal);
      return { torre: `${nome}, seu velocímetro travou em ${av.velocimetroTravado} nós! Voe pela atitude: nariz um pouco acima do horizonte, a potência de sempre e olho no variômetro e na altitude.` };
    default:
      return { torre: '' };
  }
}

// O estado das panes surpresa de um voo: quando acontece (segundos depois de decolar) e qual foi.
export function novasPanes(rnd = Math.random) {
  return { quando: 35 + rnd() * 75, tempo: 0, id: null, aconteceu: false, dicas: 0, tDica: 0, bonus: false };
}

// Acompanha o voo e faz a pane acontecer na hora: já no ar, acima de 600 pés, um tempo depois de
// decolar. Devolve [{ torre }, { pane: id }] e, quando o trem travado desce, a fala da torre.
export function acompanharPanes(ps, av, info, eventos = [], dt = 0.1, rnd = Math.random) {
  const s = [];
  if (!ps) return s;
  for (const ev of eventos) if (ev.tipo === 'manivela' && ps.id === 'trem') s.push({ torre: `${V.tipoDe(av).nome}, três verdes! O trem baixou e travou. Pode pousar.` });
  if (ps.aconteceu) {
    // de vez em quando, a torre lembra o que fazer
    ps.tDica += dt;
    if (!av.noChao && ps.tDica > 40 && ps.dicas < 2) {
      ps.tDica = 0; ps.dicas++;
      const lembrete = {
        motor: V.tipoDe(av).motores.length > 1 ? 'mantenha a direção com o leme e não deixe a velocidade cair.' : 'segure a velocidade de planeio e escolha onde pousar.',
        combustivel: 'pouse logo, antes de o combustível acabar.',
        flaps: 'pouso sem flaps: mais rápido e mais comprido. Mire no começo da pista.',
        trem: av.tremTravado ? 'não esqueça: segure a MANIVELA até o trem descer.' : 'trem embaixo, pode pousar.',
        velocimetro: 'confie na atitude e na potência, e olhe a altitude.',
      }[ps.id];
      if (lembrete) s.push({ torre: `${V.tipoDe(av).nome}, ${lembrete}` });
    }
    return s;
  }
  if (av.noChao || !av.decolou) return s;
  ps.tempo += dt;
  if (ps.tempo < ps.quando || info.alturaSolo < 600) return s;
  const lista = panesPossiveis(av);
  ps.id = lista[Math.floor(rnd() * lista.length) % lista.length];
  ps.aconteceu = true;
  const r = aplicarPane(av, ps.id, rnd);
  s.push({ pane: ps.id, torre: r.torre });
  return s;
}

// Moedas extras de um pouso inteiro depois da pane (uma vez por voo).
export function bonusDaPane(ps, nota) {
  if (!ps?.aconteceu || ps.bonus || !nota?.naPista) return 0;
  ps.bonus = true;
  return BONUS_PANE;
}
