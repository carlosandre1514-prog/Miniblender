# qt.sh prefixo quadro [SEM] az... : só o tronco (blusa, gola, colete, bolsos, mochila, rádio, braços, cinto) em argila, no quadro calibrado → prefixo+az.jpg
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; Q=$2; shift 2
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/tt.js 00 01 05 06 07 08 10 12 30 31 35 40 50 60 61 32 65 70 98tronco 98regua 89luz; bash rec.sh $S/tt.js | head -3 | cut -c1-600; fi
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":[\"Régua $Q\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":1.2}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/tt.js "${A[@]}"
