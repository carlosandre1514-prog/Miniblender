extends SceneTree
# Confere dados/visao.bin: em lugares sorteados, a imagem com só os blocos da lista tem que ser igual à imagem com o mapa todo.
# Uso, com tela: godot --path godot --script res://ferramentas/ve_visao.gd -- <quantos> <semente>
var m: Mundo
var c: Camera3D

func _imagem() -> PackedByteArray:
	RenderingServer.render_loop_enabled = true
	await process_frame
	await process_frame
	var im := root.get_texture().get_image()
	im.convert(Image.FORMAT_RGB8)
	return im.get_data()

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	seed(int(a[1]))
	Nivel.alivia()
	m = Mundo.new()
	root.add_child(m)
	await m.carrega(Nivel.BAIXO)
	m.poe_hora("dia")
	root.mesh_lod_threshold = 1.7
	c = Camera3D.new()
	c.near = 0.05
	c.far = 150
	c.fov = 74
	root.add_child(c)
	c.make_current()
	await physics_frame
	await physics_frame
	var e := root.world_3d.direct_space_state
	var bate := func(p: Vector3, q: Vector3) -> Dictionary: return e.intersect_ray(PhysicsRayQueryParameters3D.create(p, q, 1))
	var L := []
	for k: String in m.J.nos:
		if k.begins_with("NASCE") or k.begins_with("LUGAR") or k.begins_with("BOMBA"):
			L.append(m.J.nos[k].at)
	var pior := 0.0
	var ruins := 0
	var fora := 0
	var soma := [0, 0, 0, 0]
	for i in int(a[0]):
		var at: Array = L[randi() % L.size()]
		var p := Vector3(at[0], at[1] + 1.0, at[2])
		for k in 60: # passeia ao acaso
			var d := Vector3(randf() - 0.5, 0, randf() - 0.5).normalized() * 0.7
			if bate.call(p, p + d * 1.4).is_empty():
				var h: Dictionary = bate.call(p + d, p + d - Vector3(0, 3, 0))
				if h:
					p = h.position + Vector3(0, 1.0, 0)
		var o := p + Vector3(0, [0.15, 0.65, 1.3][i % 3], 0)
		if i % 2: # câmera de trás
			var d := Vector3(randf() - 0.5, randf_range(-0.2, 0.45), randf() - 0.5).normalized()
			var h: Dictionary = bate.call(o, o + d * 2.55)
			o += d * ((o.distance_to(h.position) - 0.2) if h else 2.35)
		var y := randf() * TAU
		c.look_at_from_position(o, o + Vector3(sin(y), randf_range(-0.3, 0.3), cos(y)))
		m.olho(o, 0, true)
		m.ve(o)
		if m._cela < 0: # canto sem lista mostra tudo: não há o que conferir
			fora += 1
			continue
		var x := await _imagem()
		soma[0] += RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
		soma[1] += RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
		m.mostra(false)
		m.mostra(true)
		var z := await _imagem()
		soma[2] += RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
		soma[3] += RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
		var dif := 0
		for k in range(0, x.size(), 3):
			if absi(x[k] - z[k]) + absi(x[k + 1] - z[k + 1]) + absi(x[k + 2] - z[k + 2]) > 24:
				dif += 1
		var f := 300.0 * dif / x.size()
		pior = maxf(pior, f)
		if f > 0.15:
			ruins += 1
			print("  diferente %.2f%% em %s olhando %d°" % [f, o.snappedf(0.01), rad_to_deg(y)])
	var n := maxi(int(a[0]) - fora, 1)
	print("%d lugares com lista (%d sem), %d diferentes, pior %.2f%%; com a lista: %d desenhos e %d mil triângulos; sem: %d e %d mil" % [n, fora, ruins, pior, soma[0] / n, soma[1] / n / 1000, soma[2] / n, soma[3] / n / 1000])
	quit()
