# Glock 17 (4ª geração)

Toda preta, com ferrolho oco, cano, mola, carregador de 17 tiros e a parte de dentro modelada: dá para desmontar.

| Arquivo             | Para quê                                               | Triângulos |
| ------------------- | ------------------------------------------------------ | ---------- |
| `GLOCK_17_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 60 mil     |
| `GLOCK_17_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 60 mil     |
| `GLOCK_17.glb`      | Versão detalhada, para imagens de perto e capas        | 183 mil    |
| `texturas/`         | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,203 de comprimento por 0,139 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar o ferrolho, Atirar e Desmontar.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `GLOCK_17_cor` em Base Map, `GLOCK_17_unity_metal_suavidade` em Metallic (suavidade no alfa), `GLOCK_17_normal` marcada como Normal map.
- **Unreal:** `GLOCK_17_cor`, `GLOCK_17_normal_directx` e `GLOCK_17_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O nome "GLOCK" gravado na arma é de um fabricante real. Num jogo comercial, troque por um nome inventado ou peça licença.
