# bt2.sh prefixo 'foco' az... : bota e barra da calça em argila, várias vistas do mesmo modelo
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; f=$2; shift 2
bash op/monta.sh $S/t0.js 00 01 05 06 07 08 10 12 20 96bota
bash rec.sh $S/t0.js | head -3 | cut -c1-300
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":$f,\"vistas\":[{\"az\":$a,\"el\":3,\"fov\":14}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/t0.js "${A[@]}"
