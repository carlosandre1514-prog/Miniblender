class_name Folha
extends CanvasLayer
# A folha que abre por cima da partida: os ajustes ou as dez armas. Enquanto ela está aberta, a partida espera.
signal fechou
signal quer_arma(a: Dictionary)
signal mudou_ajuste(k: String)
signal vai_para(nome: String)
signal sair
var perfil: Perfil
var partida: Partida
var aberta := ""
var _raiz: Control

func _ready() -> void:
	layer = 4
	visible = false

func abre(qual: String) -> void:
	aberta = qual
	visible = true
	if _raiz:
		_raiz.queue_free()
	_raiz = Control.new()
	_raiz.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_raiz)
	var w := _raiz.get_viewport_rect().size
	var fundo := Ui.Botao.new(func(c, _b): c.draw_rect(Rect2(Vector2.ZERO, c.size), Color(0.01, 0.02, 0.03, 0.62)))
	fundo.set_anchors_preset(Control.PRESET_FULL_RECT)
	fundo.mouse_filter = Control.MOUSE_FILTER_STOP
	fundo.mudo = true
	fundo.apertou.connect(fecha)
	_raiz.add_child(fundo)
	var largo := 640.0 if qual == "ajustes" else 892.0
	var r := Rect2((w.x - largo) / 2, 16, largo, w.y - 32)
	var caixa := Ui.Quadro.new(func(c: Control):
		Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 20, Color(0.045, 0.063, 0.08, 0.97), Ui.FIO)
		Ui.texto(c, "Ajustes" if qual == "ajustes" else "Trocar de arma", Vector2(28, 50), 38, Ui.TINTA, "t"))
	caixa.position = r.position
	caixa.size = r.size
	caixa.mouse_filter = Control.MOUSE_FILTER_STOP
	_raiz.add_child(caixa)
	_bt(caixa, Rect2(largo - 72, 14, 56, 46), "Voltar", true, fecha)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	var s := Ui.rola(v)
	s.position = Vector2(28, 68)
	s.size = Vector2(largo - 56, r.size.y - 68 - (84 if qual == "ajustes" else 20))
	caixa.add_child(s)
	if qual == "ajustes":
		var a := Ajustes.new(perfil, true)
		a.mudou.connect(func(k): mudou_ajuste.emit(k))
		a.vai_para.connect(func(n):
			if not partida.combate.ativo: # ir direto a um lugar é só no treino
				vai_para.emit(n)
			fecha())
		v.add_child(a)
		_bt(caixa, Rect2(28, r.size.y - 70, 288, 52), "Continuar", false, fecha, true)
		_bt(caixa, Rect2(324, r.size.y - 70, 288, 52), "Sair da partida", false, func():
			fecha()
			sair.emit())
	else:
		var g := GridContainer.new()
		g.columns = 4
		g.add_theme_constant_override("h_separation", 10)
		g.add_theme_constant_override("v_separation", 10)
		v.add_child(g)
		for a in partida.lista:
			var b := Ui.Botao.new(func(c: Ui.Botao, baixo: bool):
				var q := Rect2(Vector2.ZERO, c.size)
				var meu: bool = partida.arma.id == a.id
				Lobby._chapa2(c, q, 11, Color(0.10, 0.135, 0.165) if baixo else Color(0.085, 0.112, 0.138), Color(0.36, 0.24, 0.05) if meu else Color(0.06, 0.08, 0.1), Ui.LARANJA if meu else Ui.FIO, 2.5 if meu else 1.5)
				Lobby._cabe(c, Ui.figura(Perfil.foto(a.id, perfil.pintura(a.id))), Rect2(14, 10, q.size.x - 28, 66))
				Ui.texto(c, a.nome, Vector2(12, 101), 19, Ui.TINTA, "7")
				Ui.texto(c, Lobby.CLASSES[a.id], Vector2(12, 121), 14, Ui.FRACA, "5"))
			b.custom_minimum_size = Vector2(201, 132)
			b.apertou.connect(func():
				fecha()
				quer_arma.emit(a))
			g.add_child(b)
	_raiz.modulate.a = 0
	create_tween().tween_property(_raiz, "modulate:a", 1.0, 0.14)

func _bt(pai: Control, r: Rect2, t: String, so_figura: bool, faz: Callable, forte := false) -> void:
	var b := Ui.Botao.new(func(c: Ui.Botao, baixo: bool):
		var q := Rect2(Vector2.ZERO, c.size)
		Ui.chapa(c, q, 10, Ui.LARANJA if baixo or forte else Color(1, 1, 1, 0.09), Ui.FIO)
		var k := Ui.ESCURO if baixo or forte else Ui.TINTA
		if so_figura:
			c.draw_line(q.get_center() - Vector2(9, 9), q.get_center() + Vector2(9, 9), k, 3, true)
			c.draw_line(q.get_center() - Vector2(9, -9), q.get_center() + Vector2(9, -9), k, 3, true)
		else:
			Ui.texto(c, t, q.get_center() + Vector2(0, 8), 22, k, "7", 1))
	b.position = r.position
	b.size = r.size
	b.apertou.connect(faz)
	pai.add_child(b)

func fecha() -> void:
	if not aberta:
		return
	aberta = ""
	visible = false
	fechou.emit()
