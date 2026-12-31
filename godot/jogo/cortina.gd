class_name Cortina
extends CanvasLayer
# O que cobre a tela nas passagens: a abertura com a barra de carregar e o portão de aço entre a doca e a partida.
const RECADOS := ["Na cabeça vale o dobro: 50 moedas por alvo.", "Toque na sua arma, na partida, para trocar por outra das dez.", "O botão de fogo da esquerda atira enquanto a direita aponta.", "As ofertas do mercado trocam todo dia à meia-noite.", "Segure e arraste o botão de tiro para acertar a mira sem soltar o dedo.", "À noite, ligue a visão noturna antes de entrar nos galpões."]
var _raiz: Control
var _porta: ColorRect
var _mat: ShaderMaterial
var _capa: Control
var _p := 0.0 # quanto já abriu
var _ve := 0.0
var _o_que := ""
var _t := 0.0
var _fig: Texture2D
var _recado := randi() % RECADOS.size()

func _ready() -> void:
	layer = 10
	process_mode = Node.PROCESS_MODE_ALWAYS
	_raiz = Control.new()
	_raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	_raiz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_raiz)
	_porta = ColorRect.new()
	_porta.set_anchors_preset(Control.PRESET_FULL_RECT)
	_mat = ShaderMaterial.new()
	_mat.shader = load("res://luz/portao.gdshader")
	_mat.set_shader_parameter("marca", Icones.pega("marca", 256))
	_porta.material = _mat
	_porta.visible = false
	_raiz.add_child(_porta)
	_raiz.resized.connect(func(): _mat.set_shader_parameter("lado", _raiz.size))

## a primeira tela: cartaz, nome do jogo e a barra
func capa(hora: String) -> void:
	_fig = Ui.figura("cartaz-%s-deitado" % hora)
	_capa = Ui.Quadro.new(_desenha)
	_capa.set_anchors_preset(Control.PRESET_FULL_RECT)
	_capa.mouse_filter = Control.MOUSE_FILTER_STOP
	_raiz.add_child(_capa)

func passo(p: float, o_que := "") -> void:
	_p = maxf(_p, p)
	if o_que:
		_o_que = o_que

func some() -> void:
	if not _capa:
		return
	var c := _capa
	_capa = null
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var t := create_tween()
	t.tween_property(c, "modulate:a", 0.0, 0.45)
	t.tween_callback(c.queue_free)

## com o portão fechado: o que está abrindo e quanto já foi
func espera(t: String) -> void:
	_p = 0.0
	_ve = 0.0
	_o_que = t
	if not _barra:
		_barra = Ui.Quadro.new(func(c: Control):
			var m := c.size.x / 2
			Ui.texto(c, _o_que, Vector2(m, c.size.y - 96), 30, Ui.TINTA, "7", 1, 5)
			c.draw_rect(Rect2(m - 210, c.size.y - 74, 420, 8), Color(1, 1, 1, 0.2))
			c.draw_rect(Rect2(m - 210, c.size.y - 74, 420 * clampf(_ve, 0, 1), 8), Ui.LARANJA))
		_barra.set_anchors_preset(Control.PRESET_FULL_RECT)
		_barra.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_raiz.add_child(_barra)
	_barra.visible = true
var _barra: Control

func _process(dt: float) -> void:
	if _barra and _barra.visible:
		_ve += (_p - _ve) * minf(1, dt * 7)
		_barra.queue_redraw()
	if _capa:
		_t += dt
		_ve += (_p - _ve) * minf(1, dt * 7)
		if _t > 5:
			_t = 0
			_recado = (_recado + 1) % RECADOS.size()
		_capa.queue_redraw()

func _desenha(c: Control) -> void:
	var r := Rect2(Vector2.ZERO, c.size)
	c.draw_rect(r, Ui.FUNDO)
	if _fig:
		var s := _fig.get_size()
		var k := maxf(r.size.x / s.x, r.size.y / s.y) * (1.02 + 0.02 * _ve)
		c.draw_texture_rect(_fig, Rect2(r.get_center() - s * k / 2, s * k), false)
	var p := Color(0.02, 0.03, 0.045, 0)
	Ui.degrade(c, Rect2(0, r.size.y - 300, r.size.x, 300), p, Color(p, 0.94), false)
	Ui.degrade(c, Rect2(0, 0, 620, r.size.y), Color(p, 0.72), p)
	var x := 56.0
	Ui.figura_em(c, "marca", Vector2(x + 26, 62), 52, Ui.LARANJA)
	Ui.texto(c, "Ferrabrás", Vector2(x + 64, 74), 32, Ui.TINTA, "t", 0, 5)
	Ui.texto(c, "Doca 7", Vector2(x - 3, r.size.y - 118), 118, Color.WHITE, "t", 0, 8)
	Ui.texto(c, RECADOS[_recado], Vector2(x, r.size.y - 84), 20, Ui.FRACA, "5", 0, 4)
	var w := r.size.x - 2 * x
	c.draw_rect(Rect2(x, r.size.y - 52, w, 8), Color(1, 1, 1, 0.16))
	c.draw_rect(Rect2(x, r.size.y - 52, w * clampf(_ve, 0, 1), 8), Ui.LARANJA)
	Ui.texto(c, _o_que, Vector2(x, r.size.y - 22), 17, Ui.FRACA, "5", 0, 3)
	Ui.texto(c, "%d%%" % roundi(_ve * 100), Vector2(x + w, r.size.y - 22), 18, Ui.TINTA, "7", 2, 3)

func fecha() -> void:
	_porta.visible = true
	_porta.mouse_filter = Control.MOUSE_FILTER_STOP
	_mat.set_shader_parameter("lado", _raiz.size)
	var t := create_tween().set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
	t.tween_method(_poe, 0.0, 1.0, 0.36)
	await t.finished

func abre() -> void:
	if _barra:
		_barra.visible = false
	_porta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var t := create_tween().set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_CUBIC)
	t.tween_method(_poe, 1.0, 0.0, 0.55).set_delay(0.08)
	await t.finished
	_porta.visible = false

func _poe(k: float) -> void:
	_mat.set_shader_parameter("fecha", k)
