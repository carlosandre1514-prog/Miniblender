class_name Tela
extends CanvasLayer
# O que aparece por cima da partida e os comandos de toque: alavanca, botões, mira, minimapa, bússola, munição e avisos.
signal abre_ajustes
signal abre_armas
const LUGARES := {LUGAR_Meio = "Meio", LUGAR_Passarela = "Passarela", LUGAR_Cais = "Cais", LUGAR_Alfandega = "Alfândega", LUGAR_Escritorio = "Escritório", LUGAR_Oficina = "Oficina", LUGAR_Mezanino = "Mezanino", LUGAR_Vestiario = "Vestiário", LUGAR_Tunel = "Túnel", LUGAR_Jirau = "Jirau", BOMBA_A = "Área A", BOMBA_B = "Área B", NASCE_ATAQUE_3 = "Base de ataque", NASCE_DEFESA_3 = "Base de defesa"}
const RUMOS := {0: "N", 45: "NE", 90: "L", 135: "SE", 180: "S", 225: "SO", 270: "O", 315: "NO"}
## nome: [distância da beirada (negativa: da esquerda), distância de baixo (negativa: de cima), raio, figura]
const BOTOES := {
	fogo = [126, 150, 62, "fogo"], fogo2 = [-74, 288, 38, "fogo"], mira = [262, 116, 43, "mira"], pula = [62, 48, 38, "pula"], agacha = [156, 44, 38, "agacha"],
	recarrega = [236, 214, 38, "recarrega"], noite = [122, 268, 33, "noite"],
}
const TOPO := ["vista", "ajustes", "sair"]
const RAIO_ALAVANCA := 74.0
class Bt:
	var nome := ""
	var c := Vector2.ZERO
	var r := 40.0
	var figura := ""
	var baixo := false
	var ligado := false
	var some := 0.0
var partida: Partida
var eixo := Vector2.ZERO
var corre := false
var toque := false
var travada := true # com uma folha aberta por cima, os dedos são dela
var camada_lente: CanvasLayer
var raiz: Control
var _bt := {}
var _fixo: Ui.Quadro
var _alav: Ui.Quadro
var _centro: Ui.Quadro
var _radar: Ui.Quadro
var _vagas: Ui.Quadro
var _avisos: Ui.Quadro
var _mapa: ColorRect
var _dedos := {}
var _base := Vector2.ZERO # centro da alavanca
var _no := Vector2.ZERO
var _mini := Rect2(20, 14, 208, 164)
var _vaga := [Rect2(), Rect2()]
var _abre := 12.0
var _mostra_mira := true
var _vermelho := false
var _acerto := 0.0
var _cabeca := false
var _anel := -1.0
var _falta := ""
var _pontos := []
var _linhas := []
var _titulo := ["", "", 0.0]
var _p := Vector3.ZERO
var _yaw := 0.0
var _alvos := []
var _nos := {}
var _lugar := ""
var _ganho := {alvos = 0, tiros = 0, pegou = 0, moedas = 0}
var _mun := [{}, 0, {}]
var _terceira := true
var _margem := Vector2.ZERO # recorte da câmera do aparelho, dos dois lados
var _tubo: ColorRect

func _ready() -> void:
	layer = 2
	camada_lente = CanvasLayer.new()
	camada_lente.layer = 1
	add_child(camada_lente)
	raiz = Control.new()
	raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(raiz)
	_tubo = ColorRect.new()
	_tubo.set_anchors_preset(Control.PRESET_FULL_RECT)
	_tubo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var s := ShaderMaterial.new()
	s.shader = load("res://luz/tubo.gdshader")
	_tubo.material = s
	_tubo.visible = false
	camada_lente.add_child(_tubo)
	_mapa = ColorRect.new()
	_mapa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/mapinha.gdshader")
	m.set_shader_parameter("planta", load("res://efeitos/planta.png"))
	_mapa.material = m
	raiz.add_child(_mapa)
	for q in ["_radar", "_centro", "_avisos", "_vagas", "_alav", "_fixo"]:
		var k := Ui.Quadro.new(Callable(self, "_desenha" + q))
		k.set_anchors_preset(Control.PRESET_FULL_RECT)
		raiz.add_child(k)
		set(q, k)
	for n in BOTOES:
		var b := Bt.new()
		b.nome = n
		b.r = BOTOES[n][2]
		b.figura = BOTOES[n][3]
		_bt[n] = b
	for n in TOPO:
		var b := Bt.new()
		b.nome = n
		b.r = 25
		b.figura = n
		_bt[n] = b
	raiz.resized.connect(_arruma)
	_arruma()

func _arruma() -> void:
	var w := raiz.size
	if w.x < 10:
		return
	# o recorte da câmera e os cantos redondos não podem comer botão
	var j := DisplayServer.screen_get_size()
	var a := DisplayServer.get_display_safe_area()
	if OS.has_feature("mobile") and a.size.x > 0:
		var k := w.x / maxf(1, j.x)
		_margem = Vector2(clampf(a.position.x * k, 0, 90), clampf((j.x - a.end.x) * k, 0, 90))
	for n in BOTOES:
		var q: Array = BOTOES[n]
		_bt[n].c = Vector2(w.x - _margem.y - q[0] if q[0] > 0 else _margem.x - q[0], w.y - q[1] if q[1] > 0 else -q[1])
	for i in TOPO.size():
		_bt[TOPO[i]].c = Vector2(w.x - _margem.y - 40 - (TOPO.size() - 1 - i) * 62, 40)
	_mini.position = Vector2(_margem.x + 20, 14)
	_mapa.position = _mini.position
	_mapa.size = _mini.size
	(_mapa.material as ShaderMaterial).set_shader_parameter("lado", _mini.size)
	_vaga = [Rect2(w.x / 2 - 208, w.y - 88, 276, 76), Rect2(w.x / 2 + 76, w.y - 88, 132, 76)]
	_base = Vector2(_margem.x + 138, w.y - 132)
	for q in raiz.get_children():
		(q as CanvasItem).queue_redraw()

# ---------- dedos ----------
func _input(e: InputEvent) -> void:
	if not visible or travada or not partida:
		return
	if e is InputEventScreenTouch:
		toque = true
		if e.pressed:
			_poe(e.index, e.position)
		else:
			_tira(e.index)
		get_viewport().set_input_as_handled()
	elif e is InputEventScreenDrag:
		_arrasta(e.index, e.position, e.relative)
		get_viewport().set_input_as_handled()
	elif e.device == InputEvent.DEVICE_ID_EMULATION:
		get_viewport().set_input_as_handled()
	elif e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		partida.olha(e.screen_relative)
	elif e is InputEventMouseButton:
		_rato(e)
	elif e is InputEventKey and e.pressed and not e.echo:
		match e.physical_keycode:
			KEY_R: partida.recarrega()
			KEY_V: partida.troca_vista()
			KEY_N: partida.vira_noite()
			KEY_C, KEY_CTRL: partida.agacha()
			KEY_SPACE: partida.pula()
			KEY_Q: partida.troca(partida.outra())
			KEY_ESCAPE: Input.mouse_mode = Input.MOUSE_MODE_VISIBLE

func _rato(e: InputEventMouseButton) -> void:
	if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED:
		if e.pressed:
			for n in TOPO:
				if e.position.distance_to(_bt[n].c) < 30:
					_age(n)
					return
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif e.button_index == MOUSE_BUTTON_LEFT:
		partida.gatilho(e.pressed)
	elif e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
		partida.quer_mira(not partida.mirando)

func _poe(i: int, p: Vector2) -> void:
	var melhor: Bt = null
	var d := 1.18
	for b: Bt in _bt.values():
		var q := p.distance_to(b.c) / b.r
		if q < d:
			d = q
			melhor = b
	if melhor:
		melhor.baixo = true
		_dedos[i] = {que = melhor.nome, olha = melhor.nome.begins_with("fogo") or melhor.nome in ["mira", "pula", "agacha"]}
		_fixo.queue_redraw()
		_age(melhor.nome)
		return
	for k in 2:
		if _vaga[k].grow(4).has_point(p):
			_dedos[i] = {que = "vaga", olha = false}
			if k == 0:
				abre_armas.emit()
			else:
				partida.troca(partida.outra())
			return
	var w := raiz.size
	if p.x < w.x * 0.42 and p.y > w.y * 0.3:
		for f in _dedos.values():
			if f.que == "alavanca":
				_dedos[i] = {que = "olhar", olha = true}
				return
		_dedos[i] = {que = "alavanca", olha = false}
		_base = Vector2(maxf(p.x, _margem.x + 80), minf(p.y, w.y - 60))
		_anda(p)
	else:
		_dedos[i] = {que = "olhar", olha = true}

func _tira(i: int) -> void:
	var f: Dictionary = _dedos.get(i, {})
	_dedos.erase(i)
	if f.is_empty():
		return
	if f.que == "alavanca":
		eixo = Vector2.ZERO
		corre = false
		_no = Vector2.ZERO
		_base = Vector2(_margem.x + 138, raiz.size.y - 132)
		_alav.queue_redraw()
	elif _bt.has(f.que):
		_bt[f.que].baixo = false
		_fixo.queue_redraw()
		if f.que.begins_with("fogo"):
			partida.gatilho(false)

func _arrasta(i: int, p: Vector2, d: Vector2) -> void:
	var f: Dictionary = _dedos.get(i, {})
	if f.is_empty():
		return
	if f.que == "alavanca":
		_anda(p)
	elif f.olha:
		partida.olha(d, 1.5)

func _anda(p: Vector2) -> void:
	var d := (p - _base) / RAIO_ALAVANCA
	var l := d.length()
	eixo = Vector2(d.x, -d.y).limit_length(1) if l > 0.14 else Vector2.ZERO
	corre = l > 1.25 and -d.y / l > 0.55
	_no = d.limit_length(1)
	_alav.queue_redraw()

func solta_tudo() -> void:
	for i in _dedos.keys():
		_tira(i)
	eixo = Vector2.ZERO
	corre = false

func _age(n: String) -> void:
	match n:
		"fogo", "fogo2": partida.gatilho(true)
		"mira": partida.quer_mira(not partida.mirando)
		"pula": partida.pula()
		"agacha": partida.agacha()
		"recarrega": partida.recarrega()
		"noite": partida.vira_noite()
		"vista": partida.troca_vista()
		"ajustes": abre_ajustes.emit()
		"sair": partida.quer_sair.emit()

# ---------- o que a partida conta ----------
func marca(n: String, q: bool) -> void:
	if _bt[n].ligado != q:
		_bt[n].ligado = q
		_fixo.queue_redraw()
func vista(primeira: bool) -> void:
	_terceira = not primeira
	_fixo.queue_redraw()
func municao(a: Dictionary, n: int, o: Dictionary) -> void:
	_mun = [a, n, o]
	_vagas.queue_redraw()
func treino(g: Dictionary) -> void:
	_ganho = g
	_radar.queue_redraw()
func mira_abre(px: float, aparece: bool) -> void:
	if absf(px - _abre) > 0.3 or aparece != _mostra_mira:
		_abre = px
		_mostra_mira = aparece
		_centro.queue_redraw()
func no_alvo(q: bool) -> void:
	if q != _vermelho:
		_vermelho = q
		_centro.queue_redraw()
func anel(f: float) -> void:
	if f != _anel:
		_anel = f
		_centro.queue_redraw()
func falta(t: String) -> void:
	if t != _falta:
		_falta = t
		_centro.queue_redraw()
func tubo(q: bool) -> void:
	_tubo.visible = q
	if q:
		(_tubo.material as ShaderMaterial).set_shader_parameter("aspecto", raiz.size.x / raiz.size.y)
func avisa(t: String) -> void:
	_linhas.append([t, Ui.TINTA, 1.8])
	_corta()
func pontua(g: int, cabeca: bool, seguidos: int) -> void:
	_acerto = 0.3
	_cabeca = cabeca
	_pontos.append(["+%d" % g, 0.9, randf_range(-14, 14)])
	_linhas.append([("Na cabeça" if cabeca else "Alvo derrubado") + ("  x%d" % seguidos if seguidos > 1 else ""), Ui.LARANJA if cabeca else Ui.TINTA, 1.8])
	_corta()
func _corta() -> void:
	while _linhas.size() > 3:
		_linhas.pop_front()
	_avisos.queue_redraw()
func chegada(t: String, s: String) -> void:
	_titulo = [t, s, 3.6]
	_avisos.queue_redraw()

func mapa(p: Vector3, yaw: float, alvos: Array, nos: Dictionary) -> void:
	_p = p
	_yaw = yaw
	_alvos = alvos
	_nos = nos
	var m := _mapa.material as ShaderMaterial
	m.set_shader_parameter("centro", Vector2((p.x + 39) / 78, (p.z + 32) / 64))
	m.set_shader_parameter("giro", PI - yaw)
	var melhor := 1e9
	for n in LUGARES:
		if nos.has(n):
			var a: Array = nos[n].at
			var d := Vector2(a[0] - p.x, a[2] - p.z).length() + absf(a[1] - p.y) * 4
			if d < melhor:
				melhor = d
				_lugar = LUGARES[n]
	_radar.queue_redraw()

func _process(dt: float) -> void:
	if not visible:
		return
	if _acerto > 0:
		_acerto -= dt
		_centro.queue_redraw()
	if _pontos.size() or _linhas.size() or _titulo[2] > 0:
		for L in [_pontos, _linhas]:
			for i in range(L.size() - 1, -1, -1):
				var k := 1 if L == _pontos else 2
				L[i][k] -= dt
				if L[i][k] <= 0:
					L.remove_at(i)
		_titulo[2] -= dt
		_avisos.queue_redraw()

# ---------- desenho ----------
func _desenha_fixo(c: Control) -> void:
	for b: Bt in _bt.values():
		if b.nome in TOPO:
			var r := Rect2(b.c - Vector2(27, 23), Vector2(54, 46))
			Ui.chapa(c, r, 9, Ui.LARANJA if b.baixo else Ui.VIDRO, Ui.FIO)
			var cor := Ui.ESCURO if b.baixo else Ui.TINTA
			if b.nome == "vista":
				Ui.figura_em(c, b.figura, b.c - Vector2(0, 7), 25, cor)
				Ui.texto(c, "3ª" if _terceira else "1ª", b.c + Vector2(0, 19), 15, cor, "7", 1)
			else:
				Ui.figura_em(c, b.figura, b.c, 28, cor)
			continue
		var forte := b.nome.begins_with("fogo")
		var aceso := b.baixo or b.ligado
		var a := 0.8 if b.nome == "fogo2" else 1.0
		var dentro := Color(1, 0.7, 0.12, 0.92 if b.baixo else 0.62) if aceso else Color(0.04, 0.06, 0.08, 0.5 * a)
		if forte and not b.baixo:
			dentro = Color(0.55, 0.16, 0.1, 0.5 * a)
		c.draw_circle(b.c, b.r, dentro, true, -1, true)
		c.draw_circle(b.c, b.r - 1.5, Color(1, 0.62, 0.42, 0.85 * a) if forte else Color(1, 1, 1, 0.55 if aceso else 0.34), false, 2.2, true)
		if b.nome == "fogo":
			c.draw_circle(b.c, b.r - 8, Color(1, 0.8, 0.66, 0.22), false, 1.4, true)
			for i in 4:
				c.draw_arc(b.c, b.r + 5, i * PI / 2 - 0.2, i * PI / 2 + 0.2, 8, Color(1, 0.72, 0.5, 0.7), 2.4, true)
		Ui.figura_em(c, b.figura, b.c, b.r * (0.98 if forte else 1.06), Ui.ESCURO if aceso else Color(1, 1, 1, 0.94 * a))

func _desenha_alav(c: Control) -> void:
	c.draw_circle(_base, RAIO_ALAVANCA + 14, Color(0.04, 0.06, 0.08, 0.34), true, -1, true)
	c.draw_circle(_base, RAIO_ALAVANCA + 13, Color(1, 1, 1, 0.26), false, 2, true)
	for i in 4:
		var d := Vector2.from_angle(i * PI / 2)
		var o := _base + d * (RAIO_ALAVANCA + 1)
		var l := Vector2(-d.y, d.x) * 5
		c.draw_colored_polygon(PackedVector2Array([o + d * 6, o + l, o - l]), Color(1, 1, 1, 0.4))
	var n := _base + _no * RAIO_ALAVANCA * 0.72
	c.draw_circle(n, 37, Color(1, 0.7, 0.12, 0.85) if corre else Color(0.93, 0.95, 0.97, 0.5 if _no != Vector2.ZERO else 0.3), true, -1, true)
	c.draw_circle(n, 36, Color(1, 1, 1, 0.6), false, 2, true)
	if corre:
		Ui.figura_em(c, "pula", n, 40, Ui.ESCURO)

func _desenha_centro(c: Control) -> void:
	var m := c.size / 2
	if _mostra_mira:
		var cor := Color("#ff4a3d") if _vermelho else Color(1, 1, 1, 0.92)
		var g := _abre * 1.42
		for d in [Vector2.RIGHT, Vector2.LEFT, Vector2.UP, Vector2.DOWN]:
			c.draw_line(m + d * (g - 1), m + d * (g + 12), Color(0, 0, 0, 0.55), 5, true)
		for d in [Vector2.RIGHT, Vector2.LEFT, Vector2.UP, Vector2.DOWN]:
			c.draw_line(m + d * g, m + d * (g + 11), cor, 2.4, true)
		c.draw_circle(m, 2, cor, true, -1, true)
	if _acerto > 0:
		var a := minf(1, _acerto / 0.18)
		var cor := Color(1, 0.72, 0.12, a) if _cabeca else Color(1, 1, 1, a)
		var g := 13 + (0.3 - _acerto) * 22
		for d in [Vector2(1, 1), Vector2(-1, 1), Vector2(1, -1), Vector2(-1, -1)]:
			var u: Vector2 = d.normalized()
			c.draw_line(m + u * g, m + u * (g + 13), Color(0, 0, 0, 0.5 * a), 6, true)
			c.draw_line(m + u * g, m + u * (g + 13), cor, 3.2, true)
	if _anel >= 0:
		var p := m + Vector2(0, 72)
		c.draw_circle(p, 25, Color(0, 0, 0, 0.42), true, -1, true)
		c.draw_arc(p, 25, 0, TAU, 40, Color(1, 1, 1, 0.22), 4, true)
		c.draw_arc(p, 25, -PI / 2, -PI / 2 + TAU * clampf(_anel, 0, 1), 40, Ui.LARANJA, 4, true)
		Ui.figura_em(c, "recarrega", p, 25)
	elif _falta:
		Ui.texto(c, _falta, m + Vector2(0, 74), 22, Color("#ff7a5c") if _falta.begins_with("Sem") else Ui.LARANJA, "7", 1, 5)

func _desenha_radar(c: Control) -> void:
	var r := _mini
	var P := Ui.placa(r, 14)
	P.append(P[0])
	c.draw_polyline(P, Color(1, 1, 1, 0.3), 1.6, true)
	var m := r.get_center()
	var k := r.size.y / 34.0
	var g := _yaw - PI
	var onde := func(x: float, z: float) -> Vector2:
		return Vector2(x - _p.x, z - _p.z).rotated(g) * k
	var limite := r.size / 2 - Vector2(12, 12)
	for a: Alvos.Alvo in _alvos:
		if a.caido > 0:
			continue
		var d: Vector2 = onde.call(a.o.position.x, a.o.position.z)
		var fora := absf(d.x) > limite.x or absf(d.y) > limite.y
		if fora:
			d *= minf(limite.x / maxf(1e-3, absf(d.x)), limite.y / maxf(1e-3, absf(d.y)))
		c.draw_circle(m + d, 3 if fora else 4.6, Color(0, 0, 0, 0.6), true, -1, true)
		c.draw_circle(m + d, 2.1 if fora else 3.6, Color("#ff7a2f"), true, -1, true)
	for q in [["BOMBA_A", "A"], ["BOMBA_B", "B"]]:
		var a: Array = _nos.get(q[0], {}).get("at", [])
		if a:
			var d: Vector2 = onde.call(a[0], a[2])
			d = d.clamp(-limite, limite)
			c.draw_circle(m + d, 9, Color(1, 0.7, 0.12, 0.95), true, -1, true)
			Ui.texto(c, q[1], m + d + Vector2(0, 6), 16, Ui.ESCURO, "t", 1)
	c.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -28), m + Vector2(30, -62), m + Vector2(-30, -62)]), Color(0.5, 0.83, 1, 0.1))
	c.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -11), m + Vector2(8, 8), m + Vector2(0, 4), m + Vector2(-8, 8)]), Color(0, 0, 0, 0.6))
	c.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -9), m + Vector2(6.4, 6.4), m + Vector2(0, 3), m + Vector2(-6.4, 6.4)]), Ui.AZUL)
	Ui.texto(c, _lugar, Vector2(r.position.x + 4, r.end.y + 23), 19, Ui.TINTA, "6", 0, 5)
	# bússola
	var w := 420.0
	var x0 := c.size.x / 2
	var rumo := 180 - rad_to_deg(_yaw)
	var px := w / 116
	Ui.degrade(c, Rect2(x0 - w / 2, 8, w / 2, 40), Color(0, 0, 0, 0), Color(0, 0, 0, 0.38))
	Ui.degrade(c, Rect2(x0, 8, w / 2, 40), Color(0, 0, 0, 0.38), Color(0, 0, 0, 0))
	var a := ceili((rumo - 58) / 5) * 5
	while a <= rumo + 58:
		var x := x0 + (a - rumo) * px
		var some := 1 - pow(absf(a - rumo) / 58.0, 3)
		var q := posmod(a, 360)
		if RUMOS.has(q):
			Ui.texto(c, RUMOS[q], Vector2(x, 31), 24, Color(1, 1, 1, some), "t", 1, 4)
		elif q % 15 == 0:
			Ui.texto(c, str(q), Vector2(x, 29), 14, Color(1, 1, 1, 0.7 * some), "6", 1, 3)
		c.draw_line(Vector2(x, 36), Vector2(x, 45 if q % 15 == 0 else 41), Color(1, 1, 1, (0.9 if RUMOS.has(q) else 0.5) * some), 2)
		a += 5
	for t: Alvos.Alvo in _alvos:
		if t.caido > 0:
			continue
		var d := rad_to_deg(angle_difference(atan2(t.o.position.x - _p.x, t.o.position.z - _p.z), _yaw))
		if absf(d) < 55:
			var o := Vector2(x0 + d * px, 40)
			var z := 6.5 - minf(3, Vector2(t.o.position.x - _p.x, t.o.position.z - _p.z).length() / 14)
			c.draw_colored_polygon(PackedVector2Array([o + Vector2(0, -z - 1.5), o + Vector2(z + 1.5, 0), o + Vector2(0, z + 1.5), o + Vector2(-z - 1.5, 0)]), Color(0, 0, 0, 0.6))
			c.draw_colored_polygon(PackedVector2Array([o + Vector2(0, -z), o + Vector2(z, 0), o + Vector2(0, z), o + Vector2(-z, 0)]), Color("#ff7a2f"))
	for q in [["BOMBA_A", "A"], ["BOMBA_B", "B"]]:
		var at: Array = _nos.get(q[0], {}).get("at", [])
		if at:
			var d := rad_to_deg(angle_difference(atan2(at[0] - _p.x, at[2] - _p.z), _yaw))
			if absf(d) < 54:
				var o := Vector2(x0 + d * px, 41)
				c.draw_rect(Rect2(o - Vector2(9, 9), Vector2(18, 18)), Ui.LARANJA)
				Ui.texto(c, q[1], o + Vector2(0, 7), 18, Ui.ESCURO, "t", 1)
	c.draw_colored_polygon(PackedVector2Array([Vector2(x0 - 6, 5), Vector2(x0 + 6, 5), Vector2(x0, 13)]), Ui.LARANJA)
	# placar do treino
	var pr := roundi(100.0 * _ganho.pegou / maxi(1, _ganho.tiros))
	var L := [["Alvos", str(_ganho.alvos)], ["Precisão", "%d%%" % pr], ["Moedas", "+%d" % _ganho.moedas]]
	for i in 3:
		var o := Vector2(x0 + (i - 1) * 116, 54)
		Ui.chapa(c, Rect2(o.x - 55, o.y, 110, 27), 6, Color(0.035, 0.055, 0.075, 0.5))
		var f := Ui.letra("5").get_string_size(L[i][0], 0, -1, 15).x + 7 + Ui.letra("7").get_string_size(L[i][1], 0, -1, 18).x
		Ui.texto(c, L[i][0], Vector2(o.x - f / 2, o.y + 19), 15, Ui.FRACA)
		Ui.texto(c, L[i][1], Vector2(o.x + f / 2, o.y + 20), 18, Ui.LARANJA if i == 2 else Ui.TINTA, "7", 2)

func _desenha_vagas(c: Control) -> void:
	for i in 2:
		var a: Dictionary = _mun[0] if i == 0 else _mun[2]
		if a.is_empty():
			continue
		var r: Rect2 = _vaga[i]
		Ui.chapa(c, r, 11, Color(0.035, 0.055, 0.075, 0.6 if i == 0 else 0.42), Color(1, 1, 1, 0.24 if i == 0 else 0.14))
		var f := Ui.figura("arma-" + a.id)
		if f:
			var w := 142.0 if i == 0 else 100.0
			var s := f.get_size() * minf(w / f.get_width(), 42.0 / f.get_height())
			var o := Vector2(r.position.x + 78, r.position.y + 28) if i == 0 else Vector2(r.get_center().x, r.position.y + 27)
			c.draw_texture_rect(f, Rect2(o - s / 2, s), false, Color(1, 1, 1, 1 if i == 0 else 0.7))
		if i == 0:
			Ui.texto(c, a.nome, Vector2(r.position.x + 12, r.end.y - 11), 17, Ui.FRACA, "6")
			var n: int = _mun[1]
			var pouca := n <= ceili(a.tiros * 0.2)
			var x := Ui.texto(c, "/%d" % int(a.tiros), Vector2(r.end.x - 13, r.position.y + 48), 21, Ui.FRACA, "6", 2)
			Ui.texto(c, str(n), Vector2(r.end.x - 15 - x, r.position.y + 49), 44, Color("#ff6a4d") if pouca else Ui.TINTA, "t", 2)
			Ui.texto(c, a.get("tiro", "Tiro a tiro") if a.get("auto", false) else "Tiro a tiro", Vector2(r.end.x - 13, r.end.y - 11), 15, Ui.FRACA, "5", 2)
			c.draw_rect(Rect2(r.position.x, r.end.y - 3, (r.size.x - 11) * n / maxf(1, a.tiros), 3), Color("#ff6a4d") if pouca else Ui.LARANJA)
		else:
			Ui.texto(c, a.nome, Vector2(r.get_center().x, r.end.y - 11), 16, Ui.FRACA, "6", 1)

func _desenha_avisos(c: Control) -> void:
	var m := c.size / 2
	for q in _pontos:
		var k: float = 1 - q[1] / 0.9
		Ui.texto(c, q[0], m + Vector2(66 + q[2], -58 - 34 * k), 30, Color(1, 0.76, 0.2, minf(1, q[1] / 0.3)), "t", 0, 5)
	for i in _linhas.size():
		var q: Array = _linhas[i]
		var cor: Color = q[1]
		cor.a = minf(1, q[2] / 0.35)
		Ui.texto(c, q[0], Vector2(m.x, 112 + i * 27), 22, cor, "7", 1, 5)
	var t: float = _titulo[2]
	if t > 0:
		var a := minf(1, minf(t / 0.6, (3.6 - t) / 0.35))
		var y := c.size.y * 0.27
		Ui.degrade(c, Rect2(m.x - 380, y - 52, 380, 98), Color(0, 0, 0, 0), Color(0, 0, 0, 0.5 * a))
		Ui.degrade(c, Rect2(m.x, y - 52, 380, 98), Color(0, 0, 0, 0.5 * a), Color(0, 0, 0, 0))
		Ui.texto(c, _titulo[0], Vector2(m.x, y), 58, Color(1, 1, 1, a), "t", 1)
		Ui.texto(c, _titulo[1], Vector2(m.x, y + 31), 21, Color(1, 0.8, 0.4, a), "5", 1)
