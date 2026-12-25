# corx.sh prefixo x0,x1,h0,h1 tamanho [SEM|receita.js] az... : fotos em cor com a câmera da ficha (0,95 m; 4,67 m) e a luz girando junto → prefixo+az.jpg
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; P=$1; IFS=, read x0 x1 h0 h1 <<< "$2"; T=$3; R=$4; shift 4
curl -s -o /dev/null http://127.0.0.1:7708/ponte/quem || { bash ./mcp8.sh; sleep 5; }
if [ "$R" != SEM ]; then for i in 1 2 3; do timeout 400 node cl8.mjs receita_escrever "@$R::{\"ver\":false}" /dev/null > w8.log 2>&1; grep -q "Receita pronta" w8.log && break; sleep 4; done; head -1 w8.log | cut -c1-300; fi
b=$(python3 -I -c "print(round($h0-0.95,4),',',round($h1-0.95,4))"); IFS=, read y0 y1 <<< "$b"
for a in "$@"; do node cl8.mjs executar "{\"codigo\":\"scene({ light: 'grafite', turn: $a, exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });\"}" /dev/null > /dev/null 2>&1
  f=$S/$P$a.jpg; rm -f $f; timeout 1500 node cl8.mjs ver "{\"foco\":[\"Régua corpo\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":27,\"dist\":4.67,\"alvo\":[0,0.95,0],\"recorte\":[$x0,$y0,$x1,$y1]}],\"tamanho\":\"$T\"}" $f > c8.out 2>&1; grep -A6 "Problemas" c8.out | cut -c1-240; tail -2 c8.out | tr '\n' ' ' | cut -c1-200; echo; done
