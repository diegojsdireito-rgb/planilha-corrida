# Run Glória

App web gratuito, instalável no iPhone, que monta uma planilha de corrida e a ajusta pelo que foi realmente treinado. Os dados do Garmin chegam pelo [intervals.icu](https://intervals.icu), que também leva os treinos ao relógio.

Não tem servidor próprio, banco de dados nem login: tudo fica no aparelho de cada pessoa, e quem tiver o link pode usar. A chave de API só é enviada ao intervals.icu e não entra na cópia de segurança. O fundo dos mapas vem do OpenStreetMap, que recebe a região exibida, não o percurso.

## Rodar no computador

```bash
npm run dev
```

Abre em http://localhost:4180.

```bash
npm test
```

## Conectar o Garmin

1. Crie a conta no intervals.icu e conecte o Garmin **diretamente**, em Settings. Corridas que entram só pelo Strava não ficam disponíveis pela API.
2. Na mesma conexão, ligue **Upload planned workouts**.
3. Em Settings, Developer Settings, gere a chave de API e cole no app, em Ajustes.
4. Em Settings, na parte de corrida (Run), preencha Threshold Pace com o ritmo de Limiar mostrado em Ajustes. Usuários do fórum do intervals.icu relatam que, sem isso, o alvo de pace não chega ao Garmin.

## Instalar no iPhone

O app precisa estar publicado em um endereço HTTPS. No Safari, abra o endereço e toque em Compartilhar, Adicionar à Tela de Início.

## Como funciona

| Arquivo | Função |
|---|---|
| `src/motor.js` | Ritmos (VDOT de Daniels e Gilbert), geração da planilha e revisão. Só funções puras. |
| `src/analise.js` | Análise da corrida feita: tempo em cada ritmo, porcentagem na meta e estimativa anaeróbica. |
| `src/avulsas.js` | Caminhadas e outros exercícios, do relógio ou lançados à mão. |
| `src/aniversario.js` | Idade calculada pela data de nascimento e dia do aniversário. |
| `src/cumprimento.js` | Situação de cada treino: cumprido, parcial, não feito ou sem registro, e corrida ligada a treino de outro dia. |
| `src/feedback.js` | Esforço e sensação depois do treino, inclusive os que vêm do relógio. |
| `src/planejado.js` | Previsto e feito: aderência e comparação trecho a trecho. |
| `src/calendario.js` | Calendário do mês e totais de tudo o que foi feito, dentro ou fora da planilha. |
| `src/medalhas.js` | Conquistas: recordes, marcos, datas especiais, constância semanal e provas, além do resumo que guarda as corridas com mais de 12 meses. |
| `src/peso.js` | Histórico de peso e IMC, com as faixas da OMS. |
| `src/desempenho.js` | Pace ajustado à subida, desacoplamento, clima, melhores marcas, condicionamento e fadiga. Cada valor passa por uma faixa plausível, porque a API não documenta todas as unidades. |
| `src/testes.js` | Testes de campo (Cooper e 3 km): marcar, ler o resultado pelas curvas do relógio, avaliar e repor o teste quando a planilha é refeita. |
| `src/percurso.js` | Enquadramento do mapa, voltas, parciais por km e curvas de pace, frequência cardíaca e altitude. O percurso fica só na memória da tela. |
| `src/provas.js` | Calendário de provas: principal, secundárias, volume comparado à referência e avisos de prazo. |
| `src/regras.js` | Origem de cada regra (estudo, treinador ou decisão do app) mostrada em Ajustes. |
| `src/icu.js` | Leitura de corridas e envio de treinos ao intervals.icu. |
| `src/armazenamento.js` | Dados no aparelho e cópia de segurança. |
| `src/envio.js` | Envio automático da semana, a partir de 3 dias antes do primeiro treino dela. Só roda com o app aberto. |
| `src/estatisticas.js` | Números da aba Evolução e planilha CSV das corridas. |
| `src/graficos.js` | Gráficos em SVG, sem bibliotecas. |
| `src/visual.js` | Ícones, anel de progresso, perfil de intensidade do treino e cálculos das telas. |
| `src/gestos.js` | Deslizar para trocar de aba e voltar de um treino; puxar no topo para atualizar. |
| `src/app.js` | Telas. |
| `sw.js` | Permite abrir sem internet. Ao mudar arquivos do app, troque a `VERSAO`. |

Regras principais:

- **Ritmos** saem do seu nível atual, não do tempo que você deseja.
- **Dias livres são um limite, não uma obrigação.** Os treinos por semana dependem do volume (3 abaixo de 20 km, 4 abaixo de 35 km, 5 abaixo de 55 km, no máximo 6) e são espalhados para dar o maior descanso possível. No modo cuidadoso, o limite é 4.
- **Volume** segue, como referência, planos publicados de Hal Higdon por prova e objetivo (`REFERENCIA_POR_META`), porque nenhum estudo define volume obrigatório. Sobe até 10% por semana, ou 5% no modo cuidadoso (lesão recente, 45 anos ou mais, IMC 30 ou mais), com semanas de recuperação e polimento: esses limites são decisão do app, não limiar comprovado.
- **Limite por corrida**: nenhuma corrida planejada passa de 10% acima da maior dos últimos 30 dias, com acréscimo mínimo de 1 km (associação de Frandsen 2025, sem prova de causa). A prova fica de fora.
- **Minhas provas**, na Planilha, guarda as provas inscritas. A principal define o ciclo e as anteriores entram como secundárias: importante reduz os 2 dias antes, de preparação só alivia longão na véspera, e as duas substituem o treino forte da semana. Toda mudança mostra o antes e depois antes de aplicar, e os avisos de prazo comparam com a referência, sem bloquear.
- **Prova concluída**: a corrida do dia com distância até 20% diferente da prova (corte do app) vira o resultado. O app compara com a previsão congelada antes da prova e mostra as duas metades, as zonas e o VDOT. O resultado fica guardado na prova e aparece na Evolução, com o melhor tempo por distância. Ele conta para o nível, mas os ritmos só mudam por confirmação em Atualizar análise ou na Revisão.
- **Treino forte** só entra para quem busca tempo. A origem de cada regra aparece em Ajustes e fica em `src/regras.js`.
- **Detalhes do treino** mostram tempo e pace estimados pelo meio das faixas de ritmo, e zonas Z1 a Z5 de ritmo calculadas pelo app. Depois da corrida, trazem os dados reais e as zonas de frequência cardíaca do intervals.icu.
- **Análise do treino** compara o tempo real em cada zona de ritmo com o previsto e mostra quanto ficou na meta, acima e abaixo (80% ou mais é "dentro da meta", 60% ou mais é "parcialmente": corte do app, não de estudo). A parte anaeróbica é aproximada pelo pace, porque o Training Effect do Garmin não vem pela API.
- **Início com corrida e caminhada**: quem ainda não corre, ou corre até 10 minutos, alterna corrida e caminhada 3 vezes por semana até 25 minutos seguidos, sem meta de pace, e o treino conta pelo tempo. Depois entra a planilha normal. As etapas são decisão do app.
- **Testes**, na Planilha: o teste de 12 minutos (Cooper) ou de 3 km substitui um treino leve e vai ao relógio. O resultado vem das curvas ou é digitado, e os ritmos só mudam depois da confirmação, da próxima segunda em diante.
- **Treino cumprido**: a corrida do dia, ou uma corrida da mesma semana ligada por você, conta como cumprido a partir de 80% da distância e como parcial abaixo disso (corte do app). Na virada do dia, o treino sem corrida fica sem registro. O botão Não fiz este treino guarda o motivo: doença ou dor não contam como falta na Revisão nem quebram a sequência de semanas.
- **Corrida manual**, para treino sem relógio, conta no volume e nos marcos, mas não no nível nem nos recordes.
- **Análises do intervals.icu** (pace ajustado, desacoplamento, clima, melhores marcas, condicionamento e fadiga) só informam: não mudam treino, nível nem revisão. Só aparecem quando o dado vem preenchido.
- **Conquistas**, na Evolução, não mudam treino nem nível. Só corrida conta. A constância é medida por semana, nunca por dias seguidos, e uma semana com dor registrada não quebra a sequência: premiar dias seguidos contrariaria o descanso da planilha.
- **Calendário**, na Planilha, mostra por mês o previsto, as corridas da planilha, as corridas fora dela e as outras atividades, inclusive antes de a planilha começar.
- **Corrida fora da planilha** conta no volume e no nível, porque é carga real de corrida.
- **Outras atividades** (caminhada, bicicleta, musculação etc.) chegam do relógio ou são registradas à mão. Aparecem em Hoje, no calendário e nos totais da Evolução, mas não entram no volume de corrida, no nível nem na revisão.
- **Mudar o dia** move um treino para outro dia livre da mesma semana, com aviso se ficar colado em outro treino. Fora da semana, a carga semanal mudaria.
- **Dias de treino**, em Ajustes, refaz a grade da próxima segunda em diante com os novos dias livres, mostrando o antes e depois. Mantém nível e carga da planilha.
- **Atualizar análise** recalcula nível e volume pelas corridas reais e mostra o antes e depois. Só muda a planilha com confirmação, e nunca os treinos passados ou a semana em andamento.
- **Revisão** compara os últimos 14 dias com o previsto e só altera da próxima segunda em diante. Dor sempre reduz a carga.

Esses limites são prudência, não garantia contra lesões. A planilha não substitui avaliação médica ou de um treinador.

## Mesa de Jogos

App separado, na pasta `jogos/`, com jogos contra o robô: Ludo (você e até 3 robôs), Xadrez, Damas (regras brasileiras), Reversi, Quatro em Linha, Jogo da Velha, Dominó, Mancala, Batalha no Mar, Guerra dos Castelos (duelo de canhões em 3D contra o robô: castelos de blocos com física de verdade que desmoronam a cada tiro, mira de estilingue com linha pontilhada (a câmera vai para o lado enquanto você mira; no fácil, um alvo mostra onde a bola vai bater), terrenos — Planície, Montanhas, Montanha × Vale, Colinas, Desfiladeiro e Montanha no Meio, com um pico entre os castelos —, vento que muda a cada turno, bolas especiais — fogo, tripla, gigante e bomba de tinta — compradas com as moedas do app, guardinhas que se escondem atrás do escudo, cenários de dia, pôr do sol e noite com neve, e oito desafios com estrelas; vence quem derrubar a coroa do outro castelo) e Cartas Coloridas (você e até 3 robôs), e desafios solo: Jogo da Memória (30 fases com estrelas), Quebra-cabeça (9 a 48 peças), Caça-Palavras, Adivinhe a Palavra, Junta Números, Labirinto, Pescaria (40 fases com estrelas em quatro lugares — Lagoa, Rio com correnteza e peixes ariscos, Mar com águas-vivas e tubarão e Mar Gelado à noite, pescando pelos buracos no gelo —, metas variadas, o Peixe-Rei a cada 10 fases, bônus de isca dourada, rede e +15 segundos e moedas para a loja ao vencer), Detetive pelo Mundo (siga as pistas de geografia — comidas, festas, animais, monumentos, bandeiras, moedas e línguas — para perseguir um dos oito trapalhões do Bando da Bagunça por 3, 5 ou 7 cidades, nos modos Brasil, com as 27 capitais e mais 15 cidades famosas, e Mundo, com 46 cidades; em cada lugar (mercado, museu, aeroporto, porto, biblioteca, hotel, praça, sorveteria e estação de trem), desenhado ao fundo, a detetive conversa com a testemunha em balões, escolhendo as perguntas; investigar e voar gastam horas do prazo, o caderno de suspeitos gera o mandado e cada caso resolvido dá moedas e selos para o álbum de viagens), Quiz de Doramas (mais de 450 perguntas sobre doramas coreanos — doramas famosos, atores e atrizes, personagens, episódios, figurinos, comidas e cultura, palavras em coreano, lugares, OSTs, prêmios e clichês —, com curiosidade depois de cada resposta, em quatro níveis — Fácil, Médio, Difícil e Fã de Carteirinha —; mapa de 45 episódios com estrelas, partida rápida, contra o relógio, sobrevivência com 3 vidas, desafio do dia igual para todos e treino por categoria; a Raposinha de hanbok dá dicas; ajudas — eliminar 2, pular, +10 segundos e dica —, temas comprados com as moedas do app, conquistas, álbum de figurinhas, recordes e títulos até Lenda da Hallyu), Meu Bichinho (bichinho virtual — gatinho, cachorrinho, coelhinho, dinossaurinho ou unicórnio — para alimentar, dar banho, pôr para dormir e brincar em seis brincadeiras: pegar a bolinha, bolhas de sabão, esconde-esconde, dança, pega o petisco e siga o bichinho; com as moedas do app, a loja vende roupinhas e fantasias completas de abelha, joaninha e astronauta desenhadas para cada bichinho, coisas para o quarto e temas inteiros — praia, espaço e jardim encantado —, brinquedos que ficam no quarto e deixam a alegria cair mais devagar, e comidas especiais), Paciência e Sudoku (com dicas do robô), Docinhos (junte 3 doces iguais, com um mapa de 120 fases em oito lugares — Vale do Morango, Floresta de Menta, Lago de Mirtilo, Castelo de Uva, Praia de Caramelo, Vulcão de Chocolate, Nuvens de Algodão-doce e Galáxia de Jujuba; dá para voltar às fases passadas e melhorar as estrelas —, obstáculos — doces congelados e pedras a partir da fase 3 e, nos lugares novos, corrente de alcaçuz, chocolate que se espalha, cerejas para levar até o chão e caixas de presente em camadas, cada um apresentado com uma faixa de novidade — e doze bônus: martelo, troca livre, vassoura, arco-íris, misturar, +5 movimentos, bomba, foguete em cruz, listrado, descongelar, pincel de cor e presente surpresa) e Corrida dos Cachinhos (corrida sem fim em 3 faixas, só com gestos — para os lados troca de faixa, para cima pula e para baixo a menina dá uma cambalhota por baixo das bandeirinhas (no skate e no patinete ela se agacha) —, com a câmera atrás e acima dela para ver os obstáculos com antecedência, em oito cenários todos liberados — Cidade, Praia, Floresta, Vila da Neve, Terra dos Doces, Parque de Diversões, Deserto do Oásis e Passeio na Lua —, ou no Passeio, que troca de cenário a cada 500 m passando pelos oito; cada cenário tem a sua versão dos obstáculos, quem corre atrás da menina, som ambiente e obstáculos em movimento depois dos primeiros 300 m — ônibus na contramão, bicicleta que troca de faixa e cachorro atravessando na Cidade, caranguejo e bola de praia quicando na Praia, tronco rolando e galho balançando na Floresta, bola de neve que cresce e pinguim de barriga na Vila da Neve, jujuba quicando e minhoca de goma nos Doces, carrinho de bate-bate e bola de algodão-doce no Parque, bola de feno e camelo no Deserto, robozinho lunar e meteorito na Lua —, todos com aviso antes e sempre com uma passagem), Céu Aberto (simulador de voo em 3D: pilote o Sabiá, um monomotor de asa alta — e, conforme avança na Escola, o Gavião acrobático (looping, voo de dorso e fumaça colorida), o Albatroz, hidroavião de flutuadores que decola e pousa só na água, e o Condor, bimotor de trem retrátil que voa com um motor só —, pelo Arquipélago Azul, um mundo de 40 × 25 km com ilhas, praias, florestas, rio, lagoa, estradas, a Vila do Porto, o farol e o Pico do Condor com neve, e quatro aeroportos — Ilha Azul (pista 09/27 com PAPI e luzes), Serra (pista curta num platô entre as montanhas, com vento de montanha), Fazenda (pista de terra com celeiro, plantações e vacas) e a Base de Hidroavião na baía, com píer, rampa e boias —, cada um com torre ou rádio, biruta e pistas numeradas; física de verdade (sustentação, estol, vento com rajadas, turbulência perto das montanhas, pouso duro, batida em casas e árvores); voo livre saindo de qualquer aeroporto, na cabeceira ou no ar a 1.000 pés, de manhã, ao meio-dia, no pôr do sol ou à noite (estrelas, lua, vilas e pistas iluminadas), com sol, nuvens, chuva (gotas no para-brisa) ou neblina; nove câmeras (cabine, perseguição, longe, lateral, frente, cauda, torre, de cima e livre, girando com o dedo), fita de bússola com os pontos cardeais e a direção do aeroporto mais perto, rosa dos ventos, minimapa e mapa grande com a distância e o rumo de cada aeroporto; manche na tela ou inclinando o celular, teclado no computador, três níveis de ajuda ao piloto, mensagens da torre e nota de cada pouso, em qualquer aeroporto, que dá moedas; e a Escola de Aviação, com 12 lições abertas em ordem — conhecer a cabine, taxiar pela linha amarela, decolar, subir e nivelar, curvas coordenadas, estol e recuperação, circuito de tráfego pelos aros, primeiro pouso com o PAPI, arremeter com a pista ocupada, vento cruzado, pouso noturno e pane no motor planando até a pista —, cada uma com apresentação, instrutor em balões, metas e de 1 a 3 estrelas que dão moedas, até a Carteira de Piloto Mirim; nove missões especiais, três por avião novo — looping, tonneau e show aéreo com fumaça sobre a vila; primeiro pouso na água, táxi até o píer e voo até a Lagoa Verde; trem de pouso, viagem até a pista curta da Serra e um motor só —; e panes surpresa no voo livre — motor parando, vazamento de combustível, flaps travados, trem que não baixa (com a manivela de emergência) e velocímetro travado —, com a dica da torre e moedas extras para quem pousa inteiro), Mahjong (paciência de pares, com mesas de 72, 104 e 144 peças que sempre têm solução, dica, embaralhar e desfazer), Squishy de Cera (escolha um squishy — pãozinho, gatinho, morango, nuvem e, com as moedas do app, ursinho, sorvete, coração, rosquinha, abacate e coelhinho —, mergulhe nas panelinhas de cera derretida com vapor, até 8 camadas, inteiro, só a metade, de lado ou girando para fazer degradês e listras, com a cera escorrendo, pingando e endurecendo de brilhante para fosca; sopre para esfriar e aperte para a casca rachar onde você aperta e descascar em lascas que caem mostrando as camadas por dentro, com som crocante e vibração; ceras com glitter, perolada, neon, que brilha no escuro e arco-íris na loja; pontos e estrelas por camadas, lascas, descascada perfeita e combos; modo livre, 30 encomendas dos bichinhos da vila com estrelas e moedas e uma estante com as fotos dos squishies), Laboratório de Slime (faça slime de verdade na tigela — despeje cola, espuma de barbear, água e os ingredientes de cada receita, pingue o ativador aos pouquinhos e mexa com a colher enquanto a massa engrossa, de olho na barrinha do ponto: pouco ativador deixa grudento, demais deixa duro e quebradiço —; os tipos fofinho, transparente, manteiga e crocante, e, com as moedas do app, glitter, metálico, que muda de cor com o calor do dedo, que brilha no escuro, geleia, argila e holográfico, cada um com jeito e som próprios; decore com até 3 corantes em redemoinho marmorizado, glitter, confeitos, miçangas, estrelas, frutinhas de biscuit e charms; e brinque com a massa simulada de verdade: ela afunda onde o dedo aperta e volta devagar, estica, dobra, rasga se puxar demais, junta de novo e faz bolhas que estouram com "poc", com sons sintetizados e vibração; modo livre, 30 encomendas dos bichinhos da Lojinha de Slime com estrelas e moedas, estante de potinhos com nome, loja de tipos, enfeites e potinhos decorados e conquistas) e Pintar: 59 desenhos para colorir em três níveis — 16 fáceis (gatinho, casinha, flor, peixe, borboleta, foguete, sorvete, dinossauro, coruja, carrinho, arco-íris, bolo, tartaruga, castelo, mandala e folha em branco), 21 médios com cenas (fundo do mar, fazenda, jardim, espaço, praia, inverno, trem, festa, cidade, floresta, frutas, doces, robô, pinguins, leão, elefante, coelho, avião, veleiro, casa na árvore e unicórnio) e 22 difíceis cheios de partes pequenas (bichos recheados de padrões, mandalas, vitrais, estrela geométrica, favo de mel e paisagem). Ferramentas: canetinha, canetinha glitter, canetinha neon, pincel, giz de cera, lápis de cor, spray, marca-texto, carimbos de estrelinhas e coraçõezinhos, balde de tinta e borracha; 24 cores, 12 neon e 6 metálicas, 4 grossuras e cinco tipos de cor (normal, arco-íris, purpurina, neon e degradê); lupa para aumentar e arrastar (ou pinça com dois dedos). A tinta fica por baixo das linhas, cada desenho guarda a própria pintura e dá para desfazer e salvar a imagem. Os dois últimos têm como personagem uma menina de cabelo castanho ondulado e roupa esportiva, com tom de pele e cor da roupa à escolha. Na corrida, as moedas ficam guardadas e compram skates (clássico, voador e supersônico), patinetes (clássico, Pisca-Pisca com luzinhas nas rodas e elétrico com turbo — a menina vai em pé dando impulso, mais rápido, puxando as moedas da faixa, e cada pulo vira um rodopio que vale pontos; liga pelo botão 🛴 e aguenta uma batida), cargas de skate e de patinete e melhorias dos poderes (ímã, tênis de mola, mochila a jato e supercarga) e mochilas a jato de largada; na pista, os itens valem na hora em que são pegos (mochila a jato, ímã, tênis de mola, escudo, pontos em dobro, baú de moedas, foguete, skate grátis, patinete grátis, capa de super-heroína — ela voa na pose de super-heroína atraindo as moedas — e nave alienígena — um feixe de luz a teletransporta para dentro de um disco voador que percorre um trecho pelo alto); há missões com prêmio, presente do dia e sons próprios (ronco do jato e ambiente de cada cenário). O robô tem três níveis (fácil, médio e difícil).

- **Vários jogadores no mesmo aparelho:** o botão "Jogando agora · Trocar" no topo da tela inicial abre "Quem vai jogar?". Cada jogador tem nome e figura próprios, e o próprio placar, histórico, moedas, compras da loja, personagem e partidas em andamento. Com mais de um jogador, o app abre perguntando quem vai jogar. Em "Editar" dá para mudar o nome e a figura ou apagar um jogador (até 8). Quem já jogava antes continua com tudo no primeiro jogador.
- **Sem internet:** depois de aberta uma vez com internet, a Mesa de Jogos funciona também off-line. Os arquivos ficam guardados no aparelho (`jogos/sw.js`); com internet, o app busca sempre a versão mais nova.
- **Salvamento automático:** cada partida em andamento fica guardada no aparelho e volta do ponto em que parou, inclusive depois de fechar o navegador.
- **Cópia de segurança:** no fim da tela inicial, "Salvar cópia" gera um arquivo com placar, histórico e partidas em andamento, e "Restaurar cópia" junta o arquivo ao que já está no aparelho (a cópia é do jogador que está jogando), sem repetir partidas. No iPhone, apagar o ícone da tela de início apaga os dados, por isso o app avisa quando a última cópia tem mais de 14 dias.
- **Puxar para atualizar:** no app aberto pelo ícone da tela de início, puxar a tela inicial para baixo busca a versão nova (o Safari já faz isso sozinho; nos tabuleiros o gesto fica desligado para não atrapalhar as jogadas). Usa o mesmo `src/gestos.js` do app de corrida.
- **Sons:** gerados na hora pelo navegador (Web Audio), sem arquivos; dá para desligar no botão de alto-falante.
- **Painel:** na tela inicial, aproveitamento contra o robô, sequências de vitórias, partidas dos últimos 14 dias, aproveitamento por jogo, recordes dos desafios solo e últimas partidas.

Com `npm run dev`, abre em http://localhost:4180/jogos/index.html. O ícone sai de `jogos/icones/icone.svg`; depois de mudar o desenho, gere os PNGs com `node scripts/gerar-icones-jogos.mjs` (usa o Playwright).

| Arquivo | Função |
|---|---|
| `jogos/src/ludo.js` | Percurso, capturas, casas seguras e escolha da jogada do robô por pontuação. |
| `jogos/src/xadrez.js` | Regras completas (roque, en passant, promoção, empates) e robô por minimax com poda alfa-beta. |
| `jogos/src/robo-xadrez.js` | Roda o robô do xadrez em segundo plano, para a tela não travar. |
| `jogos/src/damas.js` | Captura obrigatória pela maioria, dama que voa e robô por minimax. |
| `jogos/src/reversi.js` | Jogadas válidas, viradas e robô por minimax com pesos por casa. |
| `jogos/src/lig4.js` | Quatro em linha com robô por minimax. |
| `jogos/src/velha.js` | Jogo da velha; no difícil, o robô joga perfeito. |
| `jogos/src/mahjong.js` | Mahjong paciência: mesas em camadas, peça livre, montagem que sempre tem solução, dica e embaralhar. |
| `jogos/src/pintar.js` e `jogos/src/pintar-desenhos*.js` | Pintar: ferramentas, cores, balde de tinta (preenche a região sem cruzar as linhas) e os desenhos em SVG. |
| `jogos/src/docinhos.js` | Docinhos: trincas, doces especiais (listrado, bomba, arco-íris), cascatas, obstáculos (gelo, pedra, corrente, chocolate, cereja, caixa de presente), as 120 fases, bônus e jogada para a dica. |
| `jogos/src/corrida.js` | Corrida dos Cachinhos: física, obstáculos parados e em movimento sempre com passagem (com aviso antes), colisões, moedas, poderes, skate, patinete (manobras e turbo) e supercarga. |
| `jogos/src/loja.js` | Carteira, loja (skates, patinetes, cargas, poderes e estilos de roupa), missões, presente do dia e junção de carteiras na cópia de segurança. |
| `jogos/src/personagens.js` | A turma da corrida: personagens que dá para desbloquear com moedas (penteado, cabelo, olhos, pele e acessório de cada um). |
| `jogos/src/3d/anatomia.js` | Anatomia dos personagens humanos da corrida: cabeça esculpida, olhos com íris e pálpebras, mãos com dedos, tronco, cachos de cabelo e tênis. |
| `jogos/src/mundo3d.js` | Motor da corrida em 3D: liga a menina, o cenário e os objetos da pista, com câmera atrás dela. Se o aparelho não tiver 3D, a corrida usa o desenho em 2D. |
| `jogos/src/3d/cenarios.js` | Os 4 primeiros cenários (Cidade, Praia, Floresta e Vila da Neve), cada um com chão, céu, enfeites e a sua versão dos obstáculos. No modo Passeio, o cenário troca a cada 500 m, pelos oito. |
| `jogos/src/3d/cenarios-novos.js` | Os 4 cenários novos: Terra dos Doces (pista de chocolate, pirulitos, casas de pão de mel, rio de calda e nuvens de algodão-doce), Parque de Diversões (roda-gigante, carrossel, montanha-russa, barraquinhas, balões e luzes), Deserto do Oásis (dunas, cactos, pirâmides, oásis com palmeiras, camelos e pôr do sol) e Passeio na Lua (crateras, a Terra no céu estrelado, foguetes e base lunar), com a sua versão dos obstáculos. |
| `jogos/src/3d/moveis.js` | Obstáculos em movimento da corrida em 3D (ônibus, bicicleta, cachorro, caranguejo, bola de praia, tronco, galho, bola de neve e pinguim), com animações e o aviso ⚠️ e a marca no chão. |
| `jogos/src/3d/moveis-novos.js` | Obstáculos em movimento dos cenários novos em 3D: jujuba e minhoca de goma, carrinho de bate-bate e bola de algodão-doce, bola de feno e camelo, robozinho lunar e meteorito. |
| `jogos/src/3d/perseguidores-novos.js` | Quem corre atrás da menina nos cenários novos: ursinho de goma, coelho mascote, raposa-do-deserto e etezinho. |
| `jogos/src/3d/menina.js` | A menina em 3D: peças torneadas com material de pele e tecido, roupa com textura, tênis detalhado, cabelo em mechas que balançam e os veículos (skate e patinete, com a pose em pé no guidão e o rodopio das manobras). |
| `jogos/src/3d/perseguidores.js` e `jogos/src/perseguidores.js` | Quem corre atrás da menina: policial (cidade), caranguejo (praia), leão ou panda (floresta, à escolha), urso-polar (neve), ursinho de goma (doces), coelho mascote (parque), raposa-do-deserto (deserto) e etezinho (lua). Aparece na largada, volta quando ela tropeça e a alcança na batida, com som próprio. |
| `jogos/src/3d/base.js` | Medidas da pista, texturas desenhadas na hora e materiais comuns. |
| `jogos/vendor/three.module.min.js` | Biblioteca three.js 0.170 (licença MIT, em `jogos/vendor/three.LICENSE`), guardada no app para funcionar sem internet. |
| `jogos/src/personagem.js` | A menina: retrato de frente (SVG) e desenho de costas correndo (canvas), com luz e sombra. |
| `jogos/src/paciencia.js` | Paciência (Klondike), movimento automático e dica do robô. |
| `jogos/src/sudoku.js` | Gera grades com solução única em três níveis. |
| `jogos/sw.js` | Guarda os arquivos da Mesa de Jogos no aparelho para funcionar sem internet. |
| `jogos/src/dados.js` | Jogadores (perfis), histórico, placar, recordes, partidas salvas e cópia de segurança, tudo no aparelho e separado por jogador. |
| `jogos/src/copia.js` | Cartão "Seus dados": salvar e restaurar a cópia. |
| `jogos/src/som.js` | Efeitos sonoros sintetizados. |
| `jogos/src/painel.js` | Números e gráficos da tela inicial. |
| `jogos/src/app.js` e `jogos/src/telas/` | Telas, tabuleiros e animações. |

## Diário da caneta

App separado, na pasta `diario-caneta/`, para quem usa caneta injetável para emagrecimento ou diabetes (semaglutida, tirzepatida, liraglutida e outras). Na primeira vez, uma recepção pede nome, data de nascimento, sexo, altura, peso, meta, medicamento, frequência, objetivo do tratamento, médico e outras condições de saúde; tudo pode ser pulado e completado depois em Perfil.

- **Abas:** Hoje (saudação, próxima aplicação, peso, caminho até a meta e rodízio dos locais), Registrar, Diário, Relatório e Perfil.
- **Mapa do corpo:** 12 pontos no abdômen, 6 em cada coxa, 4 em cada braço e flancos e glúteos (só com orientação médica). Cada ponto mostra se foi a última aplicação, se está em repouso (usado há menos de 4 semanas) ou se é o próximo recomendado. Abaixo, a lista de onde foi cada aplicação nas últimas semanas.
- **Perguntas do dia:** num horário escolhido, ao abrir o app, ele pergunta humor, fome, energia, refeições, água, intestino e como a pessoa comeu.
- **Lembretes:** arquivo de agenda (iPhone, Android, Outlook) com alarme da aplicação e das perguntas do dia; dentro do Claude, também pelo Google Agenda.
- **Relatório:** PDF em A4 para imprimir, com o ícone do app como logotipo, dados do paciente, resumo semanal com o local de cada aplicação, peso e cintura, sintomas e sinais de alerta, rotina alimentar, mapa, consultas, registro completo e espaço para o médico anotar.
- **Sem internet e atualização:** como a Mesa de Jogos, guarda os arquivos no aparelho (`diario-caneta/sw.js`), busca a versão nova quando há internet e aceita puxar a tela para atualizar.
- **Cópia de segurança:** automática no aparelho, uma por dia, guardada por 30 dias, para recuperar registros apagados por engano (`diario-caneta/src/copias.js`). Para a nuvem, a pessoa escolhe a sua (iCloud Drive, Google Drive, OneDrive, Dropbox ou outra): no celular, "Salvar" abre o menu de compartilhar já com o passo a passo dela, e o app lembra uma vez por semana. No computador, com Chrome ou Edge, dá para escolher uma pasta (por exemplo a do iCloud Drive ou do Google Drive) e a cópia é gravada nela sozinha todo dia. Dentro do Claude, há ainda a cópia semanal automática no Google Drive. "Restaurar" junta o arquivo sem repetir registros.

Com `npm run dev`, abre em http://localhost:4180/diario-caneta/index.html. Os ícones estão em `diario-caneta/icones/`. O PDF usa jsPDF e jspdf-autotable (licença MIT, em `diario-caneta/vendor/`).

| Arquivo | Função |
|---|---|
| `diario-caneta/src/mapa.js` | Regiões e pontos do corpo, desenho do corpo, situação de cada ponto e sugestão do próximo local. |
| `diario-caneta/src/dados.js` | Medicamentos, sintomas, perguntas do dia, idade, cópia de segurança e números do relatório. |
| `diario-caneta/src/lembretes.js` | Datas dos lembretes e arquivo de agenda. |
| `diario-caneta/src/relatorio.js` | Monta o PDF em A4. |
| `diario-caneta/src/app.js` | Telas, abas, recepção, registro, diário e cópia. |
| `diario-caneta/sw.js` | Guarda os arquivos no aparelho para funcionar sem internet. |
