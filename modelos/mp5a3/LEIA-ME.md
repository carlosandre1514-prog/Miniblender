# HK MP5A3

A submetralhadora 9 mm de coronha retrátil, toda preta, com ferrolho de roletes, manopla que prende no entalhe e carregador curvo de 30 tiros.

| Arquivo          | Para quê                                               | Triângulos |
| ---------------- | ------------------------------------------------------ | ---------- |
| `MP5A3_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 90 mil     |
| `MP5A3_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 90 mil     |
| `MP5A3.glb`      | Versão detalhada, para imagens de perto e capas        | 224 mil    |
| `texturas/`      | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,700 de comprimento por 0,272 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a manopla de armar, Atirar, Rajada, Trocar o seletor, Recarga com tapa, Recolher a coronha e Girar a alça de mira.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `MP5A3_cor` em Base Map, `MP5A3_unity_metal_suavidade` em Metallic (suavidade no alfa), `MP5A3_normal` marcada como Normal map.
- **Unreal:** `MP5A3_cor`, `MP5A3_normal_directx` e `MP5A3_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O nome "MP5" gravado na arma é de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
