# guarda.sh "mensagem" : copia o rascunho do operador para o repositório, faz commit e envia
S=/tmp/claude-0/s/887464718894/scratchpad; cd /home/user/Miniblender; D=recipes/personagens/rascunhos/operador; mkdir -p $D/ferramentas
rm -f $D/*.js; cp $S/op/src/*.js $D/; cp $S/op/{q6.sh,qh.sh,corx.sh,par6.py,apar.py,incl.py,contorno.py,tons.py,dump.mts,ids.mts,qt.sh,tomp.py,monta.sh,corpo.sh,br.sh,bt2.sh,corm.sh,corv.sh,encaixe.sh,guarda.sh,mao.sh,q5.sh,qc.sh,qp.sh,zoom.sh,tira.py,cal.py,medb.py,medem.py,par2.py,par3.py,par4.py,par5.py,refg.py,sil.py,tom.py,vistas.py,tracos.py,tracos2.py,dobras2.json,contraste.py,lado.py,pesos.py,pele.mts,quadros.mts,pinta.c,poses.py,foto.py,fazton.py,ajusta.py,tom_fixo.json,jo.sh,bo.sh,ca.sh} $D/ferramentas/ 2>/dev/null; cp $S/pose5.mts $S/numlog.mts $D/ferramentas/
git add $D src mcp/server.mjs tests; git commit -q -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012EZ5KHSpcmsvqDNqcgsFJC" && git push -u origin claude/wonderful-thompson-5z0vxy 2>&1 | tail -2; git log --oneline | head -2; git status --short | head
