// Robô de teste da Corrida dos Cachinhos (usado nos testes dos cenários e dos obstáculos em movimento,
// e no navegador para gravar a corrida sozinha): olha o que vem pela frente — com a faixa avisada de
// quem se move — e escolhe a ação, como uma criança atenta. Sabe subir as rampas e correr por cima
// dos veículos compridos, e desvia dos que não têm rampa e dos que vêm de frente.
import * as corrida from '../jogos/src/corrida.js';

const { ehObstaculo, comoPassar, ALTURA_VAGAO } = corrida;
const JEITO = { cerca: 'pular', faixa: 'deslizar', carrinho: 'desviar' };

export function robo(s, { sobe = true } = {}) {
  const obst = s.objetos.filter(ehObstaculo);
  const chega = (o) => o.z / (s.vel + (o.vz ?? 0)); // segundos até a frente chegar
  const sai = (o) => (o.z + (o.comp ?? 0.4)) / (s.vel + (o.vz ?? 0));
  const faixas = (o) => (!o.movel ? [Math.round(o.faixa)] : o.tipo === 'galho' ? [o.destino - 1, o.destino, o.destino + 1] : [o.destino]);
  const emCima = s.y >= ALTURA_VAGAO - 0.1;
  const jeito = (o) => {
    if (o.tipo === 'vagao') return (o.rampa && !o.vz) || emCima ? 'subir' : 'desviar';
    return o.movel ? comoPassar(o) : JEITO[o.tipo];
  };
  const perigo = (f, de, ate) => obst.filter((o) => faixas(o).includes(f) && sai(o) > de && chega(o) < ate);
  // veículo do lado, na altura dela: não dá para entrar nessa faixa agora (bateria de lado)
  const corpoAoLado = (f) => !emCima && obst.some((o) => {
    if (o.tipo !== 'vagao' || Math.round(o.faixa) !== f) return false;
    const u = -o.z; const adiante = u + (s.vel + (o.vz ?? 0)) * 0.16;
    const ini = o.rampa ? 1.1 : -0.6;
    return adiante > ini && u < o.comp + 0.6;
  });
  const podeIr = (f) => f >= 0 && f <= 2 && !corpoAoLado(f) && (Math.abs(f - s.faixa) < 2 || !corpoAoLado(1));
  // descendo de um pulo em cima de algo: troca de faixa no ar
  if (s.y > s.chao && s.vy < 0 && perigo(s.faixa, 0, 0.35).some((o) => jeito(o) !== 'subir')) {
    const livre = [s.faixa - 1, s.faixa + 1].find((f) => podeIr(f) && !perigo(f, -0.1, 0.45).length);
    if (livre !== undefined) { corrida.comando(s, livre < s.faixa ? 'esquerda' : 'direita'); return; }
  }
  // o que só passa desviando: procura uma faixa sem nada disso chegando
  const fechada = (f, ate) => perigo(f, -0.08, ate).some((o) => jeito(o) === 'desviar');
  if (fechada(s.faixa, 0.75)) {
    // se ainda dá tempo, espera passar o que está chegando na faixa vizinha
    const limite = Math.min(...perigo(s.faixa, -0.08, 0.75).filter((o) => jeito(o) === 'desviar').map(chega));
    const urgente = limite < 0.2;
    const opcoes = [s.faixa - 1, s.faixa + 1, s.faixa - 2, s.faixa + 2].filter((f) => podeIr(f) && !fechada(f, 0.9) && (urgente || (!perigo(f, -0.05, 0.3).length && (Math.abs(f - s.faixa) < 2 || !perigo(1, -0.05, 0.3).length))));
    const passo = opcoes.find((f) => Math.abs(f - s.faixa) === 1 || !fechada(1, 0.5));
    if (passo !== undefined) { corrida.comando(s, passo < s.faixa ? 'esquerda' : 'direita'); return; }
  }
  // gosta de correr por cima: vai para a faixa vizinha quando vem lá uma rampa e o caminho está limpo
  if (sobe && !emCima && s.y <= s.chao + 0.001 && s.faixa === s.x) {
    const rampa = obst.find((o) => o.tipo === 'vagao' && o.rampa && !o.vz && Math.abs(o.faixa - s.faixa) === 1 && chega(o) > 0.35 && chega(o) < 1.1);
    if (rampa && podeIr(rampa.faixa) && !fechada(rampa.faixa, 1.2) && !perigo(rampa.faixa, -0.05, chega(rampa)).some((o) => jeito(o) !== 'subir')) {
      corrida.comando(s, rampa.faixa < s.faixa ? 'esquerda' : 'direita');
      return;
    }
  }
  // num pulo comprido que vai pousar bem em cima de algo de pular: desce rápido (cambalhota no ar) e pula de novo
  const pularLogo = perigo(s.faixa, 0.1, 0.5).filter((o) => jeito(o) === 'pular').sort((a, b) => chega(a) - chega(b))[0];
  if (pularLogo && s.vy < 0 && s.y > s.chao + 0.3) {
    const t = chega(pularLogo); const g = 30;
    if (s.y + s.vy * t - (g * t * t) / 2 < s.chao + 0.7) { corrida.comando(s, 'deslizar'); return; }
  }
  const prox = perigo(s.faixa, 0, 0.18).sort((a, b) => chega(a) - chega(b))[0];
  if (!prox) return;
  const noChao = s.y <= s.chao + 0.001;
  if (jeito(prox) === 'pular' && noChao && chega(prox) < 0.16) corrida.comando(s, 'pular');
  if (jeito(prox) === 'deslizar' && s.deslizando < 0.15) corrida.comando(s, 'deslizar');
}

export function semente(n) {
  let x = n;
  return () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
}
