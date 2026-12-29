class_name Ui
# Cores, letras e peças de tela que a partida e a tela inicial usam.
const TINTA := Color("#f4efe6")
const FRACA := Color("#b9c2c9")
const FUNDO := Color("#0b1116")
const VIDRO := Color(0.035, 0.055, 0.075, 0.62)
const FERRO := Color("#1a242c")
const FIO := Color(1, 1, 1, 0.16)
const LARANJA := Color("#ffb41f")
const ESCURO := Color("#1a0d04")
const VERMELHO := Color("#d8382a")
const AZUL := Color("#7fd4ff")
static var _f := {}
static var _t := {}

## t: título (cheio e estreito); 5, 6, 7: texto
static func letra(q := "5") -> Font:
	if not _f.has(q):
		if q == "t":
			var v := FontVariation.new()
			v.base_font = load("res://letras/titulo.woff2")
			v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): 800}
			v.spacing_glyph = 0
			_f[q] = v
		else:
			_f[q] = load("res://letras/texto-%s00.woff2" % q)
	return _f[q]

## imagem guardada no pacote do jogo (retratos, armas, mapa)
static func figura(n: String) -> Texture2D:
	if not _t.has(n):
		var im := Image.new()
		var b := FileAccess.get_file_as_bytes(Dados.D + "fig/%s.fig" % n)
		if b.is_empty() or im.load_webp_from_buffer(b) != OK:
			return null
		im.generate_mipmaps()
		_t[n] = ImageTexture.create_from_image(im)
	return _t[n]

static func texto(c: CanvasItem, t: String, p: Vector2, tam: int, cor := TINTA, q := "5", lado := 0, borda := 0.0) -> float:
	var f := letra(q)
	var w := f.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x
	if lado == 1:
		p.x -= w / 2
	elif lado == 2:
		p.x -= w
	if borda > 0:
		c.draw_string_outline(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, roundi(borda), Color(0, 0, 0, 0.62 * cor.a))
	c.draw_string(f, p, t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam, cor)
	return w

## o tamanho de letra com que o texto cabe na largura
static func ajeita(t: String, q: String, tam: int, largura: float) -> int:
	var w := letra(q).get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x
	return tam if w <= largura else maxi(11, floori(tam * largura / w))

## textos que saem juntos: primeiro todas as bordas, depois todas as letras, cada tamanho de uma vez (um desenho por grupo)
class Fila:
	var _b := {}
	var _l := {}
	func poe(t: String, p: Vector2, tam: int, cor := TINTA, q := "5", lado := 0, borda := 0.0) -> float:
		var w: float = Ui.letra(q).get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, tam).x if lado else 0.0
		p.x -= w / 2 if lado == 1 else w
		var k := [q, tam]
		if borda > 0:
			_b.get_or_add([q, tam, roundi(borda)], []).append([t, p, Color(0, 0, 0, 0.62 * cor.a)])
		_l.get_or_add(k, []).append([t, p, cor])
		return w
	func solta(c: CanvasItem) -> void:
		for k in _b:
			var f: Font = Ui.letra(k[0])
			for x in _b[k]:
				c.draw_string_outline(f, x[1], x[0], HORIZONTAL_ALIGNMENT_LEFT, -1, k[1], k[2], x[2])
		for k in _l:
			var f: Font = Ui.letra(k[0])
			for x in _l[k]:
				c.draw_string(f, x[1], x[0], HORIZONTAL_ALIGNMENT_LEFT, -1, k[1], x[2])
		_b.clear()
		_l.clear()

## placa com os cantos opostos cortados
static func placa(r: Rect2, corte: float) -> PackedVector2Array:
	var a := r.position
	var b := r.end
	return PackedVector2Array([Vector2(a.x + corte, a.y), Vector2(b.x, a.y), Vector2(b.x, b.y - corte), Vector2(b.x - corte, b.y), Vector2(a.x, b.y), Vector2(a.x, a.y + corte)])

static func chapa(c: CanvasItem, r: Rect2, corte: float, cor: Color, fio := Color.TRANSPARENT, largo := 1.5) -> void:
	var P := placa(r, corte)
	c.draw_colored_polygon(P, cor)
	if fio.a > 0:
		P.append(P[0])
		c.draw_polyline(P, fio, largo, true)

## brilho que vai sumindo de um lado para o outro
static func degrade(c: CanvasItem, r: Rect2, a: Color, b: Color, deitado := true) -> void:
	var P := PackedVector2Array([r.position, Vector2(r.end.x, r.position.y), r.end, Vector2(r.position.x, r.end.y)])
	c.draw_polygon(P, PackedColorArray([a, b, b, a] if deitado else [a, a, b, b]))

static func figura_em(c: CanvasItem, nome: String, centro: Vector2, lado: float, cor := TINTA) -> void:
	var z := c.get_viewport().get_screen_transform().get_scale().y if c.is_inside_tree() else 1.0
	c.draw_texture_rect(Icones.pega(nome, ceili(lado * maxf(1, z))), Rect2(centro - Vector2(lado, lado) / 2, Vector2(lado, lado)), false, cor)

static func dinheiro(n: int) -> String:
	var s := str(n)
	var r := ""
	for i in s.length():
		if i and (s.length() - i) % 3 == 0:
			r += "."
		r += s[i]
	return r

static func moeda(c: CanvasItem, p: Vector2, r: float) -> void:
	c.draw_circle(p, r, Color("#9a6410"), true, -1, true)
	c.draw_circle(p, r * 0.86, Color("#ffc53d"), true, -1, true)
	c.draw_arc(p, r * 0.62, 0, TAU, 28, Color("#b87a12"), r * 0.14, true)
	texto(c, "F", p + Vector2(0, r * 0.42), roundi(r * 1.15), Color("#8a5608"), "t", 1)

## um controle que se desenha por uma chamada
class Quadro:
	extends Control
	var desenha: Callable
	func _init(d := Callable()) -> void:
		desenha = d
		mouse_filter = Control.MOUSE_FILTER_IGNORE
	func _draw() -> void:
		if desenha.is_valid():
			desenha.call(self)

## botão com desenho próprio: chama desenha(botão, apertado) e avisa quando soltam em cima dele
class Botao:
	extends Control
	signal apertou
	var desenha: Callable
	var baixo := false
	var ligado := false
	var parado := false # não reage
	var mudo := false
	var dado: Variant
	static var ao_tocar := Callable()
	var _de := Vector2.ZERO
	func _init(d := Callable()) -> void:
		desenha = d
		mouse_filter = Control.MOUSE_FILTER_PASS
		focus_mode = Control.FOCUS_NONE
	func _draw() -> void:
		if desenha.is_valid():
			desenha.call(self, baixo)
	func _gui_input(e: InputEvent) -> void:
		if parado:
			return
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			if e.pressed:
				baixo = true
				_de = e.global_position
				queue_redraw()
			elif baixo:
				baixo = false
				queue_redraw()
				if Rect2(Vector2.ZERO, size).grow(10).has_point(e.position):
					if ao_tocar.is_valid() and not mudo:
						ao_tocar.call()
					apertou.emit()
		elif e is InputEventMouseMotion and baixo and e.global_position.distance_to(_de) > 14: # arrastou: era para rolar a lista
			baixo = false
			queue_redraw()
	func marca(q: bool) -> void:
		if q != ligado:
			ligado = q
			queue_redraw()

## régua de arrastar
class Faixa:
	extends Control
	signal mudou(v: float)
	var de := 0.0
	var ate := 1.0
	var valor := 0.5
	var mostra := Callable()
	var _pega := false
	func _init(a: float, b: float, v: float, m := Callable()) -> void:
		de = a
		ate = b
		valor = v
		mostra = m
		custom_minimum_size = Vector2(300, 44)
		mouse_filter = Control.MOUSE_FILTER_STOP
	func _draw() -> void:
		var w := size.x - 86
		var y := size.y / 2
		var x := 12 + (w - 24) * (valor - de) / (ate - de)
		draw_line(Vector2(12, y), Vector2(w - 12, y), Color(1, 1, 1, 0.18), 6, true)
		draw_line(Vector2(12, y), Vector2(x, y), LARANJA, 6, true)
		draw_circle(Vector2(x, y), 13 if _pega else 11, TINTA, true, -1, true)
		draw_circle(Vector2(x, y), 4, ESCURO, true, -1, true)
		Ui.texto(self, mostra.call(valor) if mostra.is_valid() else "%d%%" % roundi(valor * 100), Vector2(size.x - 4, y + 7), 19, TINTA, "6", 2)
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			_pega = e.pressed
			if _pega:
				_poe(e.position.x)
			queue_redraw()
			accept_event()
		elif e is InputEventMouseMotion and _pega:
			_poe(e.position.x)
			accept_event()
	func _poe(x: float) -> void:
		var w := size.x - 110
		valor = clampf(de + (ate - de) * (x - 12) / w, de, ate)
		mudou.emit(valor)
		queue_redraw()

## escolha de uma opção entre poucas
class Escolha:
	extends Control
	signal mudou(v: Variant)
	var opcoes: Array # [[valor, nome]]
	var valor: Variant
	func _init(o: Array, v: Variant) -> void:
		opcoes = o
		valor = v
		custom_minimum_size = Vector2(300, 44)
		mouse_filter = Control.MOUSE_FILTER_PASS
	func _draw() -> void:
		var w := size.x / opcoes.size()
		Ui.chapa(self, Rect2(Vector2.ZERO, size), 8, Color(0, 0, 0, 0.35), FIO)
		for i in opcoes.size():
			var r := Rect2(w * i + 3, 3, w - 6, size.y - 6)
			var q: bool = opcoes[i][0] == valor
			if q:
				Ui.chapa(self, r, 6, LARANJA)
			Ui.texto(self, opcoes[i][1], r.get_center() + Vector2(0, 7), 19, ESCURO if q else FRACA, "7" if q else "6", 1)
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and not e.pressed and Rect2(Vector2.ZERO, size).has_point(e.position):
			var i := clampi(int(e.position.x / (size.x / opcoes.size())), 0, opcoes.size() - 1)
			if opcoes[i][0] != valor:
				valor = opcoes[i][0]
				if Botao.ao_tocar.is_valid():
					Botao.ao_tocar.call()
				mudou.emit(valor)
				queue_redraw()

## área que rola com o dedo
static func rola(filho: Control) -> ScrollContainer:
	var s := ScrollContainer.new()
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	s.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	s.scroll_deadzone = 12
	filho.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s.add_child(filho)
	return s
