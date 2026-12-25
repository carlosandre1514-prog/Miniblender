# qp.sh prefixo quadro [SEM] az... : só pernas e cinto em argila, no quadro calibrado (rápido) → prefixo+az.jpg
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; Q=$2; shift 2
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/tp.js 00 01 05 06 07 08 10 12 20 30 49 50 51 52 98pernas 98regua 89luz; bash rec.sh $S/tp.js | head -3 | cut -c1-600; fi
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":[\"Régua $Q\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":1.2}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/tp.js "${A[@]}"
