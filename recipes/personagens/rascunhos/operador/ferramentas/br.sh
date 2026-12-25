# br.sh prefixo 'foco' az... : blusa e braços em argila, várias vistas do mesmo modelo (foco = lista de peças ou null)
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; p=$1; f=$2; shift 2
bash op/monta.sh $S/t0.js 00 01 05 06 07 10 12 70 72 97braco
bash rec.sh $S/t0.js | head -3 | cut -c1-600
A=(); for a in "$@"; do A+=("{\"rapido\":true,\"modo\":\"argila\",\"foco\":$f,\"vistas\":[{\"az\":$a,\"el\":2,\"fov\":12}],\"tamanho\":\"grande\"}" $S/$p$a.jpg); done
bash v.sh $S/t0.js "${A[@]}"
