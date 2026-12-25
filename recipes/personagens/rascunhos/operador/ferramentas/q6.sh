# q6.sh prefixo x0,x1,h0,h1 [SEM] az... : corpo inteiro em argila com a câmera da ficha (0,95 m de altura, 4,67 m de distância) e o recorte pedido (metros) → prefixo+az.jpg
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; IFS=, read x0 x1 h0 h1 <<< "$2"; shift 2
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/t0.js 00 01 05 06 07 08 10 12 20 30 31 35 40 49 50 51 52 59 60 61 32 65 70 72 90 98regua 99; bash rec.sh $S/t0.js | head -3 | cut -c1-600; fi
b=$(python3 -I -c "print(round($h0-0.95,4),',',round($h1-0.95,4))"); IFS=, read y0 y1 <<< "$b"
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":[\"Régua corpo\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":27,\"dist\":4.67,\"alvo\":[0,0.95,0],\"recorte\":[$x0,$y0,$x1,$y1]}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/t0.js "${A[@]}"
# solta a página: sem isto ela continua assando as texturas da cena para a tela
timeout 60 node cl.mjs receita_escrever "@$S/vazio.js::{\"ver\":false}" /dev/null > /dev/null 2>&1
