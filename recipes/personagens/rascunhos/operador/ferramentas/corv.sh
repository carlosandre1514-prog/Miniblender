# corv.sh receita.js|SEM prefixo fov 'foco com %' tamanho vista... : fotos em cor com a luz girando junto com a câmera (como na ficha); vista = L+az (D0 E90 D-90…) ou só az; % no foco vira a letra
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; R=$1; P=$2; V=$3; F=$4; T=$5; shift 5
curl -s -o /dev/null http://127.0.0.1:7708/ponte/quem || { bash ./mcp8.sh; sleep 5; }
if [ "$R" != SEM ]; then for i in 1 2 3; do timeout 300 node cl8.mjs receita_escrever "@$R::{\"ver\":false}" /dev/null > w8.log 2>&1; grep -q "Receita pronta" w8.log && break; sleep 4; done; head -1 w8.log | cut -c1-300; fi
for v in "$@"; do l=${v:0:1}; a=${v:1}; case $l in D|E) ;; *) l=; a=$v;; esac
  node cl8.mjs executar "{\"codigo\":\"scene({ light: 'grafite', turn: $a, exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });\"}" /dev/null > /dev/null 2>&1
  f=$S/$P$v.jpg; rm -f $f; timeout 1500 node cl8.mjs ver "{${F:+\"foco\":[\"${F//%/$l}\"],}\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":$V}],\"tamanho\":\"$T\"}" $f > c8.out 2>&1; grep -A6 "Problemas" c8.out | cut -c1-240; tail -2 c8.out | tr '\n' ' ' | cut -c1-200; echo; done
