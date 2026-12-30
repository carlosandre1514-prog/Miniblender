class_name Boneco
extends Operador
# O corpo de um bot: o mesmo operador, com malha mais leve, materiais e arma só dele, e a queda de quem é abatido.
# As malhas, os movimentos e as texturas são os mesmos para todos: cada bot a mais custa pouca memória.
static var _malhas := [] # [[três tamanhos], pele, material de origem]
static var _armas := {} # modelo da arma -> { no, texturas }
static var _pistola: MeshInstance3D
static var _sombra: ArrayMesh
var perto_da_vista := 0 # 0 perto, 1 meio, 2 longe
var _fig: Array[MeshInstance3D] = []
var _pe: MeshInstance3D
var _larga: RigidBody3D
var caido := false

# ---------- o que vale para todos ----------
## tira do operador de quem joga três malhas menores; os níveis de detalhe já existem, aqui os vértices que sobram saem
static func apronta(op: Operador) -> void:
	if _malhas.size():
		return
	for m in op.corpo:
		if m.get_meta("tipo") != "corpo":
			if String(m.name) == "Pistola_malha":
				_pistola = m
			continue
		var s := RenderingServer.mesh_get_surface(m.mesh.get_rid(), 0)
		var A := (m.mesh as ArrayMesh).surface_get_arrays(0)
		var L: Array = s.get("lods", [])
		var tres := []
		for k in 3:
			var ix: PackedInt32Array
			if L.is_empty():
				ix = A[Mesh.ARRAY_INDEX].duplicate()
			else:
				var b: PackedByteArray = L[mini(k, L.size() - 1)].index_data
				if s.vertex_count > 65535:
					ix = b.to_int32_array()
				else:
					ix.resize(b.size() / 2)
					for i in ix.size():
						ix[i] = b.decode_u16(2 * i)
			if k and L.size() <= k:
				tres.append(tres[-1])
			else:
				tres.append(_enxuga(A, ix))
		_malhas.append([tres, m.skin, m.mesh.surface_get_material(0)])

static func _enxuga(A: Array, ix: PackedInt32Array) -> ArrayMesh:
	var n: int = A[Mesh.ARRAY_VERTEX].size()
	var novo := PackedInt32Array()
	novo.resize(n)
	novo.fill(-1)
	var usa := PackedInt32Array()
	for i in ix.size():
		var v := ix[i]
		if novo[v] < 0:
			novo[v] = usa.size()
			usa.append(v)
		ix[i] = novo[v]
	var B := []
	B.resize(Mesh.ARRAY_MAX)
	B[Mesh.ARRAY_INDEX] = ix
	var k := usa.size()
	var p := PackedVector3Array()
	var q := PackedVector3Array()
	var u := PackedVector2Array()
	p.resize(k)
	q.resize(k)
	u.resize(k)
	for i in k:
		p[i] = A[Mesh.ARRAY_VERTEX][usa[i]]
		q[i] = A[Mesh.ARRAY_NORMAL][usa[i]]
		u[i] = A[Mesh.ARRAY_TEX_UV][usa[i]]
	B[Mesh.ARRAY_VERTEX] = p
	B[Mesh.ARRAY_NORMAL] = q
	B[Mesh.ARRAY_TEX_UV] = u
	var t := (A[Mesh.ARRAY_TANGENT] as PackedFloat32Array).to_byte_array().to_vector4_array()
	var w := (A[Mesh.ARRAY_WEIGHTS] as PackedFloat32Array).to_byte_array().to_vector4_array()
	var o := (A[Mesh.ARRAY_BONES] as PackedInt32Array).to_byte_array().to_vector4_array() # só para copiar de quatro em quatro
	var c := (A[Mesh.ARRAY_CUSTOM0] as PackedByteArray).to_int64_array()
	var t2 := PackedVector4Array()
	var w2 := PackedVector4Array()
	var o2 := PackedVector4Array()
	var c2 := PackedInt64Array()
	t2.resize(k)
	w2.resize(k)
	o2.resize(k)
	c2.resize(k)
	for i in k:
		var v := usa[i]
		t2[i] = t[v]
		w2[i] = w[v]
		o2[i] = o[v]
		c2[i] = c[v]
	B[Mesh.ARRAY_TANGENT] = t2.to_byte_array().to_float32_array()
	B[Mesh.ARRAY_WEIGHTS] = w2.to_byte_array().to_float32_array()
	B[Mesh.ARRAY_BONES] = o2.to_byte_array().to_int32_array()
	B[Mesh.ARRAY_CUSTOM0] = c2.to_byte_array()
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, B, [], {}, Mesh.ARRAY_CUSTOM_RGBA_HALF << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT)
	return m

## abre uma arma para os bots, com textura de um quarto: na mão dos outros ela aparece pequena
static func abre(info: Dictionary, nv: Dictionary) -> void:
	var id: String = info.get("modelo", info.id)
	if _armas.has(id):
		return
	var no: Node3D = Dados.cena("arma_%s" % id)
	mov_de(id)
	var lista := []
	for o: MeshInstance3D in no.find_children("*", "MeshInstance3D", true, false) + ([no] if no is MeshInstance3D else []):
		for i in o.mesh.get_surface_count():
			var t: Dictionary = o.mesh.surface_get_material(i).get_meta("tex")
			for k in ["cor", "normal", "orm", "emite"]:
				if t.get(k) and not lista.any(func(x): return x[0] == t[k]):
					lista.append([t[k], nv.arma + 2, t[k] + "@"])
	await Dados.texturas(lista.filter(func(x): return not Dados.tex.has(x[0])))
	_armas[id] = {no = no, J = Dados.json("mov/arma_%s.json" % id)}

# ---------- um corpo ----------
func monta(op: Operador, partes: Variant) -> void:
	ic = op.ic
	ib = op.ib
	_io = op._io
	_lug = op._lug
	_pq = op._pq
	_pp = op._pp
	_pc = op._pc
	K = Skeleton3D.new()
	add_child(K)
	for i in op.K.get_bone_count():
		K.add_bone(op.K.get_bone_name(i))
	for i in op.K.get_bone_count():
		K.set_bone_parent(i, op.K.get_bone_parent(i))
		K.set_bone_rest(i, op.K.get_bone_rest(i))
	K.reset_bone_poses()
	segura = Node3D.new()
	segura.top_level = true
	add_child(segura)
	var feitos := {}
	for q in _malhas + ([[[_pistola.mesh], null, _pistola.mesh.surface_get_material(0)]] if _pistola else []):
		var o := MeshInstance3D.new()
		o.mesh = q[0][0]
		if not feitos.has(q[2]):
			feitos[q[2]] = _copia(q[2])
			mats.append(feitos[q[2]])
		o.material_override = feitos[q[2]]
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if q[1]:
			o.skin = q[1]
			K.add_child(o)
			o.skeleton = NodePath("..")
			o.custom_aabb = AABB(Vector3(-2.2, -1.5, -2.2), Vector3(4.4, 4.2, 4.4))
			_fig.append(o)
			o.set_meta("m", q[0])
		else:
			var a := BoneAttachment3D.new()
			K.add_child(a)
			a.bone_name = "Pistola"
			a.add_child(o)
			pistola.append(o)
		corpo.append(o)
	farda(partes)
	_pose.resize(56)
	_pe = MeshInstance3D.new()
	_pe.mesh = _sombra_do_pe()
	_pe.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_pe)
	anda_com("Mirar")

static func _copia(m: ShaderMaterial) -> ShaderMaterial:
	var n: ShaderMaterial = m.duplicate()
	n.set_shader_parameter("visao", Vector4.ZERO)
	n.set_shader_parameter("perto", Vector4.ZERO)
	return n

static func _sombra_do_pe() -> ArrayMesh:
	if not _sombra:
		var q := QuadMesh.new()
		q.size = Vector2(1.25, 1.25)
		q.orientation = PlaneMesh.FACE_Y
		_sombra = ArrayMesh.new()
		_sombra.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, q.get_mesh_arrays())
		var m := ShaderMaterial.new()
		m.shader = load("res://luz/pe.gdshader")
		m.render_priority = 1
		_sombra.surface_set_material(0, m)
	return _sombra

## arma só dele: os nós são cópias, a malha e os movimentos são os de todos
func arma_dele(info: Dictionary) -> void:
	var id: String = info.get("modelo", info.id)
	if not armas.has(id):
		var q: Dictionary = _armas[id]
		var a := Arma.new()
		a.id = id
		a.J = q.J
		a.info = info
		a.cabo = Vector3(a.J.cabo[0], a.J.cabo[1], a.J.cabo[2])
		a.mov = mov_de(id)
		a.no = q.no.duplicate()
		a.no.position = -a.cabo
		for o in [a.no] + a.no.find_children("*", "", true, false):
			a.nos[String(o.name)] = o
		for k in a.nos:
			if k.begins_with("eixo_"):
				a.rep[k] = a.nos[k].transform
		var c: MeshInstance3D = a.nos.get("eixo_carregador")
		var v: Node3D = a.nos.get("eixo_carregador_novo")
		if c and v:
			var o := MeshInstance3D.new()
			o.mesh = c.mesh
			v.add_child(o)
			a.novo = v
		var feitos := {}
		for o in a.nos.values() + (a.novo.get_children() if a.novo else []):
			if o is MeshInstance3D:
				o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				for i in o.mesh.get_surface_count():
					var m: ShaderMaterial = o.mesh.surface_get_material(i)
					if not feitos.has(m):
						var n := _copia(m)
						var t: Dictionary = m.get_meta("tex").duplicate()
						for k in ["cor", "normal", "orm", "emite"]:
							if t.get(k) and not Dados.tex.has(t[k]):
								t[k] += "@"
						_veste(n, t)
						n.set_shader_parameter("claro", info.get("claro", 1.15))
						feitos[m] = n
						a.mats.append(n)
					o.set_surface_override_material(i, feitos[m])
		armas[id] = a
	poe_arma(id)

func visao(_p: bool) -> void:
	primeira = false
	for m in pistola:
		m.visible = not (arma and arma.info.get("pistola", false))

## de longe, malha menor e dedos parados
func detalhe(k: int) -> void:
	if k == perto_da_vista:
		return
	perto_da_vista = k
	dedos = k == 0
	for o in _fig:
		o.mesh = o.get_meta("m")[k]
	for m in pistola:
		m.visible = k < 2 and not arma.info.get("pistola", false)

## o corpo de verdade, para o tiro de quem joga: [de, até, raio, parte]
func partes() -> Array:
	var T := K.global_transform
	var o := func(n: String) -> Vector3: return T * K.get_bone_global_pose(_io[n]).origin
	var c := T * K.get_bone_global_pose(_io.head)
	var L := [[c * Vector3(0, 0.1, 0.02), c * Vector3(0, 0.05, 0.02), 0.135, 0]]
	var h: Vector3 = o.call("hips")
	var p: Vector3 = o.call("neck")
	L.append([h, h.lerp(p, 0.86), 0.19, 1])
	for s in ["L", "R"]:
		var co: Vector3 = o.call("forearm_" + s)
		L.append([o.call("upperarm_" + s), co, 0.07, 2])
		L.append([co, o.call("hand_" + s), 0.055, 2])
		var j: Vector3 = o.call("shin_" + s)
		L.append([o.call("thigh_" + s), j, 0.095, 2])
		L.append([j, o.call("foot_" + s), 0.075, 2])
	return L

# ---------- abatido: o corpo cai solto, com pontos ligados por varas ----------
const PONTOS := ["hips", "chest", "neck", "", "upperarm_L", "forearm_L", "hand_L", "upperarm_R", "forearm_R", "hand_R", "thigh_L", "shin_L", "foot_L", "toes_L", "thigh_R", "shin_R", "foot_R", "toes_R"]
const RAIO := [0.12, 0.13, 0.1, 0.13, 0.08, 0.05, 0.04, 0.08, 0.05, 0.04, 0.1, 0.065, 0.06, 0.035, 0.1, 0.065, 0.06, 0.035]
const VARAS := [[0, 1], [1, 2], [2, 3], [1, 4], [1, 7], [2, 4], [2, 7], [4, 7], [0, 10], [0, 14], [10, 14], [1, 10], [1, 14], [4, 10], [7, 14], [4, 14], [7, 10], [4, 5], [5, 6], [7, 8], [8, 9], [10, 11], [11, 12], [12, 13], [14, 15], [15, 16], [16, 17], [11, 13], [15, 17]]
## distâncias que não podem ficar menores: o joelho não dobra inteiro, o braço não entra no peito
const LONGE := [[10, 12, 0.36], [14, 16, 0.36], [4, 6, 0.2], [7, 9, 0.2], [5, 1, 0.2], [8, 1, 0.2], [11, 15, 0.15], [12, 16, 0.12], [6, 0, 0.17], [9, 0, 0.17], [11, 1, 0.5], [15, 1, 0.5], [3, 4, 0.2], [3, 7, 0.2], [6, 1, 0.18], [9, 1, 0.18]]
var _x := PackedVector3Array()
var _xa := PackedVector3Array()
var _tam := PackedFloat32Array()
var _g0 := {} # osso -> como ele estava, visto da parte do corpo que o leva
var _d0 := {}
var _tq := 0.0
var _rumo := Vector3.ZERO
var _falta_pose := false
var _vez := 0
var _resto := 0.0
var _mapa: Callable

static func _quadro(y: Vector3, x: Vector3) -> Basis:
	y = y.normalized()
	x = (x - y * x.dot(y)).normalized()
	return Basis(x, y, x.cross(y))

static func _vira(a: Vector3, b: Vector3) -> Basis:
	a = a.normalized()
	b = b.normalized()
	return Basis(Quaternion(a, b)) if a.dot(b) > -0.9999 else Basis.IDENTITY

## e o corpo vai se estendendo enquanto cai, para acabar deitado e não encolhido: [ponto, ponto, no começo, no fim]
const ESTICA := [[2, 11, 0.5, 0.86], [2, 15, 0.5, 0.8], [2, 12, 0.5, 1.2], [2, 16, 0.5, 1.08], [0, 12, 0.4, 0.8], [0, 16, 0.4, 0.68], [0, 2, 0.3, 0.44], [6, 2, 0.15, 0.4], [9, 2, 0.15, 0.36]]

## d: para onde a bala ia; forca: o empurrão; bate(o, d, longe): chão e parede do mapa
func cai(d: Vector3, forca: float, vel: Vector3, parte: int, bate: Callable) -> void:
	caido = true
	_mapa = bate
	_tq = 0.0
	_resto = 0.0
	var T := K.global_transform
	_x.resize(18)
	_xa.resize(18)
	for i in 18:
		if PONTOS[i]:
			_x[i] = T * K.get_bone_global_pose(_io[PONTOS[i]]).origin
	_x[3] = T * (K.get_bone_global_pose(_io.head) * Vector3(0, 0.12, 0))
	_tam.clear()
	for q in VARAS:
		_tam.append(_x[q[0]].distance_to(_x[q[1]]))
	# braço ou perna que estava dentro da parede volta para o lado de cá, senão o corpo fica pendurado nela
	for i in 18:
		var o := Vector3(_x[0].x, clampf(_x[i].y, _x[0].y - 0.5, _x[2].y), _x[0].z)
		var e := _x[i] - o
		var l := e.length()
		if l > 0.05:
			var h: Dictionary = _mapa.call(o, e / l, l + RAIO[i])
			if h:
				_x[i] = o + e / l * maxf(0, h.t - RAIO[i])
	d.y *= 0.4
	_rumo = Vector3(d.x, 0, d.z).normalized().rotated(Vector3.UP, randf_range(-0.7, 0.7))
	var lado := Vector3(-d.z, 0, d.x) * randf_range(-0.5, 0.5)
	for i in 18: # em cima vai com a bala, embaixo as pernas perdem a força
		var alto_ := clampf((_x[i].y - _x[0].y) / 0.6, -1, 1)
		var e := (d + lado * alto_) * forca * (0.55 + 0.75 * alto_ * (1.3 if parte == 0 and i == 3 else 1.0))
		if i in [11, 15]:
			e -= d * forca * 0.5
		_xa[i] = _x[i] - (vel * 0.85 + e + Vector3(0, -0.6, 0)) / 60.0
	# como cada osso está agora, visto do tronco ou da bacia
	var Ft := _quadro(_x[2] - _x[0], _x[4] - _x[7])
	var Fp := _quadro(_x[1] - _x[0], _x[10] - _x[14])
	_g0 = {Ft = Ft, Fp = Fp}
	for n in ["hips", "spine", "chest", "neck", "head", "clavicle_L", "clavicle_R", "upperarm_L", "forearm_L", "hand_L", "upperarm_R", "forearm_R", "hand_R", "thigh_L", "shin_L", "foot_L", "thigh_R", "shin_R", "foot_R"]:
		_g0[n] = (T * K.get_bone_global_pose(_io[n])).basis.orthonormalized()
	for q in [[2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [10, 11], [11, 12], [12, 13], [14, 15], [15, 16], [16, 17]]:
		_d0[q[0]] = _x[q[1]] - _x[q[0]]
	_solta_arma(d, vel)

func _solta_arma(d: Vector3, vel: Vector3) -> void:
	if not _larga:
		_larga = RigidBody3D.new()
		_larga.collision_layer = 0
		_larga.collision_mask = 1
		_larga.mass = 3.0
		_larga.continuous_cd = true
		var c := CollisionShape3D.new()
		c.shape = BoxShape3D.new()
		_larga.add_child(c)
		_larga.top_level = true
		add_child(_larga)
	var t := arma.no.global_transform
	var cx: AABB = _armas[arma.id].get("caixa", AABB())
	if not cx.size:
		var I := t.affine_inverse()
		for o in arma.nos.values():
			if o is MeshInstance3D and o.visible:
				var q: AABB = I * o.global_transform * o.get_aabb()
				cx = q if not cx.size else cx.merge(q)
		_armas[arma.id].caixa = cx
	(_larga.get_child(0).shape as BoxShape3D).size = Vector3(cx.size.x * 0.9, cx.size.y * 0.55, maxf(0.04, cx.size.z * 0.8))
	_larga.get_child(0).position = cx.get_center()
	_larga.center_of_mass_mode = RigidBody3D.CENTER_OF_MASS_MODE_CUSTOM
	_larga.center_of_mass = cx.get_center()
	var o := _x[1]
	var e := t * cx.get_center() - o
	var h: Dictionary = _mapa.call(o, e.normalized(), e.length() + 0.45)
	if h:
		t.origin += e.normalized() * (h.t - e.length() - 0.45)
	_larga.freeze = false
	_larga.sleeping = false
	_larga.global_transform = t.orthonormalized()
	PhysicsServer3D.body_set_state(_larga.get_rid(), PhysicsServer3D.BODY_STATE_TRANSFORM, t.orthonormalized())
	_larga.linear_velocity = vel * 0.6 + d * 0.8 + Vector3(0, 0.8, 0)
	_larga.angular_velocity = Vector3(randf_range(-3, 3), randf_range(-2, 2), randf_range(-3, 3))
	arma.no.reparent(_larga)

func tomba(dt: float) -> void:
	if _tq > 2.4: # assentou
		if _falta_pose and visible:
			_poe_ossos()
			_falta_pose = false
		return
	_tq += dt
	_resto = minf(_resto + dt, 0.05)
	while _resto > 1 / 60.0:
		_resto -= 1 / 60.0
		_passo_da_queda()
	_falta_pose = not visible
	if visible: # fora da vista, só a conta: os ossos esperam alguém olhar
		_poe_ossos()

func _passo_da_queda() -> void:
	var solta := 0.985
	# enquanto o tronco está em pé, continua tombando para onde a bala ia: ninguém morre sentado
	var pe := clampf((_x[2].y - _x[0].y) / 0.45, 0, 1)
	if pe > 0.12 and _tq < 1.6:
		var a := _rumo * (13.0 * pe / 3600.0)
		for i in [1, 2, 3, 4, 7]:
			_x[i] += a
		_x[0] -= a * 0.5
	for i in 18:
		var x := _x[i]
		var n := x + (x - _xa[i]).limit_length(0.16) * solta + Vector3(0, -9.8 / 3600.0 * (1.25 + 2.2 * smoothstep(0.3, 0.6, _tq)), 0)
		_xa[i] = x
		_x[i] = n
	var reta := smoothstep(0.2, 0.9, _tq)
	var L := LONGE + ESTICA
	_vez += 1
	for r in 5 if _tq < 1.0 and visible else 3:
		for k in VARAS.size():
			var a: int = VARAS[k][0]
			var b: int = VARAS[k][1]
			var e := _x[b] - _x[a]
			var l := e.length()
			e *= 0.5 * (l - _tam[k]) / maxf(l, 1e-5)
			_x[a] += e
			_x[b] -= e
		for q in L:
			var e := _x[q[1]] - _x[q[0]]
			var l := e.length()
			var m: float = q[2] if q.size() == 3 else lerpf(q[2], q[3], reta)
			if l < m:
				e *= (0.5 if q.size() == 3 else 0.12) * (l - m) / maxf(l, 1e-5)
				_x[q[0]] += e
				_x[q[1]] -= e
		# o joelho só dobra para a frente
		var F := _quadro(_x[1] - _x[0], _x[10] - _x[14])
		for q in [[10, 11, 12], [14, 15, 16]]:
			var p := _x[q[2]] - _x[q[0]]
			var f := F.z - p * F.z.dot(p) / maxf(1e-5, p.length_squared())
			if f.length_squared() > 0.04:
				f = f.normalized()
				var s := (_x[q[1]] - _x[q[0]]).dot(f)
				if s < 0.012:
					_x[q[1]] += f * (0.012 - s) * 0.6
					_x[q[0]] -= f * (0.012 - s) * 0.2
					_x[q[2]] -= f * (0.012 - s) * 0.2
	for i in 18: # chão e paredes; depois do tombo, metade dos pontos por vez
		if _tq > 0.9 and (i + _vez) % 2:
			continue
		var de := _xa[i] + Vector3(0, 0.05, 0)
		var e := _x[i] - de
		var l := e.length()
		if l < 1e-4:
			continue
		var h: Dictionary = _mapa.call(de, e / l, l + RAIO[i])
		if h and h.n.dot(e) < 0:
			var falta: float = RAIO[i] - (_x[i] - (de + e / l * h.t)).dot(h.n)
			if falta > 0:
				_x[i] += h.n * falta
				var m := _x[i] - _xa[i] # atrito: o que encosta quase não corre
				_xa[i] = _x[i] - (m - h.n * m.dot(h.n)) * (0.88 if _tq < 1.3 else 0.5)

func _poe_ossos() -> void:
	var I := K.global_transform.affine_inverse()
	var Rt: Basis = _quadro(_x[2] - _x[0], _x[4] - _x[7]) * _g0.Ft.transposed()
	var Rp: Basis = _quadro(_x[1] - _x[0], _x[10] - _x[14]) * _g0.Fp.transposed()
	var G := {hips = Rp * _g0.hips, chest = Rt * _g0.chest, clavicle_L = Rt * _g0.clavicle_L, clavicle_R = Rt * _g0.clavicle_R}
	G.spine = Basis(Rp.get_rotation_quaternion().slerp(Rt.get_rotation_quaternion(), 0.5)) * _g0.spine
	var Rc := _vira(Rt * _d0[2], _x[3] - _x[2]) * Rt
	G.neck = Basis(Rt.get_rotation_quaternion().slerp(Rc.get_rotation_quaternion(), 0.5)) * _g0.neck
	G.head = Rc * _g0.head
	for q in [["upperarm_L", "forearm_L", "hand_L", 4, Rt], ["upperarm_R", "forearm_R", "hand_R", 7, Rt], ["thigh_L", "shin_L", "foot_L", 10, Rp], ["thigh_R", "shin_R", "foot_R", 14, Rp]]:
		var k: int = q[3]
		var A := _vira(q[4] * _d0[k], _x[k + 1] - _x[k]) * (q[4] as Basis)
		var B := _vira(A * _d0[k + 1], _x[k + 2] - _x[k + 1]) * A
		G[q[0]] = A * _g0[q[0]]
		G[q[1]] = B * _g0[q[1]]
		G[q[2]] = (_vira(B * _d0[k + 2], _x[k + 3] - _x[k + 2]) * B if k >= 10 else B) * _g0[q[2]]
	K.set_bone_pose_position(_io.hips, I * _x[0])
	for q in [["hips", ""], ["spine", "hips"], ["chest", "spine"], ["neck", "chest"], ["head", "neck"], ["clavicle_L", "chest"], ["clavicle_R", "chest"], ["upperarm_L", "clavicle_L"], ["forearm_L", "upperarm_L"], ["hand_L", "forearm_L"], ["upperarm_R", "clavicle_R"], ["forearm_R", "upperarm_R"], ["hand_R", "forearm_R"], ["thigh_L", "hips"], ["shin_L", "thigh_L"], ["foot_L", "shin_L"], ["thigh_R", "hips"], ["shin_R", "thigh_R"], ["foot_R", "shin_R"]]:
		var pai: Basis = G[q[1]].transposed() if q[1] else I.basis
		K.set_bone_pose_rotation(_io[q[0]], (pai * (G[q[0]] as Basis)).get_rotation_quaternion())

func levanta() -> void:
	if not caido:
		return
	caido = false
	if _larga:
		_larga.freeze = true
		arma.no.reparent(segura, false)
	acao = {}
	peso_acao = 0.0
	tranco.fill(0.0)
	para()
	_solta()
