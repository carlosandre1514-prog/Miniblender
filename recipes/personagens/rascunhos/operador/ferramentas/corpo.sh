# corpo.sh prefixo az... : corpo inteiro em argila
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; shift
bash op/monta.sh $S/t0.js 00 01 05 06 07 08 10 12 20 30 31 35 40 49 50 51 52 60 61 32 65 70 72 90 99
bash rec.sh $S/t0.js | head -3 | cut -c1-300
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"vistas\":[{\"az\":$a,\"el\":3,\"fov\":14}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/t0.js "${A[@]}"
