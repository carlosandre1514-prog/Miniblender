extends SceneTree
# Confere o operador no mapa: -- <sai.png> <arma> <estado> <hora> x z yaw [clipe tempo] ; estado "eu" = primeira pessoa
func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	var a := OS.get_cmdline_user_args()
	var nv: Dictionary = Nivel.ALTO.duplicate()
	nv.viva = 512
	var m := Mundo.new()
	root.add_child(m)
	Dados.tex["ruido"] = Dados.ruido()
	await m.carrega(nv)
	m.poe_hora(a[3])
	var op := Operador.new()
	root.add_child(op)
	await op.carrega(nv)
	var info: Dictionary = Dados.json("mov/arma_%s.json" % a[1]).info
	await op.abre_arma(info, nv)
	op.poe_arma(a[1])
	var p := Vector3(float(a[4]), 0, float(a[5]))
	var y := float(a[6])
	var eu := a[2] == "eu" or a[2] == "eumira"
	op.position = p
	op.rotation.y = y
	op.estado = "mira" if eu else a[2]
	op.anda_com("Mirar" if op.estado == "mira" else "Arma baixa" if op.estado != "corre" else "Correr com arma")
	op.visao(eu)
	var P: Array = op.arma.J.olho
	op.lugar = Vector3(0.1, -0.165, 0.24)
	op.giro = giro_arma(3, 1, -3)
	if a[2] == "eumira":
		op.lugar = Vector3(0, -P[1], -P[0])
		op.giro = giro_arma(0, 0, 0)
	for i in 40:
		op.quadro(1.0 / 30)
	if a.size() > 8:
		op.faz("x", a[7])
		for i in int(float(a[8]) * 60):
			op.quadro(1.0 / 60)
	var c := Camera3D.new()
	c.near = 0.05
	c.far = 420
	root.add_child(c)
	c.cull_mask = 3
	if eu:
		c.fov = 50.0 if a[2] == "eumira" else 74.0
		var o := p + Vector3(0, 1.65, 0)
		c.look_at_from_position(o, o + Vector3(sin(y), 0, cos(y)))
		op.segura.global_transform = c.global_transform * op.camera_dos_bracos.affine_inverse()
		op.abertura(Vector4(1, tan(deg_to_rad(c.fov / 2)) / tan(deg_to_rad((50.0 if a[2] == "eumira" else 60.0) / 2)), 0, 0))
	else:
		c.fov = 40
		var alvo := p + Vector3(0, 1.0, 0)
		c.look_at_from_position(alvo + Vector3(sin(y + 0.75), 0.18, cos(y + 0.75)) * 2.9, alvo)
		op.segura.global_transform = op.global_transform
	c.make_current()
	m.olho(c.position, 0, true)
	m.acende(c.position)
	m.segue_sombra(p)
	var S := m.sonda(p + Vector3(0, 1, 0))
	var k := 2.2 if eu else 1.8
	for i in 6:
		S[i] *= k
	var r := m.reflexo(p + Vector3(0, 1, 0), 0)
	op.ilumina(S, r, Vector3(0, m.nivel_do_reflexo(), 1.0), Vector4(0, 0, 0, 0))
	RenderingServer.render_loop_enabled = true
	for i in 3:
		await process_frame
	root.get_texture().get_image().save_png(a[0])
	quit()

static func giro_arma(y: float, p: float, r: float) -> Quaternion:
	return Quaternion.from_euler(Vector3(deg_to_rad(-p), deg_to_rad(y), deg_to_rad(r))) * Quaternion(0, -0.70710678, 0, 0.70710678)
