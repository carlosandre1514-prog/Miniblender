# br.sh prefixo vista... : blusa e braços em argila; vista = D0 D-90 D180 (braço direito) ou E0 E90 E180 (esquerdo); "SEM" antes = não recarrega a receita
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; shift
if [ "$1" = SEM ]; then shift; else bash op/monta.sh $S/t0.js 00 01 05 06 07 08 10 12 70 72 97braco; bash rec.sh $S/t0.js | head -3 | cut -c1-600; fi
A=(); for v in "$@"; do l=${v:0:1}; a=${v:1}; A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":[\"Régua $l\"],\"vistas\":[{\"az\":$a,\"el\":0,\"fov\":12}],\"tamanho\":\"grande\"}" $S/$p$v.jpg); done
bash v.sh $S/t0.js "${A[@]}"
