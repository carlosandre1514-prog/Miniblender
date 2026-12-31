class_name Perfil
extends RefCounted
# O que é da pessoa e fica guardado no aparelho: nome, retrato, moedas, itens, o que está usando e os ajustes.
const ARQUIVO := "user://perfil.json"
const INICIO := 1000
const RARIDADES := {comum = "Comum", raro = "Raro", epico = "Épico", lendario = "Lendário"}
const COR_DA_RARIDADE := {comum = Color("#8d98a3"), raro = Color("#3f8fd8"), epico = Color("#a65be0"), lendario = Color("#f0a81e")}
const AJUSTES := {sens = 1.0, nitidez = 1.0, som = 0.9, musica = 0.6, nivel = "", quadros = 0, hora = "dia", mapa = "doca", vibra = true}
static var FARDAS: Array = []
static var PINTURAS: Array = []
static var RETRATOS: Array = []
static var PACOTES: Array = [] # roupa e pintura vendidas juntas na loja
static var VITRINE := {} # em que arma cada pintura aparece nas fotos da loja
var aj := AJUSTES.duplicate()
var nome := "Operador"
var retrato := "urbano"
var moedas := INICIO
var tem: Array = []
var farda_id := "urbano"
var pinta_id := {} # arma -> pintura
var acess := {} # arma -> {encaixe: acessório}
var arma_id := "m4a1mk2"
var derrubados := 0
var cabecas := 0
var partidas := 0
var lento := false # este aparelho fica melhor em 30 quadros firmes
var _freios := {}
var _suja := false

func _init() -> void:
	if FARDAS.is_empty():
		var J: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://jogo/itens.json"))
		FARDAS = J.fardas
		PINTURAS = J.pinturas
		RETRATOS = J.retratos
		PACOTES = J.pacotes
		VITRINE = J.vitrine
		for x in PACOTES:
			x.tipo = "pacote"
		for x in FARDAS:
			x.tipo = "farda"
		for x in PINTURAS:
			x.tipo = "pintura"
	abre()

func abre() -> void:
	if not FileAccess.file_exists(ARQUIVO):
		return
	var J: Variant = JSON.parse_string(FileAccess.get_file_as_string(ARQUIVO))
	if not J is Dictionary:
		return
	nome = str(J.get("nome", nome)).left(16)
	retrato = J.get("retrato", retrato)
	moedas = int(J.get("moedas", moedas))
	tem = J.get("tem", [])
	farda_id = J.get("farda", farda_id)
	pinta_id = J.get("pinta", {})
	acess = J.get("acessorios", {})
	arma_id = J.get("arma", arma_id)
	_vira_skin()
	derrubados = int(J.get("derrubados", 0))
	cabecas = int(J.get("cabecas", 0))
	partidas = int(J.get("partidas", 0))
	lento = bool(J.get("lento", false))
	var A: Dictionary = J.get("ajustes", {})
	for k in AJUSTES:
		if A.has(k) and typeof(A[k]) in [typeof(AJUSTES[k]), TYPE_FLOAT, TYPE_INT]:
			aj[k] = type_convert(A[k], typeof(AJUSTES[k]))
	if not aj.quadros in [0, 1, 2]:
		aj.quadros = 0

## até a versão 1.1, os dois dragões eram armas à parte: quem estava com um deles continua com ele, agora na AK-47
func _vira_skin() -> void:
	for q in PINTURAS:
		if q.has("modelo"):
			pinta_id.erase(q.modelo)
			if arma_id == q.modelo:
				arma_id = q.arma
				pinta_id[q.arma] = q.id

## grava numa cópia e só depois troca: se o aparelho apagar no meio, o arquivo antigo continua inteiro
func guarda() -> void:
	_suja = false
	var f := FileAccess.open(ARQUIVO + ".novo", FileAccess.WRITE)
	if not f:
		return
	f.store_string(JSON.stringify({nome = nome, retrato = retrato, moedas = moedas, tem = tem, farda = farda_id, pinta = pinta_id, acessorios = acess, arma = arma_id, derrubados = derrubados, cabecas = cabecas, partidas = partidas, lento = lento, ajustes = aj}))
	f.close()
	DirAccess.rename_absolute(ARQUIVO + ".novo", ARQUIVO)

## os acessórios de uma arma: encaixe -> item, só o que ela aceita
func acessorios(id: String) -> Dictionary:
	var q: Variant = acess.get(id, {})
	return Catalogo.arruma(id, q if q is Dictionary else {})

func poe_acessorio(id: String, encaixe: String, item: String) -> void:
	var q := acessorios(id)
	q[encaixe] = item
	acess[id] = Catalogo.arruma(id, q, encaixe)
	guarda()

func guarda_se_mudou() -> void:
	if _suja:
		guarda()

func ajuste(k: String, v: Variant) -> void:
	if aj[k] != v:
		aj[k] = v
		if k in ["quadros", "nivel"]: # a pessoa escolheu: tenta de novo do jeito dela
			lento = false
		_suja = true

func derrubou(g: int, cabeca: bool) -> void:
	moedas += g
	derrubados += 1
	if cabeca:
		cabecas += 1
	_suja = true

# ---------- itens ----------
static func chave(i: Dictionary) -> String:
	return "%s:%s" % [i.tipo, i.id]
static func raridade(i: Dictionary) -> String:
	if i.tipo == "pacote":
		var R := do_pacote(i).map(func(x): return RARIDADES.keys().find(raridade(x)))
		return RARIDADES.keys()[R.max()]
	return i.raro if i.has("raro") else "comum" if i.preco == 0 else "raro" if i.preco < 700 else "epico" if i.preco < 1000 else "lendario"
## quanto o mercado paga por um item usado
static func usado(i: Dictionary) -> int:
	return roundi(i.preco / 20.0) * 10
static func acha(L: Array, id: String) -> Dictionary:
	for x in L:
		if x.id == id:
			return x
	return L[0]
static func a_venda() -> Array:
	return (FARDAS + PINTURAS).filter(func(i): return i.preco > 0)

## as ofertas mudam à meia-noite do aparelho; no mesmo dia são sempre as mesmas
static func hoje() -> int:
	var d := Time.get_date_dict_from_system()
	return int(d.year) * 372 + (int(d.month) - 1) * 31 + int(d.day)
static var _do_dia := []
static func ofertas() -> Array:
	if _do_dia.is_empty() or _do_dia[0] != hoje():
		_do_dia = [hoje(), _sorteia()]
	return _do_dia[1].duplicate()
static func _sorteia() -> Array:
	var s := [hoje()]
	var r := func() -> float:
		s[0] = (s[0] * 1103515245 + 12345) & 0x7fffffff
		return s[0] / 2147483647.0
	var L := a_venda()
	r.call()
	var S := []
	for k in 3:
		var i: Dictionary = L.pop_at(int(r.call() * L.size()))
		var corte: int = [20, 25, 30, 40][int(r.call() * 4)]
		S.append({item = i, corte = corte, por = roundi(i.preco * (100 - corte) / 1000.0) * 10})
	return S

## quanto custa hoje: {por, corte}, já com a oferta do dia
static func custa(i: Dictionary) -> Dictionary:
	for o in ofertas():
		if chave(o.item) == chave(i):
			return o
	return {item = i, por = int(i.preco), corte = 0}

# ---------- pacotes ----------
const NO_PACOTE := 0.85 # levar junto custa 15% menos que a soma de hoje
static func do_pacote(p: Dictionary) -> Array:
	return p.itens.map(func(k: String): return acha(FARDAS if k.begins_with("farda:") else PINTURAS, k.get_slice(":", 1)))
## só cobra o que falta, e nunca menos do que o mercado paga de volta: {por, cheio, corte, falta}
func custa_pacote(p: Dictionary) -> Dictionary:
	var falta := do_pacote(p).filter(func(i): return not possui(i))
	var cheio := 0
	var soma := 0
	var volta := 0
	for i in falta:
		cheio += int(i.preco)
		soma += int(custa(i).por)
		volta += usado(i)
	var por := maxi(ceili(soma * NO_PACOTE / 10.0) * 10, volta + 10) if falta else 0
	return {por = por, cheio = cheio, corte = roundi(100.0 - 100.0 * por / cheio) if cheio else 0, falta = falta}
func compra_pacote(p: Dictionary) -> bool:
	var c := custa_pacote(p)
	if c.falta.is_empty() or moedas < c.por:
		return false
	moedas -= c.por
	for i in c.falta:
		tem.append(chave(i))
	guarda()
	return true
## o pacote em destaque muda todo dia, passando pelos que a pessoa ainda não tem
func pacote_do_dia() -> Dictionary:
	for k in PACOTES.size():
		var p: Dictionary = PACOTES[(hoje() + k) % PACOTES.size()]
		if custa_pacote(p).falta:
			return p
	return PACOTES[hoje() % PACOTES.size()]

func possui(i: Dictionary) -> bool:
	if i.tipo == "pacote":
		return do_pacote(i).all(possui)
	return i.preco == 0 or chave(i) in tem

func compra(i: Dictionary, por := -1) -> bool:
	var v := int(i.preco) if por < 0 else por
	if possui(i) or moedas < v:
		return false
	moedas -= v
	tem.append(chave(i))
	guarda()
	return true

func vende(i: Dictionary) -> int:
	if i.preco == 0 or not possui(i):
		return 0
	tem.erase(chave(i))
	# o que estava em uso volta para a cor de fábrica
	if i.tipo == "farda" and farda_id == i.id:
		farda_id = "urbano"
	if i.tipo == "pintura":
		for a in pinta_id.keys():
			if pinta_id[a] == i.id:
				pinta_id.erase(a)
	moedas += usado(i)
	guarda()
	return usado(i)

func farda() -> Dictionary:
	return acha(FARDAS, farda_id)
func pintura(arma: String) -> Dictionary:
	return acha(pinturas(arma), pinta_id.get(arma, "fabrica"))
## o que serve numa arma: as pinturas de todas e as skins feitas só para ela
static func pinturas(arma: String) -> Array:
	return PINTURAS.filter(func(q): return q.get("arma", arma) == arma)
## uma skin com "modelo" troca a arma inteira por outra malha; a cor de fábrica e as pinturas usam a malha da própria arma
static func modelo(arma: String, q: Dictionary) -> String:
	return q.get("modelo", arma)
static func foto(arma: String, q: Dictionary) -> String:
	return "foto-arma-%s-%s" % [modelo(arma, q), "fabrica" if q.has("modelo") else q.id]

## nível pelos alvos derrubados: o primeiro pede 10 e cada um pede 5 a mais que o anterior
func nivel() -> Dictionary:
	var n := derrubados
	var de := 10
	var x := 1
	while n >= de:
		n -= de
		x += 1
		de += 5
	return {nivel = x, tem = n, de = de}

# ---------- no operador ----------
func veste(op: Operador) -> void:
	op.farda(farda().get("partes"))
func pinta(op: Operador, id: String, q := pintura(id)) -> void:
	op.pinta_arma(modelo(id, q), q.get("tons"), q.get("p"))

## arma clara recebe menos luz de perto, para a cor não estourar
func freio(id: String) -> float:
	var q := pintura(id)
	if not _freios.has(q.id):
		var l := 0.0
		for t in q.get("tons", []):
			var c := Color(t).srgb_to_linear()
			l += (c.r * 0.21 + c.g * 0.72 + c.b * 0.07) / 4
		_freios[q.id] = 1 / (1 + 6 * l)
	return _freios[q.id]
