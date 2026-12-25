# perto.sh saida.jpg 'regex das peças' az el fov 'alvo x,y,z' dist tamanho : só algumas peças, em cor, na nitidez final
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; O=$1; shift; echo "const SO = /$1/;" > op/src/97so1.js; bash op/monta.sh $PWD/tperto.js 00 05 06 07 08tons 08desce 09 10 12 20 30 31 32 35 40 49 50 51 52 59 60 61 65 70 72 90 97so1 98so 99luz2
curl -s -o /dev/null http://127.0.0.1:7708/ponte/quem || { bash ./mcp8.sh; sleep 5; }
for i in 1 2 3; do timeout 400 node cl8.mjs receita_escrever "@tperto.js::{\"ver\":false}" /dev/null > w8.log 2>&1; grep -q "Receita pronta" w8.log && break; sleep 4; done; head -1 w8.log | cut -c1-300
node cl8.mjs executar "{\"codigo\":\"scene({ light: 'ficha', turn: $2, exposure: 2.2 });\"}" /dev/null > /dev/null 2>&1; rm -f $O
timeout 1500 node cl8.mjs ver "{\"vistas\":[{\"az\":$2,\"el\":$3,\"fov\":$4,\"dist\":$6,\"alvo\":[$5]}],\"tamanho\":\"${7:-grande}\"}" $O > c8.out 2>&1; grep -A6 "Problemas" c8.out | cut -c1-240; tail -2 c8.out | tr '\n' ' ' | cut -c1-200; echo
