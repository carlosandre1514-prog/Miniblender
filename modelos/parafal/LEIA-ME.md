# ParaFAL (M964 A1)

O FAL de coronha dobrável, no desenho brasileiro, todo preto: ferrolho, transportador, carregador de 20 tiros e a arma abre no meio como a de verdade.

| Arquivo            | Para quê                                               | Triângulos |
| ------------------ | ------------------------------------------------------ | ---------- |
| `PARAFAL_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 100 mil    |
| `PARAFAL_jogo.glb` | Godot, web e Blender: as mesmas peças e animações      | 100 mil    |
| `PARAFAL.glb`      | Versão detalhada, para imagens de perto e capas        | 210 mil    |
| `texturas/`        | As imagens soltas da versão de jogo, 4096 px           |            |

Tamanho real, em metros: 1,095 de comprimento por 0,214 de altura. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar a alavanca de armar, Atirar, Rajada, Trocar o seletor, Rebater a coronha, Levantar a alça de transporte, Trocar o alcance da mira e Abrir a arma.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Texturas

O **GLB** é o que mostra o metal certo em qualquer programa. O **FBX** não guarda metal nem rugosidade, então leva uma cor com o reflexo já pintado.
Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `PARAFAL_cor` em Base Map, `PARAFAL_unity_metal_suavidade` em Metallic (suavidade no alfa), `PARAFAL_normal` marcada como Normal map.
- **Unreal:** `PARAFAL_cor`, `PARAFAL_normal_directx` e `PARAFAL_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.

O nome "IMBEL" gravado na arma é de um fabricante real, e o número de série é inventado. Num jogo comercial, troque por um nome inventado ou peça licença.
