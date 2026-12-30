# M4A1 Esmeralda

M4A1 preta e prateada com esmeraldas lapidadas: lâminas na boca do cano, no guarda-mão, na caixa, no punho e na coronha, triângulo no poço do carregador e mira holográfica com retículo verde. As pedras são facetadas de verdade e acendem por dentro: ligue o mapa M4A1_ESMERALDA_luz.png no canal emissivo do motor.

| Arquivo                   | Para quê                                                         | Triângulos |
| ------------------------- | ---------------------------------------------------------------- | ---------- |
| `M4A1_ESMERALDA_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro           | 46 mil     |
| `M4A1_ESMERALDA_jogo.glb` | Godot, web e Blender: as mesmas peças e animações                | 46 mil     |
| `M4A1_ESMERALDA.glb`      | Cada peça com a sua textura, para imagens de perto e para editar | 46 mil     |
| `texturas/`               | As imagens soltas da versão de jogo, 4096 px                     |            |

Tamanho real, em metros: 0,869 de comprimento por 0,237 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Peças que mexem

O carregador sai sozinho e o poço dele fica na arma. Também mexem o ferrolho, a alavanca de armar, o gatilho, o seletor (travada, um tiro, rajada), o retém do carregador, o retém do ferrolho e a cápsula.

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a alavanca de armar, Atirar, Rajada e Trocar o seletor.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `M4A1_ESMERALDA_cor` em Base Map, `M4A1_ESMERALDA_unity_metal_suavidade` em Metallic (suavidade no alfa), `M4A1_ESMERALDA_normal` marcada como Normal map, `M4A1_ESMERALDA_luz` em Emission.
- **Unreal:** `M4A1_ESMERALDA_cor`, `M4A1_ESMERALDA_normal_directx`, `M4A1_ESMERALDA_luz` no emissivo e `M4A1_ESMERALDA_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

## Vapor frio

A aura verde não vai dentro do GLB nem do FBX, porque é um efeito e não uma malha. Ela está na receita da Forja (`recipes/armas/m4a1esmeralda.js`, efeito "Vapor de esmeralda") e na página de teste. Em outro motor, use partículas de fumaça na cor `#08c81c` com o miolo em `#8dff72`.

## Lente da mira

No GLB e no FBX, o vidro e o retículo são malhas simples. O efeito vivo da lente (película que muda de cor com o ângulo, reflexo que corre pelo vidro, retículo que fica no alvo e onda de facetas no tiro) é um sombreador: está na Forja (`src/player/mira.ts`), ligado pela receita da arma, e na página de teste.

O desenho veio da imagem que você me mandou. Antes de vender o jogo, confirme que essa arte é sua ou que você pode usar.
