# monta.sh saida.js modulo... : junta os módulos na ordem
cd /tmp/claude-0/s/887464718894/scratchpad/op/src; o=$1; shift; for m in "$@"; do cat $m*.js; done > $o
