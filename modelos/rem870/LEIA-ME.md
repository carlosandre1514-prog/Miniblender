# Remington 870 Police, calibre 12

A espingarda de bomba da polícia, toda preta: telha com barras de acionamento, elevador, cartuchos vermelhos e cano que desmonta.

| Arquivo                  | Para quê                                               | Triângulos |
| ------------------------ | ------------------------------------------------------ | ---------- |
| `REMINGTON_870_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 80 mil     |
| `REMINGTON_870_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 80 mil     |
| `REMINGTON_870.glb`      | Versão detalhada, para imagens de perto e capas        | 91 mil     |
| `texturas/`              | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,978 de comprimento por 0,191 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Atirar, Bombear, Atirar e bombear, Colocar um cartucho, Recarga, Recarga vazia, Trocar a trava e Desmontar o cano.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `REMINGTON_870_cor` em Base Map, `REMINGTON_870_unity_metal_suavidade` em Metallic (suavidade no alfa), `REMINGTON_870_normal` marcada como Normal map.
- **Unreal:** `REMINGTON_870_cor`, `REMINGTON_870_normal_directx` e `REMINGTON_870_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O nome "Remington" gravado na arma é de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
