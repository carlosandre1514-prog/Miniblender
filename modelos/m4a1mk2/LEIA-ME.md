# M4A1 MK2 (SOPMOD Block II)

Toda preta, com luneta SU-230, laser PEQ-15, lanterna e punho vertical.

| Arquivo | Para quê | Triângulos |
| --- | --- | --- |
| `M4A1_MK2_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 120 mil |
| `M4A1_MK2_jogo.glb` | Godot, web e Blender: as mesmas peças e animações | 120 mil |
| `M4A1_MK2.glb` | Versão detalhada, para imagens de perto e capas | 235 mil |
| `texturas/` | As imagens soltas da versão de jogo, 4096 px | |

Tamanho real, em metros: 0,838 de comprimento com a coronha aberta. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a alavanca de armar, Atirar, Rajada (repete), Trocar o seletor,
Tampa da janela, Regular a coronha e Levantar as miras.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `M4A1_MK2_cor` em Base Map, `M4A1_MK2_unity_metal_suavidade` em Metallic (suavidade no alfa), `M4A1_MK2_normal` marcada como Normal map.
- **Unreal:** `M4A1_MK2_cor`, `M4A1_MK2_normal_directx` e `M4A1_MK2_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

As marcas gravadas na luneta e no laser são de fabricantes reais. Num jogo comercial, troque por nomes inventados ou peça licença.
