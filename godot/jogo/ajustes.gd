class_name Ajustes
extends VBoxContainer
# As réguas e escolhas dos ajustes; a tela inicial e a partida mostram a mesma lista.
signal mudou(k: String)
const LUGARES := [["NASCE_ATAQUE_3", "Base de ataque"], ["NASCE_DEFESA_3", "Base de defesa"], ["BOMBA_A", "Área A"], ["BOMBA_B", "Área B"], ["LUGAR_Meio", "Meio"], ["LUGAR_Escritorio", "Escritório"], ["LUGAR_Oficina", "Oficina"], ["LUGAR_Passarela", "Passarela"]]
signal vai_para(nome: String)
var perfil: Perfil

func _init(p: Perfil, na_partida: bool) -> void:
	perfil = p
	add_theme_constant_override("separation", 6)
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_titulo("Controles")
	_faixa("Sensibilidade do olhar", "sens", 0.3, 2.5, func(v): return "%.1f" % v)
	_escolha("Vibração", "vibra", [[true, "Ligada"], [false, "Desligada"]])
	_titulo("Som")
	_faixa("Volume", "som", 0, 1)
	_faixa("Música", "musica", 0, 1)
	_titulo("Imagem")
	_escolha("Qualidade", "nivel", [["", "Auto"], ["baixo", "Baixa"], ["medio", "Média"], ["alto", "Alta"]])
	var q := [[30, "30"], [60, "60"]]
	var tela := DisplayServer.screen_get_refresh_rate()
	if tela >= 89:
		q.append([90, "90"])
	if tela >= 119:
		q.append([120, "120"])
	_escolha("Quadros por segundo", "quadros", q)
	_faixa("Nitidez", "nitidez", 0.5, 1.3)
	_nota("A qualidade escolhida vale por inteiro na próxima vez que o jogo abrir. Se o aparelho não acompanhar, a nitidez baixa sozinha para não travar.")
	if na_partida:
		_titulo("Ir para")
		var g := GridContainer.new()
		g.columns = 4
		g.add_theme_constant_override("h_separation", 8)
		g.add_theme_constant_override("v_separation", 8)
		for l in LUGARES:
			var b := Ui.Botao.new(func(c: Ui.Botao, baixo: bool):
				Ui.chapa(c, Rect2(Vector2.ZERO, c.size), 7, Ui.LARANJA if baixo else Color(1, 1, 1, 0.09), Ui.FIO)
				Ui.texto(c, l[1], c.size / 2 + Vector2(0, 6), 17, Ui.ESCURO if baixo else Ui.TINTA, "6", 1))
			b.custom_minimum_size = Vector2(0, 44)
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b.apertou.connect(func(): vai_para.emit(l[0]))
			g.add_child(b)
		add_child(g)

func _rotulo(t: String, tam: int, cor: Color, q := "6") -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", Ui.letra(q))
	l.add_theme_font_size_override("font_size", tam)
	l.add_theme_color_override("font_color", cor)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _titulo(t: String) -> void:
	var m := MarginContainer.new()
	m.add_theme_constant_override("margin_top", 10 if get_child_count() else 0)
	m.mouse_filter = Control.MOUSE_FILTER_IGNORE
	m.add_child(_rotulo(t, 26, Ui.LARANJA, "t"))
	add_child(m)

func _nota(t: String) -> void:
	var l := _rotulo(t, 16, Ui.FRACA, "5")
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(l)

func _linha(t: String, c: Control) -> void:
	var h := HBoxContainer.new()
	h.mouse_filter = Control.MOUSE_FILTER_PASS
	var l := _rotulo(t, 19, Ui.TINTA)
	l.custom_minimum_size = Vector2(196, 0)
	h.add_child(l)
	c.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(c)
	add_child(h)

func _faixa(t: String, k: String, a: float, b: float, m := Callable()) -> void:
	var f := Ui.Faixa.new(a, b, perfil.aj[k], m)
	f.mudou.connect(func(v):
		perfil.ajuste(k, v)
		mudou.emit(k))
	_linha(t, f)

func _escolha(t: String, k: String, o: Array) -> void:
	var v: Variant = perfil.aj[k]
	if v is float:
		v = int(v)
	var e := Ui.Escolha.new(o, v)
	e.mudou.connect(func(x):
		perfil.ajuste(k, x)
		mudou.emit(k))
	_linha(t, e)
