# Doca 7 no motor Godot

Versão para celular (aplicativo Android) do jogo de `jogo/`, feita no Godot 4.7.2 com desenho em Compatibility (GLES3). O mapa, o operador, as armas, os movimentos e os sons são os mesmos do jogo do navegador, levados para o motor; a tela inicial, o portão, o estúdio das armas e o controle de fluidez são novos daqui.

Duas regras de quem é dono do jogo: a partida é **só em primeira pessoa** (nada de botão, ajuste ou câmera de fora; o operador inteiro só aparece na tela inicial), e as armas podem ter **nome real quando a lei deixa**: as que têm nome militar usam ele (M4A1, AK-47, ParaFAL, MK16, L115A3, M1892, e os do exército britânico para a pistola, L131A1, e a calibre 12, L74A1); as duas submetralhadoras só têm nome de fábrica e levam tipo e calibre (SMG-9, SMG-45). **Nada de nome de bicho.** Nenhuma leva marca ou logotipo de fabricante. Os nomes ficam em `ferramentas/monta.gd` (`NOMES`) e, no metal, em `ferramentas/godot/gravacao.mjs`.

São **dez armas**. O Dragão de Cristal e o Dragão Supremo são **skins da AK-47**, não armas à parte: no `itens.json`, uma pintura com `arma` só serve naquela arma, e com `modelo` troca a malha inteira (`arma_<modelo>`). Munição, nome e pontaria continuam os da arma; malha, pegada e som vêm do modelo.

Nove das dez armas aceitam **acessórios** (todas menos a M1892): miras, bocas, canos, punhos, bipé, lança-granadas, pentes, coronhas, laser e lanterna. São 108 peças, escolhidas em Arsenal → Acessórios, de graça, e guardadas por arma no perfil. Cada uma muda a arma de verdade (coice, dispersão, tempo de mirar, recarga, tiros, som) e vem com nome genérico ou militar. Nas skins da AK-47 só aparecem as que cabem na malha delas.

A **loja** vende roupas, pinturas e **pacotes** (`pacotes` em `jogo/itens.json`: uma roupa e uma pintura por 15% menos que a soma do dia; quem já tem metade paga só o que falta). As ofertas do dia valem em todas as telas, e comprar para revender nunca dá lucro. O desenho é próprio (chapas de contêiner nas cores de cada item): nada de nome, ícone, moeda ou arte de outros jogos. O **mercado** é minimalista, por escolha do dono, e só compra de volta, pela metade do preço cheio: o item no meio, o valor no botão e a fila do que a pessoa tem.

O ritmo é o dos jogos de tiro rápidos, também por escolha do dono: anda a 4,5 m/s, corre a 6,7 (alavanca até o fim), mira em 0,2 s, e recarga, troca, ferrolho e bomba tocam de 1,35 a 2 vezes mais rápido que a gravação. Correndo, agachar é **escorregão tático** (5,6 m em 0,85 s, atirando e mirando durante; o pulo corta e leva o embalo; segurando a corrida, ele levanta e segue); parado ou andando, só agacha. Todos esses números estão nas constantes do começo de `jogo/partida.gd`. Na Dragão de Cristal, os espinhos entram na arma ao mirar (`recolhe`, em `luz/vivo.gdshaderinc`), para a linha de mira ficar livre.

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| `jogo/principal.gd` | começo de tudo: nível de imagem, carregamento, troca entre tela inicial e partida, botão voltar |
| `jogo/lobby.gd`, `doca.gd` | páginas da tela inicial e o palco com o operador, câmera e vitrine das armas |
| `jogo/loja.gd` | a loja: prateleiras que correm de lado (destaques, pacotes, operador, armas) e a página do item, com a prova ao vivo |
| `jogo/partida.gd`, `tela.gd` | andar, mirar, atirar, recarregar, alvos; comandos de toque, minimapa e avisos |
| `jogo/operador.gd` | esqueleto, pernas, mãos e peças da arma quadro a quadro; pinturas e fardas |
| `jogo/mundo.gd` | mapa com luz assada, hora do dia, reflexos, sombra e a lista do que se vê de cada canto |
| `jogo/efeitos.gd`, `luneta.gd`, `alvos.gd`, `som.gd` | tiro, fumaça, cápsulas, luneta, alvos de aço e sons |
| `jogo/perfil.gd`, `itens.json` | moedas, itens, ofertas do dia e ajustes, guardados em `user://perfil.json` |
| `jogo/nivel.gd`, `fluidez.gd` | níveis baixo, médio e alto; nitidez e quadros que se ajustam sozinhos |
| `jogo/catalogo.gd` | que acessórios cada arma aceita, onde encaixam e o que mudam |
| `jogo/acessorios.gd`, `equipa.gd` | montar as peças na arma; laser, lanterna, bipé e granada |
| `acessorios/` | as peças prontas (geradas, mas ficam no git) |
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

Antes de entregar qualquer versão, a conferência automática joga sozinha, sem tela, e tem que terminar com 0 errados (compra, venda, uso, ajustes, toque com três dedos, cada botão, tiro, mira e recarga das dez armas e das duas skins de AK-47, troca de skin, velocidades, escorregão, cadência, alvos, pausa, resultado; com `tudo`, ela mostra também o que mediu):

    godot --headless --path godot --fixed-fps 30 --script res://ferramentas/confere.gd -- [lobby] [armas] [jogo] [acess [arma…]]

Os passos do piloto estão no começo de `ferramentas/piloto.gd`. Depois de criar um arquivo com `class_name`, rode `godot --headless --path godot --import` uma vez.

## Refazer `dados/`

1. `node ferramentas/godot/extrai.mjs <sai>` tira o mapa e as texturas do jogo do navegador.
2. Com o jogo do navegador aberto e a partida começada, rode nele `ferramentas/godot/pagina.js` e depois `luz.js`: os dois mandam operador, armas, movimentos, sombra e reflexos por POST para `http://127.0.0.1:5601/<nome>`, que deve guardar cada um em `<sai>/<nome>`.
3. `python3 ferramentas/godot/sons.py <sai>` calcula os sons (o do escorregão vai para `godot/efeitos/escorrega.wav`) e `python3 ferramentas/godot/planta.py <sai> godot/efeitos/planta.png` a planta do minimapa.
4. `godot --headless --path godot --script res://ferramentas/monta.gd -- <sai>` monta tudo em `dados/` (dá para pedir só uma parte: `mapa`, `operador`, `armas`, `movimentos`, `luz`, `resto`, `sons`).
5. `python3 ferramentas/godot/aperta.py` comprime texturas e reflexos. **Não pule:** o jogo só abre os reflexos neste formato.
6. `node ferramentas/godot/gravacao.mjs <pasta>` troca o nome gravado no metal das armas: as receitas ainda gravam os nomes antigos. Rode uma vez, depois do passo 5; o que instalar antes está no começo do arquivo.
7. `ferramentas/visao.gd` e `ferramentas/raios.c` descobrem o que se vê de cada canto, para o jogo não desenhar o que está atrás das paredes (só quando o mapa muda; os quatro comandos estão no começo de `visao.gd`). `ferramentas/ve_visao.gd` confere se nada some.
8. `ferramentas/fotos.gd` e `ferramentas/godot/fotos.py` fazem as fotos dos cartões (com `cartazes`, as grandes da loja: rode de novo se mudar roupa, pintura ou pacote); `ferramentas/godot/icone.py`, o ícone.

## Refazer os acessórios

As receitas estão em `ferramentas/acessorios/pecas.js`, feitas com o `gun()` da Forja, em milímetros, com o eixo do cano em y=0. `node ferramentas/acessorios/monta.mjs` refaz `godot/acessorios/pecas.*`. `cortes.*` diz que pedaço da arma de fábrica some quando a peça entra: só muda se a malha da arma mudar (`ferramentas/malhas_armas.gd` e depois `ferramentas/acessorios/cortes.py`). Numa luneta, o raio da lente tem que passar de 15,6 mm ou perto disso: menor, o olho fica perto demais e a imagem some.

## Gerar o aplicativo

Precisa dos modelos de exportação do Godot 4.7.2, de um Java 17 ou mais novo e, nas preferências do editor, `android_sdk_path` com `platform-tools/adb` e `build-tools/<versão>/apksigner`. A chave que assina o aplicativo não fica aqui: ela é passada por `GODOT_ANDROID_KEYSTORE_RELEASE_PATH`, `_USER` e `_PASSWORD`. Com uma chave diferente da anterior, o celular só instala depois de remover a versão antiga.

    godot --headless --path godot --export-release Android aplicativo/Doca7.apk

A cada versão nova, aumente `version/code` em `export_presets.cfg`. O arquivo tem que ficar abaixo de 100 MiB, que é o limite do GitHub. Para testar o mesmo pacote sem celular: `--export-pack Android doca7.pck` e abra o `doca7.pck` ao lado do `linux_release.x86_64` dos modelos de exportação.
