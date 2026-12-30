class_name Equipa
extends Node3D
# O que os acessórios fazem no mapa: o ponto do laser, o facho da lanterna, o bipé que abre e a granada que voa e estoura.
const VOA := 46.0 # metros por segundo na saída
const CAI := 9.8
const RAIO := 5.0
var _j: Partida
var _ponto: MeshInstance3D
var _risco: MeshInstance3D
var _bala: MeshInstance3D
var _v := Vector3.ZERO
var _voando := false
var _tempo := 0.0
var _rumo := Vector3.FORWARD
var _acesa := false
var _abre := 0.0

func prepara(j: Partida) -> void:
	_j = j
	for k in 2:
		var o := MeshInstance3D.new()
		if k:
			o.mesh = Efeitos._fita()
		else:
			o.mesh = QuadMesh.new()
		var m := ShaderMaterial.new()
		m.shader = load("res://luz/laser.gdshader")
		m.set_shader_parameter("cara", 1.0 - k)
		m.render_priority = 5
		o.material_override = m
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		o.custom_aabb = AABB(Vector3(-500, -500, -500), Vector3(1000, 1000, 1000))
		o.visible = false
		add_child(o)
		if k:
			_risco = o
		else:
			_ponto = o
	_bala = MeshInstance3D.new()
	var c := CapsuleMesh.new()
	c.radius = 0.02
	c.height = 0.09
	c.radial_segments = 10
	c.rings = 3
	_bala.mesh = c
	var s := ShaderMaterial.new()
	s.shader = load("res://luz/simples.gdshader")
	s.set_shader_parameter("tinta", Vector4(0.55, 0.36, 0.09, 1))
	s.set_shader_parameter("tem", Vector4(0, 0, 0, 0.4))
	s.set_shader_parameter("metal_liso", 0.8)
	_bala.material_override = s
	_bala.visible = false
	add_child(_bala)

func apaga() -> void:
	_voando = false
	for o in [_ponto, _risco, _bala]:
		o.visible = false
	_luz(false)

func _luz(q: bool) -> void:
	if not q and _acesa:
		RenderingServer.global_shader_parameter_set("g_lanterna", Vector4.ZERO)
	_acesa = q

func quadro(dt: float) -> void:
	var a := _j.op.arma
	var ef: Dictionary = _j.arma.ef
	# para onde o cano aponta: na mira e no quadril a bala sai do meio da tela; na corrida e nos gestos, de onde o cano está
	var olho := -_j.cam.global_transform.basis.z
	var cano := a.no.global_transform.basis.x.normalized()
	var reto: bool = _j.acao == "" and not _j.correndo and not _j.abrindo
	_rumo = _rumo.slerp(olho if reto else cano, minf(1, dt * (30.0 if reto else 14.0))).normalized() if _rumo.dot(olho) > -0.9 else olho
	var L: Array = a.raio
	if ef.get("laser", false):
		var de := _lugar(a, L, Vector3(0.30, 0.0, 0.035))
		var h := _j._bate(_j.cam.global_position, _rumo, 120)
		var al := _j.alvos.no_caminho(_j.cam.global_position, _rumo, h.t if h else 120.0)
		var t: float = al.t if al else h.t if h else 120.0
		var fim := _j.cam.global_position + _rumo * (t - 0.03)
		_ponto.visible = t < 119
		_ponto.global_transform = Transform3D(Basis.from_scale(Vector3.ONE * (0.045 + t * 0.013) * minf(1, 60.0 / _j.cam.fov + 0.1)), fim)
		_risco.visible = _j.mira < 0.5 or _j.noite
		var d := fim - de
		var w := d.cross(_j.cam.global_position - de).normalized() * (0.005 + t * 0.0006)
		_risco.global_transform = Transform3D(Basis(d, w, d.cross(w).normalized()), de - w * 0.5)
	else:
		_ponto.visible = false
		_risco.visible = false
	var quer: bool = _j.luz and ef.get("lanterna", false)
	_luz(quer)
	if quer:
		var de := _j.cam.global_position + _j.cam.global_transform.basis * Vector3(0.12, -0.10, -0.15)
		RenderingServer.global_shader_parameter_set("g_lanterna", Vector4(de.x, de.y, de.z, 46.0))
		RenderingServer.global_shader_parameter_set("g_lanterna_d", Vector4(_rumo.x, _rumo.y, _rumo.z, 0))
	if a.pernas:
		_abre = move_toward(_abre, 1.0 if _j.apoiada() else 0.0, dt * 5)
		var k := _abre * _abre * (3 - 2 * _abre)
		a.pernas.rotation.z = lerpf(PI / 2 - 0.06, 0, k)
	if _voando:
		_voa(dt)

func _lugar(a: Operador.Arma, L: Array, padrao: Vector3) -> Vector3:
	var T: Transform3D = (L[0].global_transform if L else a.no.global_transform)
	return _j._pra_cena(Transform3D(T.basis, T * (L[1] if L else padrao))).origin

func lanca() -> void:
	var a := _j.op.arma
	var de := _j._pra_cena(Transform3D(Basis.IDENTITY, a.no.global_transform * a.boca_granada)).origin
	var d := -_j.cam.global_transform.basis.z
	if _j._bate(_j.cam.global_position, d, 0.9): # encostado na parede ela sairia do outro lado
		de = _j.cam.global_position
	_bala.global_position = de
	_v = (d + Vector3(0, 0.035, 0)).normalized() * VOA
	_voando = true
	_tempo = 0.0
	_bala.visible = true
	if a.granada:
		a.granada.visible = false
	_j.fx.fumaca(de, d, 0.4, 0.3, 2.2, 0.9)

func _voa(dt: float) -> void:
	_tempo += dt
	var n := maxi(1, ceili(dt / 0.017))
	for i in n:
		var t := dt / n
		_v.y -= CAI * t
		var p := _bala.global_position
		var d := _v.normalized()
		var l := _v.length() * t
		var h := _j._bate(p, d, l)
		var al := _j.alvos.no_caminho(p, d, h.t if h else l)
		if al or h or _tempo > 6:
			_estoura(p + d * float(al.t if al else h.t if h else 0.0), h.n if h and not al else -d)
			return
		_bala.global_position = p + _v * t
	var d := _v.normalized()
	_bala.global_basis = Basis(Quaternion(Vector3.UP, d))
	if randf() < 0.6:
		_j.fx.fumaca(_bala.global_position, -d, 0.12, 0.10, 0.4, 0.5)

func _estoura(p: Vector3, n: Vector3) -> void:
	_voando = false
	_bala.visible = false
	var d := _j.cam.global_position.distance_to(p)
	_j.fx.explode(p, n)
	_j.fx.impacto(p, n, "concreto", false, Vector3.ONE * 0.25)
	_j.som.explode(p, d)
	_j._treme += clampf(0.9 / maxf(4, d), 0, 0.12)
	var c := p + n * 0.25
	for t in _j.alvos.lista:
		var q: Vector3 = t.o.position + Vector3(0, 1.0, 0)
		var l := c.distance_to(q)
		if t.caido <= 0 and l < RAIO:
			var h := _j._bate(c, (q - c).normalized(), l)
			if not h or h.t > l - 0.4:
				_j._acertou({alvo = t, cabeca = false})
	_j.tela.treino(_j.ganho)
