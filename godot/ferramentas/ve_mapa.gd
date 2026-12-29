extends SceneTree
# Confere a imagem do mapa: --script res://ferramentas/ve_mapa.gd -- <sai.png> <hora> x y z yaw pitch fov
func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	print(RenderingServer.get_video_adapter_name(), " | ", OS.has_feature("etc2"), " ", RenderingServer.has_os_feature("astc"), " ", RenderingServer.has_os_feature("etc2"), " ", RenderingServer.has_os_feature("bptc"))
	var nv: Dictionary = Nivel.ALTO
	var m := Mundo.new()
	root.add_child(m)
	var t := Time.get_ticks_msec()
	await m.carrega(nv)
	print("carregou em ", Time.get_ticks_msec() - t, " ms; ", (Dados.tex.values()[0] as ImageTexture).get_format())
	m.poe_hora(a[1])
	var c := Camera3D.new()
	var y := float(a[5])
	var p := float(a[6])
	c.near = 0.05
	c.far = nv.longe
	c.fov = float(a[7])
	root.add_child(c)
	var o := Vector3(float(a[2]), float(a[3]), float(a[4]))
	c.look_at_from_position(o, o + Vector3(sin(y) * cos(p), sin(p), cos(y) * cos(p)))
	c.make_current()
	m.olho(c.position, 0, true)
	m.acende(c.position)
	if a.size() > 8: # conta os triângulos em cada folga dos níveis de detalhe
		for x in [1.0, 2.0, 4.0]:
			root.mesh_lod_threshold = x
			await process_frame
			await process_frame
			print("lod ", x, ": ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
		root.mesh_lod_threshold = 1.0
	for i in 2:
		await process_frame
	t = Time.get_ticks_msec()
	await process_frame
	await process_frame
	print("quadro ", (Time.get_ticks_msec() - t) / 2.0, " ms; chamadas ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME))
	root.get_texture().get_image().save_png(a[0])
	quit()
