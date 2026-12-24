# HK UMP45, .45 ACP

A submetralhadora alemã de polímero em calibre .45, na versão com seletor de rajada: coronha que dobra para o lado, carregador com janela, miras rebatíveis e as munições dentro.

| Arquivo             | Para quê                                               | Triângulos |
| ------------------- | ------------------------------------------------------ | ---------- |
| `HK_UMP45_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 99 mil     |
| `HK_UMP45_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 99 mil     |
| `HK_UMP45.glb`      | Versão detalhada, para imagens de perto e capas        | 231 mil    |
| `texturas/`         | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,690 de comprimento por 0,306 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a alavanca de armar, Atirar, Rajada, Trocar o seletor, Dobrar a coronha, Recarga com tapa e Rebater a alça de mira.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `HK_UMP45_cor` em Base Map, `HK_UMP45_unity_metal_suavidade` em Metallic (suavidade no alfa), `HK_UMP45_normal` marcada como Normal map.
- **Unreal:** `HK_UMP45_cor`, `HK_UMP45_normal_directx` e `HK_UMP45_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

Os nomes "UMP" e "Heckler & Koch" gravados na arma são de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
