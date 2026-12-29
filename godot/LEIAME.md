# Doca 7 no motor Godot

Versão para celular (aplicativo Android) do jogo de `jogo/`, feita no Godot 4.7.2 com desenho em Compatibility (GLES3). O mapa, o operador, as armas, os movimentos e os sons são os mesmos do jogo do navegador, levados para o motor; a tela inicial, o portão, o estúdio das armas e o controle de fluidez são novos daqui.

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| `jogo/principal.gd` | começo de tudo: nível de imagem, carregamento, troca entre tela inicial e partida, botão voltar |
| `jogo/lobby.gd`, `doca.gd` | páginas da tela inicial e o palco com o operador, câmera e vitrine das armas |
| `jogo/partida.gd`, `tela.gd` | andar, mirar, atirar, recarregar, alvos; comandos de toque, minimapa e avisos |
| `jogo/operador.gd` | esqueleto, pernas, mãos e peças da arma quadro a quadro; pinturas e fardas |
| `jogo/mundo.gd` | mapa com luz assada, hora do dia, reflexos, sombra e a lista do que se vê de cada canto |
| `jogo/efeitos.gd`, `luneta.gd`, `alvos.gd`, `som.gd` | tiro, fumaça, cápsulas, luneta, alvos de aço e sons |
| `jogo/perfil.gd`, `itens.json` | moedas, itens, ofertas do dia e ajustes, guardados em `user://perfil.json` |
| `jogo/nivel.gd`, `fluidez.gd` | níveis baixo, médio e alto; nitidez e quadros que se ajustam sozinhos |
| `luz/` | os desenhos de luz (shaders) |
| `dados/` | o que é gerado: malhas, texturas, movimentos, luz, sons e figuras |
| `ferramentas/` | scripts que montam `dados/` e que jogam sozinhos para conferir |

## Rodar e conferir

    godot --path godot
    godot --path godot --fixed-fps 30 --script res://ferramentas/piloto.gd -- nivel=medio pagina=arsenal espera=20 foto=/tmp/a.png
    godot --path godot --fixed-fps 30 --script res://ferramentas/piloto.gd -- partida nivel=baixo arma=akm vista mira atira=8 foto=/tmp/b.png

Os passos do piloto estão no começo de `ferramentas/piloto.gd`. Depois de criar um arquivo com `class_name`, rode `godot --headless --path godot --import` uma vez.

## Refazer `dados/`

1. `node ferramentas/godot/extrai.mjs <sai>` tira o mapa e as texturas do jogo do navegador.
2. Com o jogo do navegador aberto e a partida começada, rode nele `ferramentas/godot/pagina.js` e depois `luz.js`: os dois mandam operador, armas, movimentos, sombra e reflexos por POST para `http://127.0.0.1:5601/<nome>`, que deve guardar cada um em `<sai>/<nome>`.
3. `python3 ferramentas/godot/sons.py <sai>` calcula os sons e `python3 ferramentas/godot/planta.py <sai> godot/efeitos/planta.png` a planta do minimapa.
4. `godot --headless --path godot --script res://ferramentas/monta.gd -- <sai>` monta tudo em `dados/` (dá para pedir só uma parte: `mapa`, `operador`, `armas`, `movimentos`, `luz`, `resto`, `sons`).
5. `ferramentas/visao.gd` calcula o que se vê de cada canto (só precisa quando o mapa muda; leva alguns minutos).
6. `ferramentas/fotos.gd` e `ferramentas/godot/fotos.py` fazem as fotos dos cartões; `ferramentas/godot/icone.py`, o ícone.

## Gerar o aplicativo

Precisa dos modelos de exportação do Godot 4.7.2, de um Java 17 ou mais novo e, nas preferências do editor, `android_sdk_path` com `platform-tools/adb` e `build-tools/<versão>/apksigner`. A chave que assina o aplicativo não fica aqui: ela é passada por `GODOT_ANDROID_KEYSTORE_RELEASE_PATH`, `_USER` e `_PASSWORD`. Com uma chave diferente da anterior, o celular só instala depois de remover a versão antiga.

    godot --headless --path godot --export-release Android Doca7.apk

A cada versão nova, aumente `version/code` em `export_presets.cfg`.
