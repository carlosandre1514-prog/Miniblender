# mao.sh prefixo [SEM] vista... : só as mãos em argila; vista = E0 E90 E180 E-90 (esquerda) ou D0 D-90 D180 D90 (direita), centro h .905, z .045
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; shift; M=argila
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/t0.js 00 01 05 06 07 08 10 12 70 72 97mao; bash rec.sh $S/t0.js | head -3 | cut -c1-600; fi
A=(); for v in "$@"; do l=${v:0:1}; a=${v:1}; A+=("{\"rapido\":true,\"modo\":\"$M\",\"foco\":[\"Régua $l\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":8}],\"tamanho\":\"grande\"}" $S/$p$v.jpg); done
bash v.sh $S/t0.js "${A[@]}"
