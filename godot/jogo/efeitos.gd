class_name Efeitos
extends Node3D
# O que o tiro faz no ar e nas coisas: fogo no cano, clarão que ilumina a parede, fumaça, rastro, faíscas, marcas de bala, cápsulas e
# carregadores que caem de verdade (física do motor) e as lascas da arma de cristal. Tudo reaproveitado: nada é criado no meio do tiro.
signal bateu(onde: Vector3, cartucho: bool, forte: float)

const FOGO := {
	quente = {borda = Vector3(1, 0.27, 0.05), meio = Vector3(1, 0.6, 0.2), miolo = Vector3(1, 0.95, 0.8), faisca = Color("#ffcf8a"), rastro = Color("#ffd9a0"), luz = Vector4(1, 0.473, 0.13, 0)},
	cristal = {borda = Vector3(0.3, 0.07, 1), meio = Vector3(0.62, 0.34, 1), miolo = Vector3(0.96, 0.9, 1), faisca = Color("#c79bff"), rastro = Color("#b98aff"), luz = Vector4(0.323, 0.07, 1, 0)},
}
## diâmetro da estrela e quanto a língua sai para a frente
const TAMANHO := {"Fuzil": [0.5, 0.42], "Submetralhadora": [0.36, 0.26], "Escopeta": [0.8, 0.75], "Carabina": [0.52, 0.45], "Precisão": [0.78, 0.6], "Pistola": [0.32, 0.2]}
## raio e comprimento da cápsula, um pouco maiores que as de verdade para aparecerem na tela do celular
const CAPSULA := {"5,56 mm": [0.006, 0.052], "7,62 mm": [0.0068, 0.05], "9 mm": [0.0062, 0.026], ".45": [0.0075, 0.03], "calibre 12": [0.0125, 0.07], ".38": [0.006, 0.04], ".338": [0.009, 0.085]}
const PO := {concreto = Color("#d8cfbf"), metal = Color("#9b9a98"), grade = Color("#9b9a98"), madeira = Color("#b08a5e"), saco = Color("#c0a06c"), borracha = Color("#77736d"), vidro = Color("#e6edf0"), terra = Color("#b3966c"), pedra = Color("#c2bbae"), tecido = Color("#a8b2bd")}
const MARCA := {concreto = 0, vidro = 0, metal = 1, grade = 1, madeira = 2, saco = 3, borracha = 3, terra = 3, pedra = 0, tecido = 3}
const VIDA := 0.062

var nv: Dictionary
var _estrela: MeshInstance3D
var _lingua: MeshInstance3D
var _boca: Node3D
var _t := 0.0
var _tam := 0.5
var _forca := 0.0
var _fumo: MultiMesh
var _nf: MultiMeshInstance3D
var _bolas := []
var _if := 0
var _risco: MultiMesh
var _nr: MultiMeshInstance3D
var _faiscas := []
var _is := 0
var _rastros := []
var _ir := 0
var _furos: MultiMesh
var _quantos := 0
var _lascas: MultiMesh
var _nl: MultiMeshInstance3D
var _ll := []
var _il := 0
var _caps: MultiMesh
var _corpos: Array[RigidBody3D] = []
var _formas: Array[CapsuleShape3D] = []
var _medidas := []
var _idade := PackedFloat32Array()
var _ic := 0
var _fila := [] # cápsulas que ainda vão sair: [tempo, chamada]
var _pentes: Array[RigidBody3D] = []
var _ip := 0
var mat_capsula: ShaderMaterial
var chao_y := 0.0

func prepara(n: Dictionary) -> void:
	nv = n
	_boca = Node3D.new()
	add_child(_boca)
	_estrela = _folha(1.0)
	_lingua = _folha(0.0)
	_boca.visible = false
	# fumaça e poeira
	_nf = _muitos(QuadMesh.new(), "fumo", int(nv.fumaca) + 6, true)
	_fumo = _nf.multimesh
	(_nf.material_override as ShaderMaterial).set_shader_parameter("t_fumo", load("res://efeitos/fumo.png"))
	_nf.material_override.render_priority = 6
	for i in _fumo.instance_count:
		_bolas.append({t = 9.0, vida = 1.0, p = Vector3.ZERO, v = Vector3.ZERO, forca = 0.0, tam = 0.2, gira = 0.0, des = 0, sobe = 0.28, freio = 3.2, cor = Color.WHITE, abre = 1.7})
	# rastros e faíscas
	_nr = _muitos(_fita(), "risco", int(nv.faiscas) + 8, false)
	_risco = _nr.multimesh
	_nr.material_override.render_priority = 7
	for i in int(nv.faiscas):
		_faiscas.append({t = 9.0, vida = 1.0, p = Vector3.ZERO, v = Vector3.ZERO, cor = Color.WHITE})
	for i in 8:
		_rastros.append({vivo = false, a = Vector3.ZERO, d = Vector3.ZERO, l = 0.0, t = 0.0, cor = Color.WHITE})
	# marcas de bala
	var q := QuadMesh.new()
	q.size = Vector2(1, 1)
	var o := _muitos(q, "furo", int(nv.furos), true)
	_furos = o.multimesh
	(o.material_override as ShaderMaterial).set_shader_parameter("t_furo", load("res://efeitos/furo.png"))
	o.material_override.render_priority = 4
	_furos.visible_instance_count = 0
	o.visible = true
	# lascas de cristal
	_nl = _muitos(_octaedro(), "lasca", 60, false)
	_lascas = _nl.multimesh
	for i in 60:
		_ll.append({t = 9.0, vida = 1.0, p = Vector3.ZERO, v = Vector3.ZERO, q = Quaternion.IDENTITY, w = Vector3.UP, s = 0.0, chao = -1e9})
	# cápsulas: a física é do motor e o desenho é um só
	var c := CylinderMesh.new()
	c.top_radius = 1
	c.bottom_radius = 1
	c.height = 1
	c.radial_segments = 8
	c.rings = 1
	var k := MultiMeshInstance3D.new()
	_caps = MultiMesh.new()
	_caps.transform_format = MultiMesh.TRANSFORM_3D
	_caps.use_custom_data = false
	_caps.use_colors = true
	_caps.mesh = c
	_caps.instance_count = int(nv.corpos)
	mat_capsula = ShaderMaterial.new()
	mat_capsula.shader = load("res://luz/capsula.gdshader")
	mat_capsula.set_shader_parameter("tem", Vector4(0, 0, 0, 0.34))
	mat_capsula.set_shader_parameter("metal_liso", 0.75)
	k.multimesh = _caps
	k.material_override = mat_capsula
	_solta_no_mapa(k)
	var piso := PhysicsMaterial.new()
	piso.bounce = 0.38
	piso.friction = 0.55
	for i in int(nv.corpos):
		var b := RigidBody3D.new()
		var s := CapsuleShape3D.new()
		s.radius = 0.008
		s.height = 0.05
		var cs := CollisionShape3D.new()
		cs.shape = s
		b.add_child(cs)
		b.physics_material_override = piso
		b.mass = 0.02
		b.angular_damp = 1.2
		b.continuous_cd = true
		b.collision_layer = 0
		b.collision_mask = 1
		b.freeze = true
		b.contact_monitor = true
		b.max_contacts_reported = 1
		b.body_entered.connect(_caiu.bind(i))
		add_child(b)
		_corpos.append(b)
		_formas.append(s)
		_medidas.append([0.006, 0.05, false, 0])
		_idade.append(99.0)
		_caps.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
	# carregadores que caem
	for i in 3:
		var b := RigidBody3D.new()
		var cs := CollisionShape3D.new()
		cs.shape = BoxShape3D.new()
		b.add_child(cs)
		var m := MeshInstance3D.new()
		m.name = "Malha"
		m.layers = 9
		b.add_child(m)
		b.physics_material_override = piso
		b.mass = 0.3
		b.continuous_cd = true
		b.collision_layer = 0
		b.collision_mask = 1
		b.freeze = true
		b.visible = false
		b.contact_monitor = true
		b.max_contacts_reported = 1
		b.body_entered.connect(func(_x): if b.linear_velocity.length() > 0.6: bateu.emit(b.global_position, true, 1.4))
		add_child(b)
		_pentes.append(b)

func _solta_no_mapa(o: GeometryInstance3D) -> void:
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
	add_child(o)

func _muitos(malha: Mesh, desenho: String, n: int, dado: bool) -> MultiMeshInstance3D:
	var o := MultiMeshInstance3D.new()
	var m := MultiMesh.new()
	m.transform_format = MultiMesh.TRANSFORM_3D
	m.use_colors = true
	m.use_custom_data = dado
	m.mesh = malha
	m.instance_count = n
	o.multimesh = m
	var k := ShaderMaterial.new()
	k.shader = load("res://luz/%s.gdshader" % desenho)
	o.material_override = k
	o.visible = false
	_solta_no_mapa(o)
	return o

func _folha(cara: float) -> MeshInstance3D:
	var o := MeshInstance3D.new()
	if cara > 0.5:
		var q := QuadMesh.new()
		q.size = Vector2(1.7, 1.7)
		o.mesh = q
	else: # duas folhas cruzadas no eixo do cano, que é o x
		var A := []
		A.resize(Mesh.ARRAY_MAX)
		var p := PackedVector3Array()
		var u := PackedVector2Array()
		var ix := PackedInt32Array()
		for e in [Vector3(0, 0.3, 0), Vector3(0, 0, 0.3)]:
			var n := p.size()
			for x in [[0, -1], [1, -1], [1, 1], [0, 1]]:
				p.append(Vector3(x[0], 0, 0) + e * x[1])
				u.append(Vector2(x[0], x[1] * 0.5 + 0.5))
			ix.append_array([n, n + 1, n + 2, n, n + 2, n + 3])
		A[Mesh.ARRAY_VERTEX] = p
		A[Mesh.ARRAY_TEX_UV] = u
		A[Mesh.ARRAY_INDEX] = ix
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
		o.mesh = m
	var k := ShaderMaterial.new()
	k.shader = load("res://luz/fogo.gdshader")
	k.set_shader_parameter("t_fogo", load("res://efeitos/fogo.png"))
	k.set_shader_parameter("cara", cara)
	k.render_priority = 8
	o.material_override = k
	o.layers = 2
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.custom_aabb = AABB(Vector3(-2, -2, -2), Vector3(4, 4, 4))
	_boca.add_child(o)
	return o

static func _fita() -> ArrayMesh:
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	A[Mesh.ARRAY_VERTEX] = PackedVector3Array([Vector3(0, 0, 0), Vector3(1, 0, 0), Vector3(1, 1, 0), Vector3(0, 1, 0)])
	A[Mesh.ARRAY_TEX_UV] = PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)])
	A[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
	return m

static func _octaedro() -> ArrayMesh:
	var P := [Vector3(0.34, 0, 0), Vector3(-0.34, 0, 0), Vector3(0, 1, 0), Vector3(0, -1, 0), Vector3(0, 0, 0.26), Vector3(0, 0, -0.26)]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for f in [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]]:
		var n: Vector3 = (P[f[1]] - P[f[0]]).cross(P[f[2]] - P[f[0]]).normalized()
		if n.dot(P[f[0]] + P[f[1]] + P[f[2]]) < 0:
			n = -n
		for i in f:
			st.set_normal(n)
			st.add_vertex(P[i])
	return st.commit()

# ---------- fogo ----------
## granada: clarão, terra que sobe, fumaça escura e faíscas para todo lado
func explode(p: Vector3, n: Vector3) -> void:
	_forca = 0.0
	_estouro = 1.0
	_onde = p + n * 0.5
	RenderingServer.global_shader_parameter_set("g_tiroc", FOGO.quente.luz)
	for i in 5:
		var d := (n + Vector3(randf_range(-1, 1), randf_range(-0.2, 1), randf_range(-1, 1)) * 0.9).normalized()
		_bola(p + d * 0.3, d * randf_range(3, 7), 0.9, 1.5, randf_range(0.8, 1.5), Color("#5a5148") if i % 2 else Color("#8d8375"), 0.7, 3.4, 1.9)
	_bola(p + n * 0.3, n * 1.5, 1.0, 1.7, 0.22, Color("#ffb45a"), 0.5, 4.0, 1.6)
	faisca(p + n * 0.1, n * 2.2, 26)
	lasca(p + n * 0.1, n, 0)
var _estouro := 0.0
var _onde := Vector3.ZERO

## um tiro: sorteia o desenho e acende
func dispara(classe: String, cristal: bool, escala: float) -> void:
	var c: Dictionary = FOGO.cristal if cristal else FOGO.quente
	var t: Array = TAMANHO.get(classe, TAMANHO.Fuzil)
	var k := (0.8 + randf() * 0.45) * escala
	_tam = t[0] * k
	for o in [_estrela, _lingua]:
		var m: ShaderMaterial = o.material_override
		m.set_shader_parameter("borda", c.borda)
		m.set_shader_parameter("meio", c.meio)
		m.set_shader_parameter("miolo", c.miolo)
	_giro = randf() * TAU
	_des = Vector2(randi() % 4, randi() % 4)
	_comp = t[1] * k * (0.8 + randf() * 0.5)
	_t = VIDA
	_boca.visible = true
	_forca = 26.0
	RenderingServer.global_shader_parameter_set("g_tiroc", c.luz)
var _giro := 0.0
var _des := Vector2.ZERO
var _comp := 0.4

## fumaça a partir de p, empurrada para dir
func fumaca(p: Vector3, dir: Vector3, forca := 0.16, tam := 0.24, vel := 1.3, vida := 0.75, cor := Color.WHITE) -> void:
	_bola(p, dir * (vel * (0.7 + randf() * 0.6)) + Vector3((randf() - 0.5) * 0.3, 0.12, (randf() - 0.5) * 0.3), forca, tam, vida * (0.8 + randf() * 0.4), cor, 0.28, 3.2, 1.7)

func _bola(p: Vector3, v: Vector3, forca: float, tam: float, vida: float, cor: Color, sobe: float, freio: float, abre: float) -> void:
	var q: Dictionary = _bolas[_if % _bolas.size()]
	_if += 1
	q.p = p
	q.v = v
	q.t = 0.0
	q.vida = vida
	q.forca = forca
	q.tam = tam
	q.gira = randf() * TAU
	q.des = randi() % 4
	q.sobe = sobe
	q.freio = freio
	q.cor = cor
	q.abre = abre
	_nf.visible = true

func rastro(a: Vector3, b: Vector3, cristal: bool) -> void:
	var l := a.distance_to(b)
	if l < 3:
		return
	var r: Dictionary = _rastros[_ir % 8]
	_ir += 1
	r.vivo = true
	r.a = a
	r.d = (b - a) / l
	r.l = l
	r.t = 0.0
	r.cor = (FOGO.cristal if cristal else FOGO.quente).rastro
	_nr.visible = true

## faíscas que saltam de p para o lado de fora n
func faisca(p: Vector3, n: Vector3, quantas: int, cristal := false) -> void:
	for i in quantas:
		var q: Dictionary = _faiscas[_is % _faiscas.size()]
		_is += 1
		q.p = p
		q.v = (Vector3(randf() - 0.5, randf() - 0.35, randf() - 0.5) * 1.7 + n) * (2.2 + randf() * 3.2)
		q.t = 0.0
		q.vida = 0.14 + randf() * 0.22
		q.cor = (FOGO.cristal if cristal else FOGO.quente).faisca
	_nr.visible = true

## a bala pegou no cenário: marca, poeira da cor da coisa e, no aço, faíscas
func impacto(p: Vector3, n: Vector3, tipo: String, cristal: bool, luz: Vector3) -> void:
	var des: int = MARCA.get(tipo, 0)
	var t: float = [0.17, 0.085, 0.15, 0.13][des] * (0.8 + randf() * 0.5)
	var x := (Vector3.UP if absf(n.y) < 0.9 else Vector3.RIGHT).cross(n).normalized()
	var b := Basis(x, n.cross(x), n)
	if des != 2: # na madeira a lasca segue o veio
		b = b.rotated(n, randf() * TAU)
	var i := _quantos % _furos.instance_count
	_quantos += 1
	_furos.set_instance_transform(i, Transform3D(b.scaled_local(Vector3(t, t, t)), p + n * 0.004))
	_furos.set_instance_color(i, Color(luz.x, luz.y, luz.z))
	_furos.set_instance_custom_data(i, Color(des, 1, 0, 0))
	_furos.visible_instance_count = mini(_quantos, _furos.instance_count)
	var cor: Color = PO.get(tipo, PO.concreto)
	_bola(p + n * 0.05, n * (0.9 + randf() * 0.5) + Vector3(0, 0.25, 0), 0.5, 0.17, 0.6, cor, 0.1, 3.0, 2.3)
	if des != 1:
		_bola(p + n * 0.03, n * 2.4 + Vector3(randf() - 0.5, randf() * 0.6, randf() - 0.5), 0.6, 0.07, 0.3, cor, -1.5, 2.0, 1.6)
	else:
		faisca(p, n, 6, cristal)

func limpa_marcas() -> void:
	_quantos = 0
	_furos.visible_instance_count = 0

func lasca(p: Vector3, d: Variant, n: int, vel := 5.0, abre := 0.6, tam := 0.011, vida := 0.5, chao := -1e9, raio := 0.0) -> void:
	for k in n:
		var x: Dictionary = _ll[_il % _ll.size()]
		_il += 1
		var r := func() -> Vector3: return Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1))
		x.p = p + r.call() * raio
		var v: Vector3 = r.call() * (abre if d != null else 1.0)
		if d != null:
			v += d
		x.v = v * (vel * (0.35 + 0.65 * randf()))
		x.q = Quaternion(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1), 1).normalized()
		x.w = r.call() * 9.0
		x.s = tam * (0.45 + 0.75 * randf())
		x.vida = vida * (0.5 + 0.5 * randf())
		x.t = 0.0
		x.chao = chao
	_nl.visible = true

# ---------- o que cai de verdade ----------
## de: chamada que devolve o lugar da janela na hora em que a cápsula sai
func capsula(calibre: String, cartucho: bool, de: Callable, direita: Vector3, frente: Vector3, anda: Vector3, espera: float) -> void:
	_fila.append([espera, func(): _sai(calibre, cartucho, de.call(), direita, frente, anda)])

func _sai(calibre: String, cartucho: bool, p: Vector3, direita: Vector3, frente: Vector3, anda: Vector3) -> void:
	var i := _ic % _corpos.size()
	_ic += 1
	var m: Array = CAPSULA.get(calibre, CAPSULA["5,56 mm"])
	var b := _corpos[i]
	_medidas[i] = [m[0], m[1], cartucho, 2]
	_formas[i].radius = maxf(m[0], 0.007)
	_formas[i].height = maxf(m[1], 0.02)
	b.freeze = false
	b.sleeping = false
	var x := direita.cross(frente).normalized()
	var t := Transform3D(Basis(x, frente, x.cross(frente)).orthonormalized(), p)
	b.global_transform = t
	PhysicsServer3D.body_set_state(b.get_rid(), PhysicsServer3D.BODY_STATE_TRANSFORM, t)
	b.linear_velocity = anda + direita * (1.5 + randf() * 0.9) + frente * (-0.25 + randf() * 0.5) + Vector3(0, 1.3 + randf() * 0.8, 0)
	b.angular_velocity = Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5).normalized() * (14 + randf() * 16)
	_idade[i] = 0.0
	_caps.set_instance_color(i, Color("#a8221a").srgb_to_linear() if cartucho else Color("#d9a544").srgb_to_linear())

func _caiu(_o: Node, i: int) -> void:
	var m: Array = _medidas[i]
	if m[3] > 0:
		m[3] -= 1
		bateu.emit(_corpos[i].global_position, m[2], clampf(_corpos[i].linear_velocity.length() / 3.0, 0.3, 1.0))

## o carregador que a mão largou cai com o peso dele
func pente(malha: Mesh, lugar: Transform3D, vel: Vector3) -> void:
	var b := _pentes[_ip % _pentes.size()]
	_ip += 1
	var o: MeshInstance3D = b.get_node("Malha")
	o.mesh = malha
	var c := malha.get_aabb()
	var cs: CollisionShape3D = b.get_child(0)
	(cs.shape as BoxShape3D).size = c.size * 0.9
	cs.position = c.get_center()
	b.center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	b.center_of_mass = c.get_center()
	b.freeze = false
	b.sleeping = false
	b.visible = true
	b.global_transform = lugar
	PhysicsServer3D.body_set_state(b.get_rid(), PhysicsServer3D.BODY_STATE_TRANSFORM, lugar)
	b.linear_velocity = vel
	b.angular_velocity = Vector3(randf() - 0.5, randf() - 0.5, randf() - 0.5) * 5.0

# ---------- quadro ----------
## boca: lugar da ponta do cano no mapa; eixo: para onde o cano aponta
func quadro(dt: float, boca: Vector3, eixo: Vector3) -> void:
	if _boca.visible:
		var k := maxf(0, _t / VIDA)
		_boca.global_transform = Transform3D(Basis(Quaternion(Vector3.RIGHT, eixo)) if absf(eixo.x) < 0.9999 else Basis.IDENTITY, boca)
		var f := 0.35 + 0.65 * k
		(_estrela.material_override as ShaderMaterial).set_shader_parameter("jeito", Vector4(_tam * (0.72 + 0.28 * k), _giro, _des.x, f))
		(_lingua.material_override as ShaderMaterial).set_shader_parameter("jeito", Vector4(_comp, 0, _des.y, f))
		if _t <= 0:
			_boca.visible = false
		_t -= dt
	if _forca > 0:
		RenderingServer.global_shader_parameter_set("g_tiro", Vector4(boca.x, boca.y, boca.z, _forca))
		_forca = _forca * exp(-dt * 45) if _forca > 0.05 else 0.0
		if _forca == 0:
			RenderingServer.global_shader_parameter_set("g_tiro", Vector4.ZERO)
	if _estouro > 0:
		_estouro = _estouro * exp(-dt * 9) if _estouro > 0.02 else 0.0
		RenderingServer.global_shader_parameter_set("g_tiro", Vector4(_onde.x, _onde.y, _onde.z, _estouro * 260))
	if _nf.visible:
		_anda_fumo(dt)
	if _nr.visible:
		_anda_riscos(dt)
	if _nl.visible:
		_anda_lascas(dt)
	for i in range(_fila.size() - 1, -1, -1):
		_fila[i][0] -= dt
		if _fila[i][0] <= 0:
			var f: Callable = _fila[i][1]
			_fila.remove_at(i)
			f.call()
	for i in _corpos.size():
		if _idade[i] > 6.0:
			continue
		_idade[i] += dt
		var m: Array = _medidas[i]
		var b := _corpos[i]
		_caps.set_instance_transform(i, Transform3D(b.global_transform.basis.scaled_local(Vector3(m[0], m[1], m[0])), b.global_position))
		if _idade[i] > 6.0:
			b.freeze = true

func _anda_fumo(dt: float) -> void:
	var n := 0
	for q in _bolas:
		if q.t > q.vida:
			continue
		q.t += dt
		var k := clampf(q.t / q.vida, 0, 1)
		q.v = q.v * exp(-dt * q.freio) + Vector3(0, dt * q.sobe, 0)
		q.p += q.v * dt
		_fumo.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3.ONE * (q.tam * (0.3 + q.abre * sqrt(k)))), q.p))
		_fumo.set_instance_color(n, q.cor)
		_fumo.set_instance_custom_data(n, Color(q.gira + k * 0.7, q.forca * clampf(k * 9, 0, 1) * pow(1 - k, 1.5), q.des, 0))
		n += 1
	_fumo.visible_instance_count = n
	_nf.visible = n > 0

func _anda_riscos(dt: float) -> void:
	var n := 0
	for r in _rastros:
		if not r.vivo:
			continue
		var a: float = r.t * 260.0
		if a > r.l:
			r.vivo = false
			continue
		_risca(n, r.a + r.d * a, r.d * (minf(r.l, a + 5.0) - a), 0.016, r.cor, 0.85)
		n += 1
		r.t += dt
	for q in _faiscas:
		if q.t >= q.vida:
			continue
		q.t += dt
		q.v = (q.v - Vector3(0, 9.8 * dt, 0)) * exp(-dt * 2)
		q.p += q.v * dt
		var f := maxf(0, 1.0 - q.t / q.vida)
		var v: float = q.v.length()
		_risca(n, q.p, q.v / maxf(v, 1e-4) * (minf(0.2, v * 0.026) * (0.3 + 0.7 * f)), 0.012 * f, q.cor, 1.4)
		n += 1
	_risco.visible_instance_count = n
	_nr.visible = n > 0

func _risca(i: int, a: Vector3, d: Vector3, largo: float, cor: Color, f: float) -> void:
	_risco.set_instance_transform(i, Transform3D(Basis(d, Vector3(0, largo, 0), Vector3(0, 0, 1)), a))
	_risco.set_instance_color(i, Color(cor.r, cor.g, cor.b, f))

func _anda_lascas(dt: float) -> void:
	var n := 0
	for x in _ll:
		if x.t >= x.vida:
			continue
		x.t += dt
		x.v = x.v * exp(-dt * 2.2) - Vector3(0, 7.5 * dt, 0)
		x.p += x.v * dt
		if x.p.y < x.chao:
			x.p.y = x.chao
			x.v = Vector3(x.v.x * 0.6, absf(x.v.y) * 0.35, x.v.z * 0.6)
		var w: Vector3 = x.w * dt * 0.5
		x.q = (Quaternion(w.x, w.y, w.z, 1).normalized() * x.q).normalized()
		var u := minf(1, x.t / x.vida)
		_lascas.set_instance_transform(n, Transform3D(Basis(x.q).scaled(Vector3.ONE * (x.s * (1 - u * u))), x.p))
		n += 1
	_lascas.visible_instance_count = n
	_nl.visible = n > 0

## luz do lugar na fumaça e nas cápsulas
func ilumina(S: PackedVector3Array, r: Array, reflete: Vector3, luz: Vector3) -> void:
	(_nf.material_override as ShaderMaterial).set_shader_parameter("luz", luz)
	if _idade.size() and _ic:
		mat_capsula.set_shader_parameter("sonda", S)
		mat_capsula.set_shader_parameter("t_reflexo", r[0])
		mat_capsula.set_shader_parameter("t_reflexo2", r[1])
		mat_capsula.set_shader_parameter("reflete", reflete)

func apaga() -> void:
	_boca.visible = false
	_forca = 0.0
	_estouro = 0.0
	RenderingServer.global_shader_parameter_set("g_tiro", Vector4.ZERO)
	for L in [_bolas, _faiscas, _ll]:
		for q in L:
			q.t = 99.0
	for r in _rastros:
		r.vivo = false
	_fila.clear()
	for o in [_nf, _nr, _nl]:
		o.visible = false
	for b in _pentes:
		b.visible = false
		b.freeze = true
	for i in _corpos.size():
		_corpos[i].freeze = true
		_idade[i] = 99.0
		_caps.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
	limpa_marcas()
