# arma4.sh : refaz os clipes leves e põe a M4A1 no lugar em que a mão a segura agora (pm4)
S=/tmp/claude-0/s/887464718894/scratchpad; cd $S; bash op/mv.sh "${1:-.}" | cut -c1-230; python3 arma/soquete.py pt pm && python3 -I arma/troca.py pm arma/m4.npz pm4
