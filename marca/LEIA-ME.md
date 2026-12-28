# Marca FERRABRÁS

O nome e o emblema (a máscara de ferro com o chapéu de meia-lua e três estrelas) foram criados para este projeto. Ferrabrás é o gigante das histórias de cordel; o nome junta "ferro" e "Brasil".

| Arquivo                                                     | O que é                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `logotipo.svg`, `logotipo.png`, `logotipo-transparente.png` | emblema com o nome                                                                   |
| `emblema.svg`                                               | só o emblema                                                                         |
| `registro.json`                                             | cada arma com nome, número de série, data e a impressão digital (SHA-256) da receita |
| `codigos.json`                                              | a assinatura escondida de cada número de série                                       |

## O que cada arma leva

1. **Gravação à vista**: emblema, nome da marca, nome da arma, calibre e número de série (`FB-26-0NN`).
2. **Dados do arquivo**: aviso de direitos, marca, nome e série dentro do GLB. O OBJ, o PLY, o STL e o pacote de texturas também levam o aviso.
3. **Assinatura escondida**: 18 pontos minúsculos dentro do aço do cano guardam um código de 16 algarismos. Continua lá depois de girar, aumentar, mudar de formato ou trocar a pintura. Refazer a malha do cano ou cortar muito os polígonos pode apagar.

## Como provar que um modelo é seu

    node ferramentas/marca.mjs ler modelo.glb
    node ferramentas/marca.mjs provar codigo-secreto-ferrabras.txt

O primeiro comando lê a assinatura escondida e diz de qual arma ela é. O segundo mostra que o código secreto, que só a pessoa dona da marca tem, gera todas as assinaturas. O `registro.json` guarda apenas a impressão digital do segredo, e as datas ficam no histórico do repositório.

## Arma nova

1. Gravar com `g.brand(..., { model, cal, serial: 'FB-26-0NN' })`, usando o próximo número livre do `registro.json`.
2. Rodar `node ferramentas/marca.mjs registro`.
