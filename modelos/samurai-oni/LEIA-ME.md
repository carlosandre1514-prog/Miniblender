# Samurai Oni

Personagem feito na Forja a partir das folhas de referência: máscara oni vermelha, juba branca, armadura de couro com ouro, onis de bronze nos ombros, na cintura, nos joelhos e nos tornozelos.

- `SAMURAI_ONI_jogo.glb`: 457 mil triângulos, em quatro partes (`Corpo`, `Cabeca`, `Cabelo`, `Colar`), cada uma com cor, aspereza/metal/oclusão e relevo. Corpo em 4096, cabeça em 2048, cabelo em 1024, colar em 512. Metros, Y para cima, frente em +Z, pés no zero. Ainda sem ossos.
- Receita: `recipes/personagens/oni/*.js`, juntas na ordem dos nomes (na Forja, em Modelos prontos, Personagens).
- Página para girar: `ferramentas/vitrine/`.

Refazer, com o Vite na porta 5199 (as partes juntas em `oni.js`):

```
node ferramentas/exporta.cjs oni.js partes '{"refazer":true,"esconder":true,"q":1e6,"completo":false,"ms":600000,"grupos":{…}}'
python3 -I ferramentas/junta_glb.py modelos/samurai-oni/SAMURAI_ONI_jogo.glb Corpo=partes/corpo.glb Cabeca=partes/cabeca.glb Cabelo=partes/cabelo.glb Colar=partes/colar.glb
node ferramentas/vitrine/pacote.mjs recipes/personagens/oni/vitrine.mjs partes pacote
node ferramentas/vitrine/monta.mjs pacote pagina
```
