extends SceneTree
# Confere a imagem da ilha: --script res://ferramentas/ve_ilha.gd -- <pasta de saída> <nível> <hora[,hora]> nome:x,y,z,yaw,pitch,fov ...
func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	var nv: Dictionary = Nivel.TODOS[a[1]]
	if nv.id == "baixo":
		Nivel.alivia()
	var t := Time.get_ticks_msec()
	var m := Ilha.new()
	root.add_child(m)
	await m.carrega(nv)
	print("carregou em ", Time.get_ticks_msec() - t, " ms")
	if OS.get_environment("TESTA"): # mostra uma conta do meio do material no lugar da cor. Ex.: TESTA="COLOR.rgb"
		for s in m.mats:
			var k: String = s.shader.code
			if "liso =" in k and not "x_testa" in k:
				s.shader.code = k.replace("ALBEDO = saida(", "vec3 x_testa = saida(").replace("-VERTEX.z);", "-VERTEX.z); ALBEDO = tela(max(vec3(0.), " + OS.get_environment("TESTA") + "));")
	var c := Camera3D.new()
	c.near = 0.05
	c.far = nv.longe
	root.add_child(c)
	c.make_current()
	root.mesh_lod_threshold = Nivel.folga(nv, root.size.x)
	for h in a[2].split(","):
		m.poe_hora(h)
		for i in range(3, a.size()):
			var n := a[i].get_slice(":", 0)
			var q := a[i].get_slice(":", 1).split_floats(",")
			var o := Vector3(q[0], q[1], q[2])
			c.fov = q[5]
			c.look_at_from_position(o, o + Vector3(sin(q[3]) * cos(q[4]), sin(q[4]), cos(q[3]) * cos(q[4])))
			m.olho(o, 0, true)
			m.acende(o)
			m.ve(o)
			for k in 3:
				await process_frame
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_png("%s/%s_%s.png" % [a[0], n, h])
			print(n, " ", h, ": ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " triângulos, ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " chamadas, abertura ", snappedf(m.expo, 0.01))
	quit()
