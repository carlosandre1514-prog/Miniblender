# AWM (L115A3), .338 Lapua Magnum

O fuzil de precisão de ferrolho, todo preto, com luneta 5-25x56, bipé que abre, apoio de rosto e monopé que regulam.

| Arquivo        | Para quê                                               | Triângulos |
| -------------- | ------------------------------------------------------ | ---------- |
| `AWM_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 109 mil    |
| `AWM_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 109 mil    |
| `AWM.glb`      | Versão detalhada, para imagens de perto e capas        | 243 mil    |
| `texturas/`    | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 1,229 de comprimento por 0,249 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Ciclar o ferrolho, Atirar, Atirar e ciclar, Trocar a trava, Abrir o bipé, Ajustar a coronha e Regular a luneta.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `AWM_cor` em Base Map, `AWM_unity_metal_suavidade` em Metallic (suavidade no alfa), `AWM_normal` marcada como Normal map.
- **Unreal:** `AWM_cor`, `AWM_normal_directx` e `AWM_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O nome "Accuracy International" gravado na arma é de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
