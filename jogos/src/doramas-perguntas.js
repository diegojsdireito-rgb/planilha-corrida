// Banco de perguntas do Quiz de Doramas. Cada fato foi conferido na pesquisa (fontes no relatório
// do jogo). Público família: nada de violência ou cenas adultas; dos doramas pesados (Squid Game,
// Kingdom, Sweet Home, The Glory) só perguntamos coisas neutras: ano, plataforma, atores, prêmios e
// objetos icônicos.
// Cada linha: [pergunta, resposta certa, 'três erradas separadas por |', curiosidade].

export const CATEGORIAS = {
  famosos: { nome: 'Doramas famosos', icone: '📺' },
  atores: { nome: 'Atores e atrizes', icone: '🌟' },
  personagens: { nome: 'Personagens', icone: '🎭' },
  sinopse: { nome: 'Qual dorama é esse?', icone: '🔎' },
  episodios: { nome: 'Episódios: o que aconteceu?', icone: '🎬' },
  figurinos: { nome: 'Figurinos: que roupa era?', icone: '👗' },
  cultura: { nome: 'Comidas e cultura', icone: '🍜' },
  coreano: { nome: 'Palavras em coreano', icone: '🗣️' },
  lugares: { nome: 'Lugares', icone: '🗺️' },
  musica: { nome: 'Música (OSTs)', icone: '🎵' },
  premios: { nome: 'Prêmios e curiosidades', icone: '🏆' },
  cliches: { nome: 'Clichês', icone: '☂️' },
};

export const DIFICULDADES = {
  facil: { nome: 'Fácil', icone: '🌱', cor: '#2fbf71' },
  medio: { nome: 'Médio', icone: '🌸', cor: '#ff8a3d' },
  dificil: { nome: 'Difícil', icone: '🔥', cor: '#e5484d' },
  expert: { nome: 'Fã de Carteirinha', icone: '👑', cor: '#8e5bd6' },
};

const BANCO = [];
function add(cat, dif, linhas) {
  for (const [p, c, e, info] of linhas) BANCO.push({ cat, dif, p, c, e: e.split('|'), info });
}

// ---------------------------------------------------------------- Doramas famosos
add('famosos', 'facil', [
  ['Qual destes é o nome brasileiro da série Squid Game, da Netflix?', 'Round 6', 'Jogo da Lula|Batatinha Frita|A Grande Aposta', 'No Brasil, a Netflix lançou Squid Game com o nome Round 6.'],
  ['Em qual plataforma estreou Squid Game, em 2021?', 'Netflix', 'Disney+|KBS|Viki', 'A primeira temporada de Squid Game é o título não falado em inglês mais visto da história da Netflix.'],
  ['Qual destes doramas tem um goblin imortal como personagem principal?', 'Goblin', 'Vincenzo|Start-Up|Itaewon Class', 'Goblin (2016–2017) passou na tvN e foi escrito por Kim Eun-sook.'],
  ['Qual dorama mostra uma advogada genial que adora baleias?', 'Extraordinary Attorney Woo', 'Vincenzo|Signal|King the Land', 'Woo Young-woo, vivida por Park Eun-bin, sabe tudo sobre baleias.'],
  ['Qual destes doramas se passa num hotel que recebe fantasmas?', 'Hotel del Luna', 'King the Land|Goblin|Moving', 'Hotel del Luna (2019) foi escrito pelas irmãs Hong.'],
  ['Qual dorama acompanha cinco médicos amigos que também tocam numa banda?', 'Hospital Playlist', 'Start-Up|Signal|Reply 1988', 'Em Hospital Playlist os próprios atores tocam e cantam as músicas da banda.'],
  ['De que país são os K-dramas?', 'Coreia do Sul', 'Japão|China|Tailândia', 'K-drama quer dizer drama coreano: as séries de ficção feitas na Coreia do Sul.'],
  ['Qual dorama de 2024 conta a história de uma fã que volta no tempo para salvar seu ídolo?', 'Lovely Runner', 'Queen of Tears|Love Next Door|Business Proposal', 'Lovely Runner passou na tvN de abril a maio de 2024 e virou fenômeno.'],
  ['When Life Gives You Tangerines (2025) foi lançado em qual plataforma?', 'Netflix', 'Disney+|Prime Video|Viki', 'A série tem IU e Park Bo-gum e se passa na Ilha de Jeju.'],
  ['Qual destes doramas é uma comédia romântica sobre um encontro às cegas que dá muito errado (e muito certo)?', 'Business Proposal', 'Kingdom|Signal|Moving', 'Business Proposal (2022) passou na SBS e foi um sucesso mundial na Netflix.'],
  ['Qual destes doramas tem jovens com superpoderes, como voar?', 'Moving', 'Hospital Playlist|Coffee Prince|Full House', 'Moving (2023) é baseado no webtoon de Kang Full e saiu no Disney+.'],
  ['Qual dorama mostra uma estudante que fica popular na escola por causa da maquiagem?', 'True Beauty', 'Signal|Mr. Sunshine|Vincenzo', 'True Beauty é baseado num webtoon e tem Moon Ga-young e Cha Eun-woo.'],
]);
add('famosos', 'medio', [
  ['Qual foi a primeira série original coreana da Netflix, lançada em 2019?', 'Kingdom', 'Squid Game|Sweet Home|Love Alarm', 'Kingdom estreou em 25 de janeiro de 2019, com Ju Ji-hoon e Bae Doona.'],
  ['Em que emissora passou Crash Landing on You?', 'tvN', 'KBS2|MBC|SBS', 'Crash Landing on You passou na tvN entre 2019 e 2020 e também ficou famoso na Netflix.'],
  ['Em que emissora foi exibido Extraordinary Attorney Woo, em 2022?', 'ENA', 'KBS1|MBC|JTBC', 'O canal ENA era pouco conhecido; a série começou com 0,9% de audiência e terminou com 17,5%.'],
  ['Moving (2023) estreou em qual plataforma?', 'Disney+', 'Netflix|Viki|Apple TV+', 'Moving foi um dos maiores sucessos coreanos do Disney+.'],
  ['Em qual década se passa a maior parte de Reply 1988?', 'Anos 1980', 'Anos 1960|Anos 1990|Anos 2000', 'O nome já entrega: a série acompanha amigos e vizinhos no ano de 1988.'],
  ['Qual destes doramas é um “sageuk”, ou seja, um drama histórico?', 'Dae Jang Geum', 'Business Proposal|Start-Up|King the Land', 'Sageuk é o nome dos dramas que se passam no passado da Coreia, como na era Joseon.'],
  ['Qual emissora passou Descendants of the Sun, em 2016?', 'KBS2', 'tvN|JTBC|ENA', 'Descendants of the Sun foi gravado inteiro antes da estreia, algo raro na época.'],
  ['Itaewon Class (2020) passou em qual canal?', 'JTBC', 'KBS2|SBS|ENA', 'Itaewon Class é baseado num webtoon do mesmo autor, Jo Kwang-jin.'],
  ['Qual destes doramas é baseado no mangá japonês Hana Yori Dango?', 'Boys Over Flowers', 'Coffee Prince|Full House|The Heirs', 'O grupo de rapazes ricos se chama F4, como no mangá.'],
  ['Qual destes doramas foi o mais antigo a ser exibido?', 'Winter Sonata', 'Goblin|Squid Game|Vincenzo', 'Winter Sonata é de 2002 e ajudou a espalhar a onda coreana pelo Japão.'],
  ['Queen of Tears (2024) foi exibido em qual emissora?', 'tvN', 'MBC|KBS2|ENA', 'O último episódio teve 24,85% de audiência, recorde da tvN.'],
  ['Business Proposal é baseado em quê?', 'Num webtoon (quadrinho digital)', 'Num filme americano|Numa novela japonesa|Num livro de receitas', 'Webtoons são quadrinhos digitais coreanos lidos no celular; muitos viram doramas.'],
]);
add('famosos', 'dificil', [
  ['Quantos episódios costuma ter um dorama coreano típico?', '16', '6|40|100', 'A maioria das minisséries coreanas tem uma temporada só, com cerca de 16 episódios.'],
  ['Dae Jang Geum passou em qual emissora?', 'MBC', 'KBS2|SBS|tvN', 'A série de 2003–2004 foi exportada para dezenas de países.'],
  ['Em que ano estreou Winter Sonata?', '2002', '1995|2009|2013', 'Winter Sonata passou na KBS2 e virou febre no Japão em 2003–2004.'],
  ['Qual destes doramas é de 2016?', 'Descendants of the Sun', 'Crash Landing on You|Squid Game|Queen of Tears', 'Em 2016 também estrearam Signal e Goblin.'],
  ['My Love from the Star passou em qual emissora?', 'SBS', 'KBS2|tvN|JTBC', 'O dorama de 2013–2014 provocou uma febre de frango frito com cerveja na China.'],
  ['Qual destes doramas NÃO é adaptação de webtoon?', 'Crash Landing on You', 'Itaewon Class|True Beauty|Moving', 'Crash Landing on You é roteiro original de Park Ji-eun.'],
  ['Mr. Sunshine (2018) se passa em que época?', 'Começo do século XX, na Joseon', 'Anos 1980 em Seul|Futuro distante|Época dos dinossauros', 'A série acompanha o fim da dinastia Joseon, por volta de 1900.'],
  ['Reborn Rich (2022), com Song Joong-ki, passou em qual canal?', 'JTBC', 'KBS2|tvN|Netflix', 'Reborn Rich chegou a 26,9% de audiência, uma das maiores da TV a cabo.'],
  ['Qual destes doramas de 2025 mistura viagem no tempo, era Joseon e culinária francesa?', 'Bon Appétit, Your Majesty', 'Genie, Make a Wish|Lovely Runner|Moving', 'A série da tvN tem YoonA e Lee Chae-min.'],
  ['Genie, Make a Wish (2025) tem quantos episódios?', '13', '6|24|50', 'A série da Netflix foi escrita por Kim Eun-sook.'],
]);
add('famosos', 'expert', [
  ['Em que ano começou a KBS, a primeira emissora nacional da Coreia do Sul?', '1961', '1945|1975|1988', 'A primeira série de TV coreana foi ao ar pela KBS em 1962.'],
  ['Qual dorama causou comoção na China em 1997 e abriu caminho para a exportação de K-dramas?', 'What Is Love', 'Winter Sonata|Full House|Goblin', 'What Is Love foi um enorme sucesso lá e é lembrado como um marco da Hallyu.'],
  ['Winter Sonata faz parte de uma série de dramas sobre…', 'As quatro estações do ano', 'Os signos do zodíaco|Os dias da semana|As cores do arco-íris', 'O diretor Yoon Seok-ho fez dramas com as estações, como Autumn in My Heart e Winter Sonata.'],
  ['Qual destes doramas ganhou o apelido de exemplo clássico de “makjang”, o melodrama cheio de reviravoltas exageradas?', 'The Penthouse', 'Hospital Playlist|Reply 1988|Hometown Cha-Cha-Cha', 'Makjang é o drama com segredos de nascimento, vinganças e viradas absurdas.'],
  ['Can This Love Be Translated? (2026) foi escrito por quem?', 'Irmãs Hong', 'Kim Eun-sook|Park Ji-eun|Kim Eun-hee', 'As irmãs Hong Jung-eun e Hong Mi-ran também escreveram Hotel del Luna e Alchemy of Souls.'],
  ['Em que dia de 2019 estreou Kingdom na Netflix?', '25 de janeiro', '1º de abril|7 de setembro|25 de dezembro', 'A segunda temporada chegou em março de 2020.'],
  ['Qual canal pertence ao grupo CJ ENM e é parceiro da produtora Studio Dragon?', 'tvN', 'KBS2|MBC|EBS', 'A tvN exibiu Goblin, Crash Landing on You e Queen of Tears.'],
  ['Qual emissora é pública e a mais antiga da Coreia do Sul?', 'KBS', 'JTBC|tvN|ENA', 'KBS quer dizer Korean Broadcasting System.'],
]);

// ---------------------------------------------------------------- Atores e atrizes
add('atores', 'facil', [
  ['Qual ator interpretou o Goblin no dorama Goblin?', 'Gong Yoo', 'Lee Min-ho|Hyun Bin|Song Joong-ki', 'Gong Yoo também fez Coffee Prince e uma participação em Squid Game.'],
  ['Quem protagonizou Crash Landing on You com Hyun Bin?', 'Son Ye-jin', 'Song Hye-kyo|IU|Kim Go-eun', 'Hyun Bin e Son Ye-jin se casaram na vida real em 2022.'],
  ['Qual cantora e atriz viveu Jang Man-wol em Hotel del Luna?', 'IU', 'YoonA|Bae Suzy|Hyeri', 'IU também estrela When Life Gives You Tangerines (2025).'],
  ['Qual ator fez o advogado Vincenzo Cassano em Vincenzo?', 'Song Joong-ki', 'Park Seo-joon|Gong Yoo|Kim Soo-hyun', 'Song Joong-ki também foi o capitão Yoo Si-jin em Descendants of the Sun.'],
  ['Quem viveu a advogada Woo Young-woo?', 'Park Eun-bin', 'Kim Tae-ri|Shin Min-a|Park Min-young', 'Com esse papel, Park Eun-bin ganhou o Grande Prêmio do Baeksang em 2023.'],
  ['Qual ator interpretou o protagonista Seong Gi-hun em Squid Game?', 'Lee Jung-jae', 'Lee Byung-hun|Gong Yoo|Park Seo-joon', 'Ele ganhou o Emmy de Melhor Ator em Drama em 2022.'],
  ['Quem é o ator principal de Lovely Runner?', 'Byeon Woo-seok', 'Cha Eun-woo|Kim Seon-ho|Song Kang', 'Ele vive Ryu Sun-jae, vocalista da banda Eclipse.'],
  ['Qual ator viveu o Gu Jun-pyo de Boys Over Flowers?', 'Lee Min-ho', 'Kim Soo-hyun|Song Joong-ki|Gong Yoo', 'Boys Over Flowers (2009) deixou Lee Min-ho famoso em toda a Ásia.'],
  ['Quem fez par com IU em When Life Gives You Tangerines?', 'Park Bo-gum', 'Lee Min-ho|Song Kang|Hyun Bin', 'Park Bo-gum vive Gwan-sik, que gosta de Ae-sun desde criança.'],
  ['Qual destes atores esteve em Queen of Tears?', 'Kim Soo-hyun', 'Gong Yoo|Lee Min-ho|Song Joong-ki', 'Ele vive o advogado Baek Hyun-woo; Kim Ji-won é Hong Hae-in.'],
  ['Qual integrante do grupo ASTRO estrelou True Beauty?', 'Cha Eun-woo', 'Byeon Woo-seok|Lee Jun-ho|Park Bo-gum', 'Cha Eun-woo vive Lee Su-ho, o colega popular e caladão.'],
  ['Quem é a protagonista de Descendants of the Sun ao lado de Song Joong-ki?', 'Song Hye-kyo', 'Son Ye-jin|Jun Ji-hyun|IU', 'Ela vive a médica Kang Mo-yeon.'],
  ['Qual ator interpretou Park Sae-ro-yi em Itaewon Class?', 'Park Seo-joon', 'Park Bo-gum|Lee Min-ho|Gong Yoo', 'Park Seo-joon também foi o vice-presidente Lee Young-joon em Secretary Kim.'],
  ['Qual integrante do Girls’ Generation estrelou King the Land?', 'YoonA', 'IU|Bae Suzy|Hyeri', 'YoonA vive Cheon Sa-rang, uma funcionária de hotel sempre sorridente.'],
  ['Qual ator vive o “Chefe Hong” em Hometown Cha-Cha-Cha?', 'Kim Seon-ho', 'Kim Soo-hyun|Ahn Hyo-seop|Nam Joo-hyuk', 'O personagem é Hong Du-sik, o faz-tudo da vila Gongjin.'],
]);
add('atores', 'medio', [
  ['Qual atriz fez par com Kim Soo-hyun em My Love from the Star?', 'Jun Ji-hyun', 'Song Hye-kyo|Park Shin-hye|Kim Ji-won', 'Ela vive a estrela Cheon Song-yi.'],
  ['Quem é a protagonista de Goblin, a estudante Ji Eun-tak?', 'Kim Go-eun', 'Kim Tae-ri|Park Bo-young|Kim Da-mi', 'Kim Go-eun também estrelou Yumi’s Cells.'],
  ['Qual ator fez o Ceifador, o guia das almas, em Goblin?', 'Lee Dong-wook', 'Lee Min-ho|Yoo Yeon-seok|Lee Jong-suk', 'O Ceifador vira amigo e “colega de casa” do Goblin.'],
  ['Qual atriz faz a esgrimista Na Hee-do em Twenty-Five Twenty-One?', 'Kim Tae-ri', 'Kim Da-mi|Kim Go-eun|Park Eun-bin', 'Kim Tae-ri também foi Go Ae-shin em Mr. Sunshine.'],
  ['Quem fez a dentista Yoon Hye-jin em Hometown Cha-Cha-Cha?', 'Shin Min-a', 'Park Min-young|Son Ye-jin|Han Hyo-joo', 'Shin Min-a também estrelou My Girlfriend Is a Gumiho.'],
  ['Qual ator viveu Choi Taek, o campeão de baduk de Reply 1988?', 'Park Bo-gum', 'Ryu Jun-yeol|Park Seo-joon|Go Kyung-pyo', 'Taek é o mais calado da turma e passa os dias concentrado no tabuleiro.'],
  ['Qual integrante do 2PM é o protagonista de King the Land?', 'Lee Jun-ho', 'Cha Eun-woo|Park Hyung-sik|Byeon Woo-seok', 'Ele vive Gu Won, herdeiro do grupo King.'],
  ['Quem é a atriz principal de Lovely Runner?', 'Kim Hye-yoon', 'Kim Ji-won|Kim Se-jeong|Moon Ga-young', 'Kim Hye-yoon vive Im Sol, a fã número 1 de Sun-jae.'],
  ['Qual atriz faz Hong Hae-in em Queen of Tears?', 'Kim Ji-won', 'Kim Go-eun|Kim Hye-yoon|Kim Tae-ri', 'Hong Hae-in é a herdeira do Grupo Queens.'],
  ['Qual atriz estrela What’s Wrong with Secretary Kim?', 'Park Min-young', 'Park Shin-hye|Park Bo-young|Park Eun-bin', 'Ela também fez Marry My Husband (2024).'],
  ['Quem fez Kang Tae-moo, o chefe de Business Proposal?', 'Ahn Hyo-seop', 'Kim Seon-ho|Song Kang|Nam Joo-hyuk', 'Kim Se-jeong vive Shin Ha-ri, a funcionária do encontro às cegas.'],
  ['Qual ator fez Nam Do-san em Start-Up?', 'Nam Joo-hyuk', 'Kim Seon-ho|Park Bo-gum|Ahn Hyo-seop', 'Nam Joo-hyuk também fez Weightlifting Fairy Kim Bok-joo.'],
  ['Qual atriz faz Seo Dal-mi em Start-Up?', 'Bae Suzy', 'IU|YoonA|Kim Go-eun', 'Suzy começou como cantora do grupo miss A.'],
  ['Qual atriz faz Lim Ju-gyeong em True Beauty?', 'Moon Ga-young', 'Kim Yoo-jung|Kim Se-jeong|Shin Ye-eun', 'Ju-gyeong aprende maquiagem pela internet.'],
  ['Quem fez o príncipe herdeiro Lee Chang em Kingdom?', 'Ju Ji-hoon', 'Lee Min-ho|Gong Yoo|Hyun Bin', 'Bae Doona também está no elenco.'],
  ['Qual ator fez Eugene Choi em Mr. Sunshine?', 'Lee Byung-hun', 'Lee Jung-jae|Song Joong-ki|Gong Yoo', 'Lee Byung-hun também aparece como o Líder em Squid Game.'],
  ['Qual ator estrela Love Next Door (2024)?', 'Jung Hae-in', 'Jung Il-woo|Lee Jong-suk|Ji Chang-wook', 'Ele vive Choi Seung-hyo, o “filho da amiga da mãe”.'],
  ['Qual atriz faz Bae Seok-ryu em Love Next Door?', 'Jung So-min', 'Kim Ji-won|Shin Min-a|Park Eun-bin', 'Jung So-min também estrelou Alchemy of Souls.'],
  ['Qual atriz faz a autora Ko Moon-young em It’s Okay to Not Be Okay?', 'Seo Ye-ji', 'Kim Da-mi|Han So-hee|Jun Ji-hyun', 'Kim Soo-hyun faz o cuidador Moon Gang-tae.'],
  ['Quem faz Kang Sae-byeok, a jogadora 067 de Squid Game?', 'Jung Ho-yeon', 'Kim Da-mi|Han So-hee|Kim Tae-ri', 'Jung Ho-yeon era modelo e esse foi seu primeiro papel como atriz.'],
  ['Quem estrelou Coffee Prince (2007) com Yoon Eun-hye?', 'Gong Yoo', 'Lee Min-ho|Hyun Bin|Rain', 'O dorama é um clássico da MBC.'],
  ['Quem fez par com Song Hye-kyo em Full House (2004)?', 'Rain', 'Bae Yong-joon|Gong Yoo|Lee Min-ho', 'Rain também é um cantor famoso.'],
  ['Qual atriz estrela Bon Appétit, Your Majesty (2025)?', 'YoonA', 'IU|Kim Ji-won|Park Min-young', 'Ela vive uma chef que vai parar na era Joseon.'],
  ['Qual destes atores estava em Hospital Playlist?', 'Jo Jung-suk', 'Lee Min-ho|Gong Yoo|Hyun Bin', 'Jo Jung-suk faz o cirurgião Lee Ik-jun e canta na banda.'],
]);
add('atores', 'dificil', [
  ['Qual ator fez o recrutador que joga ddakji na estação em Squid Game?', 'Gong Yoo', 'Lee Byung-hun|Park Hae-soo|Wi Ha-joon', 'É uma participação especial: ele aparece de terno, com cartões e o jogo de virar papelzinho.'],
  ['Qual ator ganhou o Globo de Ouro em 2022 por Squid Game?', 'O Yeong-su', 'Lee Jung-jae|Park Hae-soo|Heo Sung-tae', 'Foi o primeiro ator coreano a ganhar um Globo de Ouro; ele faz o jogador 001.'],
  ['Qual ator interpretou Kim Bong-seok, o garoto que voa em Moving?', 'Lee Jung-ha', 'Lee Jae-wook|Lee Do-hyun|Kang Tae-oh', 'Ele engordou cerca de 30 kg para o papel.'],
  ['Qual ator fez Lee Jun-ho, colega de Woo Young-woo?', 'Kang Tae-oh', 'Kang Ha-neul|Ahn Bo-hyun|Kim Seon-ho', 'Lee Jun-ho trabalha no escritório Hanbada.'],
  ['Quem fez Han Ji-pyeong, o segundo protagonista de Start-Up?', 'Kim Seon-ho', 'Kang Han-na|Nam Joo-hyuk|Yoo Seung-ho', 'Muita gente torceu por ele: a famosa “síndrome do segundo protagonista”.'],
  ['Qual atriz fez Sung Deok-sun em Reply 1988?', 'Hyeri', 'IU|Suzy|Kim Yoo-jung', 'Hyeri era integrante do grupo Girl’s Day.'],
  ['Qual ator fez Kim Jung-hwan em Reply 1988?', 'Ryu Jun-yeol', 'Park Bo-gum|Go Kyung-pyo|Lee Dong-hwi', 'Jung-hwan é o vizinho que mora em frente à casa de Deok-sun.'],
  ['Quem é a protagonista de Dae Jang Geum?', 'Lee Young-ae', 'Choi Ji-woo|Song Hye-kyo|Ha Ji-won', 'Lee Young-ae vive Jang-geum, que vai da cozinha real à medicina.'],
  ['Quem fez par com Bae Yong-joon em Winter Sonata?', 'Choi Ji-woo', 'Lee Young-ae|Song Hye-kyo|Jun Ji-hyun', 'O par virou febre no Japão.'],
  ['Qual atriz fez par com Hyun Bin em Secret Garden (2010)?', 'Ha Ji-won', 'Son Ye-jin|Song Hye-kyo|Han Ga-in', 'No dorama, os dois trocam de corpo.'],
  ['Quem fez Kim Tan em The Heirs (2013)?', 'Lee Min-ho', 'Kim Woo-bin|Park Hyung-sik|Kang Min-hyuk', 'A protagonista é Park Shin-hye, como Cha Eun-sang.'],
  ['Qual atriz fez a superforte Do Bong-soon em Strong Woman Do Bong-soon?', 'Park Bo-young', 'Park Shin-hye|Park Min-young|Park Eun-bin', 'Park Hyung-sik vive o CEO Ahn Min-hyuk.'],
  ['Quem fez Choi Ung em Our Beloved Summer?', 'Choi Woo-shik', 'Woo Do-hwan|Kim Seon-ho|Kim Woo-bin', 'Choi Woo-shik e Kim Da-mi já tinham trabalhado juntos no filme The Witch.'],
  ['Qual ator fez Jang Uk em Alchemy of Souls?', 'Lee Jae-wook', 'Lee Do-hyun|Lee Jun-ho|Lee Jong-suk', 'O dorama se passa no reino fictício de Daeho.'],
  ['Qual atriz fez Jo Yi-seo em Itaewon Class?', 'Kim Da-mi', 'Kim Go-eun|Jeon So-nee|Han So-hee', 'Yi-seo é a gerente genial do bar DanBam.'],
  ['Quem viveu Kang Ji-won em Marry My Husband (2024)?', 'Park Min-young', 'Song Ha-yoon|Kim Ji-won|Park Eun-bin', 'Na In-woo vive o chefe Yoo Ji-hyuk.'],
  ['Quem viveu o capitão Ri Jeong-hyeok?', 'Hyun Bin', 'Song Joong-ki|Gong Yoo|Lee Min-ho', 'Ri Jeong-hyeok é um oficial norte-coreano que toca piano.'],
  ['Qual atriz faz Shin Ha-ri em Business Proposal?', 'Kim Se-jeong', 'Seol In-ah|Kim Yoo-jung|Kim So-hyun', 'Kim Se-jeong também foi cantora do grupo gugudan.'],
  ['Quem faz o par de Bae Suzy em Genie, Make a Wish?', 'Kim Woo-bin', 'Lee Min-ho|Lee Jong-suk|Song Kang', 'Ele vive o gênio Iblis; os dois voltaram a trabalhar juntos quase dez anos depois.'],
  ['Quem faz o intérprete Joo Ho-jin em Can This Love Be Translated?', 'Kim Seon-ho', 'Kim Soo-hyun|Park Bo-gum|Byeon Woo-seok', 'Go Youn-jung vive a estrela Cha Mu-hee.'],
  ['Qual ator faz Moon Gang-tae em It’s Okay to Not Be Okay?', 'Kim Soo-hyun', 'Oh Jung-se|Park Seo-joon|Gong Yoo', 'Oh Jung-se faz Moon Sang-tae, o irmão mais velho que adora desenhar.'],
  ['Song Kang é o protagonista de qual destes doramas da Netflix?', 'Sweet Home', 'Kingdom|Squid Game|The Glory', 'Sweet Home é baseado num webtoon e teve três temporadas.'],
]);
add('atores', 'expert', [
  ['Quem faz o Gwan-sik mais velho em When Life Gives You Tangerines?', 'Park Hae-joon', 'Choi Dae-hoon|Kim Seon-ho|Ryu Seung-ryong', 'A versão mais velha de Ae-sun é vivida por Moon So-ri.'],
  ['Quem faz Ae-sun mais velha em When Life Gives You Tangerines?', 'Moon So-ri', 'Yeom Hye-ran|Na Moon-hee|Kim Hye-soo', 'IU vive Ae-sun jovem; Moon So-ri, a Ae-sun adulta.'],
  ['Qual ator ganhou o Grande Prêmio de TV do Baeksang em 2026?', 'Ryu Seung-ryong', 'Lee Jung-jae|Song Joong-ki|Kim Soo-hyun', 'Ele venceu por The Dream Life of Mr. Kim.'],
  ['Quem dividiu o protagonismo de Signal com Lee Je-hoon e Kim Hye-soo?', 'Cho Jin-woong', 'Ma Dong-seok|Lee Sung-min|Ryu Seung-ryong', 'Cho Jin-woong vive o detetive do passado que fala pelo walkie-talkie.'],
  ['Qual atriz protagonizou The World of the Married (2020)?', 'Kim Hee-ae', 'Kim Hye-soo|Yum Jung-ah|Lee Young-ae', 'A série da JTBC tem a maior audiência da história da TV a cabo coreana (28,371%).'],
  ['Quem viveu o Líder (Front Man) de Squid Game?', 'Lee Byung-hun', 'Lee Jung-jae|Wi Ha-joon|Gong Yoo', 'Lee Byung-hun também foi Eugene Choi em Mr. Sunshine.'],
  ['Qual atriz faz a médica Chae Song-hwa em Hospital Playlist?', 'Jeon Mi-do', 'Kim Hye-soo|Jung So-min|Shin Hyun-been', 'Ela também canta na banda dos amigos.'],
  ['Qual ator ganhou o apelido “Yonsama” no Japão?', 'Bae Yong-joon', 'Lee Byung-hun|Rain|Jang Dong-gun', 'O apelido junta o nome dele com o honorífico japonês “sama”.'],
  ['Qual ator substituiu Park Sung-hoon e virou o rei em Bon Appétit, Your Majesty?', 'Lee Chae-min', 'Lee Jae-wook|Lee Jun-young|Lee Do-hyun', 'Ele vive o rei Yi Heon, que se encanta com a comida da chef.'],
  ['Qual ator ganhou o Baeksang 2025 de Melhor Ator Coadjuvante por When Life Gives You Tangerines?', 'Choi Dae-hoon', 'Park Hae-joon|Oh Jung-se|Kim Seon-ho', 'Yeom Hye-ran ganhou Melhor Atriz Coadjuvante pela mesma série.'],
  ['Qual atriz ganhou o Baeksang de Melhor Atriz Coadjuvante em 2025 por Tangerines?', 'Yeom Hye-ran', 'Moon So-ri|Na Moon-hee|Kim Hye-soo', 'Ela vive a mãe de Ae-sun, uma haenyeo (mergulhadora de Jeju).'],
  ['Em que série Lee Min-ho atuou na Apple TV+?', 'Pachinko', 'Kingdom|Moving|Sweet Home', 'Pachinko (2022) foi baseada num livro de Min Jin Lee.'],
]);

add('atores', 'facil', [
  ['Qual ator fez o alienígena Do Min-joon em My Love from the Star?', 'Kim Soo-hyun', 'Lee Min-ho|Gong Yoo|Hyun Bin', 'Kim Soo-hyun voltou a fazer sucesso em Queen of Tears, dez anos depois.'],
  ['Hyun Bin e Son Ye-jin fizeram par em qual dorama?', 'Crash Landing on You', 'Goblin|Vincenzo|Full House', 'O casal se casou na vida real em 2022.'],
  ['Qual ator viveu o capitão Yoo Si-jin em Descendants of the Sun?', 'Song Joong-ki', 'Hyun Bin|Lee Min-ho|Gong Yoo', 'O personagem virou um dos mocinhos mais famosos da Ásia.'],
]);
add('atores', 'medio', [
  ['Song Joong-ki e Song Hye-kyo fizeram par em qual dorama?', 'Descendants of the Sun', 'The Glory|Full House|Vincenzo', 'O dorama de 2016 passou na KBS2.'],
  ['Gong Yoo e Kim Go-eun fizeram par em qual dorama?', 'Goblin', 'Coffee Prince|Yumi’s Cells|Start-Up', 'Goblin foi escrito por Kim Eun-sook.'],
  ['Park Seo-joon e Park Min-young fizeram par em qual dorama?', 'What’s Wrong with Secretary Kim', 'Itaewon Class|Marry My Husband|Healer', 'O dorama de 2018 é baseado num webtoon.'],
  ['Kim Seon-ho e Shin Min-a fizeram par em qual dorama?', 'Hometown Cha-Cha-Cha', 'Start-Up|Love Next Door|Our Beloved Summer', 'A série foi gravada em Pohang.'],
  ['Qual destes atores aparece tanto em Goblin quanto em Squid Game?', 'Gong Yoo', 'Lee Dong-wook|Lee Byung-hun|Lee Jung-jae', 'Em Squid Game ele faz uma participação especial como o recrutador.'],
]);
add('atores', 'dificil', [
  ['Lee Min-ho e Park Shin-hye fizeram par em qual dorama?', 'The Heirs', 'Boys Over Flowers|Pinocchio|Doctors', 'The Heirs (2013) passou na SBS.'],
  ['Quem fez par com Park Bo-young em Strong Woman Do Bong-soon?', 'Park Hyung-sik', 'Park Seo-joon|Park Bo-gum|Ji Chang-wook', 'Ele vive Ahn Min-hyuk, o CEO de uma empresa de games.'],
  ['Quem é a protagonista de Moon Lovers: Scarlet Heart Ryeo?', 'IU', 'YoonA|Bae Suzy|Kim Go-eun', 'Ela contracena com Lee Joon-gi.'],
  ['Quem fez Cho Sang-woo, o jogador 218 de Squid Game?', 'Park Hae-soo', 'Wi Ha-joon|Heo Sung-tae|Gong Yoo', 'Sang-woo é amigo de infância de Gi-hun.'],
  ['Qual atriz viveu Jang Hee-soo em Moving?', 'Go Youn-jung', 'Kim Da-mi|Kim Ji-won|Kim Hye-yoon', 'Hee-soo também tem um superpoder: ela se recupera muito rápido.'],
]);
add('atores', 'expert', [
  ['Quem viveu Lee Mi-hyun, a mãe de Bong-seok em Moving?', 'Han Hyo-joo', 'Son Ye-jin|Kim Hee-ae|Han Ga-in', 'Ela tem os sentidos superaguçados.'],
  ['Quem viveu Jang Ju-won, o pai de Hee-soo em Moving?', 'Ryu Seung-ryong', 'Zo In-sung|Cho Jin-woong|Lee Sung-min', 'Ju-won se recupera de qualquer machucado.'],
  ['Qual ator fez o policial Hwang Jun-ho em Squid Game?', 'Wi Ha-joon', 'Park Hae-soo|Gong Yoo|Lee Jung-jae', 'Jun-ho entra escondido na ilha dos jogos para procurar o irmão.'],
]);

// ---------------------------------------------------------------- Personagens
add('personagens', 'facil', [
  ['Em Extraordinary Attorney Woo, qual é o animal favorito da advogada Woo Young-woo?', 'Baleia', 'Gato|Cavalo|Pinguim', 'Ela conta curiosidades sobre baleias a toda hora, e a série mostra baleias “nadando” pela cidade na imaginação dela.'],
  ['Qual é a profissão de Yoon Hye-jin em Hometown Cha-Cha-Cha?', 'Dentista', 'Chef de cozinha|Professora|Policial', 'Ela se muda de Seul para a vila praiana de Gongjin e abre um consultório.'],
  ['Em Descendants of the Sun, Kang Mo-yeon é…', 'Médica', 'Soldada|Advogada|Cantora', 'Ela é cirurgiã e vai trabalhar no país fictício de Uruk.'],
  ['Em Lovely Runner, Ryu Sun-jae é…', 'Cantor de uma banda famosa', 'Médico|Chef de cozinha|Detetive', 'A banda dele se chama Eclipse.'],
  ['Em My Love from the Star, o que é Do Min-joon?', 'Um alienígena', 'Um vampiro|Um robô|Um fantasma', 'Ele chegou à Terra há 400 anos, na época Joseon.'],
  ['Em Twenty-Five Twenty-One, qual esporte Na Hee-do pratica?', 'Esgrima', 'Natação|Vôlei|Patinação', 'Ela sonha em ser campeã de esgrima.'],
  ['Em Hotel del Luna, quem são os hóspedes do hotel?', 'Fantasmas', 'Astronautas|Piratas|Robôs', 'O hotel ajuda as almas antes de seguirem viagem.'],
  ['Em King the Land, Cheon Sa-rang trabalha num…', 'Hotel', 'Hospital|Restaurante de praia|Escritório de advocacia', 'Ela é famosa pelo sorriso no atendimento do Hotel King.'],
  ['Em Weightlifting Fairy Kim Bok-joo, qual esporte Bok-joo pratica?', 'Levantamento de peso', 'Esgrima|Natação|Ginástica', 'Nam Joo-hyuk vive o nadador Jung Joon-hyung.'],
  ['Em Moving, qual é o superpoder de Kim Bong-seok?', 'Voar', 'Ficar invisível|Ler mentes|Respirar debaixo d’água', 'Ele precisa se esforçar para não sair flutuando.'],
]);
add('personagens', 'medio', [
  ['Em Crash Landing on You, qual é a profissão de Ri Jeong-hyeok?', 'Oficial do exército norte-coreano', 'Piloto de avião|Chef de cozinha|Jornalista', 'Ele também toca piano muito bem.'],
  ['Em What’s Wrong with Secretary Kim, há quantos anos Kim Mi-so é secretária quando decide pedir demissão?', '9 anos', '1 ano|3 anos|20 anos', 'O chefe, Lee Young-joon, fica desesperado com a notícia.'],
  ['Em Strong Woman Do Bong-soon, qual é o poder de Bong-soon?', 'Superforça', 'Voar|Prever o futuro|Ficar invisível', 'A força passa de geração em geração entre as mulheres da família.'],
  ['Em It’s Okay to Not Be Okay, Ko Moon-young escreve…', 'Livros infantis', 'Novelas de TV|Receitas|Notícias de jornal', 'Os livros dela têm um tom sombrio, bem diferente dos contos comuns.'],
  ['Em Itaewon Class, como se chama o bar de Park Sae-ro-yi?', 'DanBam', 'Full House|Coffee Prince|Hotel King', 'DanBam quer dizer “noite doce”; depois o negócio cresce e vira a empresa IC.'],
  ['Em Queen of Tears, qual é a profissão de Baek Hyun-woo?', 'Advogado', 'Médico|Cantor|Cozinheiro', 'Ele é advogado do Grupo Queens, da família da esposa.'],
  ['Em Reply 1988, qual jogo Choi Taek joga como profissional?', 'Baduk (go)', 'Xadrez|Futebol|Pingue-pongue', 'Baduk é o nome coreano do go, jogo de pedras pretas e brancas.'],
  ['Em Goblin, o que Sunny tem como negócio?', 'Um restaurante de frango frito', 'Uma floricultura|Uma livraria|Uma lavanderia', 'Eun-tak trabalha lá meio período.'],
  ['Em Boys Over Flowers, qual é o negócio da família de Geum Jan-di?', 'Uma lavanderia', 'Uma padaria|Um hotel|Uma joalheria', 'Ela vai parar numa escola de gente muito rica.'],
  ['Em Start-Up, Seo Dal-mi sonha em ser…', 'A Steve Jobs da Coreia, dona de uma empresa', 'Cantora de ópera|Atleta olímpica|Pilota de avião', 'A série se passa no Sandbox, um centro de startups.'],
  ['Em True Beauty, Lee Su-ho é…', 'O colega popular que descobre o segredo de Ju-gyeong', 'O professor de matemática|O irmão mais novo dela|O dono da escola', 'Su-ho é vivido por Cha Eun-woo.'],
  ['Em Bon Appétit, Your Majesty, Yeon Ji-young é…', 'Uma chef de cozinha francesa', 'Uma princesa|Uma médica|Uma detetive', 'Ela vai parar na era Joseon e cozinha para o rei.'],
]);
add('personagens', 'dificil', [
  ['Em Descendants of the Sun, qual é o código de rádio do capitão Yoo Si-jin?', 'Big Boss', 'Wolf|Eagle|Tiger', 'O sargento Seo Dae-young usa o código Wolf.'],
  ['Em Goblin, o Goblin se chama…', 'Kim Shin', 'Wang Yeo|Kim Tan|Gu Won', 'Ele foi um general da era Goryeo.'],
  ['Em Hotel del Luna, quem é o gerente humano do hotel?', 'Gu Chan-sung', 'Do Min-joon|Ri Jeong-hyeok|Han Ji-pyeong', 'Yeo Jin-goo interpreta Chan-sung.'],
  ['Em Extraordinary Attorney Woo, qual é o nome do escritório onde Woo trabalha?', 'Hanbada', 'Queens|Sandbox|Geumga', 'No Hanbada ela trabalha com colegas como Lee Jun-ho e Choi Su-yeon.'],
  ['Em Vincenzo, em que prédio moram os vizinhos que Vincenzo acaba defendendo?', 'Geumga Plaza', 'Green Home|Hotel King|Torre Namsan', 'Os moradores do Geumga Plaza viram uma família para ele.'],
  ['Em Moving, qual superpoder tem a mãe de Bong-seok, Lee Mi-hyun?', 'Sentidos superaguçados', 'Voar|Superforça|Teletransporte', 'Ela foi agente e consegue ouvir, ver e cheirar de longe.'],
  ['Em Twenty-Five Twenty-One, o que Baek Yi-jin vira depois de trabalhar entregando jornais?', 'Repórter', 'Esgrimista|Médico|Chef', 'A família dele perde tudo na crise de 1998.'],
  ['Em It’s Okay to Not Be Okay, o que Moon Sang-tae ama desenhar e colecionar?', 'Dinossauros', 'Carros|Baleias|Aviões', 'Ele é o irmão mais velho de Gang-tae e sonha ilustrar um livro.'],
  ['Em Queen of Tears, de que vila vem a família de Baek Hyun-woo?', 'Yongdu-ri', 'Gongjin|Ssangmun-dong|Itaewon', 'A família dele trabalha no campo e é muito unida.'],
  ['Em Reply 1988, em que bairro moram os amigos?', 'Ssangmun-dong', 'Gangnam|Itaewon|Myeongdong', 'Os cinco amigos moram no mesmo beco.'],
]);
add('personagens', 'expert', [
  ['Em Squid Game, qual é o número de Seong Gi-hun?', '456', '001|067|218', 'O 456 é o último número do jogo, que tem 456 participantes.'],
  ['Em Squid Game, qual é o número de Kang Sae-byeok?', '067', '456|001|199', 'Jung Ho-yeon interpreta Sae-byeok.'],
  ['Em Goblin, qual é o nome do Ceifador em sua vida passada?', 'Wang Yeo', 'Kim Shin|Lee Chang|Gu Won', 'Ele era um rei da era Goryeo.'],
  ['Em Lovely Runner, como se chama a fã que volta no tempo?', 'Im Sol', 'Na Hee-do|Ji Eun-tak|Yoon Se-ri', 'Sol volta a 2008, quando Sun-jae ainda estava no colégio.'],
  ['Em Crash Landing on You, como se chama a empresa de Yoon Se-ri?', 'Seri’s Choice', 'Queens Group|King Hotel|Sandbox', 'Ela é uma empresária muito bem-sucedida.'],
  ['Em My Love from the Star, como se chama a estrela vivida por Jun Ji-hyun?', 'Cheon Song-yi', 'Jang Man-wol|Hong Hae-in|Yoon Se-ri', 'Ela é uma atriz famosa e muito dramática.'],
  ['Em Business Proposal, que nome falso Shin Ha-ri usa no encontro às cegas?', 'Shin Geum-hui', 'Jin Young-seo|Cha Mu-hee|Kim Mi-so', 'Jin Young-seo é a amiga rica que deveria ir ao encontro.'],
  ['Em Hometown Cha-Cha-Cha, qual é o nome completo do “Chefe Hong”?', 'Hong Du-sik', 'Hong Ban-jang|Hong Gi-hun|Hong Chan-sung', 'Na vila, todos o chamam de Chefe Hong porque ele faz de tudo.'],
]);

// ---------------------------------------------------------------- Qual dorama é esse? (pela sinopse)
add('sinopse', 'facil', [
  ['Uma herdeira cai de parapente do outro lado da fronteira e é ajudada por um soldado. Qual é o dorama?', 'Crash Landing on You', 'Goblin|Vincenzo|Start-Up', 'O dorama de 2019–2020 tem Hyun Bin e Son Ye-jin.'],
  ['Uma moça com superforça vira guarda-costas do dono de uma empresa de games. Qual é o dorama?', 'Strong Woman Do Bong-soon', 'True Beauty|Moving|Full House', 'O dorama da JTBC é de 2017.'],
  ['Uma advogada autista e genial entra num grande escritório de advocacia. Qual é o dorama?', 'Extraordinary Attorney Woo', 'Vincenzo|Signal|Queen of Tears', 'A série tem 16 episódios e passou no canal ENA.'],
  ['Uma dentista de Seul se muda para uma vila na praia e conhece um faz-tudo. Qual é o dorama?', 'Hometown Cha-Cha-Cha', 'Hospital Playlist|Coffee Prince|King the Land', 'A vila fictícia se chama Gongjin.'],
  ['Uma secretária decide pedir demissão depois de 9 anos, e o chefe fica desesperado. Qual é o dorama?', 'What’s Wrong with Secretary Kim', 'Business Proposal|Start-Up|King the Land', 'O dorama de 2018 é baseado num webtoon.'],
  ['Uma chef francesa viaja no tempo e cozinha para um rei da Joseon. Qual é o dorama?', 'Bon Appétit, Your Majesty', 'Dae Jang Geum|Mr. Sunshine|Kingdom', 'A série de 2025 tem YoonA.'],
  ['Uma garota se disfarça de rapaz para trabalhar numa cafeteria. Qual é o dorama?', 'Coffee Prince', 'Full House|Hotel del Luna|Love Next Door', 'Coffee Prince (2007) tem Gong Yoo e Yoon Eun-hye.'],
  ['Um alienígena que vive na Terra há 400 anos se apaixona por uma atriz famosa. Qual é o dorama?', 'My Love from the Star', 'Goblin|Lovely Runner|Moving', 'O roteiro é de Park Ji-eun.'],
  ['Uma fã volta no tempo para salvar o cantor de quem ela gosta. Qual é o dorama?', 'Lovely Runner', 'Twenty-Five Twenty-One|Reply 1988|Start-Up', 'O cantor é Ryu Sun-jae, da banda Eclipse.'],
  ['Cinco amigos médicos trabalham no mesmo hospital e tocam juntos numa banda. Qual é o dorama?', 'Hospital Playlist', 'Signal|Start-Up|Itaewon Class', 'O hospital da série se chama Yulje.'],
]);
add('sinopse', 'medio', [
  ['Um rapaz abre um bar em Itaewon para recomeçar a vida e enfrentar uma grande empresa. Qual é o dorama?', 'Itaewon Class', 'Vincenzo|Reborn Rich|Start-Up', 'O bar se chama DanBam.'],
  ['Uma jovem esgrimista e um rapaz que perdeu tudo na crise de 1998 crescem juntos. Qual é o dorama?', 'Twenty-Five Twenty-One', 'Reply 1988|Our Beloved Summer|Weightlifting Fairy Kim Bok-joo', 'A crise do FMI de 1998 aparece na história.'],
  ['Um walkie-talkie liga um detetive do presente a um detetive do passado. Qual é o dorama?', 'Signal', 'Kingdom|Moving|Vincenzo', 'O roteiro é de Kim Eun-hee.'],
  ['Um casal que já é casado passa por uma grande crise e redescobre o amor. Qual é o dorama?', 'Queen of Tears', 'Full House|King the Land|Business Proposal', 'Queen of Tears é de 2024.'],
  ['Ex-namorados do colégio precisam gravar um novo documentário juntos. Qual é o dorama?', 'Our Beloved Summer', 'Start-Up|Love Next Door|Twenty-Five Twenty-One', 'O documentário do colégio deles viralizou anos depois.'],
  ['Jovens tentam abrir empresas de tecnologia num centro chamado Sandbox. Qual é o dorama?', 'Start-Up', 'Itaewon Class|Signal|King the Land', 'O dorama de 2020 tem Bae Suzy, Nam Joo-hyuk e Kim Seon-ho.'],
  ['Uma moça volta dos EUA e reencontra o “filho da amiga da mãe”, seu vizinho de infância. Qual é o dorama?', 'Love Next Door', 'Lovely Runner|Hometown Cha-Cha-Cha|Our Beloved Summer', 'Na Coreia existe a expressão “filho da amiga da mãe” para o rapaz perfeito que as mães elogiam.'],
  ['Uma dublê de cenas de ação e um executivo rico trocam de corpo. Qual é o dorama?', 'Secret Garden', 'Business Proposal|Full House|King the Land', 'Secret Garden (2010) tem Hyun Bin e Ha Ji-won e foi escrito por Kim Eun-sook.'],
  ['Uma cozinheira da corte vira a primeira médica real da Joseon. Qual é o dorama?', 'Dae Jang Geum', 'Mr. Sunshine|Kingdom|Moon Lovers', 'A história é inspirada numa figura que aparece nos registros históricos.'],
  ['Um herdeiro mimado e um grupo de amigos ricos, o F4, implicam com uma estudante pobre. Qual é o dorama?', 'Boys Over Flowers', 'The Heirs|True Beauty|Coffee Prince', 'Mas ela não se deixa intimidar!'],
]);
add('sinopse', 'dificil', [
  ['Uma moça dos dias de hoje acorda no corpo de alguém da era Goryeo. Qual é o dorama?', 'Moon Lovers: Scarlet Heart Ryeo', 'Mr. Sunshine|Alchemy of Souls|Kingdom', 'IU e Lee Joon-gi estrelam a série de 2016.'],
  ['Magos, troca de almas e um reino fictício chamado Daeho. Qual é o dorama?', 'Alchemy of Souls', 'Goblin|Hotel del Luna|Kingdom', 'O roteiro é das irmãs Hong.'],
  ['Um funcionário renasce como o neto caçula da família dona da empresa onde trabalhava. Qual é o dorama?', 'Reborn Rich', 'Vincenzo|Itaewon Class|Signal', 'Song Joong-ki estrela a série da JTBC.'],
  ['Uma mulher volta dez anos no tempo e decide mudar o próprio destino. Qual é o dorama?', 'Marry My Husband', 'Lovely Runner|Signal|Moon Lovers', 'Marry My Husband é de 2024, com Park Min-young.'],
  ['Famílias ricas fazem de tudo para colocar os filhos nas melhores universidades. Qual é o dorama?', 'SKY Castle', 'The Heirs|Boys Over Flowers|Start-Up', 'SKY são as iniciais das três universidades mais famosas da Coreia.'],
  ['Uma garota que solua sempre que mente decide virar repórter. Qual é o dorama?', 'Pinocchio', 'Signal|Start-Up|Hotel del Luna', 'Pinocchio (2014–2015) tem Lee Jong-suk e Park Shin-hye.'],
  ['Moradores de um prédio chamado Green Home enfrentam criaturas misteriosas. Qual é o dorama?', 'Sweet Home', 'Kingdom|Moving|Squid Game', 'Sweet Home é baseado num webtoon e saiu na Netflix.'],
  ['Uma levantadora de peso e um nadador se aproximam numa universidade de esportes. Qual é o dorama?', 'Weightlifting Fairy Kim Bok-joo', 'Twenty-Five Twenty-One|Start-Up|True Beauty', 'A série da MBC é de 2016–2017.'],
]);
add('sinopse', 'expert', [
  ['Um rapaz que nasceu na Joseon volta ao país como oficial da Marinha dos Estados Unidos. Qual é o dorama?', 'Mr. Sunshine', 'Kingdom|Moon Lovers|Dae Jang Geum', 'O roteiro é de Kim Eun-sook.'],
  ['Uma mecânica que não sente emoções direito encontra um gênio numa viagem a Dubai. Qual é o dorama?', 'Genie, Make a Wish', 'Hotel del Luna|Goblin|Can This Love Be Translated?', 'A série de 2025 tem Kim Woo-bin e Bae Suzy.'],
  ['Um intérprete que fala várias línguas acompanha uma estrela que grava um programa pelo mundo. Qual é o dorama?', 'Can This Love Be Translated?', 'Genie, Make a Wish|King the Land|Love Next Door', 'Estreou na Netflix em 16 de janeiro de 2026.'],
  ['Inspetores de um órgão fictício do governo vão às escolas para proteger os alunos e pôr ordem. Qual é o dorama?', 'Teach You a Lesson', 'SKY Castle|True Beauty|Signal', 'A série da Netflix de 2026 tem Kim Moo-yul e Lee Sung-min.'],
  ['Um primeiro amor perde a memória e reaparece anos depois com outro nome. Qual é o dorama clássico?', 'Winter Sonata', 'Full House|Coffee Prince|Boys Over Flowers', 'Winter Sonata é de 2002 e passou na KBS2.'],
  ['A vida de uma moça que sonhava ser poeta e do rapaz que a ama, na Jeju dos anos 1950 em diante. Qual é o dorama?', 'When Life Gives You Tangerines', 'Our Beloved Summer|Reply 1988|Hometown Cha-Cha-Cha', 'O roteiro é de Lim Sang-choon.'],
]);

// ---------------------------------------------------------------- Episódios: o que aconteceu?
add('episodios', 'facil', [
  ['Em Squid Game, qual é a primeira brincadeira dos jogadores?', 'Batatinha frita 1, 2, 3', 'Pega-pega|Amarelinha|Esconde-esconde', 'Uma boneca gigante vira a cabeça para ver quem se mexe.'],
  ['Quantos jogadores começam os jogos na primeira temporada de Squid Game?', '456', '100|12|1.000', 'Cada jogador recebe um número de 001 a 456.'],
  ['Em Business Proposal, quem aparece no encontro às cegas de Shin Ha-ri?', 'O chefe dela, dono da empresa', 'O irmão mais novo dela|Um cantor famoso|O professor da escola', 'Ela só queria ser rejeitada… e acabou diante do CEO Kang Tae-moo!'],
  ['Em Extraordinary Attorney Woo, que comida Woo Young-woo come quase todo dia?', 'Kimbap', 'Pizza|Hambúrguer|Sushi', 'A família dela tem uma lanchonete de kimbap.'],
  ['Em Goblin, Eun-tak consegue ver algo que quase ninguém vê. O quê?', 'Fantasmas', 'O futuro|Os pensamentos das pessoas|Cores invisíveis', 'Por isso ela também consegue ver o Goblin e o Ceifador.'],
  ['Em Crash Landing on You, por qual motivo Yoon Se-ri vai parar na Coreia do Norte?', 'Um vento forte leva o parapente dela', 'Ela pega o avião errado|Ela vai a uma festa|Ela é enviada como espiã', 'Uma ventania/tornado arrasta o parapente para o outro lado da fronteira.'],
  ['Em Lovely Runner, por que Im Sol volta no tempo?', 'Para salvar o ídolo Ryu Sun-jae', 'Para ganhar na loteria|Para conhecer o avô|Para mudar de escola', 'Ela volta para a época em que Sun-jae estava no colégio.'],
  ['Em Moving, o que Kim Bong-seok precisa esconder dos colegas?', 'Que ele consegue voar', 'Que ele é um príncipe|Que ele tem um irmão gêmeo|Que ele é um robô', 'A mãe dele pede segredo para protegê-lo.'],
  ['Em Hospital Playlist, o que os cinco amigos médicos fazem juntos fora do hospital?', 'Tocam numa banda', 'Jogam futebol|Cozinham num restaurante|Fazem mágica', 'Os atores aprenderam a tocar e cantar de verdade para a série.'],
  ['Em Genie, Make a Wish, quantos desejos o gênio concede?', 'Três', 'Um|Dez|Cem', 'Como nas histórias clássicas de gênio da lâmpada.'],
  ['Em What’s Wrong with Secretary Kim, o que Kim Mi-so anuncia logo no começo?', 'Que vai pedir demissão', 'Que vai se casar|Que ganhou na loteria|Que vai virar atriz', 'O chefe dela, Lee Young-joon, não aceita perder a secretária perfeita.'],
  ['Em Reply 1988, qual grande evento esportivo acontece em Seul no ano da série?', 'As Olimpíadas', 'A Copa do Mundo|O Pan-Americano|A Fórmula 1', 'Os Jogos Olímpicos de Seul foram em 1988.'],
  ['Em Coffee Prince, o que Go Eun-chan faz para conseguir o emprego na cafeteria?', 'Se passa por rapaz', 'Inventa um café novo|Compra a cafeteria|Canta numa audição', 'A cafeteria só contratava rapazes.'],
  ['Em Dae Jang Geum, onde Jang-geum começa a trabalhar no palácio?', 'Na cozinha real', 'No exército|Na biblioteca|No jardim', 'Depois ela estuda medicina e vira médica da corte.'],
]);
add('episodios', 'medio', [
  ['Em Squid Game, qual forma Gi-hun escolhe no desafio do dalgona?', 'Guarda-chuva', 'Círculo|Triângulo|Estrela', 'O guarda-chuva era a forma mais difícil de recortar.'],
  ['Em Goblin, como Eun-tak chama o Goblin sem querer?', 'Soprando uma vela', 'Batendo palmas|Tocando um sino|Assobiando', 'Qualquer vela apagada por ela faz o Goblin aparecer.'],
  ['Em Goblin, quem é a única pessoa capaz de tirar a espada do peito do Goblin?', 'A noiva do Goblin', 'O Ceifador|O rei|O sobrinho dele', 'Por isso a noiva é tão importante na história.'],
  ['Em Crash Landing on You, qual instrumento Ri Jeong-hyeok toca?', 'Piano', 'Violão|Bateria|Violino', 'A música dele está ligada a um encontro do passado.'],
  ['Em Descendants of the Sun, onde fica a base da missão de paz do capitão Yoo Si-jin?', 'Em Uruk, um país fictício', 'Em Paris|Em Seul|No Japão', 'Uruk foi criado para a série; parte das cenas foi gravada na Grécia.'],
  ['Em Reply 1988, qual é o grande mistério que a série guarda até o fim?', 'Quem vai ser o marido de Deok-sun', 'Quem roubou um tesouro|Quem é o espião do bairro|Quem ganhou a loteria', 'Os fãs se dividiram entre torcer por Jung-hwan e por Taek.'],
  ['Em My Love from the Star, o que Cheon Song-yi diz que combina com o dia da primeira neve?', 'Frango frito com cerveja', 'Sorvete de morango|Sopa de algas|Pizza de queijo', 'A fala fez o “chimaek” virar moda na China.'],
  ['Em My Love from the Star, em que época Do Min-joon chegou à Terra?', 'Na era Joseon, há 400 anos', 'Nos anos 1990|Na época dos dinossauros|Em 2050', 'Ele quase não envelhece desde então.'],
  ['Em Business Proposal, o que Ha-ri planeja fazer no encontro às cegas?', 'Se comportar mal para ser rejeitada', 'Pedir o rapaz em casamento|Vender um produto|Entrevistar o rapaz', 'Ela estava no lugar da amiga, que não queria ir.'],
  ['Em Boys Over Flowers, o que o F4 entrega a quem eles querem perseguir na escola?', 'Um cartão vermelho', 'Uma flor branca|Uma carta de amor|Um bilhete dourado', 'Jan-di recebe o cartão vermelho, mas enfrenta o grupo.'],
  ['Em Queen of Tears, qual é a situação de Hyun-woo e Hae-in no começo da série?', 'Já são casados', 'Ainda não se conhecem|São irmãos|São vizinhos de infância', 'O dorama começa depois do casamento, o que é raro.'],
  ['Em Moving, o que Bong-seok carrega na mochila para não sair voando?', 'Pesos (anilhas)', 'Pedras preciosas|Livros de receita|Um guarda-chuva', 'Ele também usa outros pesos para ficar no chão.'],
  ['Em When Life Gives You Tangerines, qual é o sonho de Ae-sun?', 'Ser poeta', 'Ser astronauta|Ser cantora de rock|Ser pilota de corrida', 'A série acompanha a vida dela em Jeju por várias décadas.'],
  ['Em Lovely Runner, como Sun-jae vê Im Sol pela primeira vez?', 'Na chuva, com um guarda-chuva amarelo', 'Num show lotado|Numa partida de futebol|Num voo de avião', 'O amarelo é a cor que representa Sol na série.'],
  ['Em Full House, por que Han Ji-eun perde a casa dela?', 'Os amigos a enganam e vendem a casa', 'Ela perde num jogo de cartas|Um furacão leva a casa|Ela troca por um carro', 'Para recuperar a casa, ela aceita um casamento de mentira com Lee Young-jae.'],
  ['Em King the Land, o que Gu Won não suporta e causa o primeiro conflito com Sa-rang?', 'Sorrisos falsos', 'Barulho de chuva|Comida apimentada|Música alta', 'Sa-rang é conhecida justamente pelo sorriso no trabalho.'],
  ['Em Reply 1988, por que Deok-sun fica chateada no próprio aniversário?', 'A família comemora junto com o aniversário da irmã', 'Ninguém aparece|O bolo cai no chão|Chove muito', 'Ela é a filha do meio e sente que fica de lado.'],
  ['Em Extraordinary Attorney Woo, o que há de especial no nome Woo Young-woo?', 'Lido de trás para frente, é igual', 'É o nome de uma baleia|É o nome de um rei|Tem só uma letra', 'Ela adora se apresentar explicando isso.'],
]);
add('episodios', 'dificil', [
  ['Em Squid Game, o que Gi-hun faz para soltar a forma do dalgona sem quebrar?', 'Lambe o verso do biscoito', 'Usa uma tesoura|Esquenta no fogo|Joga água gelada', 'O açúcar derrete com a saliva e a forma se solta.'],
  ['Em Squid Game, que jogo o recrutador propõe a Gi-hun na estação de metrô?', 'Ddakji (virar o papel dobrado)', 'Jokenpô|Damas|Bolinha de gude', 'O recrutador é vivido por Gong Yoo, numa participação especial.'],
  ['Qual destas brincadeiras NÃO aparece como jogo na primeira temporada de Squid Game?', 'Futebol', 'Cabo de guerra|Bolinhas de gude|Batatinha frita 1, 2, 3', 'A temporada também tem o desafio do dalgona e a ponte de vidro.'],
  ['Em Crash Landing on You, onde Se-ri e Jeong-hyeok já tinham se cruzado sem saber?', 'Na Suíça', 'No Japão|Em Paris|Em Nova York', 'As cenas foram gravadas na ponte de Sigriswil e no píer de Iseltwald.'],
  ['Em Descendants of the Sun, que desastre atinge o país de Uruk?', 'Um terremoto', 'Uma nevasca|Um vulcão|Uma enchente de chocolate', 'Os médicos e soldados trabalham juntos para ajudar as vítimas.'],
  ['Em Reply 1988, o que Deok-sun faz no desfile da abertura das Olimpíadas?', 'Carrega a placa com o nome de um país', 'Acende a pira olímpica|Canta o hino|Corre a maratona', 'É uma das cenas mais lembradas do primeiro episódio.'],
  ['Em Extraordinary Attorney Woo, como Lee Jun-ho ajuda Woo a passar pela porta giratória?', 'Contando um ritmo, como numa valsa', 'Empurrando a porta com força|Carregando ela no colo|Desligando a porta', 'A cena ficou famosa pelo carinho e pela paciência dele.'],
  ['Em Lovely Runner, qual esporte Ryu Sun-jae praticava no colégio?', 'Natação', 'Beisebol|Esgrima|Basquete', 'Antes de virar cantor, ele era nadador.'],
  ['Em Hotel del Luna, Jang Man-wol está ligada a quê?', 'A uma árvore misteriosa', 'A um anel mágico|A um espelho|A um barco', 'Ela cuida do hotel há mais de mil anos.'],
  ['Em Vincenzo, por que Vincenzo volta da Itália para a Coreia?', 'Para recuperar ouro escondido sob o prédio Geumga Plaza', 'Para abrir uma pizzaria|Para disputar uma Olimpíada|Para cantar num festival', 'Os planos mudam quando ele conhece os moradores.'],
  ['Em Twenty-Five Twenty-One, por que Na Hee-do muda de escola?', 'O time de esgrima da escola dela acaba', 'Ela é expulsa|Ela se muda para o Japão|Ela quer estudar música', 'Ela vai para a escola da sua ídola, a esgrimista Ko Yu-rim.'],
  ['Em Our Beloved Summer, por que Choi Ung e Kook Yeon-su foram filmados no colégio?', 'Ele era o último da turma e ela, a primeira', 'Eles eram gêmeos|Eles ganharam um concurso de dança|Eles eram atores mirins', 'O documentário mostrava os dois convivendo por um mês.'],
  ['Em Winter Sonata, o que acontece com Joon-sang?', 'Ele perde a memória', 'Ele vira um fantasma|Ele ganha superpoderes|Ele vira rei', 'Anos depois, Yu-jin reencontra alguém igualzinho a ele.'],
  ['Em When Life Gives You Tangerines, qual é a profissão da mãe de Ae-sun?', 'Haenyeo, mergulhadora de Jeju', 'Professora|Pilota|Dona de hotel', 'As haenyeo mergulham no mar para pescar frutos do mar.'],
  ['Em Kingdom, o príncipe Lee Chang investiga…', 'Uma praga misteriosa no reino', 'O sumiço de um dragão|Uma competição de culinária|Um tesouro pirata', 'A série mistura história da Joseon com suspense.'],
  ['Em Goblin, para onde o Goblin leva Eun-tak ao atravessar uma porta?', 'Para o Canadá', 'Para o Brasil|Para a Lua|Para o Egito', 'As cenas foram gravadas na cidade de Quebec.'],
]);
add('episodios', 'expert', [
  ['Em Reply 1988, com quem Deok-sun se casa?', 'Choi Taek', 'Kim Jung-hwan|Sung Sun-woo|Ryu Dong-ryong', 'A revelação no fim da série deixou metade dos fãs feliz e metade arrasada.'],
  ['Em Signal, a que horas o walkie-talkie funciona?', '23h23', '12h00|7h15|3h33', 'O horário se repete em todos os contatos entre os detetives.'],
  ['Em Lovely Runner, para que ano Im Sol volta no tempo?', '2008', '1988|1998|2020', 'Em 2008, Sun-jae ainda estava no colégio, antes da fama.'],
  ['Em Lovely Runner, que objeto leva Sol de volta no tempo?', 'Um relógio de pulso', 'Um celular velho|Um guarda-chuva|Um disco de vinil', 'O relógio tem um papel especial na história dos dois.'],
  ['Em Winter Sonata, com que nome Joon-sang reaparece anos depois?', 'Lee Min-hyung', 'Kim Shin|Gu Jun-pyo|Do Min-joon', 'Choi Ji-woo vive Yu-jin, o primeiro amor dele.'],
  ['Em Squid Game, qual é o prêmio total em jogo na primeira temporada?', '45,6 bilhões de wons', '1 milhão de dólares|456 wons|10 mil reais', 'São 100 milhões de wons por jogador, vezes 456.'],
  ['Em Start-Up, quem escrevia de verdade as cartas que Dal-mi recebia na adolescência?', 'Han Ji-pyeong', 'Nam Do-san|O avô dela|A irmã dela', 'Ele assinava com o nome de Nam Do-san.'],
  ['Em Goblin, há quantos anos (mais ou menos) o Goblin vive?', 'Mais de 900 anos', '50 anos|200 anos|5.000 anos', 'Ele foi um general da era Goryeo.'],
  ['Em Descendants of the Sun, qual é o código de rádio do sargento Seo Dae-young?', 'Wolf', 'Big Boss|Snake|Falcon', 'O capitão Yoo Si-jin é o Big Boss.'],
  ['Em Twenty-Five Twenty-One, que crise econômica muda a vida de Baek Yi-jin?', 'A crise do FMI de 1997–1998', 'A crise de 1929|A pandemia de 2020|A crise do petróleo de 1973', 'A família dele perde a empresa e se separa.'],
  ['Em Squid Game, em que data estreou a segunda temporada?', '26 de dezembro de 2024', '17 de setembro de 2021|27 de junho de 2025|1º de janeiro de 2023', 'A terceira e última temporada chegou em 27 de junho de 2025.'],
  ['Em It’s Okay to Not Be Okay, onde Moon Gang-tae trabalha?', 'Num hospital psiquiátrico, como cuidador', 'Numa padaria|Num navio|Numa escola de dança', 'Ele e o irmão Sang-tae mudam de cidade muitas vezes.'],
  ['Em Bon Appétit, Your Majesty, para quem a chef Yeon Ji-young cozinha na Joseon?', 'Para o rei Yi Heon', 'Para um pirata|Para um general japonês|Para uma princesa chinesa', 'O rei tem fama de temido, mas se rende à comida dela.'],
  ['Em Hometown Cha-Cha-Cha, por que todos chamam Hong Du-sik de “Chefe Hong”?', 'Porque ele faz todo tipo de bico na vila', 'Porque ele é o prefeito|Porque ele é chef de cozinha|Porque ele é o dono do banco', 'Ele ajuda em tudo, de consertos a leilões de peixe.'],
]);

// ---------------------------------------------------------------- Figurinos: que roupa era?
add('figurinos', 'facil', [
  ['Em Squid Game, que roupa os jogadores usam?', 'Agasalho verde com número', 'Uniforme escolar azul|Terno preto|Fantasia de palhaço', 'Cada agasalho tem o número do jogador.'],
  ['Em Squid Game, de que cor é o macacão dos guardas?', 'Rosa', 'Verde|Branco|Amarelo', 'Os guardas usam também máscaras pretas com símbolos.'],
  ['Em Descendants of the Sun, que roupa o capitão Yoo Si-jin usa no trabalho?', 'Uniforme militar camuflado', 'Jaleco de médico|Avental de cozinheiro|Roupa de astronauta', 'Ele é capitão das forças especiais.'],
  ['Em Descendants of the Sun, o que Kang Mo-yeon veste no hospital?', 'Jaleco de médica', 'Farda militar|Hanbok de festa|Roupa de mergulho', 'Ela é cirurgiã.'],
  ['Como se chama a roupa tradicional coreana que aparece nos dramas históricos?', 'Hanbok', 'Quimono|Sári|Poncho', 'O quimono é japonês; o hanbok é coreano.'],
  ['Em Twenty-Five Twenty-One, que roupa Na Hee-do usa nas competições?', 'Uniforme branco de esgrima com máscara', 'Maiô de natação|Quimono de judô|Roupa de bailarina', 'Na esgrima, a roupa branca ajuda a marcar os toques.'],
  ['Em True Beauty, o que transforma o visual de Lim Ju-gyeong na escola?', 'Maquiagem', 'Uma peruca mágica|Um uniforme novo|Uma coroa', 'Ela aprendeu maquiagem vendo vídeos na internet.'],
  ['Em muitos doramas escolares, que roupa os alunos usam?', 'Uniforme escolar', 'Pijama|Fantasia|Roupa de mergulho', 'O uniforme escolar é comum nas escolas da Coreia do Sul.'],
  ['Em Hospital Playlist, que roupa os médicos usam no trabalho?', 'Jaleco ou roupa de cirurgia', 'Terno de festa|Fantasia de super-herói|Hanbok', 'Os cinco amigos trabalham no Hospital Yulje.'],
  ['Em Coffee Prince, como Go Eun-chan se veste para trabalhar na cafeteria?', 'Com roupas de rapaz e cabelo curto', 'Com vestido de princesa|Com fantasia de urso|Com farda militar', 'Assim ela consegue o emprego, que era só para rapazes.'],
]);
add('figurinos', 'medio', [
  ['Em Squid Game, quais símbolos aparecem nas máscaras dos guardas?', 'Círculo, triângulo e quadrado', 'Estrela, lua e sol|Coração, ouros e espadas|Letras A, B e C', 'Os mesmos símbolos aparecem no cartão do recrutador.'],
  ['Em Squid Game, como é a roupa da boneca gigante da primeira brincadeira?', 'Vestido laranja e blusa amarela', 'Macacão verde|Terno preto|Hanbok vermelho', 'A boneca virou um dos símbolos da série.'],
  ['Em Goblin, que peça marcou o visual de Ji Eun-tak?', 'Um cachecol vermelho', 'Um chapéu de palha|Uma capa azul|Botas de chuva amarelas', 'Kim Go-eun ficou conhecida como a “garota do cachecol vermelho”.'],
  ['Em Goblin, como o Ceifador costuma se vestir?', 'Todo de preto, com chapéu', 'De branco, com coroa|De verde, com boné|De pijama listrado', 'O visual sério combina com o trabalho de guiar as almas.'],
  ['Em Crash Landing on You, que roupa Ri Jeong-hyeok usa?', 'Farda do exército norte-coreano', 'Roupa de astronauta|Terno italiano|Uniforme de garçom', 'Ele é capitão do exército.'],
  ['Em Vincenzo, qual é o visual marcante de Vincenzo Cassano?', 'Ternos elegantes', 'Agasalho esportivo|Macacão de mecânico|Fantasia de pirata', 'Ele chega da Itália sempre impecável.'],
  ['Em Kingdom, que peça de roupa virou mania entre fãs do mundo todo?', 'O chapéu tradicional gat', 'O tênis branco|O cachecol vermelho|A jaqueta jeans', 'Muita gente comprou o chapéu depois de ver a série.'],
  ['Em Extraordinary Attorney Woo, que acessório Woo Young-woo usa para se proteger do barulho?', 'Fones de ouvido', 'Óculos de sol|Chapéu de palha|Luvas', 'Os fones que ela usa chegaram a esgotar na Coreia.'],
  ['Em Hotel del Luna, o que chamava a atenção no visual de Jang Man-wol?', 'Roupas luxuosas e diferentes em cada cena', 'Sempre o mesmo uniforme|Pijama de bichinho|Roupa de esgrima', 'Os figurinos da IU no dorama foram muito comentados.'],
  ['Em Itaewon Class, qual parte do visual de Park Sae-ro-yi ficou famosa?', 'O corte de cabelo “de castanha”', 'A barba comprida|O chapéu de cowboy|Os óculos coloridos', 'O corte reto virou marca do personagem.'],
  ['Em Moving, o que Bong-seok carrega nas costas o tempo todo?', 'Uma mochila pesada', 'Uma guitarra|Um paraquedas|Uma prancha de surfe', 'O peso ajuda a mantê-lo no chão.'],
  ['Em Lovely Runner, que objeto amarelo marca o primeiro encontro de Sol e Sun-jae?', 'Um guarda-chuva', 'Uma bicicleta|Uma capa de chuva|Um balão', 'O amarelo representa Sol na série.'],
  ['Em Squid Game, como se veste o Líder (Front Man)?', 'De preto, com máscara', 'De rosa, sem máscara|De verde, com número|De branco, com coroa', 'Ele comanda os guardas de macacão rosa.'],
  ['Em Dae Jang Geum, que roupa usam as cozinheiras do palácio?', 'Hanbok', 'Avental de lanchonete|Uniforme escolar|Quimono', 'A série mostra a cozinha da corte da Joseon.'],
  ['Em King the Land, que roupa Cheon Sa-rang usa no trabalho?', 'O uniforme de funcionária do hotel', 'Roupa de esgrima|Jaleco de médica|Roupa de mergulho', 'Ela trabalha no Hotel King.'],
  ['Em Business Proposal, como Ha-ri se veste no encontro às cegas para ser rejeitada?', 'Com um visual exagerado de “mulher fatal”', 'De noiva|De palhaço|Com o uniforme da empresa', 'O plano era assustar o pretendente… que era o chefe dela!'],
  ['Em que festas coreanas é comum vestir hanbok?', 'Seollal e Chuseok', 'Natal e Páscoa|Halloween e Carnaval|Dia dos Namorados e Dia do Pepero', 'Seollal é o Ano-Novo lunar e Chuseok, a festa da colheita.'],
]);
add('figurinos', 'dificil', [
  ['Em Mr. Sunshine, que farda Eugene Choi usa?', 'De fuzileiro naval dos Estados Unidos', 'Do exército japonês|De bombeiro|De marinheiro pirata', 'Ele volta à Joseon como oficial americano.'],
  ['Em Mr. Sunshine, que roupa Go Ae-shin usa no dia a dia de moça nobre?', 'Hanbok', 'Vestido de baile europeu|Farda militar|Jaqueta de couro', 'Escondida, ela vive outra vida bem mais arriscada.'],
  ['Em Goblin, qual peça de roupa Kim Shin usa muito nos dias atuais?', 'Sobretudos compridos', 'Bermudas|Macacões|Agasalhos esportivos', 'O visual elegante combina com o goblin de 900 anos.'],
  ['Em Goblin, o que Kim Shin vestia nas lembranças da era Goryeo?', 'Armadura de general', 'Roupa de mergulho|Terno moderno|Uniforme escolar', 'Ele foi um general antes de virar goblin.'],
  ['Em Squid Game, como se veste o recrutador vivido por Gong Yoo?', 'De terno', 'De agasalho verde|De macacão rosa|De hanbok', 'Ele carrega cartões com círculo, triângulo e quadrado.'],
  ['Em Squid Game, o que aparece escrito no agasalho de cada jogador?', 'O número dele', 'O nome da mãe|A cidade natal|O signo', 'Gi-hun é o 456.'],
  ['Como se chama o chapéu tradicional preto, de abas largas, dos homens da Joseon?', 'Gat', 'Hanbok|Sombrero|Kimono', 'O gat aparece em sageuks como Kingdom e Mr. Sunshine.'],
  ['Na sauna coletiva coreana (jjimjilbang), como os personagens dos doramas costumam enrolar a toalha na cabeça?', 'Em forma de “cabeça de carneirinho”', 'Em forma de turbante gigante|Em forma de coroa|Em forma de laço', 'O penteado de toalha se chama yangmeori.'],
  ['Em When Life Gives You Tangerines, que roupa a mãe de Ae-sun usa para trabalhar?', 'Roupa de mergulho de haenyeo', 'Jaleco de médica|Uniforme de piloto|Terno de advogada', 'As haenyeo são mergulhadoras de Jeju.'],
  ['Em Queen of Tears, por que Hong Hae-in sempre aparece com roupas de grife?', 'Ela dirige a loja de departamentos do grupo da família', 'Ela é modelo de passarela|Ela ganhou um concurso|Ela trabalha numa costureira', 'Ela é chamada de “rainha das lojas de departamento”.'],
  ['Em Extraordinary Attorney Woo, por que Woo usa fones de ouvido em lugares cheios?', 'Para diminuir os barulhos que a incomodam', 'Para ouvir aulas de inglês|Para falar com a mãe|Para disfarçar', 'Ela também gosta de ouvir sons de baleias.'],
  ['Em Lovely Runner, qual cor representa Im Sol na série?', 'Amarelo', 'Roxo|Preto|Verde', 'O amarelo aparece no guarda-chuva e em vários detalhes.'],
]);
add('figurinos', 'expert', [
  ['Em Squid Game, o que indica o símbolo na máscara de cada guarda?', 'A função dele: círculo, triângulo ou quadrado', 'A cidade onde ele nasceu|O time de futebol dele|O dia do aniversário', 'O quadrado fica acima do triângulo, que fica acima do círculo.'],
  ['Em Mr. Sunshine, como Go Ae-shin se disfarça quando age escondida?', 'Roupa preta e o rosto coberto', 'Fantasia de urso|Vestido de noiva|Farda americana', 'De dia, ela é uma moça nobre de hanbok.'],
  ['Qual acessório de Woo Young-woo esgotou nas lojas da Coreia por causa da série?', 'Os fones de ouvido com cancelamento de ruído', 'O cachecol de baleia|O relógio dourado|O chapéu de feltro', 'A procura foi maior que a oferta em 2022.'],
  ['Em Moving, o que Bong-seok coloca na mochila, segundo a série?', 'Anilhas de academia', 'Tijolos de ouro|Livros de magia|Garrafas de soju', 'Ele treina para controlar o poder.'],
  ['Qual destes símbolos NÃO aparece nas máscaras dos guardas de Squid Game?', 'Estrela', 'Círculo|Triângulo|Quadrado', 'A estrela é uma das formas do desafio do dalgona, não das máscaras.'],
]);

// ---------------------------------------------------------------- Comidas e cultura
add('cultura', 'facil', [
  ['Qual destas comidas é feita de acelga fermentada e apimentada?', 'Kimchi', 'Sushi|Taco|Pizza', 'O kimchi acompanha quase todas as refeições na Coreia.'],
  ['O que é tteokbokki?', 'Bolinhos de arroz num molho vermelho picante', 'Sorvete de feijão|Peixe cru|Pão de queijo', 'É um lanche de rua muito comum nos doramas.'],
  ['Qual destas comidas aparece enrolada em alga, com arroz e recheio?', 'Kimbap', 'Lasanha|Hambúrguer|Crepe', 'É a comida favorita de Woo Young-woo.'],
  ['Que macarrão instantâneo os personagens comem a toda hora nos doramas?', 'Ramyeon', 'Espaguete|Yakissoba de feira|Miojo de chocolate', 'Muitas vezes eles comem direto na panelinha, usando a tampa como prato.'],
  ['O que quer dizer “chimaek”?', 'Frango frito com cerveja', 'Arroz com feijão|Chá com bolo|Sopa com pão', 'Vem de chicken (frango) + maekju (cerveja).'],
  ['Como os coreanos costumam cumprimentar alguém com respeito?', 'Curvando o corpo', 'Batendo palmas|Dando três beijos|Tirando o chapéu e pulando', 'Quanto mais respeito, mais a pessoa se curva.'],
  ['O que se faz ao entrar numa casa coreana?', 'Tirar os sapatos', 'Tocar a campainha três vezes|Plantar uma árvore|Cantar uma música', 'Por isso tantas cenas mostram sapatos na entrada.'],
  ['O que é bibimbap?', 'Arroz misturado com legumes, carne e ovo', 'Um tipo de bolo|Uma dança|Uma bebida gelada', 'Bibim quer dizer “misturado” e bap, “arroz”.'],
  ['Que doce de açúcar ficou famoso no mundo todo por causa de Squid Game?', 'Dalgona', 'Brigadeiro|Algodão-doce|Pirulito de morango', 'É preciso recortar a forma desenhada sem quebrar.'],
  ['Que sopa os coreanos tomam no dia do aniversário?', 'Sopa de algas (miyeok-guk)', 'Sopa de tomate|Canja de galinha|Sopa de cebola', 'A tradição lembra a sopa que as mães tomam depois do parto.'],
]);
add('cultura', 'medio', [
  ['Qual é a bebida coreana famosa que vem numa garrafinha verde?', 'Soju', 'Saquê|Tequila|Vodca', 'Nos doramas, os adultos brindam com soju em barraquinhas de rua.'],
  ['O que é samgyeopsal?', 'Barriga de porco assada na grelha da mesa', 'Peixe frito|Sorvete de chá verde|Panqueca doce', 'Come-se enrolado em folhas de alface.'],
  ['Como se chama o Ano-Novo lunar coreano?', 'Seollal', 'Chuseok|Hanbok|Kimjang', 'Nessa data as famílias se reúnem e as crianças se curvam aos mais velhos.'],
  ['Como se chama a festa da colheita na Coreia?', 'Chuseok', 'Seollal|Bibimbap|Hallyu', 'No Chuseok se come songpyeon, um bolinho de arroz em formato de meia-lua.'],
  ['O que é jajangmyeon?', 'Macarrão com molho preto de feijão', 'Macarrão com molho de tomate|Arroz doce|Pão recheado', 'É o delivery clássico dos doramas.'],
  ['O que é um noraebang?', 'Uma sala de karaokê', 'Uma sauna|Uma padaria|Uma escola de dança', 'Os amigos alugam salinhas para cantar juntos.'],
  ['O que é um jjimjilbang?', 'Uma sauna coletiva', 'Um restaurante de frango|Um templo|Um parque', 'Lá as pessoas descansam, comem ovos cozidos e conversam.'],
  ['Como se chama o mutirão de preparar kimchi para o inverno?', 'Kimjang', 'Chuseok|Seollal|Aegyo', 'O kimjang é Patrimônio Cultural Imaterial da UNESCO.'],
  ['O que é bungeoppang?', 'Um bolinho em forma de peixe recheado de feijão doce', 'Um peixe cru|Um biscoito salgado|Uma sopa de peixe', 'É um lanche de inverno vendido na rua.'],
  ['O que é a “Hallyu”?', 'A onda coreana: o sucesso da cultura pop da Coreia pelo mundo', 'Um tipo de kimchi|Uma dança tradicional|Um prêmio de TV', 'Doramas, K-pop e comida coreana fazem parte da Hallyu.'],
  ['O que é aegyo?', 'Um jeito fofinho de falar e agir', 'Um prato apimentado|Uma luta tradicional|Um tipo de chapéu', 'Nos doramas, alguém sempre faz aegyo para conseguir um favor.'],
]);
add('cultura', 'dificil', [
  ['O que se come no Ano-Novo coreano, que simbolicamente “acrescenta um ano” de idade?', 'Tteokguk (sopa de bolinho de arroz)', 'Bibimbap|Bulgogi|Hotteok', 'Por isso se brincava que quem toma tteokguk fica um ano mais velho.'],
  ['Em que data a Coreia do Sul passou a usar oficialmente a idade internacional, deixando a “idade coreana”?', '28 de junho de 2023', '1º de janeiro de 2000|15 de agosto de 1945|25 de dezembro de 2010', 'Muitos coreanos ficaram “mais novos” de uma hora para outra.'],
  ['Na antiga “idade coreana”, quantos anos um bebê tinha ao nascer?', '1 ano', '0 ano|2 anos|9 meses', 'E todos ganhavam um ano a mais no Ano-Novo.'],
  ['O que é makgeolli?', 'Uma bebida de arroz, leitosa', 'Um macarrão gelado|Um tipo de kimchi|Uma panqueca', 'É servida em tigelinhas, muitas vezes com panqueca em dia de chuva.'],
  ['O que é samgyetang?', 'Sopa de frango com ginseng', 'Sorvete de feijão|Carne grelhada|Macarrão frio', 'Os coreanos tomam essa sopa quente nos dias mais quentes do verão.'],
  ['Que dia os solteiros coreanos “comemoram” comendo jajangmyeon?', 'O Dia Preto, 14 de abril', 'O Dia Branco, 14 de março|O Natal|O Chuseok', 'O macarrão de molho preto combina com o nome do dia.'],
  ['Quem criou o alfabeto coreano, o hangul?', 'O rei Sejong', 'O rei Taejo|O imperador Gojong|O general Yi Sun-sin', 'O hangul foi criado no século XV.'],
  ['O que são banchan?', 'Pequenos acompanhamentos servidos com a refeição', 'Sobremesas geladas|Bebidas quentes|Talheres de prata', 'Kimchi, brotos e legumes temperados são banchan.'],
  ['Ao beber diante de alguém mais velho, o que é educado fazer nos doramas?', 'Virar o rosto para o lado', 'Beber de olhos fechados|Bater o copo na mesa|Beber de pé', 'Também se serve e recebe a bebida com as duas mãos.'],
]);
add('cultura', 'expert', [
  ['O que se comemora na Coreia em 11 de novembro, com palitinhos de biscoito?', 'Dia do Pepero', 'Dia Preto|Seollal|Dia da Independência', 'A data 11/11 lembra os palitinhos.'],
  ['O que é songpyeon?', 'Bolinho de arroz em meia-lua comido no Chuseok', 'Sopa de Ano-Novo|Frango apimentado|Bebida de arroz', 'As famílias fazem os bolinhos juntas.'],
  ['Em que dia é o White Day, quando quem ganhou presente no Dia dos Namorados retribui?', '14 de março', '14 de abril|11 de novembro|25 de dezembro', 'Na Coreia, o Valentine’s Day é em 14 de fevereiro.'],
  ['De onde vem a tradição da sopa de algas no aniversário?', 'Da sopa que as mães tomam depois do parto', 'De uma lenda de pescadores|De um rei que odiava bolo|De um concurso de culinária', 'Tomar a sopa no aniversário é lembrar da mãe.'],
]);

// ---------------------------------------------------------------- Palavras em coreano
add('coreano', 'facil', [
  ['O que quer dizer “saranghae”?', 'Eu te amo', 'Bom dia|Obrigado|Tchau', 'É a declaração mais famosa dos doramas.'],
  ['O que quer dizer “annyeong”?', 'Oi / tchau', 'Eu te amo|Desculpa|Estou com fome', 'É um cumprimento informal, entre amigos.'],
  ['O que quer dizer “gomawo”?', 'Obrigado', 'Socorro|Te amo|Vamos', 'A forma mais educada é “kamsahamnida”.'],
  ['Como uma moça chama um rapaz mais velho de quem é próxima?', 'Oppa', 'Unnie|Noona|Hyung', 'Oppa quer dizer “irmão mais velho”, dito por uma moça.'],
  ['Como uma moça chama uma amiga ou irmã mais velha?', 'Unnie', 'Oppa|Hyung|Sunbae', 'Os rapazes usam “noona” para uma moça mais velha.'],
  ['O que quer dizer “daebak”?', 'Incrível!', 'Que pena|Boa noite|Silêncio', 'É dito quando algo é sensacional.'],
  ['O que se grita para dar força a alguém?', 'Hwaiting!', 'Saranghae!|Annyeong!|Aigoo!', 'Vem do inglês “fighting” e quer dizer “vai lá, força!”.'],
  ['O que quer dizer “jinjja?”', 'Sério? / De verdade?', 'Estou com sono|Vamos comer|Que frio', 'É uma das palavras mais ouvidas nos doramas.'],
  ['O que quer dizer “mianhae”?', 'Desculpa', 'Obrigado|Parabéns|Te amo', 'A forma mais formal é “joesonghamnida”.'],
]);
add('coreano', 'medio', [
  ['Como um rapaz chama uma moça mais velha de quem é próximo?', 'Noona', 'Oppa|Unnie|Hyung', 'O “noona romance” é quando a moça é mais velha que o rapaz.'],
  ['Como um rapaz chama um rapaz mais velho de quem é próximo?', 'Hyung', 'Oppa|Noona|Unnie', 'Hyung quer dizer “irmão mais velho”, dito por um rapaz.'],
  ['O que quer dizer “sunbae”?', 'Veterano (alguém que entrou antes na escola ou no trabalho)', 'Calouro|Professor|Vizinho', 'O contrário é “hoobae”, o mais novo na escola ou no trabalho.'],
  ['O que quer dizer “aigoo”?', 'Ai, ai! (suspiro de cansaço ou pena)', 'Viva!|Bom apetite|Até amanhã', 'Os mais velhos dizem “aigoo” o tempo todo nos doramas.'],
  ['O que quer dizer “gwaenchana”?', 'Tudo bem? / Está tudo bem', 'Estou com fome|Que delícia|Vá embora', 'Serve para perguntar e para responder.'],
  ['O que quer dizer “bogo sipeo”?', 'Estou com saudade', 'Estou com sono|Estou atrasado|Estou feliz', 'É uma frase que aparece muito nas cenas românticas.'],
  ['O que quer dizer “baegopa”?', 'Estou com fome', 'Estou com frio|Estou cansado|Estou apaixonado', '“Bae” é barriga e “gopa” vem de “ter fome”: a barriga está com fome!'],
  ['O que quer dizer “omo!”?', 'Minha nossa!', 'Obrigada!|Saúde!|Até logo!', 'É a reação clássica de surpresa.'],
  ['Como se chama o mais novo de um grupo?', 'Maknae', 'Sunbae|Oppa|Ajusshi', 'Nos grupos de K-pop também existe o maknae.'],
  ['O que quer dizer “ajumma”?', 'Senhora (mulher de meia-idade)', 'Princesa|Professora|Bebê', 'Para um senhor, diz-se “ajusshi”.'],
]);
add('coreano', 'dificil', [
  ['O que se diz antes de comer, agradecendo pela refeição?', 'Jal meokgesseumnida', 'Saranghae|Annyeonghi gaseyo|Hwaiting', 'Quer dizer algo como “vou comer bem”.'],
  ['O que quer dizer “mashisseoyo”?', 'Está gostoso', 'Está frio|Está caro|Está longe', 'Personagens sempre dizem isso de boca cheia.'],
  ['O que quer dizer “hoobae”?', 'Calouro / o mais novo na escola ou no trabalho', 'Veterano|Chefe|Avó', 'O contrário de hoobae é sunbae.'],
  ['O que quer dizer “halmeoni”?', 'Avó', 'Tia|Mãe|Professora', 'Avô é “harabeoji”.'],
  ['O que quer dizer “kaja!”?', 'Vamos!', 'Pare!|Cuidado!|Desculpe!', 'É dito por quem está puxando o outro para sair.'],
  ['Como se diz “sim” de forma educada em coreano?', 'Ne (ou ye)', 'Aniyo|Omo|Aigoo', '“Aniyo” quer dizer “não”.'],
  ['Como se chama o alfabeto coreano?', 'Hangul', 'Kanji|Hiragana|Pinyin', 'O hangul tem letras simples que se juntam em blocos.'],
  ['O que quer dizer “ajusshi”?', 'Senhor (homem de meia-idade)', 'Irmão mais novo|Príncipe|Aluno', 'Para uma senhora, diz-se “ajumma”.'],
]);
add('coreano', 'expert', [
  ['“Kamsahamnida” é a forma… de dizer “obrigado”.', 'Formal e educada', 'Infantil|Grosseira|Cantada', 'Entre amigos íntimos usa-se “gomawo”.'],
  ['O que quer dizer “aniyo”?', 'Não', 'Sim|Talvez|Obrigado', 'É a forma educada de dizer não.'],
  ['O que quer dizer “eomma”?', 'Mamãe', 'Vovó|Titia|Irmã', 'Papai é “appa”.'],
  ['Qual destas palavras é usada para chamar alguém de veterano no trabalho ou na escola?', 'Sunbae', 'Maknae|Hoobae|Noona', 'Nos doramas escolares, os calouros chamam os mais velhos de sunbae.'],
]);

// ---------------------------------------------------------------- Lugares
add('lugares', 'facil', [
  ['Em que ilha coreana se passa When Life Gives You Tangerines?', 'Jeju', 'Nami|Bali|Okinawa', 'Jeju é famosa pelas tangerinas e pelas mergulhadoras haenyeo.'],
  ['Qual é a capital da Coreia do Sul, onde se passam muitos doramas?', 'Seul', 'Busan|Tóquio|Pequim', 'O rio Han corta Seul e aparece em muitas cenas.'],
  ['Qual torre famosa de Seul tem milhares de cadeados do amor?', 'N Seoul Tower (Namsan)', 'Torre Eiffel|Big Ben|Torre de Pisa', 'Casais penduram cadeados lá no alto do monte Namsan.'],
  ['Em que país europeu foram gravadas cenas de Crash Landing on You?', 'Suíça', 'Itália|Portugal|Noruega', 'O píer de Iseltwald virou ponto turístico.'],
]);
add('lugares', 'medio', [
  ['Em que ilha foi gravado o clássico Winter Sonata?', 'Ilha Nami', 'Ilha de Jeju|Ilha de Páscoa|Ilha Grande', 'A ilha fica a cerca de 60 km de Seul e recebe fãs até hoje.'],
  ['Em que país foram gravadas as cenas de Goblin fora da Coreia?', 'Canadá (cidade de Quebec)', 'Brasil|Austrália|Egito', 'O Goblin abre uma porta e chega direto lá.'],
  ['Em Itaewon Class, em que bairro de Seul fica o bar DanBam?', 'Itaewon', 'Gangnam|Myeongdong|Hongdae', 'Itaewon é um bairro cheio de gente de vários países.'],
  ['Em que cidade foi gravada a vila fictícia de Gongjin, de Hometown Cha-Cha-Cha?', 'Pohang', 'Seul|Incheon|Daegu', 'As gravações foram no vilarejo de Cheongha.'],
  ['Qual vila de casas tradicionais coreanas (hanok) em Seul aparece em muitos doramas?', 'Bukchon Hanok Village', 'Copacabana|Montmartre|Times Square', 'As casinhas de telhado curvo ficam entre dois palácios.'],
  ['Qual é o nome do grande palácio real no centro de Seul?', 'Gyeongbokgung', 'Versalhes|Buckingham|Cidade Proibida', 'Visitantes de hanbok entram de graça no palácio.'],
]);
add('lugares', 'dificil', [
  ['Em que praia coreana fica o quebra-mar de Jumunjin, famoso por uma cena de Goblin?', 'Gangneung', 'Busan|Jeju|Incheon', 'Fãs vão até lá para tirar foto com flores, como na cena.'],
  ['Em Crash Landing on You, que lugar da Suíça aparece na cena do piano no lago?', 'O píer de Iseltwald', 'A Torre de Pisa|O Big Ben|O Coliseu', 'A cidade chegou a cobrar uma taxinha dos visitantes do píer.'],
  ['Em que ilha grega foi gravada a cena do navio na praia em Descendants of the Sun?', 'Zakynthos', 'Creta|Mykonos|Santorini', 'O país de Uruk é fictício; parte das cenas foi gravada na Grécia.'],
  ['Em que bairro de Seul se passa Reply 1988?', 'Ssangmun-dong', 'Itaewon|Gangnam|Insadong', 'É um bairro residencial do norte de Seul.'],
  ['Em Crash Landing on You, que ponte suíça aparece no primeiro “resgate” de Se-ri?', 'A ponte suspensa de Sigriswil', 'A Golden Gate|A ponte de Londres|A ponte Rio-Niterói', 'Ri Jeong-hyeok salva Se-ri ali sem saber quem ela era.'],
]);
add('lugares', 'expert', [
  ['A que distância (aproximada) de Seul fica a Ilha Nami?', 'Cerca de 60 km', 'Cerca de 600 km|Cerca de 6 km|Cerca de 6.000 km', 'Dá para ir e voltar no mesmo dia.'],
  ['Em que vilarejo de Pohang foram gravadas as cenas de Hometown Cha-Cha-Cha?', 'Cheongha', 'Ssangmun|Yongdu-ri|Gongjin', 'Gongjin é o nome fictício da vila na série.'],
  ['Em que país Vincenzo foi criado antes de voltar à Coreia?', 'Itália', 'França|Estados Unidos|Japão', 'Ele foi adotado por uma família italiana.'],
]);

// ---------------------------------------------------------------- Música (OSTs)
add('musica', 'facil', [
  ['O que quer dizer OST, nas músicas dos doramas?', 'Trilha sonora original', 'Orquestra sem tambor|Ônibus sem teto|Outra série também', 'Cada dorama lança várias músicas próprias, uma por semana.'],
  ['Em Lovely Runner, como se chama a banda de Ryu Sun-jae?', 'Eclipse', 'BTS|F4|Big Bang', 'A banda é fictícia, mas as músicas fizeram sucesso de verdade.'],
  ['IU, de Hotel del Luna, também é famosa como…', 'Cantora', 'Jogadora de futebol|Astronauta|Chef de cozinha', 'IU é uma das cantoras mais populares da Coreia.'],
  ['Em Hospital Playlist, o que os médicos fazem com a música?', 'Tocam e cantam numa banda', 'Só ouvem rádio|Dançam balé|Compõem óperas', 'O nome “Playlist” já dá a dica.'],
]);
add('musica', 'medio', [
  ['Quem canta “Stay With Me”, a primeira OST de Goblin?', 'Chanyeol (do EXO) e Punch', 'IU e Crush|BTS|Girls’ Generation', 'Foi a primeira música de Goblin a passar de 1 milhão de downloads.'],
  ['Quem cantou de verdade “Sudden Shower”, da banda Eclipse de Lovely Runner?', 'O ator Byeon Woo-seok', 'IU|Um robô|O diretor da série', 'Ele fez aulas de canto para o papel.'],
  ['Qual integrante do BTS cantou “Sweet Night” para Itaewon Class?', 'V', 'Jungkook|RM|Jin', 'V era amigo de Park Seo-joon, o protagonista.'],
  ['Qual música de Business Proposal virou hit, cantada pelo MeloMance?', 'Love, Maybe', 'Stay With Me|Sudden Shower|Sweet Night', 'A música toca nas cenas mais românticas do casal.'],
  ['Em Hospital Playlist, que música Jo Jung-suk canta e que voltou às paradas?', 'Aloha', 'Gangnam Style|Dynamite|Sorry Sorry', 'A versão da série é um cover de uma música antiga do grupo Cool.'],
  ['Qual cantora gravou “Give You My Heart” para Crash Landing on You?', 'IU', 'Taeyeon|Ailee|Punch', 'A balada toca em momentos marcantes do casal.'],
]);
add('musica', 'dificil', [
  ['Qual cantora do Girls’ Generation gravou “All About You” para Hotel del Luna?', 'Taeyeon', 'YoonA|Tiffany|Sunny', 'Taeyeon é conhecida como uma das grandes vozes de OSTs.'],
  ['Quem cantou “Everytime” para Descendants of the Sun?', 'Chen (do EXO) e Punch', 'Chanyeol e Punch|IU e Suga|Rain e Lee Hyori', 'Punch depois cantaria “Stay With Me”, de Goblin, com Chanyeol.'],
  ['Qual cantora gravou “I Will Go to You Like the First Snow” para Goblin?', 'Ailee', 'IU|Taeyeon|Lee Hi', 'A balada toca em cenas de neve da série.'],
  ['Qual destes cantores lançou “Beautiful” para Goblin?', 'Crush', 'Zico|Dean|Jay Park', 'A música é uma das mais lembradas da trilha.'],
  ['Qual grupo cantou “Because I’m Stupid” para Boys Over Flowers?', 'SS501', 'BTS|Big Bang|EXO', 'Kim Hyun-joong, que faz Yoon Ji-hoo, era do SS501.'],
  ['Qual cantora gravou “My Destiny” para My Love from the Star?', 'Lyn', 'Ailee|Gummy|Davichi', 'A música acompanha Do Min-joon e Song-yi.'],
  ['Que prêmio “Sudden Shower” ganhou no Melon Music Awards (MMA) 2024?', 'Melhor OST', 'Melhor Rap|Melhor Dança|Melhor Clipe de Rock', 'Uma banda fictícia ganhando prêmio de verdade!'],
]);
add('musica', 'expert', [
  ['Quem compôs a trilha de Squid Game (também autor da trilha do filme Parasita)?', 'Jung Jae-il', 'Hwang Dong-hyuk|Bong Joon-ho|Psy', 'A trilha mistura flautas doces e música clássica.'],
  ['Quem cantou “You Are My Everything” para Descendants of the Sun?', 'Gummy', 'IU|Ailee|Taeyeon', 'Gummy é uma das rainhas das baladas de dorama.'],
  ['Quem cantou “Start Over”, OST de Itaewon Class?', 'Gaho', 'Crush|V|Paul Kim', 'A música combina com a história de recomeço de Sae-ro-yi.'],
  ['Quem escreveu a letra de “Stay With Me”, de Goblin?', 'Lee Seung-joo', 'Kim Eun-sook|Chanyeol|Gong Yoo', 'A música foi composta e produzida por Rocoberry.'],
]);

// ---------------------------------------------------------------- Prêmios e curiosidades
add('premios', 'facil', [
  ['Qual famoso prêmio americano Squid Game ganhou em 2022?', 'Emmy', 'Oscar|Grammy|Bola de Ouro', 'A série levou 6 Emmys, incluindo Melhor Ator e Melhor Direção.'],
  ['Qual é o prêmio mais importante da TV e do cinema coreanos, chamado de “Oscar coreano”?', 'Baeksang Arts Awards', 'Prêmio Nobel|Copa do Mundo|Festival de Cannes', 'O Baeksang existe desde 1965.'],
  ['No Brasil, como costumam ser chamadas as séries asiáticas, como as coreanas?', 'Doramas', 'Novelinhas|Animes|Sitcoms', 'Muitos fãs preferem chamar as coreanas de K-dramas.'],
  ['A palavra “dorama” vem de que língua?', 'Japonês', 'Coreano|Chinês|Inglês', 'Em japonês, “drama” vira “dorama”, porque a língua não tem o encontro “DR”.'],
]);
add('premios', 'medio', [
  ['Quem ganhou o Emmy de Melhor Ator em Drama em 2022, por Squid Game?', 'Lee Jung-jae', 'Lee Byung-hun|Gong Yoo|Park Hae-soo', 'Foi o primeiro ator asiático a ganhar nessa categoria.'],
  ['Quem ganhou o Emmy de Melhor Direção em 2022, por Squid Game?', 'Hwang Dong-hyuk', 'Bong Joon-ho|Park Chan-wook|Kim Eun-sook', 'Ele também criou e escreveu a série.'],
  ['Qual dorama ganhou o Grande Prêmio de TV no Baeksang de 2022?', 'Squid Game', 'Crash Landing on You|Goblin|Vincenzo', 'Foi a primeira série de streaming a levar o Grande Prêmio.'],
  ['Qual atriz ganhou o Grande Prêmio de TV no Baeksang de 2023?', 'Park Eun-bin', 'Song Hye-kyo|IU|Kim Tae-ri', 'Ela venceu por Extraordinary Attorney Woo.'],
  ['Em 2023, qual instituição brasileira registrou a palavra “dorama” no vocabulário?', 'Academia Brasileira de Letras', 'Câmara dos Deputados|Ministério da Cultura|Supremo Tribunal Federal', 'O verbete define dorama como série de ficção do leste e sudeste da Ásia.'],
  ['Qual dorama terminou com a maior audiência da história da tvN, em 2024?', 'Queen of Tears', 'Goblin|Reply 1988|Crash Landing on You', 'O último episódio teve 24,85% de audiência.'],
  ['Qual destes K-dramas ganhou Melhor Drama no Baeksang de 2025?', 'When Life Gives You Tangerines', 'Lovely Runner|Queen of Tears|Moving', 'A série levou 4 prêmios naquela noite.'],
]);
add('premios', 'dificil', [
  ['Qual ator de Squid Game foi o primeiro coreano a ganhar um Globo de Ouro?', 'O Yeong-su', 'Lee Jung-jae|Park Hae-soo|Wi Ha-joon', 'Ele venceu como Melhor Ator Coadjuvante de série em 2022.'],
  ['Qual série coreana ganhou o Grande Prêmio de TV do Baeksang em 2024?', 'Moving', 'Queen of Tears|The Glory|Lovely Runner', 'Foi a segunda série de streaming a ganhar, depois de Squid Game.'],
  ['Song Hye-kyo ganhou o Baeksang de Melhor Atriz de TV em 2023 por qual série?', 'The Glory', 'Descendants of the Sun|Full House|Encounter', 'The Glory também ganhou Melhor Drama naquele ano.'],
  ['Qual dorama de 2020 tem a maior audiência da história da TV a cabo coreana (28,371%)?', 'The World of the Married', 'Crash Landing on You|SKY Castle|Itaewon Class', 'A série passou na JTBC.'],
  ['Com quantos por cento de audiência começou Extraordinary Attorney Woo?', 'Menos de 1%', 'Cerca de 50%|Cerca de 30%|Cerca de 80%', 'Terminou com 17,5%: cerca de 18 vezes mais!'],
  ['Quanto a Netflix anunciou que investiria em conteúdo coreano, em 2023?', 'US$ 2,5 bilhões em quatro anos', 'US$ 10 mil|US$ 100 bilhões por mês|R$ 50 reais', 'O anúncio foi feito depois de um encontro com o presidente sul-coreano.'],
  ['Qual foi a audiência recorde de Crash Landing on You, que era o recorde da tvN até 2024?', 'Cerca de 21,7%', 'Cerca de 2%|Cerca de 90%|Cerca de 50%', 'Queen of Tears passou esse número em abril de 2024.'],
  ['Qual é o nome do ator de Moving que engordou cerca de 30 kg para o papel?', 'Lee Jung-ha', 'Zo In-sung|Ryu Seung-ryong|Kim Do-hoon', 'Ele queria que Bong-seok parecesse um garoto que come para ficar pesado.'],
]);
add('premios', 'expert', [
  ['Em que ano foi criado o Baeksang Arts Awards?', '1965', '1990|2005|1945', 'Foi criado por Chang Key-young, fundador do jornal Hankook Ilbo.'],
  ['Quantos Emmys Squid Game ganhou em 2022, somando todas as categorias?', '6', '1|14|25', 'Foram 14 indicações.'],
  ['Qual programa da Netflix ganhou o Grande Prêmio de TV do Baeksang 2025?', 'Culinary Class Wars', 'Squid Game|When Life Gives You Tangerines|Queen of Tears', 'É um reality show de culinária, não um dorama!'],
  ['Quantas visualizações Squid Game 3 teve nos três primeiros dias, um recorde da Netflix?', '60,1 milhões', '6 mil|600 bilhões|1 milhão', 'A temporada estreou em primeiro lugar em todos os 93 países do ranking.'],
  ['Em quantas das 52 semanas de 2025 houve título coreano no Top 10 da Netflix no Brasil, segundo a plataforma?', '49', '5|20|52', 'Segundo a Netflix, só EUA e Brasil têm mais títulos no Top 10 brasileiro.'],
  ['Qual foi o apelido de Bae Yong-joon no Japão depois de Winter Sonata?', 'Yonsama', 'Oppa-chan|Rei do Inverno|Bae-kun', 'Em 2004, milhares de fãs foram ao aeroporto de Tóquio para vê-lo.'],
  ['Qual dorama era famoso por ter sido gravado inteiro antes da estreia, em 2016?', 'Descendants of the Sun', 'Goblin|Signal|Reply 1988', 'O comum era gravar enquanto o dorama já estava no ar.'],
  ['Qual ator ganhou o prêmio SAG em 2022 ao lado de Jung Ho-yeon, por Squid Game?', 'Lee Jung-jae', 'O Yeong-su|Park Hae-soo|Heo Sung-tae', 'A equipe de dublês também ganhou um prêmio SAG.'],
]);

// ---------------------------------------------------------------- Clichês
add('cliches', 'facil', [
  ['Qual destes é um clichê famoso nos doramas românticos?', 'Dividir o guarda-chuva na chuva', 'Lutar contra um dragão|Ganhar a Copa do Mundo|Viajar para Marte', 'O guarda-chuva compartilhado é um dos momentos mais românticos.'],
  ['Depois de beber demais, o que costuma acontecer com o personagem nos doramas?', 'Alguém carrega ele nas costas', 'Ele vira um sapo|Ele ganha superpoderes|Ele aprende a voar', 'A cena da carona nas costas é clássica.'],
  ['Como costuma ser o primeiro beijo nos doramas?', 'Em câmera lenta', 'Acelerado como um desenho|Com fogos e explosões|Debaixo d’água', 'Às vezes a câmera ainda gira em volta do casal.'],
  ['Quando alguém quer tirar o outro de uma situação nos doramas, o que costuma fazer?', 'Agarrar o pulso e sair puxando', 'Dar um abraço de urso|Chamar um táxi voador|Cantar uma música', 'O “pulso agarrado” é um clichê clássico.'],
  ['O que é um triângulo amoroso?', 'Duas pessoas gostando da mesma pessoa', 'Uma dança em três|Um bolo de três andares|Um esporte com três bolas', 'Quase todo dorama romântico tem um.'],
]);
add('cliches', 'medio', [
  ['O que é um “chaebol” nos doramas?', 'Herdeiro de uma família dona de um grande conglomerado', 'Um cozinheiro de rua|Um espírito da floresta|Um professor de dança', 'O mocinho rico e arrogante é muitas vezes um chaebol.'],
  ['O que a mãe rica costuma oferecer para a mocinha pobre se afastar do filho?', 'Um envelope de dinheiro', 'Um cachorrinho|Uma viagem à Lua|Um bolo de chocolate', 'A mocinha quase sempre recusa (ou joga água na cara dela!).'],
  ['O que é a “síndrome do segundo protagonista”?', 'Torcer pelo rapaz ou moça que vai ficar sem par', 'Ver o dorama duas vezes|Esquecer o nome do protagonista|Pular o episódio 2', 'Han Ji-pyeong, de Start-Up, é um exemplo famoso.'],
  ['O que é um “back hug” nos doramas?', 'Um abraço por trás', 'Um tapinha nas costas|Uma mochila nova|Uma dança de costas', 'É uma das cenas mais suspiradas.'],
  ['Qual veículo aparece do nada em tantos doramas que virou piada entre os fãs?', 'Um caminhão', 'Um disco voador|Um navio pirata|Uma carruagem', 'O “caminhão do destino” muda a história de muita gente.'],
  ['O que é um namoro ou casamento “por contrato” nos doramas?', 'Um relacionamento de mentira combinado por interesse', 'Um casamento de verdade|Um namoro com advogado|Um casamento na praia', 'Full House e Business Proposal usam essa ideia.'],
]);
add('cliches', 'dificil', [
  ['O que é um “noona romance”?', 'Um romance em que a moça é mais velha que o rapaz', 'Um romance entre vizinhos|Um romance na escola|Um romance por carta', 'Noona é como o rapaz chama uma moça mais velha.'],
  ['O que é o “makjang”?', 'Um melodrama cheio de reviravoltas exageradas', 'Um prato apimentado|Uma dança antiga|Um prêmio de TV', 'Segredos de nascimento e vinganças são típicos do makjang.'],
  ['Qual clichê aparece em Secret Garden e em muitos doramas de fantasia?', 'Troca de corpos', 'Corrida de carros|Partida de xadrez|Viagem de navio', 'Em Secret Garden, os protagonistas trocam de corpo.'],
  ['Que clichê aparece em Winter Sonata e em muitos melodramas?', 'Perda de memória', 'Gêmeos astronautas|Competição de culinária|Dragão de estimação', 'A amnésia é um dos clichês mais antigos dos doramas.'],
  ['Nos doramas, a “montagem de compras” costuma mostrar…', 'A mocinha experimentando várias roupas e mudando o visual', 'Um assalto a banco|Uma partida de futebol|Uma receita de bolo', 'É a cena do “makeover”.'],
]);
add('cliches', 'expert', [
  ['Qual clichê aparece quando os protagonistas descobrem que já tinham se encontrado quando crianças?', 'A ligação secreta da infância', 'O irmão gêmeo malvado|O tesouro perdido|O robô do futuro', 'Em muitos doramas, o destino já tinha juntado os dois antes.'],
  ['Qual destes NÃO é um clichê clássico de dorama romântico?', 'Uma partida de golfe na Lua', 'Dividir o guarda-chuva|Carregar nas costas|Primeiro beijo em câmera lenta', 'Golfe na Lua ainda não apareceu… que a gente saiba!'],
  ['Em que tipo de transporte os personagens costumam cochilar no ombro do outro?', 'No ônibus', 'Num foguete|Num submarino|Num balão', 'O cochilo no ombro é sinal de que o amor está nascendo.'],
]);

// ---------------------------------------------------------------- Exportações
export const PERGUNTAS = BANCO.map((q, i) => ({ id: i + 1, ...q }));
