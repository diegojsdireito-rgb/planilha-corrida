// Mantém os jogos 3D lisos: limita quantos pontos a tela desenha (tablet tem muito mais que celular),
// desce a qualidade em degraus assim que o aparelho sofre e lembra do degrau que deu certo nele.
export const DEGRAUS = [[1, 1], [0.85, 1], [0.85, 0.8], [0.72, 0.8], [0.72, 0.6], [0.6, 0.4], [0.5, 0.4]]; // [nitidez, detalhe]
export const PONTOS = 1.4e6;
export const tetoDePontos = (w, h, dpr, max = PONTOS) => Math.min(2, dpr || 1, Math.max(0.75, Math.sqrt(max / Math.max(1, w * h))));

const ler = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const gravar = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* sem armazenamento */ } };

// aplicar(nitidez, detalhe) é chamado só quando algo muda de verdade.
export function criarFluidez(nome, aplicar) {
  const chave = `mesa-fluidez-${nome}`; let grau = Math.min(DEGRAUS.length - 1, Math.max(0, ler(chave)));
  let teto = 1; let l = []; let pula = 40; let bons = 0; let alvo = 0.0225; let antes = 0; let semGanho = 0; const falhou = {};
  const por = () => aplicar(Math.max(0.6, teto * DEGRAUS[grau][0]), DEGRAUS[grau][1]);
  const mudar = (g) => { grau = g; pula = 12; l = []; bons = 0; gravar(chave, g); por(); };
  return {
    tamanho(w, h, dpr) { teto = tetoDePontos(w, h, dpr); pula = 12; l = []; por(); },
    grau: () => grau,
    medir(dt) {
      if (pula > 0) { pula--; return; } if (dt > 0.25) return; // voltou de outra aba
      l.push(dt); if (l.length < 30) return;
      const o = l.sort((a, b) => a - b).slice(2, -3); const m = o.reduce((a, b) => a + b, 0) / o.length; const firme = o.at(-1) - o[0] < 0.006; l = [];
      if (m > alvo) {
        // no modo de pouca energia o aparelho trava em 30 imagens por segundo: baixar a qualidade não adianta
        semGanho = antes && m > antes * 0.95 ? semGanho + 1 : 0; antes = m;
        if (firme && Math.abs(m - 1 / 30) < 0.0015 && semGanho >= 2) { alvo = 0.037; antes = semGanho = 0; mudar(Math.max(0, grau - 3)); return; }
        if (grau < DEGRAUS.length - 1) { falhou[grau] = (falhou[grau] ?? 0) + 1; mudar(Math.min(DEGRAUS.length - 1, grau + (m > 0.045 ? 2 : 1))); }
      } else { antes = semGanho = 0; if (m < alvo * 0.82 && grau > 0 && ++bons >= 40 && !falhou[grau - 1]) mudar(grau - 1); } // só sobe depois de uns 20 s lisos, e nunca para onde já travou
    },
  };
}
