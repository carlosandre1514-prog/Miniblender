# FN SCAR-L, 5,56×45 mm

O fuzil belga da FN, todo preto, com coronha que dobra e regula, alavanca que corre com o ferrolho e miras rebatíveis. A receita tem também a opção toda areia.

| Arquivo           | Para quê                                               | Triângulos |
| ----------------- | ------------------------------------------------------ | ---------- |
| `SCAR_L_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 110 mil    |
| `SCAR_L_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 110 mil    |
| `SCAR_L.glb`      | Versão detalhada, para imagens de perto e capas        | 247 mil    |
| `texturas/`       | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 0,889 de comprimento por 0,289 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a alavanca de armar, Atirar, Rajada, Trocar o seletor, Dobrar a coronha, Regular a coronha, Dobrar as miras e Regulador de gases.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `SCAR_L_cor` em Base Map, `SCAR_L_unity_metal_suavidade` em Metallic (suavidade no alfa), `SCAR_L_normal` marcada como Normal map.
- **Unreal:** `SCAR_L_cor`, `SCAR_L_normal_directx` e `SCAR_L_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O nome "FN Herstal" gravado na arma é de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
