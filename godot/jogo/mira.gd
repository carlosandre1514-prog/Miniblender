class_name Mira
extends Node
# A mira viva das armas sem luneta (a luneta tem arquivo próprio). Holográfica e ponto vermelho: dois vidros com película, desenho de luz que fica no
# alvo, reflexo que corre e a onda do tiro. Mira de ferro: pontos de luz na massa e na alça. Nas duas, o que está perto do rosto sai de foco ao mirar.
const VERDE := "#5dff6a"
const LARANJA := "#ff7a2a"
## olho atrás da alça e acima da linha dela, e onde a massa fica à frente da alça, em metros; pontos: [x, y, z, raio, cor], no espaço da arma
const FERRO := {
	akm = [0.15, 0.0, 0.37, [[0.3425, 0.0482, 0.0, 0.0013, VERDE], [-0.0295, 0.0432, -0.0068, 0.0009, VERDE], [-0.0295, 0.0432, 0.0068, 0.0009, VERDE]]],
	ak47dragao = [0.15, 0.0, 0.37, [[0.3425, 0.0482, 0.0, 0.0013, "#ffc23d"], [-0.0295, 0.0432, -0.0068, 0.0009, "#ffc23d"], [-0.0295, 0.0432, 0.0068, 0.0009, "#ffc23d"]]],
	akcristal = [0.15, 0.0, 0.37, [[0.3425, 0.0482, 0.0, 0.0013, "#c58bff"], [-0.0295, 0.0432, -0.0068, 0.0009, "#c58bff"], [-0.0295, 0.0432, 0.0068, 0.0009, "#c58bff"]]],
	parafal = [0.062, 0.0, 0.54, [[0.277, 0.0518, 0.0, 0.0015, VERDE]]],
	mp5a3 = [0.062, 0.0, 0.37, [[-0.060, 0.0508, 0.0, 0.0012, VERDE]]],
	scarl = [0.2, 0.0, 0.27, [[0.207, 0.0653, 0.0, 0.0011, VERDE]]],
	ump45 = [0.13, 0.0, 0.19, [[-0.063, 0.0550, 0.0, 0.0010, VERDE]]],
	glock17 = [0.34, 0.0, 0.155, [[-0.0215, 0.0136, 0.0, 0.0012, VERDE], [-0.1752, 0.0136, -0.0056, 0.0011, VERDE], [-0.1752, 0.0136, 0.0056, 0.0011, VERDE]]],
	rem870 = [0.07, -0.012, 0.58, [[0.434, 0.0150, 0.0, 0.0022, LARANJA]]],
	puma = [0.13, 0.0, 0.43, [[0.4435, 0.0228, 0.0, 0.0016, "#ffd34d"]]],
}
var _vidros := {} # arma -> [ { m, x, tras, malha } ]
var _pontos := {} # arma -> [malha, material]
var _t := 0.0
var _liga := 0.0
var _desde := 99.0
var _golpe := 0.0
var _corrida := 9.0
var _antes := 0.0
var _vp: SubViewport
var _cam: Camera3D
var _borra: ColorRect
const LADO := 112 # altura da imagem que diz o que está fora de foco; o desenho das armas reconhece por ela que é a vez da máscara (luz/vivo.gdshaderinc)

func prepara(nv: Dictionary, camada: CanvasLayer) -> void:
	if nv.id == "baixo":
		return
	_vp = SubViewport.new()
	_vp.size = Vector2i(LADO * 2, LADO)
	_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	_vp.msaa_3d = Viewport.MSAA_DISABLED
	_vp.positional_shadow_atlas_size = 0
	_vp.handle_input_locally = false
	_vp.gui_disable_input = true
	add_child(_vp)
	_cam = Camera3D.new()
	_cam.near = 0.045
	_cam.far = 4.0
	_cam.cull_mask = 2
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color.BLACK
	_cam.environment = e
	_vp.add_child(_cam)
	_borra = ColorRect.new()
	_borra.set_anchors_preset(Control.PRESET_FULL_RECT)
	_borra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/desfoca.gdshader")
	m.set_shader_parameter("t_perto", _vp.get_texture())
	_borra.material = m
	_borra.visible = false
	camada.add_child(_borra)

## onde o olho fica ao mirar: quanto atrás do cabo e quanto acima dele
static func olho(a: Operador.Arma) -> Vector2:
	var o: Array = a.J.olho
	if a.J.has("optica"):
		return Vector2(a.J.optica.vidro.x - a.J.optica.olho - a.cabo.x, o[1])
	var f: Array = FERRO.get(a.id, [0.15, 0.0])
	return Vector2(o[0] - f[0], o[1] + f[1])

## os vidros e os pontos de luz entram na arma na primeira vez que ela vai para a mão
func poe(a: Operador.Arma) -> void:
	if a.J.has("optica") and not _vidros.has(a.id):
		var s: Dictionary = a.J.optica
		_vidros[a.id] = []
		if s.has("frente"):
			_lamina(a, s, s.frente, false)
		_lamina(a, s, s.vidro, true)
	if FERRO.has(a.id) and not _pontos.has(a.id):
		_poe_pontos(a, FERRO[a.id][3])

func _malha(a: Operador.Arma, A: Array, m: ShaderMaterial, ordem: int) -> MeshInstance3D:
	var g := ArrayMesh.new()
	g.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
	m.render_priority = ordem
	var o := MeshInstance3D.new()
	o.mesh = g
	o.material_override = m
	o.layers = 16
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.custom_aabb = AABB(Vector3(-3, -3, -3), Vector3(6, 6, 6))
	a.no.add_child(o)
	return o

func _lamina(a: Operador.Arma, s: Dictionary, p: Dictionary, tras: bool) -> void:
	var B: Array = p.borda
	var n := B.size()
	var P := PackedVector3Array()
	var ix := PackedInt32Array()
	var area := 0.0
	for i in n:
		P.append(Vector3(p.x, s.y + B[i][1], s.z + B[i][0]))
		area += B[i][0] * B[(i + 1) % n][1] - B[(i + 1) % n][0] * B[i][1]
		if i > 1:
			ix.append_array([0, i - 1, i])
	var L := PackedVector3Array()
	for i in 8: # com menos de oito lados, os que sobram ficam longe
		var u: Array = B[i % n]
		var w: Array = B[(i + 1) % n]
		var l := Vector2(w[0] - u[0], w[1] - u[1]).length() * signf(area)
		var N := Vector2((w[1] - u[1]) / l, -(w[0] - u[0]) / l)
		L.append(Vector3(N.x, N.y, (N.x * u[0] + N.y * u[1]) * 1000))
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	A[Mesh.ARRAY_VERTEX] = P
	A[Mesh.ARRAY_INDEX] = ix
	var R: Dictionary = s.reticulo
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/mira.gdshader")
	m.set_shader_parameter("eixo", Vector3(p.x, s.y, s.z))
	m.set_shader_parameter("arestas", L)
	m.set_shader_parameter("cor", Operador.cor(R.cor))
	m.set_shader_parameter("borda", Operador.cor(R.beira))
	m.set_shader_parameter("pa", Operador.cor(s.pelicula[0]))
	m.set_shader_parameter("pb", Operador.cor(s.pelicula[1]))
	m.set_shader_parameter("figura", {ponto = 0, anel = 1, garras = 2}.get(R.desenho, 0))
	m.set_shader_parameter("pele", {escamas = 1, facetas = 2}.get(s.get("pele", ""), 0))
	m.set_shader_parameter("tem_desenho", tras)
	_vidros[a.id].append({m = m, x = p.x, tras = tras, o = _malha(a, A, m, 3 if tras else 2)})

func _poe_pontos(a: Operador.Arma, L: Array) -> void:
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	var P := PackedVector3Array()
	var U := PackedVector2Array()
	var V := PackedVector2Array()
	var C := PackedColorArray()
	var ix := PackedInt32Array()
	for q in L:
		var n := P.size()
		for u in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]:
			P.append(Vector3(q[0], q[1], q[2]))
			U.append(u)
			V.append(Vector2(q[3], 0))
			C.append(Color(q[4]))
		ix.append_array([n, n + 1, n + 2, n, n + 2, n + 3])
	A[Mesh.ARRAY_VERTEX] = P
	A[Mesh.ARRAY_TEX_UV] = U
	A[Mesh.ARRAY_TEX_UV2] = V
	A[Mesh.ARRAY_COLOR] = C
	A[Mesh.ARRAY_INDEX] = ix
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/ponto.gdshader")
	_pontos[a.id] = [_malha(a, A, m, 4), m]

## o estouro: a onda corre pelo vidro e o desenho abre um instante
func tiro(forca := 1.0) -> void:
	_desde = 0.0
	_golpe = minf(1.4, _golpe * 0.4 + forca)

## k: 0 com a arma solta, 1 com o olho na mira. gx, gy: quanto a arma girou neste quadro, em radianos; leva o reflexo junto
func quadro(dt: float, cam: Camera3D, op: Operador, k: float, gx: float, gy: float, primeira: bool, visao: Vector4) -> void:
	var a := op.arma
	_t = fmod(_t + dt, 6000)
	_desde += dt
	_golpe *= exp(-dt * 13)
	_liga = minf(1, _liga + dt / 0.75)
	if k > 0.35 and _antes <= 0.35: # o reflexo atravessa o vidro uma vez quando o olho chega
		_corrida = 0.0
	_antes = k
	_corrida += dt / 0.62
	for id in _vidros:
		for v in _vidros[id]:
			v.o.visible = id == a.id
	for id in _pontos:
		_pontos[id][0].visible = id == a.id and primeira
	if _pontos.has(a.id) and primeira:
		_pontos[a.id][1].set_shader_parameter("visao", visao)
		_pontos[a.id][1].set_shader_parameter("forca", 0.45 + 0.75 * k)
	if _vidros.has(a.id):
		_vidro(a, cam.global_position, smoothstep(0.45, 1.0, k), gx, gy, primeira, visao)
	_foco(cam, a, k if primeira else 0.0)

func _vidro(a: Operador.Arma, olho_no_mapa: Vector3, k: float, gx: float, gy: float, primeira: bool, visao: Vector4) -> void:
	var s: Dictionary = a.J.optica
	var R: Dictionary = s.reticulo
	var e: Vector3 = a.no.global_transform.affine_inverse() * olho_no_mapa
	var passa := minf(1, _corrida)
	for v in _vidros[a.id]:
		var d: float = (v.x - e.x) * 1000
		var ey: float = (e.y - s.y) * 1000
		var ez: float = (e.z - s.z) * 1000
		# de fora, o desenho mora no vidro e boia um pouco atrás dele; de olho na mira, fica no infinito: o centro segue o olho e o tamanho é um ângulo
		var fora := 0.9 / maxf(40, Vector3(d, ey, ez).length())
		var c := Vector3((1 - k) * clampf(-ez * fora * 1.4, -1.1, 1.1) + k * ez, (1 - k) * clampf(-ey * fora * 1.4, -0.9, 0.9) + k * ey, ((1 - k) * R.fora * 1000 + k * maxf(1, d) * tan(deg_to_rad(R.abre))) * (1 + 0.1 * _golpe))
		var lado := 1.0 if v.tras else -0.7
		var repouso := 1.02 + lado * (gx * 2.4 + gy * 1.7 + ez / maxf(60, absf(d)) * 1.6 + ey * 0.012)
		var m: ShaderMaterial = v.m
		m.set_shader_parameter("visao", visao)
		m.set_shader_parameter("olho", Vector3(ez, ey, -d))
		m.set_shader_parameter("centro", c)
		m.set_shader_parameter("vivo", Vector4(_t + (0.0 if v.tras else 7.3), _liga, 1 + 0.9 * _golpe, _desde))
		m.set_shader_parameter("corre", Vector4(-1.9 + 3.9 * smoothstep(0, 1, passa) if passa < 1 else repouso + 0.25 * _golpe, (0.075 if v.tras else 0.045) + (0.42 * sin(PI * passa) if passa < 1 else 0.0) + 0.1 * _golpe, 1.0 if v.tras else 0.6, R.forca))
		m.set_shader_parameter("tapa", 0.2 - 0.12 * k if v.tras else 0.12 - 0.06 * k)
		v.o.layers = 16 if primeira else 1

## o que está perto do rosto perde o foco conforme o olho chega na mira
func _foco(cam: Camera3D, a: Operador.Arma, k: float) -> void:
	if not _vp:
		return
	var liga := k > 0.05 and (a.J.has("optica") or FERRO.has(a.id))
	_borra.visible = liga
	_vp.render_target_update_mode = SubViewport.UPDATE_ONCE if liga else SubViewport.UPDATE_DISABLED
	if not liga:
		return
	var tela := cam.get_viewport().get_visible_rect().size
	var largo := roundi(LADO * tela.x / tela.y)
	if _vp.size.x != largo:
		_vp.size = Vector2i(largo, LADO)
	_cam.global_transform = cam.global_transform
	_cam.fov = cam.fov
	# a alça fica só um pouco macia; o que está mais perto do olho do que ela borra de verdade
	var d: float = a.J.optica.olho * 0.8 if a.J.has("optica") else FERRO[a.id][0]
	RenderingServer.global_shader_parameter_set("g_foco", Vector4(d * 0.45, d * 1.55, 0, 0))
	var m: ShaderMaterial = _borra.material
	m.set_shader_parameter("aspecto", tela.x / tela.y)
	m.set_shader_parameter("forca", smoothstep(0.05, 1.0, k))

func apaga() -> void:
	if _vp:
		_borra.visible = false
		_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
