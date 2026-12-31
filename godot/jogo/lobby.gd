class_name Lobby
extends CanvasLayer
# A tela inicial: jogar, personagem, arsenal, loja, mercado, perfil, ajustes e o resultado do treino. O operador fica vivo atrás, no palco da doca.
signal joga
signal mudou_hora(nome: String)
signal mudou_mapa(id: String)
const MAPAS := [["doca", "Doca 7"], ["ilha", "Ilha do Mirante"]]
signal mudou_ajuste(k: String)
const TITULOS := {personagem = "Personagem", arsenal = "Arsenal", loja = "Loja", mercado = "Mercado", perfil = "Perfil", ajustes = "Ajustes", resultado = "Resultado"}
const CAMUFLAGEM := ["", "floresta", "digital", "tigre", "nuvem", "estilhaço", "veios"]
const CLASSES := {m4a1mk2 = "Fuzil de assalto", akm = "Fuzil de assalto", scarl = "Fuzil de assalto", parafal = "Fuzil de batalha", mp5a3 = "Submetralhadora", ump45 = "Submetralhadora", rem870 = "Escopeta", puma = "Carabina de alavanca", awm = "Fuzil de precisão", glock17 = "Pistola"}
const HORAS := [["dia", "Dia"], ["tarde", "Tarde"], ["noite", "Noite"]]
const CARVAO := Color(0.055, 0.078, 0.098, 0.9)
var perfil: Perfil
var som: Som
var doca: Doca
var partida: Partida
var pagina := "inicio"
var ganho := {}
var antes := 0 # alvos antes do último treino
var raiz: Control
var corpo: Control
var topo: Control
var painel: Control # a coluna da direita das páginas
var ficha: Control
var prova := {} # item que está sendo provado, sem ser dele
var _m := Vector2(24, 24) # beiradas livres
var _sel := ""
var _refaz := Callable()
var _aba := "destaque" # aba da loja
var aberto := {} # pacote ou item aberto na loja
var _rolou := {} # onde cada aba da loja parou
var _oferta := 0
var _t_oferta := 0.0
var _arma := "" # arma aberta no arsenal
var _conta: Label
var _aviso: Label
var _sai: Tween
var _de := Vector2.ZERO
var _andou := 0.0
var _sombra: Control

func _ready() -> void:
	layer = 3
	raiz = Control.new()
	raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(raiz)
	var palco := Control.new()
	palco.set_anchors_preset(Control.PRESET_FULL_RECT)
	palco.gui_input.connect(_no_palco)
	raiz.add_child(palco)
	var sombra := Ui.Quadro.new(func(c: Control):
		if doca.vitrine:
			return
		var w := c.size
		var p := Color(0.02, 0.03, 0.045, 0.0)
		Ui.degrade(c, Rect2(0, 0, 420, w.y), Color(p, 0.72), p)
		Ui.degrade(c, Rect2(w.x - 640, 0, 640, w.y), p, Color(p, 0.78))
		Ui.degrade(c, Rect2(0, 0, w.x, 110), Color(p, 0.55), p, false)
		Ui.degrade(c, Rect2(0, w.y - 150, w.x, 150), p, Color(p, 0.6), false))
	sombra.set_anchors_preset(Control.PRESET_FULL_RECT)
	raiz.add_child(sombra)
	_sombra = sombra
	corpo = _vazio(raiz)
	topo = _vazio(raiz)
	_aviso = Label.new()
	_aviso.add_theme_font_override("font", Ui.letra("7"))
	_aviso.add_theme_font_size_override("font_size", 21)
	_aviso.add_theme_constant_override("outline_size", 6)
	_aviso.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.7))
	_aviso.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_aviso.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	_aviso.grow_horizontal = Control.GROW_DIRECTION_BOTH
	_aviso.offset_top = -150
	_aviso.modulate.a = 0
	_aviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	raiz.add_child(_aviso)
	raiz.resized.connect(_monta)

func _vazio(p: Node) -> Control:
	var c := Control.new()
	c.set_anchors_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(c)
	return c

func abre(p := "inicio") -> void:
	visible = true
	pagina = p
	_desprova()
	doca.pagina = p
	doca.entra()
	_monta()

func fecha() -> void:
	visible = false
	_desprova()
	doca.sai()

func vai(p: String, abrindo := {}) -> void:
	if p == pagina and aberto == abrindo:
		return
	_desprova()
	if pagina in ["loja", "mercado"] and partida.arma.id != perfil.arma_id: # na loja dá para ver a pintura em qualquer arma
		_poe_na_mao(_info(perfil.arma_id))
	aberto = abrindo
	pagina = p
	_sel = ""
	_arma = ""
	doca.vai(p)
	_monta()

## um passo para trás: do item para as prateleiras, das páginas para o começo
func volta() -> void:
	vai("loja" if aberto else "inicio")

func avisa(t: String) -> void:
	_aviso.text = t
	if _sai:
		_sai.kill()
	_aviso.modulate.a = 1
	_sai = create_tween()
	_sai.tween_interval(2.2)
	_sai.tween_property(_aviso, "modulate:a", 0.0, 0.4)

func _process(dt: float) -> void:
	if not visible:
		return
	if pagina == "inicio":
		_t_oferta += dt
		if _t_oferta > 6:
			_t_oferta = 0
			_oferta += 1
			for c in corpo.get_children():
				if c is Ui.Botao and c.dado is String and c.dado == "oferta":
					c.queue_redraw()
	if _conta and is_instance_valid(_conta):
		var h := Time.get_time_dict_from_system()
		var f := 86400 - int(h.hour) * 3600 - int(h.minute) * 60 - int(h.second)
		_conta.text = "Trocam em %02d:%02d:%02d" % [f / 3600, f / 60 % 60, f % 60]

## arrastar gira a pessoa ou a arma; um toque rápido é um gesto
func _no_palco(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
		if e.pressed:
			_andou = 0.0
			doca._solto = 0.0
		elif _andou < 10 and pagina in ["inicio", "personagem"]:
			doca.toca()
	elif e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT:
		_andou += e.relative.length()
		doca.arrasta(e.relative.x)

# ---------- peças ----------
func _bt(r: Rect2, desenha: Callable, faz: Callable, pai: Control = null) -> Ui.Botao:
	var b := Ui.Botao.new(desenha)
	b.position = r.position
	b.size = r.size
	b.custom_minimum_size = r.size
	b.apertou.connect(faz)
	(pai if pai else corpo).add_child(b)
	return b

func _rotulo(t: String, tam: int, cor := Ui.TINTA, q := "6") -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", Ui.letra(q))
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", cor)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

## imagem que enche a área, com os cantos cortados
static func _enche(c: CanvasItem, t: Texture2D, r: Rect2, corte: float, cor := Color.WHITE, foco := 0.5) -> void:
	if not t:
		return
	var P := Ui.placa(r, corte)
	var s := t.get_size()
	var k := maxf(r.size.x / s.x, r.size.y / s.y)
	var v := r.size / (s * k)
	var o := Vector2((1 - v.x) / 2, (1 - v.y) * foco)
	var U := PackedVector2Array()
	for p in P:
		U.append(o + (p - r.position) / r.size * v)
	c.draw_colored_polygon(P, cor, U, t)

static func _cabe(c: CanvasItem, t: Texture2D, r: Rect2, cor := Color.WHITE) -> void:
	if not t:
		return
	var s := t.get_size() * minf(r.size.x / t.get_width(), r.size.y / t.get_height())
	c.draw_texture_rect(t, Rect2(r.get_center() - s / 2, s), false, cor)

## chapa com a cor clareando para baixo
static func _chapa2(c: CanvasItem, r: Rect2, corte: float, a: Color, b: Color, fio: Color, largo := 1.5) -> void:
	var P := Ui.placa(r, corte)
	var K := PackedColorArray()
	for p in P:
		K.append(a.lerp(b, (p.y - r.position.y) / r.size.y))
	c.draw_polygon(P, K)
	P.append(P[0])
	c.draw_polyline(P, fio, largo, true)

func _foto(i: Dictionary, arma := "") -> Texture2D:
	return Ui.figura("foto-farda-" + i.id if i.tipo == "farda" else Perfil.foto(arma if arma else perfil.arma_id, i))

func _preco(c: CanvasItem, v: int, p: Vector2, tam := 20, cor := Ui.TINTA, lado := 0) -> void:
	var w := Ui.letra("7").get_string_size(Ui.dinheiro(v), 0, -1, tam).x
	var x := p.x - (w + tam * 1.1) * (0.5 if lado == 1 else 1.0 if lado == 2 else 0.0)
	Ui.moeda(c, Vector2(x + tam * 0.42, p.y - tam * 0.34), tam * 0.46)
	Ui.texto(c, Ui.dinheiro(v), Vector2(x + tam * 1.1, p.y), tam, cor, "7")

# ---------- montagem ----------
func _monta() -> void:
	if not visible or raiz.size.x < 10:
		return
	var a := DisplayServer.get_display_safe_area()
	var j := DisplayServer.screen_get_size()
	if OS.has_feature("mobile") and a.size.x > 0:
		var k := raiz.size.x / maxf(1, j.x)
		_m = Vector2(24 + clampf(a.position.x * k, 0, 90), 24 + clampf((j.x - a.end.x) * k, 0, 90))
	for q in [corpo, topo]:
		for c in q.get_children():
			c.queue_free()
	painel = null
	ficha = null
	_conta = null
	_refaz = Callable()
	if pagina != "mercado": # lá, o item escolhido é que diz
		doca.mostra_arma(pagina == "arsenal" or (pagina == "loja" and aberto.get("tipo", "") in ["", "pintura"])) # atrás das prateleiras não se vê nada: o estúdio é o que menos pesa
	_sombra.queue_redraw()
	_monta_topo()
	call("_pg_" + pagina)
	corpo.modulate.a = 0
	corpo.position.x = 26
	var t := create_tween().set_parallel().set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	t.tween_property(corpo, "modulate:a", 1.0, 0.22)
	t.tween_property(corpo, "position:x", 0.0, 0.28)

func _monta_topo() -> void:
	var w := raiz.size.x
	if pagina == "inicio":
		_bt(Rect2(_m.x, 16, 282, 66), _desenha_cracha, vai.bind("perfil"), topo)
	else:
		_bt(Rect2(_m.x, 18, 58, 50), func(c, b):
			Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 10, Ui.LARANJA if b else CARVAO, Ui.FIO)
			Ui.figura_em(c, "volta", c.size / 2, 30, Ui.ESCURO if b else Ui.TINTA), volta, topo)
		var t := _rotulo(TITULOS[pagina], 44, Ui.TINTA, "t")
		t.position = Vector2(_m.x + 74, 14)
		topo.add_child(t)
	_bt(Rect2(w - _m.y - 58, 18, 58, 48), func(c, b):
		Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 10, Ui.LARANJA if b or pagina == "ajustes" else CARVAO, Ui.FIO)
		Ui.figura_em(c, "ajustes", c.size / 2, 30, Ui.ESCURO if b or pagina == "ajustes" else Ui.TINTA), vai.bind("ajustes"), topo)
	_bt(Rect2(w - _m.y - 58 - 10 - 156, 18, 156, 48), func(c, b):
		Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 10, Color(CARVAO, 1) if b else CARVAO, Ui.FIO)
		_preco(c, perfil.moedas, Vector2(18, 32), 24), vai.bind("mercado"), topo)

func _desenha_cracha(c: Ui.Botao, b: bool) -> void:
	var r := Rect2(Vector2.ZERO, c.size)
	_chapa2(c, r, 14, Color(CARVAO, 0.96) if b else CARVAO, Color(CARVAO, 0.62), Ui.FIO)
	_enche(c, Ui.figura("retrato-" + perfil.retrato), Rect2(5, 5, 56, 56), 10)
	var n := perfil.nivel()
	Ui.texto(c, perfil.nome, Vector2(74, 29), 22, Ui.TINTA, "7")
	Ui.texto(c, "Nível %d" % n.nivel, Vector2(r.end.x - 14, 28), 17, Ui.LARANJA, "7", 2)
	c.draw_rect(Rect2(74, 42, r.size.x - 88, 7), Color(1, 1, 1, 0.16))
	c.draw_rect(Rect2(74, 42, (r.size.x - 88) * n.tem / n.de, 7), Ui.LARANJA)

func redesenha() -> void:
	for q in corpo.get_children():
		(q as CanvasItem).queue_redraw()

# ---------- início ----------
func _pg_inicio() -> void:
	var w := raiz.size
	var x := w.x - _m.y - 330
	# mapa e hora
	_bt(Rect2(x, 84, 330, 214), func(c, _b):
		var r := Rect2(Vector2.ZERO, c.size)
		var ilha: bool = perfil.aj.mapa == "ilha"
		_enche(c, Ui.figura(("mapa-ilha-" if ilha else "mapa-") + perfil.aj.hora), r, 16)
		Ui.degrade(c, Rect2(0, 40, r.size.x, 84), Color(0, 0, 0, 0), Color(0, 0, 0, 0.62), false)
		Ui.degrade(c, Rect2(0, 124, r.size.x, 74), Color(0, 0, 0, 0.62), Color(0, 0, 0, 0.8), false)
		var P := Ui.placa(r, 16)
		P.append(P[0])
		c.draw_polyline(P, Color(1, 1, 1, 0.28), 1.6, true)
		Ui.texto(c, "Treino de tiro", Vector2(18, 104), 18, Ui.LARANJA, "7", 0, 4)
		Ui.texto(c, "Ilha do Mirante" if ilha else "Doca 7", Vector2(17, 152), 48, Color.WHITE, "t", 0, 5), func(): joga.emit())
	for i in 2: # as duas orelhas do cartão escolhem o mapa
		var q: Array = MAPAS[i]
		_bt(Rect2(x + 12 + i * 156, 94, 150, 38), func(c, b):
			var meu: bool = perfil.aj.mapa == q[0]
			Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 7, Ui.LARANJA if meu else Color(0, 0, 0, 0.62 if not b else 0.9), Ui.FIO)
			Ui.texto(c, q[1], Vector2(75, 26), 18, Ui.ESCURO if meu else Ui.TINTA, "7", 1), func(): mudou_mapa.emit(q[0]))
	for i in 3:
		var h: Array = HORAS[i]
		_bt(Rect2(x + 12 + i * 103, 248, 99, 40), func(c, b):
			var q: bool = perfil.aj.hora == h[0]
			Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 7, Ui.LARANJA if q else Color(0, 0, 0, 0.62 if not b else 0.9), Ui.FIO)
			Ui.figura_em(c, "hora_" + h[0], Vector2(20, 20), 22, Ui.ESCURO if q else Ui.TINTA)
			Ui.texto(c, h[1], Vector2(62, 27), 18, Ui.ESCURO if q else Ui.TINTA, "7", 1), func():
				if perfil.aj.hora != h[0]:
					perfil.ajuste("hora", h[0])
					perfil.guarda()
					mudou_hora.emit(h[0])
					for q in corpo.get_children():
						(q as CanvasItem).queue_redraw())
	# oferta do dia
	var of := _bt(Rect2(x, 310, 330, 112), _desenha_oferta, func():
		var L := Perfil.ofertas().filter(func(o): return not perfil.possui(o.item))
		vai("loja", L[_oferta % L.size()].item if L else {}))
	of.dado = "oferta"
	# jogar
	var g := _bt(Rect2(x, w.y - 24 - 104, 330, 104), func(c, b):
		var k := Color("#2a1602")
		(c.get_child(0).material as ShaderMaterial).set_shader_parameter("baixo", 1.0 if b else 0.0)
		c.get_child(1).queue_redraw(), func(): joga.emit())
	var f := ColorRect.new()
	f.size = g.size
	f.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/botao.gdshader")
	m.set_shader_parameter("lado", g.size)
	f.material = m
	g.add_child(f)
	var l := Ui.Quadro.new(func(c: Control):
		Ui.texto(c, "Jogar", Vector2(165, 77), 76, Color("#241202"), "t", 1))
	l.size = g.size
	g.add_child(l)
	# armas na mão
	var y := w.y - 24 - 86 - 12 - 108
	var pist: Dictionary = partida.lista.filter(func(q): return q.get("pistola", false))[0]
	_bt(Rect2(_m.x, y, 300, 108), _desenha_na_mao.bind(perfil.arma_id, true), vai.bind("arsenal"))
	_bt(Rect2(_m.x + 310, y, 160, 108), _desenha_na_mao.bind(pist.id, false), func():
		_arma_de = pist.id
		vai("arsenal"))
	# páginas
	var N := [["personagem", "Personagem"], ["arsenal", "Arsenal"], ["loja", "Loja"], ["mercado", "Mercado"]]
	for i in 4:
		var q: Array = N[i]
		_bt(Rect2(_m.x + i * 119, w.y - 24 - 86, 113, 86), func(c, b):
			_chapa2(c, Rect2(Vector2.ZERO, c.size), 12, Ui.LARANJA if b else CARVAO, Color("#ff9a1f") if b else Color(CARVAO, 0.6), Ui.FIO)
			var k := Ui.ESCURO if b else Ui.TINTA
			if q[0] == "arsenal":
				_cabe(c, Ui.figura("foto-arma-%s-fabrica" % Perfil.modelo(perfil.arma_id, perfil.pintura(perfil.arma_id))), Rect2(12, 12, c.size.x - 24, 38), Color(1.5, 1.5, 1.5) if not b else Color(0, 0, 0, 0.85))
			else:
				Ui.figura_em(c, q[0], Vector2(c.size.x / 2, 33), 38, k)
			Ui.texto(c, q[1], Vector2(c.size.x / 2, 73), 18, k, "7", 1), vai.bind(q[0]))
var _arma_de := "" # arma que o arsenal abre primeiro

func _desenha_na_mao(c: Ui.Botao, b: bool, id: String, principal: bool) -> void:
	var r := Rect2(Vector2.ZERO, c.size)
	var q := perfil.pintura(id)
	var cor: Color = Perfil.COR_DA_RARIDADE[Perfil.raridade(q)]
	_chapa2(c, r, 12, Color(CARVAO, 1) if b else CARVAO, Color(0.25, 0.30, 0.345, 0.9) if q.id == "fabrica" else Color(cor.darkened(0.45), 0.9), Ui.FIO)
	_cabe(c, _foto(q, id), Rect2(14, 8, r.size.x - 28, r.size.y - 42), Color(1.45, 1.45, 1.45) if q.id == "fabrica" else Color.WHITE)
	Ui.texto(c, _info(id).nome, Vector2(14, r.size.y - 13), 21, Ui.TINTA, "7")
	if principal:
		Ui.texto(c, CLASSES[id] if q.id == "fabrica" else q.nome, Vector2(r.size.x - 14, r.size.y - 13), 16, Ui.FRACA, "5", 2)

func _info(id: String) -> Dictionary:
	for a in partida.lista:
		if a.id == id:
			return a
	return partida.lista[0]

func _desenha_oferta(c: Ui.Botao, b: bool) -> void:
	var L := Perfil.ofertas().filter(func(o): return not perfil.possui(o.item))
	var r := Rect2(Vector2.ZERO, c.size)
	if L.is_empty():
		_chapa2(c, r, 14, CARVAO, Color(CARVAO, 0.6), Ui.FIO)
		Ui.texto(c, "Ofertas de hoje", Vector2(18, 34), 18, Ui.LARANJA, "7")
		Ui.texto(c, "Você já tem todas", Vector2(18, 66), 24, Ui.TINTA, "7")
		return
	var o: Dictionary = L[_oferta % L.size()]
	var i: Dictionary = o.item
	var cor: Color = Perfil.COR_DA_RARIDADE[Perfil.raridade(i)]
	_chapa2(c, r, 14, Color(cor.darkened(0.72), 0.96), Color(cor.darkened(0.4), 0.94 if not b else 1.0), Color(cor, 0.7))
	if i.tipo == "farda":
		_enche(c, _foto(i), Rect2(r.size.x - 128, 2, 124, r.size.y - 4), 8, Color.WHITE, 0.05)
	else:
		_cabe(c, _foto(i), Rect2(r.size.x - 196, 14, 184, r.size.y - 28))
	Ui.texto(c, "Oferta de hoje", Vector2(18, 28), 16, Color(1, 1, 1, 0.82), "6")
	Ui.texto(c, i.nome, Vector2(17, 62), 31, Color.WHITE, "t", 0, 4)
	_preco(c, o.por, Vector2(18, 95), 22)
	Ui.chapa(c, Rect2(108, 76, 56, 25), 6, Ui.LARANJA)
	Ui.texto(c, "-%d%%" % o.corte, Vector2(136, 95), 18, Ui.ESCURO, "7", 1)
	for k in L.size():
		c.draw_circle(Vector2(r.size.x - 14 - (L.size() - 1 - k) * 12, r.size.y - 11), 3, Color(1, 1, 1, 0.95 if k == _oferta % L.size() else 0.35), true, -1, true)

# ---------- cartões ----------
func _abre_painel(r: Rect2, fundo := false) -> VBoxContainer:
	if fundo:
		var f := Ui.Quadro.new(func(c: Control): Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 16, Color(0.04, 0.058, 0.074, 0.84), Ui.FIO))
		f.position = r.position - Vector2(16, 6)
		f.size = r.size + Vector2(32, 16)
		corpo.add_child(f)
		r.position.x += 4
		r.size.x -= 8
		r.position.y += 8
		r.size.y -= 12
	painel = Control.new()
	painel.position = r.position
	painel.size = r.size
	painel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	corpo.add_child(painel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	var s := Ui.rola(v)
	s.size = r.size
	painel.add_child(s)
	return v

func _grade(v: Control, colunas: int) -> GridContainer:
	var g := GridContainer.new()
	g.columns = colunas
	g.add_theme_constant_override("h_separation", 10)
	g.add_theme_constant_override("v_separation", 10)
	v.add_child(g)
	return g

func _limpa(c: Node) -> void:
	for x in c.get_children():
		c.remove_child(x)
		x.queue_free()

func _em_uso(i: Dictionary) -> bool:
	return perfil.farda_id == i.id if i.tipo == "farda" else perfil.pintura(_da_vez()).id == i.id

func _da_vez() -> String:
	return _arma if _arma else perfil.arma_id

func _carta(pai: Control, tam: Vector2, d: Dictionary, faz: Callable) -> void:
	var k := Perfil.chave(d.item)
	var b := _bt(Rect2(Vector2.ZERO, tam), _desenha_carta, func():
		_sel = k
		for c in pai.get_children():
			(c as CanvasItem).queue_redraw()
		faz.call(), pai)
	b.dado = d
	d.k = k

func _desenha_carta(c: Ui.Botao, b: bool) -> void:
	var d: Dictionary = c.dado
	var i: Dictionary = d.item
	var r := Rect2(Vector2.ZERO, c.size)
	var cor: Color = Perfil.COR_DA_RARIDADE[Perfil.raridade(i)]
	var tem := perfil.possui(i)
	var meu: bool = d.k == _sel
	_chapa2(c, r, 11, Color(0.07, 0.095, 0.118, 0.94), Color(cor.darkened(0.45), 0.95), Color(cor, 0.55))
	var foto := _foto(i, _da_vez())
	if i.tipo == "farda" and r.size.y > 150:
		_enche(c, foto, Rect2(3, 3, r.size.x - 6, r.size.y - 38), 9, Color.WHITE, 0.0)
	elif i.tipo == "farda":
		_enche(c, foto, Rect2(r.size.x - r.size.y - 8, 2, r.size.y + 4, r.size.y - 4), 9, Color.WHITE, 0.05)
	else:
		_cabe(c, foto, Rect2(12, 8, r.size.x - 24, r.size.y - 46))
	Ui.degrade(c, Rect2(1, r.size.y - 58, r.size.x - 2, 47), Color(0, 0, 0, 0), Color(0, 0, 0, 0.5), false)
	c.draw_rect(Rect2(0, r.size.y - 4, r.size.x - 11, 4), cor)
	var livre := r.size.x - (22 if tem else 84)
	Ui.texto(c, i.nome, Vector2(11, r.size.y - 14), Ui.ajeita(i.nome, "7", 16 if i.tipo == "pintura" and r.size.x < 200 else 18, livre), Ui.TINTA, "7", 0, 4)
	if not tem:
		_preco(c, int(Perfil.custa(i).por), Vector2(r.size.x - 10, r.size.y - 14), 16 if r.size.x < 200 else 17, Ui.TINTA, 2)
	if tem and _em_uso(i):
		Ui.chapa(c, Rect2(r.size.x - 66, 7, 59, 23), 6, Color("#3fb56b"))
		Ui.texto(c, "Em uso", Vector2(r.size.x - 36, 24), 15, Color("#04180b"), "7", 1)
	if meu or b:
		var P := Ui.placa(r.grow(-1.5), 11)
		P.append(P[0])
		c.draw_polyline(P, Ui.LARANJA, 3.5, true)

## nome, raridade, preço e o botão do item escolhido
func _mostra_item(i: Dictionary, por := -1) -> void:
	if ficha:
		ficha.queue_free()
	ficha = Control.new()
	ficha.mouse_filter = Control.MOUSE_FILTER_IGNORE
	corpo.add_child(ficha)
	var na_arma: bool = pagina == "arsenal"
	var x := raiz.size.x - _m.y - 372 if na_arma else _m.x
	var y := raiz.size.y - 24 - (104 + 12 + 62 if na_arma else 176)
	var v := int(Perfil.custa(i).por) if por < 0 else por
	var cor: Color = Perfil.COR_DA_RARIDADE[Perfil.raridade(i)]
	var tem := perfil.possui(i)
	if not na_arma:
		var d := Ui.Quadro.new(func(c: Control):
			Ui.chapa(c, Rect2(0, 0, 100, 26), 6, cor)
			Ui.texto(c, Perfil.RARIDADES[Perfil.raridade(i)], Vector2(50, 19), 17, Color("#0a0f13"), "7", 1)
			Ui.texto(c, i.nome, Vector2(-1, 70), 46, Color.WHITE, "t", 0, 6)
			var t := ""
			if i.tipo == "farda":
				var q: Variant = i.get("partes")
				t = "Camuflagem " + CAMUFLAGEM[int(q.camisa.desenho)] if q and int(q.camisa.desenho) else "Camuflagem de fábrica"
			else:
				t = "Pintura na " + _info(_da_vez()).nome
			if not tem and v > perfil.moedas:
				t = "Cada alvo paga 25 moedas, na cabeça 50"
			Ui.texto(c, t, Vector2(0, 97), 18, Ui.FRACA, "5", 0, 4))
		d.position = Vector2(x, y)
		d.size = Vector2(340, 110)
		ficha.add_child(d)
		y += 114
	var falta := v - perfil.moedas
	var e := {t = "", moeda = -1, faz = Callable(), certeza = false}
	if _em_uso(i):
		e.t = "Em uso"
	elif tem:
		e = {t = "Vestir" if i.tipo == "farda" else "Aplicar", moeda = -1, faz = _usa.bind(i, por), certeza = false}
	elif falta > 0:
		e.t = "Faltam " + Ui.dinheiro(falta)
	else:
		e = {t = "Comprar", moeda = v, faz = _compra.bind(i, v), certeza = true}
	_acao(Rect2(x, y, 372 if na_arma else 330, 62), e, ficha)

## botão grande; gastar ou vender pede dois toques: o primeiro vira "Confirmar" por três segundos
func _acao(r: Rect2, e: Dictionary, pai: Control) -> Ui.Botao:
	var certo := [false]
	var b := _bt(r, func(c, b):
		var vivo: bool = e.faz.is_valid()
		var q := Rect2(Vector2.ZERO, c.size)
		_chapa2(c, q, 13, Color("#ffcc4a") if vivo else Color(CARVAO, 0.9), Color("#ff9412") if vivo else Color(CARVAO, 0.9), Color(1, 1, 1, 0.5 if vivo else 0.14))
		if b and vivo:
			Ui.chapa(c, q, 13, Color(0, 0, 0, 0.2))
		var t: String = "Confirmar" if certo[0] else e.t
		var k := Ui.ESCURO if vivo else Ui.FRACA
		if e.get("moeda", -1) >= 0:
			var w := Ui.letra("t").get_string_size(t, 0, -1, 32).x
			var w2 := Ui.letra("7").get_string_size(Ui.dinheiro(e.moeda), 0, -1, 24).x + 28
			Ui.texto(c, t, Vector2(q.size.x / 2 - (w + w2 + 14) / 2, 43), 32, k, "t")
			_preco(c, e.moeda, Vector2(q.size.x / 2 + (w + w2 + 14) / 2 - w2, 41), 24, k)
		else:
			Ui.texto(c, t, Vector2(q.size.x / 2, 43), 32, k, "t", 1), func(): pass, pai)
	b.apertou.connect(func():
		if not e.faz.is_valid():
			return
		if e.certeza and not certo[0]:
			certo[0] = true
			b.queue_redraw()
			get_tree().create_timer(3.2).timeout.connect(func():
				if is_instance_valid(b):
					certo[0] = false
					b.queue_redraw())
			return
		e.faz.call())
	b.parado = not e.faz.is_valid()
	b.dado = e
	return b

func _compra(i: Dictionary, v: int) -> void:
	if perfil.compra(i, v):
		som.caixa()
		avisa(i.nome + " agora é sua")
		_usa(i, v)

func _usa(i: Dictionary, por := -1) -> void:
	if i.tipo == "farda":
		perfil.farda_id = i.id
	else:
		perfil.pinta_id[_da_vez()] = i.id
	perfil.guarda()
	prova = {}
	_veste_tudo()
	doca.pisca()
	if pagina == "loja":
		_monta()
		return
	_atualiza()
	_mostra_item(i, por)

func _vende(i: Dictionary) -> void:
	var v := perfil.vende(i)
	som.caixa()
	avisa("Vendido por %s moedas" % Ui.dinheiro(v))
	prova = {}
	_veste_tudo()
	_monta()

func _atualiza() -> void:
	for c in topo.get_children():
		if c is CanvasItem:
			c.queue_redraw()
	if _refaz.is_valid():
		_refaz.call()
	for c in corpo.find_children("*", "Control", true, false): # a fila das armas também mostra a pintura de cada uma
		(c as Control).queue_redraw()

func _veste_tudo() -> void:
	perfil.veste(doca.op)
	_poe_na_mao(_info(partida.arma.id))

## a arma com a skin dela ou, só para ver, com outra; se a malha é a mesma, só a tinta muda
func _poe_na_mao(a: Dictionary, q := perfil.pintura(a.id)) -> void:
	if partida.abrindo or partida.arma.id != a.id or partida.arma.modelo != Perfil.modelo(a.id, q):
		await partida.pega(a, q)
	else:
		perfil.pinta(doca.op, a.id, q)

func _desprova() -> void:
	if not prova.is_empty():
		prova = {}
		_veste_tudo()

## mostra nele antes de comprar
func _experimenta(i: Dictionary) -> void:
	_desprova()
	if i.tipo == "farda":
		doca.op.farda(i.get("partes"))
		doca.mostra_arma(false)
	else:
		_poe_na_mao(_info(_da_vez()), i)
		doca.mostra_arma(true)
	doca.pisca()
	prova = i

func _escolhe(i: Dictionary, por := -1) -> void:
	_experimenta(i)
	_mostra_item(i, por)

func _direita(w: float) -> Rect2:
	return Rect2(raiz.size.x - _m.y - w, 84, w, raiz.size.y - 84 - 20)

func _pg_personagem() -> void:
	var g := _grade(_abre_painel(_direita(530)), 3)
	_sel = Perfil.chave(perfil.farda())
	_refaz = func():
		_limpa(g)
		for f in Perfil.FARDAS:
			_carta(g, Vector2(170, 206), {item = f}, _escolhe.bind(f))
	_refaz.call()
	_mostra_item(perfil.farda())

func _pg_loja() -> void:
	var j := Loja.new()
	j.L = self
	j.set_anchors_preset(Control.PRESET_FULL_RECT)
	j.mouse_filter = Control.MOUSE_FILTER_IGNORE
	corpo.add_child(j)
	j.monta()

## o mercado só compra de volta: o item no meio, quanto ele vale e um botão. Embaixo, a fila do que a pessoa tem
func _pg_mercado() -> void:
	var w := raiz.size
	var S := Perfil.a_venda().filter(func(i): return perfil.possui(i))
	if S.is_empty():
		doca.mostra_arma(false)
		var q := Ui.Quadro.new(func(c: Control):
			Ui.texto(c, "Nada para vender", Vector2(0, 48), 46, Color.WHITE, "t", 0, 5)
			Ui.texto(c, "O que você comprar na loja aparece aqui.", Vector2(2, 80), 18, Ui.TINTA, "5", 0, 4))
		q.position = Vector2(_m.x, w.y - 24 - 62 - 104)
		corpo.add_child(q)
		_acao(Rect2(_m.x, w.y - 24 - 62, 260, 62), {t = "Ir para a loja", faz = vai.bind("loja"), certeza = false}, corpo)
		return
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	var s := ScrollContainer.new()
	s.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	s.scroll_deadzone = 12
	s.position = Vector2(_m.x, w.y - 20 - 84)
	s.size = Vector2(w.x - _m.x - _m.y, 84)
	s.add_child(h)
	corpo.add_child(s)
	for i: Dictionary in S:
		var b := _bt(Rect2(0, 0, 136, 84), func(c, b):
			var r := Rect2(Vector2.ZERO, c.size)
			var meu := _sel == Perfil.chave(i)
			c.draw_rect(r, Color(0.02, 0.03, 0.04, 0.7))
			if meu or b:
				c.draw_rect(r, Color(1, 1, 1, 0.14))
				c.draw_rect(Rect2(0, r.size.y - 4, r.size.x, 4), Color.WHITE)
			if i.tipo == "farda":
				Loja.pessoa(c, _foto(i), r, 150, 0.55)
			else:
				_cabe(c, _foto(i, _onde_esta(i)), r.grow_individual(-10, -8, -10, -10), Color(1.9, 1.8, 1.6) if i.id == "ouro" else Color.WHITE), _poe_a_venda.bind(i), h)
		b.dado = i
	_poe_a_venda(S[0])

## em que arma a pintura está; se em nenhuma, a principal
func _onde_esta(i: Dictionary) -> String:
	for a in perfil.pinta_id:
		if perfil.pinta_id[a] == i.id:
			return a
	return perfil.arma_id

func _poe_a_venda(i: Dictionary) -> void:
	_sel = Perfil.chave(i)
	_arma = _onde_esta(i) if i.tipo == "pintura" else ""
	_experimenta(i)
	if ficha:
		ficha.queue_free()
	ficha = _vazio(corpo)
	var y := raiz.size.y - 20 - 84 - 20 - 62
	var q := Ui.Quadro.new(func(c: Control):
		Ui.texto(c, i.nome, Vector2(-1, 32), 46, Color.WHITE, "t", 0, 5)
		if _em_uso(i):
			Ui.texto(c, "Em uso", Vector2(1, 60), 18, Ui.FRACA, "5", 0, 4))
	q.position = Vector2(_m.x, y)
	ficha.add_child(q)
	_acao(Rect2(raiz.size.x - _m.y - 300, y, 300, 62), {t = "Vender", moeda = Perfil.usado(i), faz = _vende.bind(i), certeza = true}, ficha)
	for c in corpo.find_children("*", "Control", true, false):
		(c as Control).queue_redraw()

func _pg_arsenal() -> void:
	if not _arma:
		_arma = _arma_de if _arma_de else perfil.arma_id
		_arma_de = ""
	var w := raiz.size
	var a := _info(_arma)
	var L := _dados(a)
	var d := Ui.Quadro.new(func(c: Control):
		Ui.texto(c, CLASSES[a.id], Vector2(1, 22), 19, Ui.LARANJA, "7", 0, 4)
		Ui.texto(c, a.nome, Vector2(-1, 72), 56, Color.WHITE, "t", 0, 6)
		for i in L.size():
			var y := 112 + i * 44
			Ui.texto(c, L[i][0], Vector2(0, y), 18, Ui.FRACA, "5", 0, 4)
			Ui.texto(c, L[i][1], Vector2(268, y), 19, Ui.TINTA, "7", 2, 4)
			c.draw_rect(Rect2(0, y + 10, 268, 4), Color(1, 1, 1, 0.14))
			if L[i][2] >= 0:
				c.draw_rect(Rect2(0, y + 10, 268 * minf(1, L[i][2]), 4), Ui.LARANJA))
	d.position = Vector2(_m.x, 84)
	d.size = Vector2(280, 300)
	corpo.add_child(d)
	# pinturas ou acessórios
	var x := w.x - _m.y - 372
	var tem: bool = Catalogo.ARMAS.has(_arma)
	if tem:
		for k in 2:
			_bt(Rect2(x + k * 190, 80, 182, 40), func(c, b):
				var l: bool = _pecas_na_tela == (k == 1)
				_chapa2(c, Rect2(Vector2.ZERO, c.size), 9, Color(CARVAO, 1) if b else CARVAO, Color(0.36, 0.24, 0.05, 0.92) if l else CARVAO, Ui.LARANJA if l else Ui.FIO, 2.5 if l else 1.5)
				Ui.texto(c, ["Pinturas", "Acessórios"][k], Vector2(91, 27), 20, Ui.TINTA if l else Ui.FRACA, "7", 1), func():
				if _pecas_na_tela != (k == 1):
					_pecas_na_tela = k == 1
					_desprova()
					_monta())
	if tem and _pecas_na_tela:
		_acessorios(Rect2(x, 128, 372, w.y - 128 - 136), d, L)
	else:
		_pinturas(x, 126.0 if tem else 80.0)
	# as dez, em fila
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	var s := ScrollContainer.new()
	s.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	s.scroll_deadzone = 12
	s.position = Vector2(_m.x, w.y - 20 - 104)
	s.size = Vector2(w.x - _m.x - _m.y, 104)
	s.add_child(h)
	corpo.add_child(s)
	for q in partida.lista:
		_bt(Rect2(0, 0, 164, 104), func(c, b):
			var r := Rect2(Vector2.ZERO, c.size)
			var meu: bool = q.id == _arma
			_chapa2(c, r, 10, Color(CARVAO, 1) if b else CARVAO, Color(0.36, 0.24, 0.05, 0.92) if meu else Color(0.21, 0.255, 0.295, 0.9), Ui.LARANJA if meu else Ui.FIO, 2.5 if meu else 1.5)
			_cabe(c, _foto(perfil.pintura(q.id), q.id), Rect2(10, 8, 144, 58))
			Ui.texto(c, q.nome, Vector2(82, 91), 18, Ui.TINTA, "7", 1)
			if q.id == perfil.arma_id:
				c.draw_circle(Vector2(c.size.x - 13, 14), 5, Color("#3fb56b"), true, -1, true), func():
					if _arma != q.id and not partida.abrindo:
						_arma = q.id
						_monta(), h)
	var i0 := 0
	for k in partida.lista.size():
		if partida.lista[k].id == _arma:
			i0 = k
	(func(): if is_instance_valid(s): s.scroll_horizontal = maxi(0, i0 * 172 - int(s.size.x / 2) + 82)).call_deferred()
	if not (tem and _pecas_na_tela):
		_mostra_item(perfil.pintura(_arma))
	if not partida.na_mao(_arma):
		var quer := _arma
		await partida.pega(a)
		if pagina == "arsenal" and _arma == quer:
			doca._vem = 0.0
	if not a.get("pistola", false) and perfil.arma_id != a.id and _arma == a.id:
		perfil.arma_id = a.id
		perfil.guarda()

## o que a arma faz, já com os acessórios: [nome, valor, quanto da barra]
func _dados(a: Dictionary) -> Array:
	a = partida.vestida(a)
	var rapida := 0.0
	for q in partida.lista:
		if q.get("auto", false):
			rapida = maxf(rapida, 1 / q.cad)
	var L := []
	if a.get("auto", false):
		L.append(["Cadência", "%d/min" % (roundi(60 / a.cad / 10) * 10), 1 / a.cad / rapida])
	else:
		L.append(["Disparo", "Semiautomático" if a.get("pistola", false) else "Um por vez", -1.0])
	L.append(["Pente", "%d tiros" % int(a.tiros), a.tiros / 30.0])
	L.append(["Calibre", a.calibre.replace("calibre ", ""), -1.0])
	if a.has("luneta") or a.has("zooms"):
		L.append(["Luneta", "%dx" % int(a.luneta) if not a.has("zooms") else " / ".join(a.zooms.map(func(z): return "%dx" % int(z))), -1.0])
	if Catalogo.ARMAS.has(a.id):
		for k in [["Coice", "coice"], ["Tempo de mirar", "mirar"]]:
			L.append([k[0], "%d%%" % roundi(a.ef[k[1]] * 100), a.ef[k[1]] / 1.6])
	return L

func _pinturas(x: float, y: float) -> void:
	var g := GridContainer.new()
	g.columns = 2
	g.add_theme_constant_override("h_separation", 8)
	g.add_theme_constant_override("v_separation", 8)
	var P := Perfil.pinturas(_arma)
	var alto := 89 if P.size() <= 6 else 81 # com mais de três filas, a quarta aparece um pouco: dá para ver que rola
	var janela := Ui.rola(g)
	janela.position = Vector2(x, y)
	janela.size = Vector2(372, 365 - y)
	corpo.add_child(janela)
	_sel = Perfil.chave(perfil.pintura(_arma))
	_refaz = func():
		_limpa(g)
		for q in P:
			_carta(g, Vector2(182, alto), {item = q}, _escolhe.bind(q))
	_refaz.call()
	var usa := P.find(perfil.pintura(_arma)) / 2
	(func(): if is_instance_valid(janela): janela.scroll_vertical = maxi(0, (usa - 2) * (alto + 8))).call_deferred()
var _pecas_na_tela := false
var _encaixe := "mira"

## os encaixes da arma em cima e, embaixo, o que cabe no que está escolhido; tocou, já aparece na arma
func _acessorios(r: Rect2, ficha_da_arma: Control, L: Array) -> void:
	var E := Catalogo.encaixes(_arma)
	var pode := Acessorios.encaixes_da_skin(partida.modelos[Perfil.modelo(_arma, perfil.pintura(_arma))]) if Perfil.modelo(_arma, perfil.pintura(_arma)) != _arma else []
	if not E.any(func(e): return e[0] == _encaixe):
		_encaixe = "mira"
	var filas := ceili(E.size() / 4.0)
	for i in E.size():
		var e: Array = E[i]
		_bt(Rect2(r.position + Vector2(i % 4 * 94, i / 4 * 48), Vector2(90, 42)), func(c, b):
			var l: bool = _encaixe == e[0]
			_chapa2(c, Rect2(Vector2.ZERO, c.size), 8, Color(CARVAO, 1) if b else CARVAO, Color(0.36, 0.24, 0.05, 0.92) if l else CARVAO, Ui.LARANJA if l else Ui.FIO, 2.5 if l else 1.5)
			var n: String = {pente = "Pente"}.get(e[0], e[1])
			Ui.texto(c, n, Vector2(45, 27), Ui.ajeita(n, "7", 18, 78), Ui.TINTA if l else Ui.FRACA, "7", 1)
			if perfil.acessorios(_arma).get(e[0], ""):
				c.draw_circle(Vector2(80, 10), 4, Ui.LARANJA, true, -1, true), func():
			_encaixe = e[0]
			for c in corpo.get_children():
				(c as CanvasItem).queue_redraw()
			_refaz.call())
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 7)
	var s := Ui.rola(v)
	s.position = r.position + Vector2(0, filas * 48 + 4)
	s.size = r.size - Vector2(0, filas * 48 + 4)
	corpo.add_child(s)
	_refaz = func():
		_limpa(v)
		if pode and not _encaixe in pode:
			var q := _rotulo("Esta skin tem o corpo inteiriço: ela aceita mira, boca, inferior, lateral e carregador. Para trocar as outras peças, escolha uma pintura comum.", 17, Ui.FRACA, "5")
			q.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			q.custom_minimum_size = Vector2(360, 0)
			v.add_child(q)
			return
		for k: String in Catalogo.ARMAS[_arma][_encaixe]:
			var d := Catalogo.item(_arma, _encaixe, k)
			var diz := Catalogo.diz(d)
			_bt(Rect2(0, 0, 372, 56), func(c, b):
				var meu: bool = perfil.acessorios(_arma).get(_encaixe, "") == k
				_chapa2(c, Rect2(Vector2.ZERO, c.size), 9, Color(CARVAO, 1) if b else CARVAO, Color(0.36, 0.24, 0.05, 0.92) if meu else CARVAO, Ui.LARANJA if meu else Ui.FIO, 2.5 if meu else 1.5)
				Ui.texto(c, d.nome, Vector2(14, 24), 20, Ui.TINTA, "7")
				if meu:
					Ui.chapa(c, Rect2(306, 6, 58, 21), 6, Color("#3fb56b"))
					Ui.texto(c, "Em uso", Vector2(335, 22), 14, Color("#04180b"), "7", 1)
				var x := 14.0
				if diz.is_empty():
					Ui.texto(c, "De fábrica" if k == "" else "Sem mudança no tiro", Vector2(x, 45), 15, Ui.FRACA, "5")
				var t := "   ".join(diz.map(func(q): return q[0]))
				var tam := Ui.ajeita(t, "5", 15, 344)
				for q in diz:
					x += Ui.texto(c, q[0] + "   ", Vector2(x, 45), tam, Color("#8fdc9f") if q[1] else Color("#ff9a7a"), "5"), func():
				_poe_acessorio(k)
				L.assign(_dados(_info(_arma)))
				ficha_da_arma.queue_redraw(), v)
	_refaz.call()

func _poe_acessorio(k: String) -> void:
	if partida.abrindo or partida.arma.id != _arma:
		return
	perfil.poe_acessorio(_arma, _encaixe, k)
	som.mao(partida.arma.modelo, "fecha", 0.4)
	await partida.pega(_info(_arma))
	partida.cofre[_arma] = int(partida.arma.tiros)
	doca._meio.erase(doca.op.arma.id)
	for c in corpo.find_children("*", "Control", true, false):
		(c as Control).queue_redraw()

func _pg_perfil() -> void:
	var v := _abre_painel(_direita(538), true)
	v.add_child(_rotulo("Nome", 26, Ui.LARANJA, "t"))
	var e := LineEdit.new()
	e.text = perfil.nome
	e.max_length = 14
	e.custom_minimum_size = Vector2(530, 56)
	e.add_theme_font_override("font", Ui.letra("7"))
	e.add_theme_font_size_override("font_size", 25)
	for n in ["normal", "focus"]:
		var s := StyleBoxFlat.new()
		s.bg_color = CARVAO
		s.set_border_width_all(2)
		s.border_color = Ui.LARANJA if n == "focus" else Color(1, 1, 1, 0.22)
		s.set_content_margin_all(12)
		e.add_theme_stylebox_override(n, s)
	var grava := func():
		perfil.nome = e.text.strip_edges() if e.text.strip_edges() else "Jogador"
		perfil.guarda()
	e.text_changed.connect(func(_t): grava.call())
	e.text_submitted.connect(func(_t): e.release_focus())
	v.add_child(e)
	v.add_child(_rotulo("Retrato", 26, Ui.LARANJA, "t"))
	var g := _grade(v, 4)
	for r in Perfil.RETRATOS:
		_bt(Rect2(0, 0, 125, 125), func(c, _b):
			_enche(c, Ui.figura("retrato-" + r), Rect2(Vector2.ZERO, c.size), 12)
			var P := Ui.placa(Rect2(Vector2.ZERO, c.size).grow(-1.5), 12)
			P.append(P[0])
			c.draw_polyline(P, Ui.LARANJA if perfil.retrato == r else Color(1, 1, 1, 0.25), 3.5 if perfil.retrato == r else 1.5, true), func():
				perfil.retrato = r
				perfil.guarda()
				for c in g.get_children():
					(c as CanvasItem).queue_redraw(), g)
	var tem := func(L: Array) -> String: return "%d de %d" % [L.filter(func(i): return perfil.possui(i)).size(), L.size()]
	var D := [["Nível", str(perfil.nivel().nivel)], ["Alvos derrubados", Ui.dinheiro(perfil.derrubados)], ["Na cabeça", Ui.dinheiro(perfil.cabecas)], ["Skins", tem.call(Perfil.FARDAS)], ["Pinturas", tem.call(Perfil.PINTURAS)], ["Treinos", str(perfil.partidas)]]
	var q := Ui.Quadro.new(func(c: Control):
		for i in D.size():
			var r := Rect2((i % 3) * 180, i / 3 * 82, 170, 74)
			Ui.chapa(c, r, 10, CARVAO, Ui.FIO)
			Ui.texto(c, D[i][1], r.position + Vector2(14, 37), 30, Ui.TINTA, "t")
			Ui.texto(c, D[i][0], r.position + Vector2(14, 61), 16, Ui.FRACA, "5"))
	q.custom_minimum_size = Vector2(530, 160)
	v.add_child(q)

func _pg_ajustes() -> void:
	var v := _abre_painel(_direita(560), true)
	var a := Ajustes.new(perfil)
	a.mudou.connect(func(k): mudou_ajuste.emit(k))
	v.add_child(a)
	var l := _rotulo("© 2026 Ferrabrás. Todos os direitos reservados. Uso, cópia ou venda do jogo e dos modelos só com autorização por escrito.", 15, Color(1, 1, 1, 0.5), "5")
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(l)

func _pg_resultado() -> void:
	var r := _direita(470)
	var g := ganho
	var N := Perfil.new()
	N.derrubados = antes
	var a := N.nivel()
	var n := perfil.nivel()
	var subiu: bool = n.nivel > a.nivel
	var k := [0.0]
	var q := Ui.Quadro.new(func(c: Control):
		Ui.chapa(c, Rect2(0, 0, 470, 322), 18, CARVAO, Ui.FIO)
		Ui.texto(c, "Treino com alvos, " + doca.mundo.nome, Vector2(24, 38), 19, Ui.LARANJA, "7")
		var L := [["Alvos", str(roundi(g.alvos * k[0]))], ["Na cabeça", str(roundi(g.cabecas * k[0]))], ["Precisão", "%d%%" % roundi(100.0 * g.pegou / maxi(1, g.tiros) * k[0])], ["Moedas", "+%d" % roundi(g.moedas * k[0])]]
		for i in 4:
			var o := Vector2(24 + i % 2 * 218, 62 + i / 2 * 84)
			Ui.chapa(c, Rect2(o, Vector2(204, 74)), 10, Color(1, 1, 1, 0.06))
			Ui.texto(c, L[i][1], o + Vector2(16, 42), 38, Color("#ffcf4a") if i == 3 else Ui.TINTA, "t")
			Ui.texto(c, L[i][0], o + Vector2(16, 64), 16, Ui.FRACA, "5")
		Ui.texto(c, "Você chegou ao nível %d" % n.nivel if subiu else "Nível %d" % n.nivel, Vector2(24, 256), 24, Ui.LARANJA if subiu else Ui.TINTA, "7")
		var f: int = n.de - n.tem
		Ui.texto(c, "Falta 1 alvo para o próximo" if f == 1 else "Faltam %d alvos para o próximo" % f, Vector2(24, 306), 16, Ui.FRACA, "5")
		var de: float = 0.0 if subiu else float(a.tem) / a.de
		c.draw_rect(Rect2(24, 270, 422, 12), Color(1, 1, 1, 0.14))
		c.draw_rect(Rect2(24, 270, 422 * lerpf(de, float(n.tem) / n.de, k[0]), 12), Ui.LARANJA))
	q.position = r.position
	q.size = Vector2(470, 322)
	corpo.add_child(q)
	create_tween().set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC).tween_method(func(x):
		k[0] = x
		if is_instance_valid(q):
			q.queue_redraw(), 0.0, 1.0, 1.0).set_delay(0.3)
	_acao(Rect2(r.position.x, r.position.y + 334, 470, 66), {t = "Jogar de novo", faz = func(): joga.emit(), certeza = false}, corpo)
	_bt(Rect2(r.position.x, r.position.y + 410, 470, 50), func(c, b):
		Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 11, Color(CARVAO, 1) if b else CARVAO, Ui.FIO)
		Ui.texto(c, "Ir para a tela inicial", Vector2(c.size.x / 2, 33), 21, Ui.TINTA, "7", 1), vai.bind("inicio"))
