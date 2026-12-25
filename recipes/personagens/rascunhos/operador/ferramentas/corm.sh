# corm.sh prefixo : mão esquerda em cor, frente e lado (luz girando com a câmera), + comparação e medida
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; J='"foco":["Régua E"],"tamanho":"grande"'
bash op/monta.sh $S/tm0.js 00 01 05 06 07 08 10 12 70 72 97mao; bash op/monta.sh $S/tm90.js 00 01 05 06 07 08 10 12 70 72 97xm90
bash cor.sh $S/tm0.js "{$J,\"vistas\":[{\"az\":0,\"el\":0,\"fov\":8}]}" $S/$1E0.jpg; bash cor.sh $S/tm90.js "{$J,\"vistas\":[{\"az\":90,\"el\":0,\"fov\":8}]}" $S/$1E90.jpg
python3 -I op/medem.py $1E0.jpg $1E90.jpg; python3 -I op/par4.py $1.png 5000 0.81,1.0 0.065 E0=$1E0.jpg:0.347 E90=$1E90.jpg:-0.045:0.065
