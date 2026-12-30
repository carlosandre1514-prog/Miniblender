class_name Loja
extends Control
# A loja: prateleiras que correm de lado, com cartazes que levam as cores de cada item, e a página de um pacote ou item com a prova ao vivo.
# O desenho é daqui: as chapas onduladas são as dos contêineres da Doca 7.
const ABAS := [["destaque", "Destaques"], ["pacote", "Pacotes"], ["farda", "Operador"], ["pintura", "Armas"]]
const VAO := 10.0
const VERDE := Color("#58d68a")
static var _clarao: GradientTexture2D
var L: Lobby
var _faixa: Control # onde os cartazes ficam
var _x := 0.0
var _alto := 0.0
var _so := {} # numa página de pacote: o item visto sozinho

func monta() -> void:
	if L.aberto:
		_pagina()
	else:
		_prateleiras()

# ---------- cores e desenho ----------
static func tons(i: Dictionary) -> Array:
	var T: Array = Perfil.do_pacote(i)[0].partes.camisa.tons if i.tipo == "pacote" else i.partes.camisa.tons if i.tipo == "farda" else i.tons
	return T.map(func(t): return Color(t))

## a cor do fundo: a mais viva do item, sem ficar clara demais para o texto
static func cor_de(i: Dictionary) -> Color:
	var m := Color("#46525c")
	for t: Color in tons(i):
		if t.s * t.v > m.s * m.v:
			m = t
	return Color.from_hsv(m.h, minf(m.s, 0.78), clampf(m.v, 0.42, 0.66))

static func clarao() -> GradientTexture2D:
	if not _clarao:
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 0.62))
		g.set_color(1, Color(1, 1, 1, 0))
		g.interpolation_mode = Gradient.GRADIENT_INTERPOLATE_CUBIC
		_clarao = GradientTexture2D.new()
		_clarao.gradient = g
		_clarao.fill = GradientTexture2D.FILL_RADIAL
		_clarao.fill_from = Vector2(0.5, 0.5)
		_clarao.fill_to = Vector2(1.0, 0.5)
		_clarao.width = 128
		_clarao.height = 128
	return _clarao

## chapa de contêiner: a cor do item, as ondas do metal e a luz atrás da figura
static func fundo(c: CanvasItem, r: Rect2, cor: Color, luz: Vector2, b := false) -> void:
	c.draw_rect(r, cor.darkened(0.3 if b else 0.16))
	var n := maxi(3, roundi(r.size.x / 46))
	var w := r.size.x / n
	for k in n:
		var x := r.position.x + k * w
		c.draw_rect(Rect2(x, r.position.y, w * 0.18, r.size.y), Color(1, 1, 1, 0.07))
		c.draw_rect(Rect2(x + w * 0.54, r.position.y, w * 0.18, r.size.y), Color(0, 0, 0, 0.13))
	var l := minf(r.size.x, r.size.y) * 0.72
	var area := Rect2(luz - Vector2(l, l), Vector2(l, l) * 2)
	var q := area.intersection(r)
	c.draw_texture_rect_region(clarao(), q, Rect2((q.position - area.position) / area.size * 128, q.size / area.size * 128), Color(cor.lightened(0.45), 0.85))

## figura encostada embaixo, cortada pela moldura. foco: onde o meio dela cai, de 0 a 1
static func pessoa(c: CanvasItem, t: Texture2D, r: Rect2, altura: float, foco: float) -> void:
	if not t:
		return
	var s := t.get_size() * (altura / t.get_height())
	var a := Rect2(r.position + Vector2(r.size.x * foco - s.x / 2, r.size.y - s.y if altura <= r.size.y else 8.0), s)
	var q := a.intersection(r)
	c.draw_texture_rect_region(t, q, Rect2((q.position - a.position) / s * t.get_size(), q.size / s * t.get_size()))

static func cartaz(i: Dictionary) -> Texture2D:
	return Ui.figura("foto-farda-" + i.id if i.tipo == "farda" else "foto-cartaz-" + i.id)

static func que_e(i: Dictionary) -> String:
	return "Roupa e pintura" if i.tipo == "pacote" else "Roupa do operador" if i.tipo == "farda" else "Pintura de arma"

func custa(i: Dictionary) -> Dictionary:
	if i.tipo == "pacote":
		return L.perfil.custa_pacote(i)
	var o := Perfil.custa(i)
	return {por = o.por, corte = o.corte, cheio = int(i.preco)}

## preço de hoje e, riscado, o de antes; devolve a largura
func preco(c: CanvasItem, p: Vector2, tam: int, q: Dictionary) -> float:
	L._preco(c, q.por, p, tam, Color.WHITE)
	var x := p.x + tam * 1.1 + Ui.letra("7").get_string_size(Ui.dinheiro(q.por), 0, -1, tam).x
	if q.corte > 0:
		x += 12
		var w := Ui.texto(c, Ui.dinheiro(q.cheio), Vector2(x, p.y), roundi(tam * 0.8), Color(1, 1, 1, 0.66), "5")
		c.draw_line(Vector2(x - 2, p.y - tam * 0.27), Vector2(x + w + 2, p.y - tam * 0.27), Color(1, 1, 1, 0.8), 2, true)
		x += w
	return x - p.x

func selo(c: CanvasItem, p: Vector2, corte: int) -> void:
	c.draw_rect(Rect2(p, Vector2(66, 32)), Color.WHITE)
	Ui.texto(c, "-%d%%" % corte, p + Vector2(33, 24), 22, Color("#10151a"), "7", 1)

func visto(c: CanvasItem, p: Vector2, t := "Já é seu") -> void:
	c.draw_polyline(PackedVector2Array([p + Vector2(0, -7), p + Vector2(6, -1), p + Vector2(17, -14)]), VERDE, 3.5, true)
	Ui.texto(c, t, p + Vector2(26, 0), 19, VERDE, "7", 0, 3)

# ---------- prateleiras ----------
func _prateleiras() -> void:
	var w := L.raiz.size
	var chao := Ui.Quadro.new(func(c: Control):
		c.draw_rect(Rect2(-60, 0, w.x + 120, w.y), Color("#0d1114"))
		Ui.degrade(c, Rect2(-60, 0, w.x + 120, 120), Color("#20292f"), Color("#0d1114"), false))
	add_child(chao)
	# abas, na linha do título
	var x0 := L._m.x + 170
	var larga := minf(164, (w.x - L._m.y - 234 - 20 - x0) / 4)
	for k in 4:
		var q: Array = ABAS[k]
		L._bt(Rect2(x0 + k * larga, 14, larga, 56), func(c, b):
			var l: bool = L._aba == q[0]
			Ui.texto(c, q[1], Vector2(larga / 2, 36), Ui.ajeita(q[1], "7", 22, larga - 14), Color.WHITE if l or b else Ui.FRACA, "7", 1)
			if l:
				c.draw_rect(Rect2(14, 48, larga - 28, 5), Color.WHITE), func():
			if L._aba != q[0]:
				L._aba = q[0]
				L._monta(), self)
	var s := ScrollContainer.new()
	s.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	s.scroll_deadzone = 12
	s.position = Vector2(0, 80)
	s.size = Vector2(w.x, w.y - 80)
	add_child(s)
	_faixa = Control.new()
	_faixa.mouse_filter = Control.MOUSE_FILTER_PASS
	s.add_child(_faixa)
	_x = L._m.x
	_alto = w.y - 80 - 36 - 20
	call("_aba_" + L._aba)
	_faixa.custom_minimum_size = Vector2(_x - VAO + L._m.y, w.y - 80)
	(func(): if is_instance_valid(s): s.scroll_horizontal = L._rolou.get(L._aba, 0)).call_deferred()
	var aba := L._aba
	s.get_h_scroll_bar().value_changed.connect(func(v): if s.is_inside_tree() and not s.is_queued_for_deletion(): L._rolou[aba] = int(v))

func _titulo(t: String) -> Label:
	var l := L._rotulo(t, 22, Color.WHITE, "7")
	l.position = Vector2(_x, 0)
	_faixa.add_child(l)
	return l

func _poe(i: Dictionary, r: Rect2) -> void:
	var b := L._bt(Rect2(r.position + Vector2(_x, 36), r.size), _desenha, L.vai.bind("loja", i), _faixa)
	b.dado = i

## roupa ocupa a altura toda; pinturas vão duas a duas, e a que sobra fica grande
func _coluna(I: Array, larga_farda := 236.0, larga_arma := 330.0) -> void:
	var meia := (_alto - VAO) / 2
	for i in I:
		if i.tipo == "farda":
			_poe(i, Rect2(0, 0, larga_farda, _alto))
			_x += larga_farda + VAO
	var A := I.filter(func(i): return i.tipo == "pintura")
	for k in range(0, A.size(), 2):
		if k + 1 < A.size():
			_poe(A[k], Rect2(0, 0, larga_arma, meia))
			_poe(A[k + 1], Rect2(0, meia + VAO, larga_arma, meia))
		else:
			_poe(A[k], Rect2(0, 0, larga_arma, _alto))
		_x += larga_arma + VAO

func _aba_destaque() -> void:
	var p := L.perfil.pacote_do_dia()
	_titulo("Pacote do dia")
	_poe(p, Rect2(0, 0, 500, _alto))
	_x += 500 + 26
	var t := _titulo("Ofertas de hoje")
	L._conta = L._rotulo("", 17, Ui.FRACA)
	L._conta.position = Vector2(_x + t.get_minimum_size().x + 14, 4)
	_faixa.add_child(L._conta)
	_coluna(Perfil.ofertas().map(func(o): return o.item))
	_x += 16
	_titulo("Mais pacotes")
	for q in Perfil.PACOTES:
		if q.id != p.id:
			_poe(q, Rect2(0, 0, 300, _alto))
			_x += 300 + VAO

func _aba_pacote() -> void:
	_titulo("Levando junto sai mais barato")
	var larga := maxf(270, (L.raiz.size.x - L._m.x - L._m.y - VAO * (Perfil.PACOTES.size() - 1)) / Perfil.PACOTES.size())
	for q in Perfil.PACOTES:
		_poe(q, Rect2(0, 0, larga, _alto))
		_x += larga + VAO

func _aba_farda() -> void:
	_titulo("Roupas do operador")
	var I := Perfil.a_venda().filter(func(i): return i.tipo == "farda")
	_coluna(I, maxf(236, (L.raiz.size.x - L._m.x - L._m.y - VAO * (I.size() - 1)) / I.size()))

func _aba_pintura() -> void:
	_titulo("Pinturas que servem em todas as armas")
	var I := Perfil.a_venda().filter(func(i): return i.tipo == "pintura")
	I.sort_custom(func(a, b): return a.preco > b.preco)
	var larga := maxf(330, (L.raiz.size.x - L._m.x - L._m.y - VAO * 2) / 3.3)
	_poe(I[0], Rect2(0, 0, larga * 1.3, _alto)) # a mais cara abre a prateleira
	_x += larga * 1.3 + VAO
	_coluna(I.slice(1), 236, larga)

func _desenha(c: Ui.Botao, b: bool) -> void:
	var i: Dictionary = c.dado
	var r := Rect2(Vector2.ZERO, c.size)
	var cor := cor_de(i)
	var alto := r.size.y > 300
	var arma: bool = i.tipo == "pintura"
	fundo(c, r, cor, Vector2(r.size.x * 0.5, r.size.y * 0.4), b)
	if arma:
		L._cabe(c, cartaz(i), Rect2(14, 10 if alto else 4, r.size.x - 28, r.size.y - (110 if alto else 84)), Color(1.7, 1.6, 1.4) if i.id == "ouro" else Color(1.1, 1.1, 1.1))
	else:
		pessoa(c, cartaz(i), r, maxf(r.size.y - 14, r.size.x * 1.12), 0.55 if i.tipo == "pacote" else 0.55)
	var pe := 150.0 if alto else 84.0
	Ui.degrade(c, Rect2(0, r.size.y - pe, r.size.x, pe), Color(0.02, 0.025, 0.03, 0), Color(0.02, 0.025, 0.03, 0.9), false)
	c.draw_rect(Rect2(0, r.size.y - 5, r.size.x, 5), Perfil.COR_DA_RARIDADE[Perfil.raridade(i)])
	var q := custa(i)
	var y := r.size.y - 20
	var tem := L.perfil.possui(i)
	var x := 16.0
	if alto:
		if tem:
			visto(c, Vector2(x, y))
		else:
			preco(c, Vector2(x, y), 24, q)
		Ui.texto(c, que_e(i), Vector2(x, y - 32), 17, Color(1, 1, 1, 0.8), "5", 0, 3)
		var tam := Ui.ajeita(i.nome, "t", 54 if r.size.x > 380 else 38, r.size.x - 30)
		Ui.texto(c, i.nome, Vector2(x - 1, y - 58), tam, Color.WHITE, "t", 0, 4)
	else:
		if tem:
			visto(c, Vector2(x, y))
		else:
			preco(c, Vector2(x, y), 22, q)
		Ui.texto(c, i.nome, Vector2(x - 1, y - 30), Ui.ajeita(i.nome, "t", 32, r.size.x - 30), Color.WHITE, "t", 0, 4)
	if q.corte > 0 and not tem:
		selo(c, Vector2.ZERO, q.corte)
	c.draw_rect(r.grow(-1 if not b else -2), Color(1, 1, 1, 0.9 if b else 0.16), false, 4 if b else 2)

# ---------- página de um pacote ou item ----------
func _pagina() -> void:
	var i := L.aberto
	var w := L.raiz.size
	_prova(i)
	# embaixo, à esquerda: o que é, quanto custa e o botão
	var nome := Ui.Quadro.new()
	nome.desenha = func(c: Control):
		var v: Dictionary = _so if _so else i
		var cor: Color = Perfil.COR_DA_RARIDADE[Perfil.raridade(v)]
		c.draw_rect(Rect2(0, 0, 5, 132), cor)
		Ui.texto(c, "%s, %s" % [que_e(v), (Perfil.RARIDADES[Perfil.raridade(v)] as String).to_lower()], Vector2(20, 18), 18, cor.lightened(0.3), "7", 0, 4)
		Ui.texto(c, v.nome, Vector2(18, 68), Ui.ajeita(v.nome, "t", 54, 390), Color.WHITE, "t", 0, 6)
		Ui.texto(c, _frase(v), Vector2(20, 96), 18, Ui.TINTA, "5", 0, 4)
		var q := custa(i)
		if L.perfil.possui(i):
			visto(c, Vector2(20, 128))
		else:
			var x := 20 + preco(c, Vector2(20, 128), 25, q)
			if q.corte > 0:
				Ui.texto(c, "economia de %d%%" % q.corte, Vector2(x + 14, 127), 18, VERDE, "7", 0, 4)
	nome.position = Vector2(L._m.x, w.y - 24 - 62 - 14 - 134)
	nome.size = Vector2(420, 134)
	add_child(nome)
	L.ficha = nome
	L._acao(Rect2(L._m.x, w.y - 24 - 62, 380, 62), _botao(i), self)
	# à direita: o que vem dentro ou de que pacote faz parte
	var r := Rect2(w.x - L._m.y - 396, 84, 396, w.y - 84 - 24)
	add_child(_sombra(r.grow_individual(16, 10, 400, 40)))
	var y := r.position.y
	var I := Perfil.do_pacote(i) if i.tipo == "pacote" else []
	var tem_pintura: bool = i.tipo != "farda"
	if I:
		_letreiro("Vem no pacote", Vector2(r.position.x, y))
		y += 38
		for q: Dictionary in I:
			var b := L._bt(Rect2(r.position.x, y, 396, 150), _desenha_parte, func():
				_so = {} if _so and _so.id == q.id else q
				_prova(_so if _so else i)
				for c in get_children():
					(c as CanvasItem).queue_redraw(), self)
			b.dado = q
			y += 150 + VAO
	else:
		var P := Perfil.PACOTES.filter(func(p): return Perfil.chave(i) in p.itens)
		if P:
			_letreiro("Também vem neste pacote", Vector2(r.position.x, y))
			y += 38
			var b := L._bt(Rect2(r.position.x, y, 396, 190), _desenha_largo, L.vai.bind("loja", P[0]), self)
			b.dado = P[0]
			y += 190 + 14
		var V := Perfil.a_venda().filter(func(q): return q.tipo == i.tipo and q.id != i.id and not L.perfil.possui(q)).slice(0, 2 if P else 4)
		var sobra := w.y - 24 - (62 if tem_pintura else 0) - y - 34
		if V and sobra > 110:
			_letreiro("Veja também", Vector2(r.position.x, y))
			y += 34
			var alta := minf(170, (sobra - 34 - VAO) / 2 if V.size() > 2 else sobra)
			for k in V.size():
				var b := L._bt(Rect2(r.position.x + k % 2 * 203, y + k / 2 * (alta + VAO), 193, alta), _desenha_curto, L.vai.bind("loja", V[k]), self)
				b.dado = V[k]
	if tem_pintura:
		_troca_de_arma(Rect2(r.position.x, w.y - 24 - 52, 396, 52))

func _sombra(r: Rect2) -> Control:
	var c := Ui.Quadro.new(func(c: Control): c.draw_rect(Rect2(Vector2.ZERO, r.size), Color(0.035, 0.046, 0.055, 0.72)))
	c.position = r.position
	c.size = r.size
	return c

func _letreiro(t: String, p: Vector2) -> void:
	var l := L._rotulo(t, 22, Color.WHITE, "7")
	l.position = p
	add_child(l)

func _frase(i: Dictionary) -> String:
	if i.tipo == "pacote":
		return i.frase
	if i.tipo == "pintura":
		return "Você está vendo na " + L._info(L._da_vez()).nome
	return "Capacete, colete, camisa e calça"

func _botao(i: Dictionary) -> Dictionary:
	var q := custa(i)
	if i.tipo == "pacote":
		var I := Perfil.do_pacote(i)
		if L.perfil.possui(i):
			if L.perfil.farda_id == I[0].id and L.perfil.pintura(L._da_vez()).id == I[1].id:
				return {t = "Em uso", faz = Callable(), certeza = false}
			return {t = "Usar tudo", faz = _usa_pacote.bind(i), certeza = false}
	elif L.perfil.possui(i):
		if L._em_uso(i):
			return {t = "Em uso", faz = Callable(), certeza = false}
		return {t = "Vestir" if i.tipo == "farda" else "Aplicar", faz = L._usa.bind(i), certeza = false}
	if q.por > L.perfil.moedas:
		return {t = "Faltam %s moedas" % Ui.dinheiro(q.por - L.perfil.moedas), faz = Callable(), certeza = false}
	if i.tipo == "pacote":
		return {t = "Comprar pacote" if q.falta.size() == 2 else "Completar pacote", faz = _compra_pacote.bind(i), certeza = true}
	return {t = "Comprar", faz = L._compra.bind(i, q.por), certeza = true}

func _compra_pacote(p: Dictionary) -> void:
	if L.perfil.compra_pacote(p):
		L.som.caixa()
		L.avisa("O pacote %s agora é seu" % p.nome)
		_usa_pacote(p)

func _usa_pacote(p: Dictionary) -> void:
	var I := Perfil.do_pacote(p)
	L.perfil.farda_id = I[0].id
	L.perfil.pinta_id[L._da_vez()] = I[1].id
	L.perfil.guarda()
	L.prova = {}
	L.doca.pisca()
	L._monta()

## veste para ver, sem comprar: o pacote mostra roupa e arma juntas
func _prova(i: Dictionary) -> void:
	L._desprova()
	var a := L._info(L._da_vez())
	if i.tipo == "pacote":
		var I := Perfil.do_pacote(i)
		L.doca.op.farda(I[0].partes)
		L._poe_na_mao(a, I[1])
	elif i.tipo == "farda":
		L.doca.op.farda(i.partes)
	else:
		L._poe_na_mao(a, i)
	L.doca.mostra_arma(i.tipo == "pintura")
	L.doca.pisca()
	L.prova = i

func _desenha_parte(c: Ui.Botao, b: bool) -> void:
	var i: Dictionary = c.dado
	var r := Rect2(Vector2.ZERO, c.size)
	var so: bool = not _so.is_empty() and _so.id == i.id
	fundo(c, r, cor_de(i), Vector2(r.size.x * 0.7, r.size.y * 0.5), b)
	_figura_ao_lado(c, i, r)
	Ui.degrade(c, Rect2(0, 0, 250, r.size.y), Color(0.02, 0.025, 0.03, 0.8), Color(0.02, 0.025, 0.03, 0))
	Ui.texto(c, i.nome, Vector2(15, 44), Ui.ajeita(i.nome, "t", 34, 210), Color.WHITE, "t", 0, 4)
	Ui.texto(c, que_e(i), Vector2(16, 70), 17, Color(1, 1, 1, 0.85), "5", 0, 3)
	if L.perfil.possui(i):
		visto(c, Vector2(16, r.size.y - 18))
	else:
		Ui.texto(c, "Mostrando só este" if so else "Toque para ver", Vector2(16, r.size.y - 18), 16, Color.WHITE if so else Ui.FRACA, "6", 0, 3)
	c.draw_rect(r.grow(-1 if not so else -2), Color(1, 1, 1, 1.0 if so or b else 0.16), false, 4 if so or b else 2)

func _figura_ao_lado(c: CanvasItem, i: Dictionary, r: Rect2) -> void:
	if i.tipo == "pintura":
		L._cabe(c, cartaz(i), Rect2(r.size.x * 0.36, 8, r.size.x * 0.62, r.size.y - 16), Color(1.7, 1.6, 1.4) if i.id == "ouro" else Color.WHITE)
	else:
		pessoa(c, cartaz(i), r, r.size.x * 0.78, 0.76)

func _desenha_largo(c: Ui.Botao, b: bool) -> void:
	var p: Dictionary = c.dado
	var r := Rect2(Vector2.ZERO, c.size)
	fundo(c, r, cor_de(p), Vector2(r.size.x * 0.75, r.size.y * 0.5), b)
	pessoa(c, cartaz(p), r, r.size.x * 0.86, 0.74)
	Ui.degrade(c, Rect2(0, 0, 270, r.size.y), Color(0.02, 0.025, 0.03, 0.82), Color(0.02, 0.025, 0.03, 0))
	var q := custa(p)
	Ui.texto(c, p.nome, Vector2(15, 92), Ui.ajeita(p.nome, "t", 38, 230), Color.WHITE, "t", 0, 4)
	Ui.texto(c, que_e(p), Vector2(16, 120), 17, Color(1, 1, 1, 0.85), "5", 0, 3)
	if L.perfil.possui(p):
		visto(c, Vector2(16, r.size.y - 20))
	else:
		preco(c, Vector2(16, r.size.y - 20), 24, q)
		if q.corte > 0:
			selo(c, Vector2.ZERO, q.corte)
	c.draw_rect(r.grow(-1 if not b else -2), Color(1, 1, 1, 0.9 if b else 0.16), false, 4 if b else 2)

func _desenha_curto(c: Ui.Botao, b: bool) -> void:
	var i: Dictionary = c.dado
	var r := Rect2(Vector2.ZERO, c.size)
	fundo(c, r, cor_de(i), r.size * Vector2(0.5, 0.4), b)
	if i.tipo == "pintura":
		L._cabe(c, cartaz(i), Rect2(8, 4, r.size.x - 16, r.size.y - 44))
	else:
		pessoa(c, cartaz(i), r, r.size.x * 1.3, 0.55)
	Ui.degrade(c, Rect2(0, r.size.y - 70, r.size.x, 70), Color(0.02, 0.025, 0.03, 0), Color(0.02, 0.025, 0.03, 0.9), false)
	Ui.texto(c, i.nome, Vector2(11, r.size.y - 36), Ui.ajeita(i.nome, "7", 19, r.size.x - 20), Color.WHITE, "7", 0, 3)
	L._preco(c, custa(i).por, Vector2(11, r.size.y - 13), 18, Color.WHITE)
	c.draw_rect(r.grow(-1 if not b else -2), Color(1, 1, 1, 0.9 if b else 0.16), false, 4 if b else 2)

## setas para ver a pintura em cada uma das armas
func _troca_de_arma(r: Rect2) -> void:
	var f := Ui.Quadro.new(func(c: Control):
		c.draw_rect(Rect2(Vector2.ZERO, r.size), Color(0, 0, 0, 0.45))
		Ui.texto(c, "Ver na " + L._info(L._da_vez()).nome, Vector2(r.size.x / 2, 34), 21, Color.WHITE, "7", 1))
	f.position = r.position
	f.size = r.size
	add_child(f)
	for k in 2:
		L._bt(Rect2(r.position + Vector2(k * (r.size.x - 64), 0), Vector2(64, r.size.y)), func(c, b):
			c.draw_rect(Rect2(Vector2.ZERO, c.size), Color(1, 1, 1, 0.3 if b else 0.14))
			var m: Vector2 = c.size / 2
			var s := 1 if k else -1
			c.draw_polyline(PackedVector2Array([m + Vector2(-5 * s, -10), m + Vector2(5 * s, 0), m + Vector2(-5 * s, 10)]), Color.WHITE, 3.5, true), _outra_arma.bind(1 if k else -1), self)

func _outra_arma(d: int) -> void:
	if L.partida.abrindo:
		return
	var A := L.partida.lista
	var n := 0
	for k in A.size():
		if A[k].id == L._da_vez():
			n = k
	L._arma = A[posmod(n + d, A.size())].id
	if L._arma == L.perfil.arma_id:
		L._arma = ""
	L._monta()
