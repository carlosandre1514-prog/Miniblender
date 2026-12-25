# mv.sh [filtro] : refaz só os clipes (receita leve, sem malha) → pt.nos.json e mede os braços
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; bash op/monta.sh $PWD/tmv.js 00 01 05 08desce 94fuzil 94pistola 95osso 96clipes 97leve
timeout 118 node --experimental-strip-types op/pele.mts tmv.js pt nos 2>&1 | head -12 | cut -c1-600 && timeout 100 node --experimental-strip-types op/pulso.mts pt.nos.json "${1:-.}"
