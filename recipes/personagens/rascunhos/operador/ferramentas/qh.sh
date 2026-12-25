# qh.sh prefixo [SEM] az... : só a cabeça (com gola e ombros) em argila, quadro cabeca, el 0 → prefixo+az.jpg
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; shift
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/th.js 00 01 05 06 07 08 10 12 30 59 60 61 65 70 98regua 98cabeca; bash rec.sh $S/th.js | head -3 | cut -c1-600; fi
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":[\"Régua cabeca\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":1.2}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/th.js "${A[@]}"
