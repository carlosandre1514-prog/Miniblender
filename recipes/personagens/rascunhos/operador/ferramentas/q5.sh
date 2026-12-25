# q5.sh prefixo quadro [SEM|receita.js] az... : corpo inteiro em argila no quadro pedido (corpo, pernas, peito, cabeca), el 0 → prefixo+az.jpg
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; Q=$2; shift 2
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/t0.js 00 01 05 06 07 08 10 12 20 30 31 35 40 49 50 51 52 59 60 61 32 65 70 72 90 98regua 99; bash rec.sh $S/t0.js | head -3 | cut -c1-600; fi
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":[\"Régua $Q\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":1.2}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/t0.js "${A[@]}"
