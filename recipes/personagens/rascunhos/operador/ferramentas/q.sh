# q.sh saida.jpg 'json (sem rapido/modo)' modulos... : só a forma, em argila, sem texturas
S=/tmp/claude-0/s/887464718894/scratchpad; o=$1; j=$2; shift 2; bash $S/op/r.sh $o "{\"rapido\":true,\"modo\":\"argila\",${j#\{}" "$@"
