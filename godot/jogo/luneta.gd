class_name Luneta
extends Node
# Luneta de verdade: outra câmera olha pelo cano, com o aumento da luneta, e a imagem dela aparece no vidro.
const FOLGA := 1.12
const ABRE := 0.345
var _vps: Array[SubViewport] = [] # a imagem grande, para mirar, e a pequena, para quando a arma está de lado
var _cams: Array[Camera3D] = []
var mat: ShaderMaterial
var foco: ColorRect
var _discos := {}
var _vai := Vector2.ZERO
var _brilho := 1.0
var _foi := false
var _vez := 0
var _usa := 1
var _lado := 640
var _borracha: ShaderMaterial
var _leve := false

## até onde se enxerga pela lente, que muda com o mapa
func alcanca(m: float) -> void:
	for c in _cams:
		c.far = m

func prepara(nv: Dictionary, camada: CanvasLayer) -> void:
	_lado = nv.luneta
	_leve = nv.id == "baixo"
	for k in [1, 3 if _leve else 2]:
		var vp := SubViewport.new()
		vp.size = Vector2i(_lado / k, _lado / k)
		vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		vp.msaa_3d = Viewport.MSAA_DISABLED
		vp.positional_shadow_atlas_size = 0
		vp.mesh_lod_threshold = nv.lod
		vp.handle_input_locally = false
		vp.gui_disable_input = true
		add_child(vp)
		var cam := Camera3D.new()
		cam.near = 0.05
		cam.far = nv.longe
		cam.cull_mask = 1
		vp.add_child(cam)
		_vps.append(vp)
		_cams.append(cam)
	mat = ShaderMaterial.new()
	mat.shader = load("res://luz/lente.gdshader")
	mat.set_shader_parameter("t_vista", _vps[1].get_texture())
	foco = ColorRect.new()
	foco.set_anchors_preset(Control.PRESET_FULL_RECT)
	foco.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var f := ShaderMaterial.new()
	f.shader = load("res://luz/foco.gdshader")
	f.set_shader_parameter("macio", 0.0 if _leve else 1.0)
	foco.material = f
	foco.visible = false
	camada.add_child(foco)

## a lente, a parede de dentro da ocular e a borracha entram na arma, do lado do olho
func poe(a: Operador.Arma) -> void:
	var nome := qual(a)
	for k in _discos: # a mira que saiu da arma leva o vidro dela
		if _discos[k].get_parent() == a.no:
			_discos[k].visible = k == nome
	if not a.info.has("lente") or _discos.has(nome):
		return
	var x: float = a.info.lente[0]
	var y: float = a.info.lente[1]
	var r: float = a.info.lente[2]
	var P := PackedVector3Array([Vector3(x, y, 0)])
	var U := PackedVector2Array([Vector2.ZERO])
	var I := PackedInt32Array()
	for i in 65:
		var g := i / 64.0 * TAU
		P.append(Vector3(x, y + sin(g) * r, cos(g) * r))
		U.append(Vector2(cos(g), sin(g)))
		if i:
			I.append_array([0, i, i + 1])
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	A[Mesh.ARRAY_VERTEX] = P
	A[Mesh.ARRAY_TEX_UV] = U
	A[Mesh.ARRAY_INDEX] = I
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
	var d := MeshInstance3D.new()
	d.name = "vidro_da_luneta"
	d.mesh = m
	d.material_override = mat
	var x0: float = a.info.ocular[0]
	var r0: float = a.info.ocular[1] * 0.972
	var R: float = a.info.ocular[2] if a.info.ocular.size() > 2 else r0 * 1.28
	var perfil := [[r * 0.985, x - x0], [r0 * 0.985, 0.003], [r0, -0.003], [r0 + 0.001, -0.0042], [R - 0.0014, -0.0045], [R - 0.0003, -0.0036], [R, -0.002], [R, 0.0075], [R - 0.0012, 0.009], [r0, 0.0095]]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 48:
		for k in perfil.size() - 1:
			var t := Vector2(perfil[k + 1][1] - perfil[k][1], perfil[k + 1][0] - perfil[k][0]).normalized()
			var lado := -1.0 if k < 2 or k > 6 or t.x + t.y <= 0 else 1.0
			var q := []
			var n := []
			for e in [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]:
				var g: float = e[0] / 48.0 * TAU
				q.append(Vector3(x0 + perfil[e[1]][1], y + sin(g) * perfil[e[1]][0], cos(g) * perfil[e[1]][0]))
				n.append(Vector3(-t.y, sin(g) * t.x, cos(g) * t.x) * lado) # redonda em volta, com quina de um anel para o outro
			for j in [0, 1, 2, 0, 2, 3]:
				st.set_normal(n[j])
				st.add_vertex(q[j])
	var b := MeshInstance3D.new()
	b.mesh = st.commit()
	_borracha = ShaderMaterial.new()
	_borracha.shader = load("res://luz/borracha.gdshader")
	_borracha.set_shader_parameter("tinta", Vector4(0.0033, 0.0036, 0.0041, 1))
	_borracha.set_shader_parameter("tem", Vector4(0, 0, 0, 0.74))
	_borracha.set_shader_parameter("t_sombra", Dados.tex.get("sombra"))
	b.material_override = _borracha
	d.add_child(b)
	a.no.add_child(d)
	for o in [d, b]:
		o.layers = 2
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		o.custom_aabb = AABB(Vector3(-3, -3, -3), Vector3(6, 6, 6))
	a.mats.append(_borracha)
	_discos[nome] = d

static func qual(a: Operador.Arma) -> String:
	return a.id + " " + str(a.info.get("ac", {}).get("mira", ""))

## quanto o olho fica atrás do ponto de mira para a lente encher a tela na medida certa
static func recuo(a: Operador.Arma) -> float:
	return a.nos.soquete_mira.position.x - (a.info.lente[0] - a.info.lente[2] / ABRE)

## o balanço da vista empurra a sombra; ao encostar o olho, um brilho corre pelo vidro
func anda(dt: float, gx: float, gy: float, mirando: bool, tranco: float) -> void:
	var k := minf(1, dt * 9)
	_vai += (Vector2(clampf(gx * 1.1, -0.34, 0.34), clampf(gy * 1.1 - tranco * 0.09, -0.34, 0.34)) - _vai) * k
	if mirando and not _foi:
		_brilho = 0.0
	_foi = mirando
	_brilho = minf(1, _brilho + dt * 2.4)

## olho: câmera do jogo. bracos: onde a câmera vê a arma (com a abertura da arma, em graus). mira: 0 a 1
func quadro(olho: Camera3D, a: Operador.Arma, mira: float, abre: float, primeira: bool) -> void:
	var d: MeshInstance3D = _discos.get(qual(a)) if a and a.info.has("lente") else null
	for k in _discos:
		_discos[k].visible = _discos[k] == d and primeira
	var fora := mira if d and primeira else 0.0
	foco.visible = fora > 0.02
	if not d or not primeira:
		for vp in _vps:
			vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
		return
	var t: float = a.info.luneta
	var M := d.global_transform
	# de lado o vidro é pequeno na tela: basta a imagem pequena, refeita de vez em quando
	_vez += 1
	var q := 0 if mira > 0 else 1
	if q != _usa:
		_usa = q
		mat.set_shader_parameter("t_vista", _vps[q].get_texture())
		_vez = 0
	if mira > 0 or _vez % (4 if _leve else 2) == 0:
		var cam := _cams[q]
		var X := M.basis.x.normalized()
		var Y := M.basis.y.normalized()
		var Z := M.basis.z.normalized()
		var g := Basis(Z, Y, -X).orthonormalized().get_rotation_quaternion()
		cam.global_transform = Transform3D(Basis(g.slerp(olho.global_transform.basis.get_rotation_quaternion(), mira)), olho.global_position)
		cam.cull_mask = 17 if a.info.get("termica", false) else 1
		cam.fov = rad_to_deg(2 * atan(ABRE * FOLGA / t))
		_vps[q].render_target_update_mode = SubViewport.UPDATE_ONCE
	var I := M.affine_inverse()
	var e := I * olho.global_position
	var f := (I.basis * -olho.global_transform.basis.z).normalized()
	var x: float = a.info.lente[0]
	var y: float = a.info.lente[1]
	var r: float = a.info.lente[2]
	mat.set_shader_parameter("dist", maxf(0.2, (x - e.x) / r))
	mat.set_shader_parameter("olho", Vector2(e.z / r, (e.y - y) / r))
	mat.set_shader_parameter("frente", Vector2(f.z, f.y) / maxf(0.05, f.x))
	mat.set_shader_parameter("vai", _vai)
	mat.set_shader_parameter("mira", mira)
	mat.set_shader_parameter("mil", 0.001 * t / ABRE)
	mat.set_shader_parameter("tipo", a.info.get("reticulo", 0))
	mat.set_shader_parameter("brilho", _brilho)
	mat.set_shader_parameter("capa", Operador.cor(a.info.get("capa", "#9a6bff")))
	var tela := olho.get_viewport().get_visible_rect().size
	mat.set_shader_parameter("largo", maxf(1, 620.0 / tela.y))
	var s := foco.material as ShaderMaterial
	s.set_shader_parameter("forca", fora)
	s.set_shader_parameter("aspecto", tela.x / tela.y)
	s.set_shader_parameter("raio", ABRE / tan(deg_to_rad(abre / 2)))

func visao(v: Vector4) -> void:
	mat.set_shader_parameter("visao", v)
