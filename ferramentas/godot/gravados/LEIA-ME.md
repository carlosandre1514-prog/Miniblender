# Sons gravados de verdade

Os tiros e as mãos na arma (carregador, ferrolho, bomba, cartucho) saem de gravações reais, todas em **CC0** (domínio público: uso livre, sem crédito obrigatório).

| O que | Gravação | Página |
| --- | --- | --- |
| Tiros | The Free Firearm Sound Library, pacote "Prepared SFX Library" | https://opengameart.org/content/the-free-firearm-sound-library |
| Fuzil: carregador e ferrolho; carregador da AK | Gun reload sounds | https://opengameart.org/content/gun-reload-sounds |
| Pistola: carregador e ferrolho | Handgun Reload Sound Effect | https://opengameart.org/content/handgun-reload-sound-effect |
| Ferrolhos, cliques e encaixes | Equipment Clicks II e III | https://opengameart.org/content/equipment-clicks-iii |
| Escopeta: bomba e cartuchos | Shotgun Reload Sound effects | https://opengameart.org/content/shotgun-reload-sound-effects |

## De qual arma é cada tiro

| No jogo | Arma gravada | Calibre |
| --- | --- | --- |
| M4A1 (e Esmeralda, Dragão) | AR-15 | 5,56, o mesmo |
| AK-47 (e skins) | AK-47 | 7,62x39, a mesma arma |
| MK16 | AR-15, um pouco mais grave | 5,56, o mesmo |
| ParaFAL | Mosin Nagant | 7,62x54R, parente próximo do 7,62x51 |
| L115A3 | Tikka T3 de ferrolho, mais grave | .30-06, o mais próximo do .338 no pacote |
| SMG-9 | Carl Gustav M45 | 9 mm, o mesmo |
| SMG-45 | 1911 | .45, o mesmo |
| L131A1 | Walther PPQ | 9 mm, o mesmo |
| L74A1 | Charles Daly de bomba | calibre 12, o mesmo |
| M1892 | Marlin 336, também de alavanca | .30-30 |

A AK de cristal usa o tiro da AK-47 com o tilintar dos cristais por cima.

## Refazer

Baixe os pacotes das páginas acima e rode, com numpy, scipy e ffmpeg:

```
python3 ferramentas/godot/tiros.py "<pasta>/Prepared SFX Library"
python3 ferramentas/godot/maos.py <pasta com os wav e o zip da escopeta aberto em esc/>
godot --headless --path godot --script res://ferramentas/monta.gd -- . gravados
```

Cada tiro tem três versões ao ar livre, uma dentro do galpão e uma de longe (o que se ouve de um adversário a mais de 24 m).
