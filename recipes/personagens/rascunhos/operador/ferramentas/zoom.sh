# zoom.sh saida.jpg az el fov '["peças de foco"]' [modo] : detalhe em argila da receita já carregada (porta 5199)
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; bash v.sh $S/t0.js "{\"rapido\":true,\"modo\":\"${6:-argila}\",\"foco\":$5,\"vistas\":[{\"az\":$2,\"el\":$3,\"fov\":$4}],\"tamanho\":\"grande\"}" $S/$1
