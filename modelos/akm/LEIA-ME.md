# AKM

| Arquivo | Para quê | Triângulos |
| --- | --- | --- |
| `AKM_jogo.fbx` | Unity e Unreal: esqueleto, animações e texturas dentro | 60 mil |
| `AKM_jogo.glb` | Godot, web e Blender: as mesmas peças e animações | 60 mil |
| `AKM.glb` | Versão detalhada, para imagens de perto e capas | 239 mil |
| `texturas/` | As imagens soltas da versão de jogo, 4096 px | |

Tamanho real, em metros: 0,885 de comprimento. O cano aponta para +X e o alto é +Y (no Blender, +Z).

## Animações

Tirar o carregador, Colocar o carregador, Recarga, Recarga vazia, Puxar o ferrolho, Atirar, Rajada (repete), Trocar o seletor e Regular a alça.
No FBX os nomes vão sem acento e com `_`, por exemplo `Recarga_vazia`, a 60 quadros por segundo.

## Peças que se mexem

`eixo_carregador`, `eixo_ferrolho`, `eixo_gatilho`, `eixo_seletor`, `eixo_retem`, `eixo_alca`, `eixo_cursor` e `eixo_capsula` (a cápsula ejetada).

## Pontos de encaixe

`soquete_boca` (clarão do tiro), `soquete_ejecao` (saída das cápsulas), `soquete_mira`, `soquete_mao_direita` e `soquete_mao_esquerda`.

## Texturas

São as mesmas da versão detalhada, em 4096 px: a versão de jogo só tem menos triângulos.

O **GLB** é o que mostra o aço certo em qualquer programa. O formato **FBX** não guarda metal nem rugosidade, então dentro dele vai
uma cor com o reflexo do aço já pintado, boa para ver o modelo. Na Unity e na Unreal, ligue no material as imagens da pasta `texturas/`:

- **Unity (URP ou HDRP simples):** `AKM_cor` em Base Map, `AKM_unity_metal_suavidade` em Metallic (suavidade no alfa), `AKM_normal` marcada como Normal map.
- **Unreal:** `AKM_cor`, `AKM_normal_directx` e `AKM_orm` (sem sRGB: R oclusão, G rugosidade, B metal).
- **Godot e web:** o GLB já vem com tudo ligado.
