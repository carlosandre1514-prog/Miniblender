# M4A1 Dragão

M4A1 preta com um dragão de prata, ouro e cristal que vai do roxo ao azul: cabeça e juba no guarda-mão, garras na caixa, no punho, na coronha e no carregador, emblema dourado no poço e mira holográfica com retículo dourado. As lâminas e as pedras são lapidadas em volume de verdade, iguais dos dois lados. Os cristais acendem por dentro: ligue o mapa M4A1_DRAGAO_luz.png no canal emissivo do motor.

| Arquivo                | Para quê                                                         | Triângulos |
| ---------------------- | ---------------------------------------------------------------- | ---------- |
| `M4A1_DRAGAO_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro           | 41 mil     |
| `M4A1_DRAGAO_jogo.glb` | Godot, web e Blender: as mesmas peças e animações                | 41 mil     |
| `M4A1_DRAGAO.glb`      | Cada peça com a sua textura, para imagens de perto e para editar | 67 mil     |
| `texturas/`            | As imagens soltas da versão de jogo, 4096 px                     |            |

Tamanho real, em metros: 0,845 de comprimento por 0,222 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Peças que mexem

O carregador sai sozinho e o poço dele fica na arma. Também mexem o ferrolho, a alavanca de armar, o gatilho, o seletor (travada, um tiro, rajada), o retém do carregador, o retém do ferrolho e a cápsula.

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a alavanca de armar, Atirar, Rajada e Trocar o seletor.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `M4A1_DRAGAO_cor` em Base Map, `M4A1_DRAGAO_unity_metal_suavidade` em Metallic (suavidade no alfa), `M4A1_DRAGAO_normal` marcada como Normal map, `M4A1_DRAGAO_luz` em Emission.
- **Unreal:** `M4A1_DRAGAO_cor`, `M4A1_DRAGAO_normal_directx`, `M4A1_DRAGAO_luz` no emissivo e `M4A1_DRAGAO_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

## Lente da mira

No GLB e no FBX, o vidro e o retículo são malhas simples. O efeito vivo da lente (película que muda de cor com o ângulo, reflexo que corre pelo vidro, retículo que fica no alvo e onda de escamas no tiro) é um sombreador: está na Forja (`src/player/mira.ts`), ligado pela receita `recipes/armas/m4a1dragao.js`, e na página de teste.

O desenho veio da imagem que você me mandou. Antes de vender o jogo, confirme que essa arte é sua ou que você pode usar.
