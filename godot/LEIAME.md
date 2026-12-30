# Doca 7 no motor Godot

Versão para celular (aplicativo Android) do jogo de `jogo/`, feita no Godot 4.7.2 com desenho em Compatibility (GLES3). O mapa, o operador, as armas, os movimentos e os sons são os mesmos do jogo do navegador, levados para o motor; a tela inicial, o portão, o estúdio das armas e o controle de fluidez são novos daqui.

Duas regras de quem é dono do jogo: a partida é **só em primeira pessoa** (nada de botão, ajuste ou câmera de fora; o operador inteiro só aparece na tela inicial), e as armas podem ter **nome real quando a lei deixa**: as que têm nome militar usam ele (M4A1, AK-47, ParaFAL, MK16, L115A3, M1892, e os do exército britânico para a pistola, L131A1, e a calibre 12, L74A1); as duas submetralhadoras só têm nome de fábrica e levam tipo e calibre (SMG-9, SMG-45). **Nada de nome de bicho.** Nenhuma leva marca ou logotipo de fabricante. Os nomes ficam em `ferramentas/monta.gd` (`NOMES`) e, no metal, em `ferramentas/godot/gravacao.mjs`.

São **dez armas**. O Dragão de Cristal é uma **skin da AK-47**, e a Esmeralda e a Dragão são **skins da M4A1**, não armas à parte (a AK dourada com preto saiu do jogo a pedido do dono; o modelo continua em `modelos/`): no `itens.json`, uma pintura com `arma` só serve naquela arma, e com `modelo` troca a malha inteira (`arma_<modelo>`). Munição, nome e pontaria continuam os da arma; malha, pegada e som vêm do modelo.

O ritmo é o dos jogos de tiro rápidos, também por escolha do dono: anda a 4,5 m/s, corre a 6,7 (alavanca até o fim), mira em 0,2 s, e recarga, troca, ferrolho e bomba tocam de 1,35 a 2 vezes mais rápido que a gravação. Correndo, agachar é **escorregão tático** (5,6 m em 0,85 s, atirando e mirando durante; o pulo corta e leva o embalo; segurando a corrida, ele levanta e segue); parado ou andando, só agacha. Todos esses números estão nas constantes do começo de `jogo/partida.gd`. Na Dragão de Cristal, os espinhos entram na arma ao mirar (`recolhe`, em `luz/vivo.gdshaderinc`), para a linha de mira ficar livre.

## Os bots

A partida tem três modos (`Combate.MODOS`): **Equipes** (4 contra 4, até 30 abates), **Todos contra todos** (até 15) e **Treino de tiro**, com os alvos de aço. O modo e a dificuldade (fácil, normal, difícil) se escolhem em "Trocar", no cartão do mapa. Nos dois primeiros os bots também se enfrentam entre si.

O bot joga com as regras de gente: só enxerga o que está na frente e sem parede no meio, demora um instante para reagir, ouve tiro e passo, esquece com o tempo, erra a mira e corrige, dá rajada curta de longe, recarrega e cai com os mesmos tiros. Ele procura abrigo quando se machuca, dá a volta para chegar por outro lado, avisa os parceiros, não atira com um deles na frente e não fica parado no mesmo canto. Tudo o que muda com a dificuldade está em `Bot.NIVEIS`; o dano de cada arma, em `Combate.DANO`.

Os caminhos vêm de `dados/rota.bin`. Se o mapa mudar, refaça: `godot --headless --path godot --script res://ferramentas/rota.gd -- /tmp/rota.png` (a figura mostra por onde dá para andar). Para ver uma partida só de bots em números, sem tela: `godot --headless --path godot --fixed-fps 30 --script res://ferramentas/ensaio.gd -- equipe normal 60`.

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| `jogo/principal.gd` | começo de tudo: nível de imagem, carregamento, troca entre tela inicial e partida, botão voltar |
| `jogo/lobby.gd`, `doca.gd` | páginas da tela inicial e o palco com o operador, câmera e vitrine das armas |
| `jogo/partida.gd`, `tela.gd` | andar, mirar, atirar, recarregar, alvos; comandos de toque, minimapa e avisos |
| `jogo/combate.gd`, `bot.gd`, `gente.gd` | a partida contra os bots: modos, placar, dano e volta; a cabeça de cada bot; o que é igual para bot e para quem joga |
| `jogo/rota.gd`, `boneco.gd` | por onde dá para andar e onde há abrigo; o corpo dos bots e a queda |
| `jogo/operador.gd` | esqueleto, pernas, mãos e peças da arma quadro a quadro; pinturas e fardas |
| `jogo/mundo.gd` | mapa com luz assada, hora do dia, reflexos, sombra e a lista do que se vê de cada canto |
| `jogo/efeitos.gd`, `luneta.gd`, `alvos.gd`, `som.gd` | tiro, fumaça, cápsulas, luneta, alvos de aço e sons |
| `jogo/perfil.gd`, `itens.json` | moedas, itens, ofertas do dia e ajustes, guardados em `user://perfil.json` |
| `jogo/nivel.gd`, `fluidez.gd` | níveis baixo, médio e alto; nitidez e quadros que se ajustam sozinhos |
| `luz/` | os desenhos de luz (shaders) |
| `dados/` | o que é gerado: malhas, texturas, movimentos, luz, sons e figuras (fica fora do git, veja abaixo) |
| `ferramentas/` | scripts que montam `dados/` e que jogam sozinhos para conferir |

## Começar numa máquina nova

`dados/` não está no git, porque já vai inteiro dentro do aplicativo pronto, em `aplicativo/Doca7.apk`. Para trabalhar, tire de lá:

    unzip -q aplicativo/Doca7.apk 'assets/dados/*' -d /tmp/doca7 && cp -r /tmp/doca7/assets/dados godot/
    godot --headless --path godot --import

O motor é o Godot 4.7.2 normal (sem C#), dos lançamentos de `godotengine/godot` no GitHub.

## Rodar e conferir

    godot --path godot
    godot --path godot --fixed-fps 30 --script res://ferramentas/piloto.gd -- nivel=medio pagina=arsenal espera=20 foto=/tmp/a.png
    godot --path godot --fixed-fps 30 --script res://ferramentas/piloto.gd -- partida nivel=baixo arma=akm mira atira=8 foto=/tmp/b.png

Antes de entregar qualquer versão, a conferência automática joga sozinha, sem tela, e tem que terminar com 0 errados (compra, venda, uso, ajustes, toque com três dedos, cada botão, tiro, mira e recarga das dez armas e das skins, troca de skin, velocidades, escorregão, cadência, alvos, pausa, resultado; com `tudo`, ela mostra também o que mediu):

    godot --headless --path godot --fixed-fps 30 --script res://ferramentas/confere.gd -- [bots] [lobby] [armas] [jogo]

Os passos do piloto estão no começo de `ferramentas/piloto.gd`. Depois de criar um arquivo com `class_name`, rode `godot --headless --path godot --import` uma vez.

## Refazer `dados/`

1. `node ferramentas/godot/extrai.mjs <sai>` tira o mapa e as texturas do jogo do navegador.
2. Com o jogo do navegador aberto e a partida começada, rode nele `ferramentas/godot/pagina.js` e depois `luz.js`: os dois mandam operador, armas, movimentos, sombra e reflexos por POST para `http://127.0.0.1:5601/<nome>`, que deve guardar cada um em `<sai>/<nome>`.
3. `python3 ferramentas/godot/sons.py <sai>` calcula os sons (o do escorregão vai para `godot/efeitos/escorrega.wav`) e `python3 ferramentas/godot/planta.py <sai> godot/efeitos/planta.png` a planta do minimapa.
4. `godot --headless --path godot --script res://ferramentas/monta.gd -- <sai>` monta tudo em `dados/` (dá para pedir só uma parte: `mapa`, `operador`, `armas`, `movimentos`, `luz`, `resto`, `sons`). Os tiros e as mãos na arma são **gravações reais** (CC0), já cortadas em `ferramentas/godot/gravados/` (fontes e de qual arma é cada uma no `LEIA-ME.md` de lá): `sons` já põe elas por cima, e `-- . gravados` troca só elas.
5. `python3 ferramentas/godot/aperta.py` comprime texturas e reflexos. **Não pule:** o jogo só abre os reflexos neste formato.
6. `node ferramentas/godot/gravacao.mjs <pasta>` troca o nome gravado no metal das armas: as receitas ainda gravam os nomes antigos. Rode uma vez, depois do passo 5; o que instalar antes está no começo do arquivo.
7. `ferramentas/visao.gd` e `ferramentas/raios.c` descobrem o que se vê de cada canto, para o jogo não desenhar o que está atrás das paredes (só quando o mapa muda; os quatro comandos estão no começo de `visao.gd`). `ferramentas/ve_visao.gd` confere se nada some.
8. `ferramentas/fotos.gd` e `ferramentas/godot/fotos.py` fazem as fotos dos cartões; `ferramentas/godot/icone.py`, o ícone.

## Gerar o aplicativo

Precisa dos modelos de exportação do Godot 4.7.2, de um Java 17 ou mais novo e, nas preferências do editor, `android_sdk_path` com `platform-tools/adb` e `build-tools/<versão>/apksigner`. A chave que assina o aplicativo não fica aqui: ela é passada por `GODOT_ANDROID_KEYSTORE_RELEASE_PATH`, `_USER` e `_PASSWORD`. Com uma chave diferente da anterior, o celular só instala depois de remover a versão antiga.

    godot --headless --path godot --export-release Android aplicativo/Doca7.apk

A cada versão nova, aumente `version/code` em `export_presets.cfg`. O arquivo tem que ficar abaixo de 100 MiB, que é o limite do GitHub. Para testar o mesmo pacote sem celular: `--export-pack Android doca7.pck` e abra o `doca7.pck` ao lado do `linux_release.x86_64` dos modelos de exportação.
