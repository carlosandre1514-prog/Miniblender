class_name Mundo
extends Node3D
# O mapa com a sua luz: hora do dia, lâmpadas, neblina, céu, reflexo de cada canto e a exposição do olho.
const HORAS := {
	dia = {sol = Vector3(3.3, 2.75, 2.05), amb = Vector3(1, 1, 1), nevoa = Color("#a9b6c2"), perto = 60.0, longe = 420.0, luzes = 0.0, abre = 1.0, ceu = Vector2(0, 0)},
	tarde = {sol = Vector3(5.2, 2.05, 0.62), amb = Vector3(0.6, 0.44, 0.5), nevoa = Color("#c98a6a"), perto = 25.0, longe = 260.0, luzes = 0.45, abre = 1.08, ceu = Vector2(1, 0)},
	noite = {sol = Vector3(0.2, 0.28, 0.5), amb = Vector3(0.11, 0.15, 0.26), nevoa = Color("#0e1522"), perto = 12.0, longe = 190.0, luzes = 1.0, abre = 1.5, ceu = Vector2(0, 1)},
}
const TIPOS := {arandela = {c = Vector3(15, 8.6, 3.6), a = 9.0}, pendente = {c = Vector3(22, 14, 7), a = 11.0}, fluorescente = {c = Vector3(9, 12, 12.5), a = 8.0}}
var id := "doca"
var nome := "Doca 7"
# o que a partida e a tela inicial precisam saber de cada mapa
var nasce := Vector3(-1, 0, 27.4) # onde a partida começa e para onde se olha
var nasce_olha := PI
var palco := Vector3(-1, 0, 22) # onde o operador fica na tela inicial
var palco_olha := 0.0
var fundura := -4.0 # mais baixo que isto é fora do mapa
var longe := 0.0 # até onde a câmera precisa enxergar, no mínimo
var planta := "res://efeitos/planta.png" # o desenho do minimapa e o pedaço do mapa que ele cobre
var planta_em := Rect2(-39, -32, 78, 64)
var postos: Array = [[4.4, -6.0], [-1.5, -12.5], [22.0, -20.0], [31.0, -11.0], [-22.0, -24.0], [-33.0, -13.0], [33.5, 9.0], [-16.5, 9.0], [19.5, 3.0], [1.5, -24.0], [-33.0, 14.0], [29.0, 24.0]] # alvos: x, z e a altura do piso, se não for zero
var lugares: Dictionary = {LUGAR_Meio = "Meio", LUGAR_Passarela = "Passarela", LUGAR_Cais = "Cais", LUGAR_Alfandega = "Alfândega", LUGAR_Escritorio = "Escritório", LUGAR_Oficina = "Oficina", LUGAR_Mezanino = "Mezanino", LUGAR_Vestiario = "Vestiário", LUGAR_Tunel = "Túnel", LUGAR_Jirau = "Jirau", BOMBA_A = "Área A", BOMBA_B = "Área B", NASCE_ATAQUE_3 = "Base de ataque", NASCE_DEFESA_3 = "Base de defesa"} # os nomes que aparecem embaixo do minimapa
var atalhos: Array = [["NASCE_ATAQUE_3", "Base de ataque"], ["NASCE_DEFESA_3", "Base de defesa"], ["BOMBA_A", "Área A"], ["BOMBA_B", "Área B"], ["LUGAR_Meio", "Meio"], ["LUGAR_Escritorio", "Escritório"], ["LUGAR_Oficina", "Oficina"], ["LUGAR_Passarela", "Passarela"]]
var TIPOS_L: Dictionary = TIPOS
var horas: Dictionary = HORAS
var cidade := 1.0 # o clarão da cidade no horizonte, de noite
var J: Dictionary
var sol := Vector3(-0.55986, 0.61985, 0.54986)
var hora := ""
var clima: Dictionary = HORAS.dia
var malhas: Node3D
var chao: StaticBody3D
var mats: Array[ShaderMaterial] = []
var expo := 0.7
var expo_quer := 0.7
var dentro := false
var _sondas: PackedByteArray
var _lamp: Array = []
var _halos: Array[MeshInstance3D] = []
var _domo: MeshInstance3D
var _ceu: SubViewport
var _cubos := {}
var _pontos: Array = []
var _onde: PackedByteArray
var _viva: SubViewport
var _cam_viva: Camera3D
var cubo_a := -1
var cubo_b := -1
var passagem := 1.0
var brancas: ImageTexture

func g(nome: StringName, v: Variant) -> void:
	RenderingServer.global_shader_parameter_set(nome, v)

func carrega(nv: Dictionary, avisa := Callable()) -> void:
	J = Dados.json("mapa.json")
	sol = Vector3(J.sol[0], J.sol[1], J.sol[2]).normalized()
	_sondas = FileAccess.get_file_as_bytes(Dados.D + "sondas.bin")
	malhas = Dados.cena("mapa")
	chao = (load(Dados.D + "chao.scn") as PackedScene).instantiate()
	chao.collision_layer = 1
	var vistos := {}
	for o: MeshInstance3D in malhas.get_children():
		var m: ShaderMaterial = o.mesh.surface_get_material(0)
		if not vistos.has(m):
			vistos[m] = true
			mats.append(m)
	var lista := []
	for m in mats:
		var i: int = m.get_meta("i")
		var tem: Vector3 = m.get_shader_parameter("tem")
		if tem.x > 0.5: lista.append(["mapa_%d_cor" % i, nv.corta])
		if tem.y > 0.5: lista.append(["mapa_%d_normal" % i, nv.corta + nv.relevo])
		if tem.z > 0.5: lista.append(["mapa_%d_orm" % i, nv.corta + nv.relevo])
	await Dados.texturas(lista, avisa)
	var luz := ImageTexture.create_from_image(_webp("luz/luz.fig"))
	var s := Image.new()
	s.load_png_from_buffer(FileAccess.get_file_as_bytes(Dados.D + "luz/sombra%d.fig" % nv.sombra))
	s.convert(Image.FORMAT_LA8)
	var sombra := _guarda_sombra(s)
	Dados.tex["luz_mapa"] = luz
	for m in mats:
		var i: int = m.get_meta("i")
		for k in ["cor", "normal", "orm"]:
			var n := "mapa_%d_%s" % [i, k]
			if Dados.tex.has(n):
				m.set_shader_parameter("t_" + k, Dados.tex[n])
		m.set_shader_parameter("t_luz", luz)
		m.set_shader_parameter("t_sombra", sombra)
	var q: Dictionary = Dados.json("luz/sombra.json")
	var e: Array = q.m
	_sol_m = Projection(Vector4(e[0], e[1], e[2], e[3]), Vector4(e[4], e[5], e[6], e[7]), Vector4(e[8], e[9], e[10], e[11]), Vector4(e[12], e[13], e[14], e[15]))
	g("g_sol_m", _sol_m)
	var r: Dictionary = Dados.json("luz/reflexos.json")
	_pontos = r.pontos
	_onde = FileAccess.get_file_as_bytes(Dados.D + "luz/reflexos_mapa.bin")
	add_child(malhas)
	add_child(chao)
	_abre_visao()
	_lampadas()
	_faz_ceu()
	_sombra_viva(nv)
	muda_nivel(nv)

var _sol_m := Projection.IDENTITY

## a sombra fica sempre na mesma textura: braços, armas e alvos, que já apontam para ela, enxergam a do mapa novo sem ninguém avisar
static func _guarda_sombra(i: Image) -> ImageTexture:
	var t: ImageTexture = Dados.tex.get("sombra")
	if t:
		t.set_image(i)
	else:
		t = ImageTexture.create_from_image(i)
		Dados.tex["sombra"] = t
	return t

## antes de fechar o mapa: solta as texturas dele e guarda a câmera da sombra viva para o próximo
func larga() -> void:
	if _viva:
		remove_child(_viva)
		_viva_pronta = _viva
	for k: String in Dados.tex.keys():
		if k == "luz_mapa" or k.begins_with(_minhas):
			Dados.tex.erase(k)
var _minhas := "mapa_" # como começam os nomes das texturas que só este mapa usa
static var _viva_pronta: SubViewport

func _webp(f: String) -> Image:
	var i := Image.new()
	i.load_webp_from_buffer(FileAccess.get_file_as_bytes(Dados.D + f))
	return i

func muda_nivel(nv: Dictionary) -> void:
	_longe = Vector4(clima.perto, clima.longe, nv.sombra, maxf(1.0, nv.viva))
	g("g_longe", _longe)
var _longe := Vector4(60, 420, 2048, 1)

# ---------- hora ----------
## a hora do dia; muda de uma vez, com a cortina fechada
func poe_hora(nome: String) -> void:
	if nome == hora:
		return
	hora = nome
	var h: Dictionary = horas[nome]
	clima = h
	g("g_sol", Vector4(h.sol.x * PI, h.sol.y * PI, h.sol.z * PI, _tem_viva))
	g("g_sol_d", Vector4(sol.x, sol.y, sol.z, h.luzes))
	g("g_nevoa", Vector4(h.nevoa.r, h.nevoa.g, h.nevoa.b, 0))
	_longe.x = h.perto
	_longe.y = h.longe
	g("g_longe", _longe)
	for o in _halos:
		o.visible = h.luzes > 0.004
	(_ceu.get_child(0).material as ShaderMaterial).set_shader_parameter("hora", h.ceu)
	_ceu.render_target_update_mode = SubViewport.UPDATE_ONCE
	_cubos.clear()
	var c := _cubo_do_meio()
	for m in mats:
		m.set_shader_parameter("t_reflexo", c)
	cubo_a = -1
	cubo_b = -1

func _cubo_do_meio() -> Cubemap:
	return Dados.cubo("reflexo_%s_meio" % hora)

# ---------- só o que dá para ver ----------
var _blocos: Array = [] # as malhas de cada bloco da lista
var _vis := PackedByteArray()
var _onde_ve := PackedInt32Array()
var _um := 0
var _celas := Vector3i.ZERO
var _cela := -2
var _ligados := PackedByteArray()
## para cada canto por onde a câmera passa, a lista (já pronta) dos blocos do mapa que aparecem dali
func _abre_visao() -> void:
	var f := FileAccess.open_compressed(Dados.D + "visao.bin", FileAccess.READ, FileAccess.COMPRESSION_ZSTD)
	if not f or f.get_32() != malhas.get_child_count():
		return
	_um = f.get_32()
	_celas = Vector3i(f.get_32(), f.get_32(), f.get_32())
	var n := f.get_32()
	_onde_ve = f.get_buffer(4 * _celas.x * _celas.y * _celas.z).to_int32_array()
	_vis = f.get_buffer(n * _um)
	for o: MeshInstance3D in malhas.get_children():
		_blocos.append([o.get_instance()])
	_ligados.resize(_um)
	_ligados.fill(255)

func ve(p: Vector3) -> void:
	if _blocos.is_empty() or not malhas.visible:
		return
	var k := _cela_de(p)
	if k == _cela:
		return
	_cela = k
	for j in _um:
		var b := _vis[k * _um + j] if k >= 0 else 255 # canto que ninguém calculou: mostra tudo
		var x := b ^ _ligados[j]
		if x:
			_ligados[j] = b
			for q in 8:
				if x & (1 << q) and 8 * j + q < _blocos.size():
					for o: RID in _blocos[8 * j + q]:
						RenderingServer.instance_set_visible(o, (b >> q) & 1 == 1)

func _cela_de(p: Vector3) -> int:
	var c := Vector3i(((p - Vector3(-39, 0, -32)) / Vector3(2, 1.5, 2)).floor()).clamp(Vector3i.ZERO, _celas - Vector3i.ONE)
	return _onde_ve[(c.y * _celas.z + c.z) * _celas.x + c.x]

## a vitrine das armas usa luz branca de estúdio, igual em qualquer hora, e esconde o mapa
func estudio(q: bool) -> void:
	if q:
		g("g_sol", Vector4(2.7 * PI, 2.5 * PI, 2.25 * PI, 0))
		g("g_sol_d", Vector4(sol.x, sol.y, sol.z, 0))
		g("g_amb", Vector4(1, 1, 1, 0.74))
	else:
		g("g_sol", Vector4(clima.sol.x * PI, clima.sol.y * PI, clima.sol.z * PI, _tem_viva))
		g("g_sol_d", Vector4(sol.x, sol.y, sol.z, clima.luzes))

func mostra(q: bool) -> void:
	if malhas.visible == q:
		return
	malhas.visible = q
	_cela = -2 # os blocos voltaram todos: a próxima olhada esconde de novo
	_ligados.fill(255)
	_domo.visible = q
	for o in _halos:
		o.visible = q and clima.luzes > 0.004

func _faz_ceu() -> void:
	_ceu = SubViewport.new()
	_ceu.size = Vector2i(2048, 1024)
	_ceu.disable_3d = true
	_ceu.render_target_clear_mode = SubViewport.CLEAR_MODE_ONCE
	_ceu.render_target_update_mode = SubViewport.UPDATE_ONCE
	var c := ColorRect.new()
	c.size = Vector2(2048, 1024)
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/ceu.gdshader")
	m.set_shader_parameter("sol", sol)
	m.set_shader_parameter("cidade", cidade)
	c.material = m
	_ceu.add_child(c)
	add_child(_ceu)
	_domo = MeshInstance3D.new()
	var e := SphereMesh.new()
	e.radius = 100
	e.height = 200
	e.radial_segments = 24
	e.rings = 16
	_domo.mesh = e
	_domo.custom_aabb = AABB(Vector3(-1e4, -1e4, -1e4), Vector3(2e4, 2e4, 2e4))
	var d := _domo_sombreador()
	d.set_shader_parameter("t_ceu", _ceu.get_texture())
	d.render_priority = 0
	_domo.material_override = d
	_domo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_domo)

func _domo_sombreador() -> ShaderMaterial:
	var d := ShaderMaterial.new()
	d.shader = load("res://luz/domo.gdshader")
	return d

# ---------- lâmpadas ----------
## [lugar, tipo] de cada lâmpada
func _lista_de_lampadas() -> Array:
	var L := []
	for k: String in J.nos:
		if k.begins_with("LUZ_"):
			L.append([J.nos[k].at, k.get_slice("_", 1)])
	return L

func _lampadas() -> void:
	var q := QuadMesh.new()
	q.size = Vector2(2.6, 2.6)
	for x: Array in _lista_de_lampadas():
		var t: Dictionary = TIPOS_L[x[1]]
		var at: Array = x[0]
		var p := Vector3(at[0], at[1], at[2])
		_lamp.append({p = p, c = t.c, a = t.a, d = 0.0})
		var o := MeshInstance3D.new()
		var am := ArrayMesh.new()
		var A := q.surface_get_arrays(0)
		var C := PackedColorArray()
		var c: Vector3 = t.c / float(t.get("halo", 24.0))
		for i in 4:
			C.append(Color(c.x, c.y, c.z))
		A[Mesh.ARRAY_COLOR] = C
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
		o.mesh = am
		if _halos.is_empty():
			var m := ShaderMaterial.new()
			m.shader = load("res://luz/halo.gdshader")
			m.render_priority = 5
			o.material_override = m
		else:
			o.material_override = _halos[0].material_override
		o.position = p
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(o)
		_halos.append(o)

## as quatro lâmpadas que mais iluminam em volta de um ponto
func acende(p: Vector3) -> void:
	var f: float = clima.luzes
	if f <= 0:
		return
	for l in _lamp:
		l.d = l.p.distance_to(p)
	_lamp.sort_custom(func(a, b): return a.d < b.d)
	var ult: float = _lamp[4].d
	for i in 4:
		var l: Dictionary = _lamp[i]
		var k := clampf((ult - l.d) / 1.5, 0, 1) * f * PI * 0.32
		g("g_lamp%d" % i, Vector4(l.p.x, l.p.y, l.p.z, 1.0 / (l.a * l.a)))
		g("g_lampc%d" % i, Vector4(l.c.x * k, l.c.y * k, l.c.z * k, 0))

# ---------- luz do lugar ----------
## luz ambiente num ponto, dos seis lados, misturando as sondas vizinhas que não estão dentro de parede
func sonda(p: Vector3) -> PackedVector3Array:
	var S: Dictionary = J.sondas
	var nx := int(S.nx)
	var nz := int(S.nz)
	var k := 0 if p.y < 2.35 else 1
	var fx: float = p.x - S.x0
	var fz: float = p.z - S.z0
	var x0 := floori(fx)
	var z0 := floori(fz)
	var w := 0.0
	var sai := PackedVector3Array()
	sai.resize(6)
	for d in 4:
		var x := x0 + (d & 1)
		var z := z0 + (d >> 1)
		if x < 0 or z < 0 or x >= nx or z >= nz:
			continue
		var o := 24 * ((k * nz + z) * nx + x)
		if not _sondas[o + 3] and not _sondas[o + 11]:
			continue
		var q := (fx - x0 if d & 1 else 1 - fx + x0) * (fz - z0 if d >> 1 else 1 - fz + z0) + 1e-3
		w += q
		for f in 6:
			var c := Vector3(_sondas[o + 4 * f], _sondas[o + 4 * f + 1], _sondas[o + 4 * f + 2]) / 255.0
			c *= c
			sai[f] += Vector3(c.x / (1.004 - c.x), c.y / (1.004 - c.y), c.z / (1.004 - c.z)) * q
	if w <= 0:
		return PackedVector3Array()
	for f in 6:
		sai[f] /= w
	return sai

static func claridade(S: PackedVector3Array) -> float:
	var l := 0.0
	for v in S:
		l += v.x * 0.3 + v.y * 0.55 + v.z * 0.15
	return l / 6.0

## o olho se acostuma com o claro e o escuro
func olho(c: Vector3, dt: float, ja := false) -> void:
	var S := sonda(c)
	if S.size():
		var l := claridade(S)
		dentro = l < 0.17
		expo_quer = 0.7 * pow(0.4 / (l + 0.04), 0.5)
	var q: float = clampf(expo_quer, 0.55, 2.1) * clima.abre
	expo = q if ja else expo + (q - expo) * minf(1, dt * 2.2)
	g("g_amb", Vector4(clima.amb.x, clima.amb.y, clima.amb.z, expo))

## o reflexo do canto em que se está; passa de um para o outro devagar. Devolve [de, para, quanto]
func reflexo(p: Vector3, dt: float) -> Array:
	var i := _qual_cubo(p)
	if cubo_a < 0:
		cubo_a = i
		cubo_b = i
		passagem = 0.0
	elif passagem <= 0 and i != cubo_a:
		cubo_b = i
		passagem = 0.001
	if passagem > 0:
		passagem += dt * 2.5
		if passagem >= 1:
			cubo_a = cubo_b
			passagem = 0.0
	return [_cubo(cubo_a), _cubo(cubo_b), passagem]

## o reflexo parado de um lugar
func cubo_de(p: Vector3) -> Cubemap:
	return _cubo(_qual_cubo(p))

func _qual_cubo(p: Vector3) -> int:
	var S: Dictionary = J.sondas
	var x := clampi(roundi(p.x - S.x0), 0, int(S.nx) - 1)
	var z := clampi(roundi(p.z - S.z0), 0, int(S.nz) - 1)
	return _onde[((0 if p.y < 2.35 else 1) * int(S.nz) + z) * int(S.nx) + x]

func _cubo(i: int) -> Cubemap:
	if not _cubos.has(i):
		_cubos[i] = Dados.cubo("reflexo_%s_%d" % [hora, i])
	return _cubos[i]

func nivel_do_reflexo() -> float:
	return 2.0 if hora == "dia" else 3.0

# ---------- sombra de quem se mexe ----------
var _tem_viva := 0.0
func _sombra_viva(nv: Dictionary) -> void:
	if nv.viva <= 0:
		return
	_tem_viva = 1.0
	if _viva_pronta:
		_viva = _viva_pronta
		_viva_pronta = null
		_cam_viva = _viva.get_child(0)
		add_child(_viva)
		for m in mats:
			m.set_shader_parameter("t_viva", _viva.get_texture())
		return
	_viva = SubViewport.new()
	_viva.size = Vector2i(nv.viva, nv.viva)
	_viva.own_world_3d = false
	_viva.transparent_bg = false
	_viva.msaa_3d = Viewport.MSAA_DISABLED
	_viva.positional_shadow_atlas_size = 0
	_viva.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	_cam_viva = Camera3D.new()
	_cam_viva.projection = Camera3D.PROJECTION_ORTHOGONAL
	_cam_viva.size = 3.4
	_cam_viva.near = 0.05
	_cam_viva.far = 12
	_cam_viva.cull_mask = 1 << 3
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color.WHITE
	_cam_viva.environment = e
	_viva.add_child(_cam_viva)
	add_child(_viva)
	Dados.tex["viva"] = _viva.get_texture()
	for m in mats:
		m.set_shader_parameter("t_viva", _viva.get_texture())

func segue_sombra(p: Vector3) -> void:
	if not _viva:
		return
	var a := p + Vector3(0, 0.95, 0)
	_cam_viva.look_at_from_position(a + sol * 3.0, a)
	# do mundo para a imagem: 0 a 1 nos três eixos, com a distância dividida por 6 como o desenho guarda
	var v := _cam_viva.global_transform.affine_inverse()
	var P := Projection(Vector4(1 / 3.4, 0, 0, 0), Vector4(0, -1 / 3.4, 0, 0), Vector4(0, 0, -1 / 6.0, 0), Vector4(0.5, 0.5, 0, 1))
	g("g_viva_m", P * Projection(v))
