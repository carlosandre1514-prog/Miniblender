# Carabina Rossi Puma .357

A carabina brasileira de alavanca, com madeira escura e metal oxidado: portinhola de carga, elevador, cão, travas e cartuchos .357 que se movem.

| Arquivo               | Para quê                                               | Triângulos |
| --------------------- | ------------------------------------------------------ | ---------- |
| `ROSSI_PUMA_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 90 mil     |
| `ROSSI_PUMA_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 90 mil     |
| `ROSSI_PUMA.glb`      | Versão detalhada, para imagens de perto e capas        | 98 mil     |
| `texturas/`           | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,954 de comprimento por 0,178 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Armar o cão, Atirar, Acionar a alavanca, Atirar e recarregar, Colocar um cartucho, Recarga, Recarga vazia, Giro com a alavanca e Balançar a argola.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `ROSSI_PUMA_cor` em Base Map, `ROSSI_PUMA_unity_metal_suavidade` em Metallic (suavidade no alfa), `ROSSI_PUMA_normal` marcada como Normal map.
- **Unreal:** `ROSSI_PUMA_cor`, `ROSSI_PUMA_normal_directx` e `ROSSI_PUMA_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

Os nomes "Puma" e "Amadeo Rossi" gravados na arma são de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
