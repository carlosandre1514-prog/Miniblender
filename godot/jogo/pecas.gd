class_name Pecas
# Tudo que a tela da partida desenha com formas (discos, anéis, placas, setas, figuras) vai numa imagem só, feita na abertura na nitidez do
# aparelho. Assim os botões, o minimapa e a bússola saem num desenho só, em vez de um para cada risco.
static var tex: ImageTexture
static var z := 0.0
static var _onde := {}

static func _placa(w: float, h: float, corte: float, extra: String) -> String:
	return '<path transform="translate(1 1)" d="M%s 0H%sV%sL%s %sH0V%sz" %s/>' % [corte, w, h - corte, w - corte, h, corte, extra]

static func _figura(n: String, lado: float) -> Array:
	var s: String = Icones.SVG[n]
	var vb := s.get_slice('viewBox="', 1).get_slice('"', 0).get_slice(" ", 2).to_float()
	return [lado, lado, '<g transform="scale(%s)">%s</g>' % [lado / vb, s.substr(s.find(">") + 1).trim_suffix("</svg>")]]

static func _anel(r: float, largo: float, resto := "") -> Array:
	var m := r + largo + 6.0
	return [2 * m, 2 * m, '<g transform="translate(%s %s)"><circle r="%s" fill="none" stroke="#fff" stroke-width="%s"/>%s</g>' % [m, m, r, largo, resto]]

## nome: [largura, altura, desenho], em pontos da tela de 1280
static func _lista() -> Dictionary:
	var arcos := ""
	for i in 4:
		var a := Vector2.from_angle(i * PI / 2 - 0.2) * 67
		var b := Vector2.from_angle(i * PI / 2 + 0.2) * 67
		arcos += '<path d="M%s %sA67 67 0 0 1 %s %s" fill="none" stroke="#ffb880" stroke-opacity=".7" stroke-width="2.4"/>' % [a.x, a.y, b.x, b.y]
	var pontas := ""
	for i in 4:
		pontas += '<path transform="rotate(%d)" d="M81 0L75 5V-5z" fill="#fff" fill-opacity=".4"/>' % (i * 90)
	return {
		branco = [8, 8, '<path d="M-2 -2H10V10H-2z" fill="#fff"/>'],
		disco = [178, 178, '<circle cx="89" cy="89" r="88" fill="#fff"/>'],
		bola = [20, 20, '<circle cx="10" cy="10" r="9" fill="#fff"/>'],
		ponto = [6, 6, '<circle cx="3" cy="3" r="2" fill="#fff"/>'],
		fogo_anel = [146, 146, '<g transform="translate(73 73)"><circle r="60.500" fill="none" stroke="#ff9e6b" stroke-opacity=".85" stroke-width="2.2"/><circle r="54" fill="none" stroke="#ffcca8" stroke-opacity=".22" stroke-width="1.4"/>%s</g>' % arcos],
		anel43 = _anel(41.5, 2.2),
		anel38 = _anel(36.5, 2.2),
		anel33 = _anel(31.5, 2.2),
		alav = [186, 186, '<g transform="translate(93 93)"><circle r="87" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="2"/>%s</g>' % pontas],
		no = [78, 78, '<circle cx="39" cy="39" r="36" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>'],
		topo = [56, 48, _placa(54, 46, 9, 'fill="#fff"')],
		topo_fio = [56, 48, _placa(54, 46, 9, 'fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"')],
		placar = [112, 29, _placa(110, 27, 6, 'fill="#fff"')],
		vaga0 = [278, 78, _placa(276, 76, 11, 'fill="#090e13" fill-opacity=".6" stroke="#fff" stroke-opacity=".24" stroke-width="1.5"')],
		vaga1 = [134, 78, _placa(132, 76, 11, 'fill="#090e13" fill-opacity=".42" stroke="#fff" stroke-opacity=".14" stroke-width="1.5"')],
		mini = [210, 166, _placa(208, 164, 14, 'fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6"')],
		alvo = [12, 12, '<circle cx="6" cy="6" r="4.6" fill-opacity=".6"/><circle cx="6" cy="6" r="3.6" fill="#ff7a2f"/>'],
		losango = [18, 18, '<path d="M9 1L17 9L9 17L1 9z" fill-opacity=".6"/><path d="M9 2.500L15.500 9L9 15.500L2.500 9z" fill="#ff7a2f"/>'],
		cone = [62, 36, '<path d="M31 35L61 1H1z" fill="#7fd4ff" fill-opacity=".1"/>'],
		seta = [20, 22, '<path d="M10 1L18 20L10 16L2 20z" fill-opacity=".6"/><path d="M10 3L16.400 18.400L10 15L3.600 18.400z" fill="#7fd4ff"/>'],
		rumo = [14, 10, '<path d="M1 1H13L7 9z" fill="#ffb41f"/>'],
		faixa = [64, 8, '<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-opacity="0"/><stop offset=".5" stop-opacity=".38"/><stop offset="1" stop-opacity="0"/></linearGradient></defs><path d="M0 -2H64V10H0z" fill="url(#g)"/>'],
		fogo = _figura("fogo", 61),
		mira = _figura("mira", 46),
		pula = _figura("pula", 40),
		agacha = _figura("agacha", 40),
		escorrega = _figura("escorrega", 40),
		recarrega = _figura("recarrega", 40),
		noite = _figura("noite", 35),
		zoom = _figura("zoom", 34),
		luz = _figura("luz", 34),
		granada = _figura("granada", 34),
		ajustes = _figura("ajustes", 28),
		sair = _figura("sair", 28),
	}

## z: quantos pontos de verdade há em cada ponto da tela de 1280
static func prepara(quanto: float) -> void:
	quanto = snappedf(clampf(quanto, 0.5, 4), 0.001)
	if quanto == z and tex:
		return
	z = quanto
	var L := _lista()
	var N := L.keys()
	N.sort_custom(func(a, b): return L[a][1] > L[b][1])
	var W := ceili(560 * z)
	var x := 2
	var y := 2
	var alto := 0
	var s := ""
	_onde.clear()
	for n in N:
		var w := ceili(L[n][0] * z)
		var h := ceili(L[n][1] * z)
		if x + w + 2 > W:
			x = 2
			y += alto + 4
			alto = 0
		alto = maxi(alto, h)
		_onde[n] = Rect2(x, y, w, h)
		s += '<g transform="translate(%d %d) scale(%s)">%s</g>' % [x, y, z, L[n][2]]
		x += w + 4
	var im := Image.new()
	im.load_svg_from_string('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>' % [W, y + alto + 2, W, y + alto + 2, s], 1)
	im.fix_alpha_edges()
	im.generate_mipmaps()
	tex = ImageTexture.create_from_image(im)

## a peça com o centro em p; sem escala, cai certinho nos pontos da tela
static func em(c: CanvasItem, nome: String, p: Vector2, cor := Color.WHITE, escala := 1.0) -> void:
	var o: Rect2 = _onde[nome]
	var t := o.size / z * escala
	var a := p - t / 2
	if escala == 1.0:
		a = (a * z).round() / z
	c.draw_texture_rect_region(tex, Rect2(a, t), o, cor)

## um retângulo cheio
static func cheio(c: CanvasItem, r: Rect2, cor: Color) -> void:
	c.draw_texture_rect_region(tex, r, (_onde.branco as Rect2).grow(-2), cor)

static func faixa(c: CanvasItem, r: Rect2) -> void:
	c.draw_texture_rect_region(tex, r, (_onde.faixa as Rect2).grow_individual(0, -2, 0, -2))
