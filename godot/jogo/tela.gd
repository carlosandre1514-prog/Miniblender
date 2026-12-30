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
const TOPO := ["ajustes", "sair"]
const AMIGO := Color("#5ec8ff")
const INIMIGO := Color("#ff5a45")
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
var _margem := Vector2.ZERO # recorte da câmera do aparelho, dos dois lados
var _tubo: ColorRect
# contra os bots
var _C: Combate
var _luta: Ui.Quadro # vida, dano e placar
var _nomes: Ui.Quadro # nomes por cima de cada um
var _mortes := [] # [quem, de que time, arma, quem caiu, time, cabeça, tempo]
var _golpes := [] # de onde vieram os tiros: [lugar, tempo, força]
var _alvo_nome := ""
var _caido := {} # { quem, t }
var _fim := {}
var _matou := 0.0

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
	for q in ["_nomes", "_radar", "_centro", "_vagas", "_alav", "_fixo", "_luta", "_avisos"]:
		var k := Ui.Quadro.new(Callable(self, "_desenha" + q))
		k.set_anchors_preset(Control.PRESET_FULL_RECT)
		k.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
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
	Pecas.prepara(raiz.get_viewport().get_screen_transform().get_scale().y)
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
			elif not partida.caido:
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
	corre = l > (0.95 if corre else 1.08) and -d.y / l > 0.55
	_no = d.limit_length(1)
	_alav.queue_redraw()

func solta_tudo() -> void:
	for i in _dedos.keys():
		_tira(i)
	eixo = Vector2.ZERO
	corre = false

func _age(n: String) -> void:
	if (partida.caido or partida.combate.fim) and not n in TOPO:
		return
	match n:
		"fogo", "fogo2": partida.gatilho(true)
		"mira": partida.quer_mira(not partida.mirando)
		"pula": partida.pula()
		"agacha": partida.agacha()
		"recarrega": partida.recarrega()
		"noite": partida.vira_noite()
		"ajustes": abre_ajustes.emit()
		"sair": partida.quer_sair.emit()

# ---------- o que a partida conta ----------
func marca(n: String, q: bool) -> void:
	if _bt[n].ligado != q:
		_bt[n].ligado = q
		_fixo.queue_redraw()
## correndo, o botão de agachar vira o do escorregão
func corrida(q: bool) -> void:
	var f := "escorrega" if q else "agacha"
	if _bt.agacha.figura != f:
		_bt.agacha.figura = f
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
func no_alvo(q: bool, nome := "") -> void:
	if q != _vermelho or nome != _alvo_nome:
		_vermelho = q
		_alvo_nome = nome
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
func pontua(g: int, cabeca: bool, seguidos: int, nome := "") -> void:
	_acerto = 0.3
	_cabeca = cabeca
	_pontos.append(["+%d" % g, 0.9, randf_range(-14, 14)])
	_linhas.append([(("Na cabeça: " + nome if cabeca else "Você abateu " + nome) if nome else "Na cabeça" if cabeca else "Alvo derrubado") + ("  x%d" % seguidos if seguidos > 1 else ""), Ui.LARANJA if cabeca else Ui.TINTA, 1.8])
	_corta()
func marca_acerto(cabeca: bool, matou: bool) -> void:
	_acerto = 0.3 if matou else 0.2
	_cabeca = cabeca
	_matou = 0.35 if matou else _matou
	_centro.queue_redraw()

# ---------- contra os bots ----------
func luta(C: Combate) -> void:
	_C = C
	_luta.queue_redraw()
func levou(de: Vector3, dano: float) -> void:
	_golpes.append([de, 1.1, clampf(dano / 34.0, 0.45, 1.0)])
	while _golpes.size() > 5:
		_golpes.pop_front()
	_luta.queue_redraw()
func ajudou(g: int, nome: String) -> void:
	_pontos.append(["+%d" % g, 0.9, randf_range(-14, 14)])
	_linhas.append(["Assistência: " + nome, Ui.TINTA, 1.8])
	_corta()
func abate(quem: Gente, g: Gente, cabeca: bool) -> void:
	_mortes.append([quem.nome, _cor(quem), quem.arma.modelo, g.nome, _cor(g), cabeca, 5.0, quem.eu or g.eu])
	while _mortes.size() > 5:
		_mortes.pop_front()
	_luta.queue_redraw()
func _cor(g: Gente) -> Color:
	return Ui.LARANJA if g.eu else AMIGO if partida.combate.modo == "equipe" and g.time == 0 else INIMIGO
func caiu(quem: Gente) -> void:
	_caido = {quem = quem}
	_golpes.clear()
	_so_o_que_vale(false)
func volta_ao_jogo() -> void:
	_caido = {}
	_so_o_que_vale(true)
func fim(r: int) -> void:
	_fim = {r = r}
	_caido = {}
	_so_o_que_vale(false)
	_luta.queue_redraw()
## caído ou no fim, os comandos saem da frente
func _so_o_que_vale(q: bool) -> void:
	for k in [_vagas, _alav, _fixo, _centro]:
		k.visible = q
func limpa_luta() -> void:
	_C = null
	_mortes.clear()
	_golpes.clear()
	_caido = {}
	_fim = {}
	_alvo_nome = ""
	_so_o_que_vale(true)
	_luta.queue_redraw()
	_nomes.queue_redraw()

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
	if _C and _C.ativo:
		for L in [[_mortes, 6], [_golpes, 1]]:
			for i in range(L[0].size() - 1, -1, -1):
				L[0][i][L[1]] -= dt
				if L[0][i][L[1]] <= 0:
					L[0].remove_at(i)
		_nomes.queue_redraw()
		if _golpes.size() or _caido:
			_luta.queue_redraw()
	if _acerto > 0:
		_acerto -= dt
		_matou = maxf(0, _matou - dt)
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
	Pecas.em(c, "mini", _mini.get_center())
	for b: Bt in _bt.values():
		if b.nome in TOPO:
			var cor := Ui.ESCURO if b.baixo else Ui.TINTA
			Pecas.em(c, "topo", b.c, Ui.LARANJA if b.baixo else Ui.VIDRO)
			Pecas.em(c, "topo_fio", b.c)
			Pecas.em(c, b.figura, b.c, cor)
			continue
		var forte := b.nome.begins_with("fogo")
		var aceso := b.baixo or b.ligado
		var a := 0.8 if b.nome == "fogo2" else 1.0
		var dentro := Color(1, 0.7, 0.12, 0.92 if b.baixo else 0.62) if aceso else Color(0.04, 0.06, 0.08, 0.5 * a)
		if forte and not b.baixo:
			dentro = Color(0.55, 0.16, 0.1, 0.5 * a)
		Pecas.em(c, "disco", b.c, dentro, b.r / 88)
		if b.nome == "fogo":
			Pecas.em(c, "fogo_anel", b.c)
		else:
			Pecas.em(c, "anel%d" % int(b.r), b.c, Color(1, 0.62, 0.42, 0.85 * a) if forte else Color(1, 1, 1, 0.55 if aceso else 0.34))
		Pecas.em(c, b.figura, b.c, Ui.ESCURO if aceso else Color(1, 1, 1, 0.94 * a), 0.61 if b.nome == "fogo2" else 1.0)

func _desenha_alav(c: Control) -> void:
	Pecas.em(c, "disco", _base, Color(0.04, 0.06, 0.08, 0.34))
	Pecas.em(c, "alav", _base)
	var n := _base + _no * RAIO_ALAVANCA * 0.72
	Pecas.em(c, "disco", n, Color(1, 0.7, 0.12, 0.85) if corre else Color(0.93, 0.95, 0.97, 0.5 if _no != Vector2.ZERO else 0.3), 37 / 88.0)
	Pecas.em(c, "no", n)
	if corre:
		Pecas.em(c, "pula", n, Ui.ESCURO)

func _desenha_centro(c: Control) -> void:
	var m := c.size / 2
	if _mostra_mira:
		var cor := Color("#ff4a3d") if _vermelho else Color(1, 1, 1, 0.92)
		var g := _abre * 1.42
		for q in 2: # primeiro a sombra, depois a cor
			var f := 1.0 if q == 0 else 0.0
			var h := 2.5 if q == 0 else 1.2
			var k := Color(0, 0, 0, 0.5) if q == 0 else cor
			Pecas.cheio(c, Rect2(m.x + g - f, m.y - h, 11 + 2 * f, 2 * h), k)
			Pecas.cheio(c, Rect2(m.x - g - 11 - f, m.y - h, 11 + 2 * f, 2 * h), k)
			Pecas.cheio(c, Rect2(m.x - h, m.y + g - f, 2 * h, 11 + 2 * f), k)
			Pecas.cheio(c, Rect2(m.x - h, m.y - g - 11 - f, 2 * h, 11 + 2 * f), k)
		Pecas.em(c, "ponto", m, cor)
	if _acerto > 0:
		var a := minf(1, _acerto / 0.18)
		var cor := Color(1, 0.3, 0.22, a) if _matou > 0 else Color(1, 0.72, 0.12, a) if _cabeca else Color(1, 1, 1, a)
		var g := 13 + (0.3 - _acerto) * 22
		for d in [Vector2(1, 1), Vector2(-1, 1), Vector2(1, -1), Vector2(-1, -1)]:
			var u: Vector2 = d.normalized()
			c.draw_line(m + u * g, m + u * (g + 13), Color(0, 0, 0, 0.5 * a), 6, true)
			c.draw_line(m + u * g, m + u * (g + 13), cor, 3.2, true)
	if _alvo_nome:
		Ui.texto(c, _alvo_nome, m + Vector2(0, 46), 18, INIMIGO, "7", 1, 5)
	if _anel >= 0:
		var p := m + Vector2(0, 72)
		Pecas.em(c, "disco", p, Color(0, 0, 0, 0.42), 25 / 88.0)
		c.draw_arc(p, 25, 0, TAU, 40, Color(1, 1, 1, 0.22), 4, true)
		c.draw_arc(p, 25, -PI / 2, -PI / 2 + TAU * clampf(_anel, 0, 1), 40, Ui.LARANJA, 4, true)
		Pecas.em(c, "recarrega", p, Color.WHITE, 0.625)
	elif _falta:
		Ui.texto(c, _falta, m + Vector2(0, 74), 22, Color("#ff7a5c") if _falta.begins_with("Sem") else Ui.LARANJA, "7", 1, 5)

func _desenha_radar(c: Control) -> void:
	var r := _mini
	var m := r.get_center()
	var k := r.size.y / 34.0
	var g := _yaw - PI
	var F := Ui.Fila.new()
	var limite := r.size / 2 - Vector2(12, 12)
	# bússola
	var w := 420.0
	var x0 := c.size.x / 2
	var rumo := 180 - rad_to_deg(_yaw)
	var px := w / 116
	Pecas.faixa(c, Rect2(x0 - w / 2, 8, w, 40))
	Pecas.em(c, "cone", m + Vector2(0, -45))
	for a: Alvos.Alvo in _alvos:
		if a.caido > 0:
			continue
		var p := Vector2(a.o.position.x - _p.x, a.o.position.z - _p.z)
		var d := p.rotated(g) * k
		var fora := absf(d.x) > limite.x or absf(d.y) > limite.y
		if fora:
			d *= minf(limite.x / maxf(1e-3, absf(d.x)), limite.y / maxf(1e-3, absf(d.y)))
		Pecas.em(c, "alvo", m + d, Color.WHITE, 0.63 if fora else 1.0)
		var e := rad_to_deg(angle_difference(atan2(p.x, p.y), _yaw))
		if absf(e) < 55:
			Pecas.em(c, "losango", Vector2(x0 + e * px, 40), Color.WHITE, 1 - minf(3, p.length() / 14) / 6.5)
	if _C and _C.ativo: # parceiros sempre; inimigo só enquanto atira
		for o in _C.gente:
			if o.eu or not o.vivo:
				continue
			var amigo := not _C.contra(_C.eu, o)
			if not amigo and (_C.agora - o.atirou > 1.4 or o.p.distance_to(_p) > 45):
				continue
			var d := Vector2(o.p.x - _p.x, o.p.z - _p.z).rotated(g) * k
			var fora := absf(d.x) > limite.x or absf(d.y) > limite.y
			if fora:
				d *= minf(limite.x / maxf(1e-3, absf(d.x)), limite.y / maxf(1e-3, absf(d.y)))
			var cor := AMIGO if amigo else INIMIGO
			c.draw_circle(m + d, 6.5 if not fora else 4.5, Color(0, 0, 0, 0.6), true, -1, true)
			c.draw_circle(m + d, 5.0 if not fora else 3.2, cor, true, -1, true)
			if amigo and not fora:
				var f := Vector2(sin(o.yaw), cos(o.yaw)).rotated(g)
				c.draw_line(m + d + f * 5, m + d + f * 11, cor, 2.5, true)
	for q in [["BOMBA_A", "A"], ["BOMBA_B", "B"]]:
		var at: Array = _nos.get(q[0], {}).get("at", [])
		if at:
			var p := Vector2(at[0] - _p.x, at[2] - _p.z)
			var d := (p.rotated(g) * k).clamp(-limite, limite)
			Pecas.em(c, "bola", m + d, Ui.LARANJA)
			F.poe(q[1], m + d + Vector2(0, 6), 17, Ui.ESCURO, "t", 1)
			var e := rad_to_deg(angle_difference(atan2(p.x, p.y), _yaw))
			if absf(e) < 54:
				var o := Vector2(x0 + e * px, 41)
				Pecas.cheio(c, Rect2(o - Vector2(9, 9), Vector2(18, 18)), Ui.LARANJA)
				F.poe(q[1], o + Vector2(0, 6), 17, Ui.ESCURO, "t", 1)
	Pecas.em(c, "seta", m + Vector2(0, -1))
	F.poe(_lugar, Vector2(r.position.x + 4, r.end.y + 23), 19, Ui.TINTA, "6", 0, 5)
	var a := ceili((rumo - 58) / 5) * 5
	while a <= rumo + 58:
		var x := x0 + (a - rumo) * px
		var some := 1 - pow(absf(a - rumo) / 58.0, 3)
		var q := posmod(a, 360)
		if RUMOS.has(q):
			F.poe(RUMOS[q], Vector2(x, 31), 24, Color(1, 1, 1, some), "t", 1, 4)
		elif q % 15 == 0:
			F.poe(str(q), Vector2(x, 29), 14, Color(1, 1, 1, 0.7 * some), "6", 1, 3)
		Pecas.cheio(c, Rect2(x - 1, 36, 2, 9 if q % 15 == 0 else 5), Color(1, 1, 1, (0.9 if RUMOS.has(q) else 0.5) * some))
		a += 5
	Pecas.em(c, "rumo", Vector2(x0, 9))
	if _C and _C.ativo:
		F.solta(c)
		return
	# placar do treino
	var pr := roundi(100.0 * _ganho.pegou / maxi(1, _ganho.tiros))
	var L := [["Alvos", str(_ganho.alvos)], ["Precisão", "%d%%" % pr], ["Moedas", "+%d" % _ganho.moedas]]
	for i in 3:
		var o := Vector2(x0 + (i - 1) * 116, 54)
		Pecas.em(c, "placar", o + Vector2(0, 13.5), Color(0.035, 0.055, 0.075, 0.5))
		var f := Ui.letra("5").get_string_size(L[i][0], 0, -1, 15).x + 7 + Ui.letra("7").get_string_size(L[i][1], 0, -1, 18).x
		F.poe(L[i][0], Vector2(o.x - f / 2, o.y + 19), 15, Ui.FRACA)
		F.poe(L[i][1], Vector2(o.x + f / 2, o.y + 20), 18, Ui.LARANJA if i == 2 else Ui.TINTA, "7", 2)
	F.solta(c)

func _desenha_nomes(c: Control) -> void:
	if not _C or not _C.ativo or _fim:
		return
	var cam := partida.cam
	var de := cam.global_position
	var k := c.size / Vector2(cam.get_viewport().get_visible_rect().size)
	for b in _C.bots:
		if not b.vivo or _C.contra(_C.eu, b):
			continue
		var q := b.p + Vector3(0, b.alto + 0.28, 0)
		if cam.is_position_behind(q):
			continue
		var o := cam.unproject_position(q) * k
		var l := de.distance_to(q)
		var a := 0.95 if l < 30 else 0.6
		c.draw_colored_polygon(PackedVector2Array([o + Vector2(-6, -8), o + Vector2(6, -8), o]), Color(AMIGO, a))
		if l < 26:
			Ui.texto(c, b.nome, o + Vector2(0, -13), 16, Color(AMIGO, a), "7", 1, 4)

func _desenha_luta(c: Control) -> void:
	if not _C or not _C.ativo:
		return
	var w := c.size.x
	var h := c.size.y
	var m := c.size / 2
	var eu := _C.eu
	# a beirada da tela fica vermelha conforme a vida cai
	var f := pow(clampf(1 - eu.vida / 100.0, 0, 1), 1.6) * 0.5 # ferido de leve quase não aparece: a tela é para ver o adversário
	for q in _golpes:
		f = maxf(f, (0.12 + 0.2 * q[2]) * minf(1, q[1]))
	if f > 0.02 and not _fim:
		var s := Color(0.62, 0.02, 0.0, f)
		var z := Color(0.62, 0.02, 0.0, 0)
		Ui.degrade(c, Rect2(0, 0, w * 0.14, h), s, z)
		Ui.degrade(c, Rect2(w * 0.86, 0, w * 0.14, h), z, s)
		Ui.degrade(c, Rect2(0, 0, w, h * 0.15), s, z, false)
		Ui.degrade(c, Rect2(0, h * 0.85, w, h * 0.15), z, s, false)
	for q in _golpes: # de que lado veio
		var d: Vector3 = q[0] - _p
		var a := angle_difference(atan2(d.x, d.z), partida.yaw) - PI / 2
		var t: float = minf(1, q[1] / 0.4)
		c.draw_arc(m, 118, a - 0.3, a + 0.3, 14, Color(0, 0, 0, 0.35 * t), 13, true)
		c.draw_arc(m, 118, a - 0.28, a + 0.28, 14, Color(1, 0.2, 0.12, 0.95 * t), 8, true)
	# placar
	var F := Ui.Fila.new()
	var y := 54.0
	var r := ceili(_C.resta)
	var hora := "%d:%02d" % [r / 60, r % 60]
	if _C.modo == "equipe":
		for i in 2:
			var x := m.x + (-172.0 if i == 0 else 52.0)
			var cor := AMIGO if i == 0 else INIMIGO
			Pecas.cheio(c, Rect2(x, y, 120, 34), Color(0.035, 0.055, 0.075, 0.6))
			var q: float = 120.0 * _C.placar[i] / Combate.MODOS.equipe.meta
			Pecas.cheio(c, Rect2(x + (120 - q if i == 0 else 0.0), y + 31, q, 3), cor)
			F.poe("Seu time" if i == 0 else "Inimigo", Vector2(x + (10 if i == 0 else 110), y + 23), 15, Ui.FRACA, "6", 0 if i == 0 else 2)
			F.poe(str(_C.placar[i]), Vector2(x + (110 if i == 0 else 10), y + 27), 27, cor, "t", 2 if i == 0 else 0)
	else:
		var L := _C.tabela()
		var i := L.find(eu)
		var o: Gente = L[1] if i == 0 else L[0]
		for k in 2:
			var x := m.x + (-172.0 if k == 0 else 52.0)
			var g: Gente = eu if k == 0 else o
			var cor := Ui.LARANJA if k == 0 else INIMIGO
			Pecas.cheio(c, Rect2(x, y, 120, 34), Color(0.035, 0.055, 0.075, 0.6))
			F.poe("%dº %s" % [L.find(g) + 1, "Você" if k == 0 else g.nome.left(8)], Vector2(x + (10 if k == 0 else 110), y + 23), 15, Ui.FRACA, "6", 0 if k == 0 else 2)
			F.poe(str(g.mata), Vector2(x + (110 if k == 0 else 10), y + 27), 27, cor, "t", 2 if k == 0 else 0)
	Pecas.cheio(c, Rect2(m.x - 48, y, 96, 34), Color(0.035, 0.055, 0.075, 0.75))
	F.poe(hora, Vector2(m.x, y + 25), 24, Color("#ff7a5c") if r <= 30 else Ui.TINTA, "7", 1)
	# quem abateu quem
	var fx := w - _margem.y - 20
	for i in _mortes.size():
		var q: Array = _mortes[i]
		var a := minf(1, q[6] / 0.5)
		var yy := 84.0 + i * 31
		var la := Ui.letra("7").get_string_size(q[3], 0, -1, 17).x
		var lb := Ui.letra("7").get_string_size(q[0], 0, -1, 17).x
		var larg := la + lb + 92 + (22 if q[5] else 0)
		Pecas.cheio(c, Rect2(fx - larg, yy, larg, 27), Color(0.25, 0.12, 0.02, 0.75 * a) if q[7] else Color(0.035, 0.055, 0.075, 0.6 * a))
		F.poe(q[3], Vector2(fx - 10, yy + 20), 17, Color(q[4], a), "7", 2)
		F.poe(q[0], Vector2(fx - larg + 10 + lb, yy + 20), 17, Color(q[1], a), "7", 2)
		if q[5]:
			F.poe("×", Vector2(fx - 20 - la, yy + 21), 22, Color(1, 0.8, 0.3, a), "7", 2)
		var fig := Ui.figura("arma-" + q[2])
		if fig:
			var s := fig.get_size() * minf(54.0 / fig.get_width(), 19.0 / fig.get_height())
			c.draw_texture_rect(fig, Rect2(Vector2(fx - larg + lb + 46, yy + 13.5) - s / 2, s), false, Color(1, 1, 1, a))
	# vida
	if not _caido and not _fim:
		var b := Rect2(w / 2 - 208, h - 106, 276, 11)
		var v := clampf(eu.vida / 100.0, 0, 1)
		Pecas.cheio(c, b.grow(1.5), Color(0, 0, 0, 0.55))
		Pecas.cheio(c, Rect2(b.position, Vector2(b.size.x * v, b.size.y)), Color("#ff5a45") if v < 0.35 else Color("#ffc13d") if v < 0.65 else Color("#7ee08a"))
		F.poe(str(ceili(eu.vida)), Vector2(b.end.x + 10, b.end.y + 2), 20, Ui.TINTA, "7", 0, 4)
	if _caido:
		var q: Gente = _caido.quem
		var t := maxf(0, eu.volta - _C.agora)
		Ui.degrade(c, Rect2(m.x - 380, h * 0.64, 380, 112), Color(0, 0, 0, 0), Color(0, 0, 0, 0.6))
		Ui.degrade(c, Rect2(m.x, h * 0.64, 380, 112), Color(0, 0, 0, 0.6), Color(0, 0, 0, 0))
		F.poe("Abatido por", Vector2(m.x, h * 0.64 + 28), 19, Ui.FRACA, "6", 1)
		F.poe("%s, com a %s" % [q.nome, q.arma.nome], Vector2(m.x, h * 0.64 + 62), 32, INIMIGO, "7", 1)
		F.poe("Você volta em %d" % ceili(t) if t > 0 else "Voltando", Vector2(m.x, h * 0.64 + 95), 20, Ui.TINTA, "6", 1)
	if _fim:
		var t: String = ["Derrota", "Empate", "Vitória"][int(_fim.r) + 1]
		var cor: Color = [INIMIGO, Ui.TINTA, Ui.LARANJA][int(_fim.r) + 1]
		c.draw_rect(Rect2(0, 0, w, h), Color(0, 0, 0, 0.35))
		F.poe(t, Vector2(m.x, h * 0.46), 104, cor, "t", 1, 6)
		var L := _C.tabela()
		F.poe("%d a %d" % [_C.placar[0], _C.placar[1]] if _C.modo == "equipe" else "Você ficou em %dº, com %d abates" % [L.find(eu) + 1, eu.mata], Vector2(m.x, h * 0.46 + 48), 30, Ui.TINTA, "7", 1, 5)
	F.solta(c)

func _desenha_vagas(c: Control) -> void:
	var F := Ui.Fila.new()
	for i in 2:
		var a: Dictionary = _mun[0] if i == 0 else _mun[2]
		if a.is_empty():
			continue
		var r: Rect2 = _vaga[i]
		Pecas.em(c, "vaga%d" % i, r.get_center())
		if i == 0:
			var n: int = _mun[1]
			var pouca := n <= ceili(a.tiros * 0.2)
			Pecas.cheio(c, Rect2(r.position.x, r.end.y - 3, (r.size.x - 11) * n / maxf(1, a.tiros), 3), Color("#ff6a4d") if pouca else Ui.LARANJA)
			F.poe(a.nome, Vector2(r.position.x + 12, r.end.y - 11), 17, Ui.FRACA, "6")
			var x := F.poe("/%d" % int(a.tiros), Vector2(r.end.x - 13, r.position.y + 48), 21, Ui.FRACA, "6", 2)
			F.poe(str(n), Vector2(r.end.x - 15 - x, r.position.y + 49), 44, Color("#ff6a4d") if pouca else Ui.TINTA, "t", 2)
			F.poe(a.get("tiro", "Tiro a tiro") if a.get("auto", false) else "Tiro a tiro", Vector2(r.end.x - 13, r.end.y - 11), 15, Ui.FRACA, "5", 2)
		else:
			F.poe(a.nome, Vector2(r.get_center().x, r.end.y - 11), 17, Ui.FRACA, "6", 1)
	for i in 2:
		var a: Dictionary = _mun[0] if i == 0 else _mun[2]
		var f := Ui.figura("arma-" + a.modelo) if a else null
		if f:
			var r: Rect2 = _vaga[i]
			var w := 142.0 if i == 0 else 100.0
			var s := f.get_size() * minf(w / f.get_width(), 42.0 / f.get_height())
			var o := Vector2(r.position.x + 78, r.position.y + 28) if i == 0 else Vector2(r.get_center().x, r.position.y + 27)
			c.draw_texture_rect(f, Rect2(o - s / 2, s), false, Color(1, 1, 1, 1 if i == 0 else 0.7))
	F.solta(c)

func _desenha_avisos(c: Control) -> void:
	var m := c.size / 2
	for q in _pontos:
		var k: float = 1 - q[1] / 0.9
		Ui.texto(c, q[0], m + Vector2(66 + q[2], -58 - 34 * k), 30, Color(1, 0.76, 0.2, minf(1, q[1] / 0.3)), "t", 0, 5)
	for i in _linhas.size():
		var q: Array = _linhas[i]
		var cor: Color = q[1]
		cor.a = minf(1, q[2] / 0.35)
		Ui.texto(c, q[0], Vector2(m.x, 112 + i * 27 + 104 * clampf(_titulo[2] / 0.4, 0, 1)), 22, cor, "7", 1, 5)
	var t: float = _titulo[2]
	if t > 0:
		var a := minf(1, minf(t / 0.6, (3.6 - t) / 0.35))
		var y := c.size.y * 0.27
		Ui.degrade(c, Rect2(m.x - 380, y - 52, 380, 98), Color(0, 0, 0, 0), Color(0, 0, 0, 0.5 * a))
		Ui.degrade(c, Rect2(m.x, y - 52, 380, 98), Color(0, 0, 0, 0.5 * a), Color(0, 0, 0, 0))
		Ui.texto(c, _titulo[0], Vector2(m.x, y), 58, Color(1, 1, 1, a), "t", 1)
		Ui.texto(c, _titulo[1], Vector2(m.x, y + 31), 21, Color(1, 0.8, 0.4, a), "5", 1)
