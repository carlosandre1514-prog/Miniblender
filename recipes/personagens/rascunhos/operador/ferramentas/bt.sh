# bt.sh prefixo : bota nova em argila, três lados
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S
bash op/q.sh $S/$1-a.jpg '{"foco":["Bota direita","Sola direita"],"vistas":[{"az":-90,"el":3,"fov":14}],"tamanho":"grande"}' 00 01 05 06 07 08 10 12 20 96bota
bash v.sh $S/t0.js '{"rapido":true,"modo":"argila","foco":["Bota direita","Sola direita"],"vistas":[{"az":0,"el":3,"fov":14}],"tamanho":"grande"}' $S/$1-b.jpg '{"rapido":true,"modo":"argila","foco":["Bota direita","Sola direita"],"vistas":[{"az":180,"el":3,"fov":14}],"tamanho":"grande"}' $S/$1-c.jpg
