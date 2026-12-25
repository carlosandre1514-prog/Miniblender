# guarda.sh "mensagem" : copia o rascunho do operador para o repositório, faz commit e envia
S=/tmp/claude-0/s/887464718894/scratchpad; cd /home/user/Miniblender; D=recipes/personagens/rascunhos/operador; mkdir -p $D/ferramentas
rm -f $D/*.js; cp $S/op/src/*.js $D/; for f in $S/op/*.{mts,sh,py,c,cjs,json} $S/arma/*.py; do [ -f "$f" ] && [ $(stat -c %s "$f") -lt 60000 ] && cp "$f" $D/ferramentas/; done; cp $S/pose5.mts $S/numlog.mts $D/ferramentas/
git add $D src mcp/server.mjs tests ferramentas; git commit -q -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012EZ5KHSpcmsvqDNqcgsFJC" && git push -u origin claude/wonderful-thompson-5z0vxy 2>&1 | tail -2; git log --oneline | head -2; git status --short | head
