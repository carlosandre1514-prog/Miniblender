# AK-47 Dragão Supremo

A AK preta com o dragão de ouro em relevo 3D dos dois lados: cabeça de boca aberta, corpo pela caixa, chamas na coronha e escamas no carregador. O carregador sai com o dragão junto. Os olhos acendem: ligue o mapa AK47_DRAGAO_luz.png no canal emissivo do motor.

| Arquivo                | Para quê                                               | Triângulos |
| ---------------------- | ------------------------------------------------------ | ---------- |
| `AK47_DRAGAO_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 150 mil    |
| `AK47_DRAGAO_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 150 mil    |
| `AK47_DRAGAO.glb`      | Versão detalhada, para imagens de perto e capas        | 464 mil    |
| `texturas/`            | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,885 de comprimento por 0,260 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar o ferrolho, Atirar, Rajada, Trocar o seletor e Regular a alça.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `AK47_DRAGAO_cor` em Base Map, `AK47_DRAGAO_unity_metal_suavidade` em Metallic (suavidade no alfa), `AK47_DRAGAO_normal` marcada como Normal map.
- **Unreal:** `AK47_DRAGAO_cor`, `AK47_DRAGAO_normal_directx` e `AK47_DRAGAO_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O desenho do dragão foi tirado da imagem que você me mandou. Antes de vender o jogo, confirme que essa arte é sua ou que você pode usar.
