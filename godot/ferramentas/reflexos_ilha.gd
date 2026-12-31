extends SceneTree
# Fotografa a ilha para os seis lados em cada ponto de reflexo e em cada hora, com a luz crua, e diz qual reflexo vale em cada lugar do piso.
# Precisa de tela (ou xvfb). Depois, ferramentas/mapa/morro/reflexos.py borra e guarda em dados/ilha/luz.
#   godot --path godot --script res://ferramentas/reflexos_ilha.gd -- <pasta das fotos>
const PONTOS := [Vector3(0.4, 1.6, 46), Vector3(1, 8.1, 27.4), Vector3(1, 14.6, 12), Vector3(-13, 16.8, -2), Vector3(1.4, 18.1, -7.35), Vector3(20, 25.1, -17), Vector3(47.5, 25.1, -18.4), Vector3(-41, 3.7, 30), Vector3(40, 8, 30)]
const COBERTO := 4 # o ponto dentro do prédio serve para qualquer lugar fechado
const LADOS := [[Vector3.RIGHT, Vector3.UP], [Vector3.LEFT, Vector3.UP], [Vector3.UP, Vector3.FORWARD], [Vector3.DOWN, Vector3.FORWARD], [Vector3.BACK, Vector3.UP], [Vector3.FORWARD, Vector3.UP]]
const T := 256

func _initialize() -> void:
	var para: String = OS.get_cmdline_user_args()[0] + "/"
	DirAccess.make_dir_recursive_absolute(para)
	for n in ["ilha_casa", "ilha_chao", "ilha_pedra", "ilha_folha", "ilha_arame", "ilha_luz", "domo_mar"]:
		var s: Shader = load("res://luz/%s.gdshader" % n)
		var i := s.code.find("#include")
		s.code = s.code.left(i) + "#define CRU\n" + s.code.substr(i)
	var m := Ilha.new()
	root.add_child(m)
	await m.carrega(Nivel.ALTO)
	var vps: Array[SubViewport] = []
	for l in LADOS:
		var v := SubViewport.new()
		v.size = Vector2i(T, T)
		v.own_world_3d = false
		v.positional_shadow_atlas_size = 0
		v.mesh_lod_threshold = 1.0
		v.msaa_3d = Viewport.MSAA_2X
		var c := Camera3D.new()
		c.fov = 90
		c.near = 0.05
		c.far = 600
		v.add_child(c)
		root.add_child(v)
		vps.append(v)
	for h in m.horas:
		m.poe_hora(h)
		for o in m._halos:
			o.visible = false
		for i in PONTOS.size():
			m.ve(PONTOS[i])
			m.olho(PONTOS[i], 0.0, true)
			for k in 6:
				(vps[k].get_child(0) as Camera3D).look_at_from_position(PONTOS[i], PONTOS[i] + LADOS[k][0], LADOS[k][1])
				vps[k].render_target_update_mode = SubViewport.UPDATE_ONCE
			await process_frame
			await RenderingServer.frame_post_draw
			for k in 6:
				vps[k].get_texture().get_image().save_png(para + "%s_%d_%d.png" % [h, i, k])
	# de qual ponto é o reflexo de cada lugar: o mais perto que ele enxerga
	for k in 3:
		await physics_frame
	var e := root.get_world_3d().direct_space_state
	var livre := func(a: Vector3, b: Vector3) -> bool: return e.intersect_ray(PhysicsRayQueryParameters3D.create(a, b, 1)).is_empty()
	var qual := PackedByteArray()
	var conta := []
	conta.resize(PONTOS.size())
	conta.fill(0)
	for z in m._nz:
		for x in m._nx:
			for i in range(m._col[z * m._nx + x], m._col[z * m._nx + x + 1]):
				var p := Vector3(-100 + x * Ilha.GRADE, m._alt[i] + 1.3, -90 + z * Ilha.GRADE)
				var ordem := range(PONTOS.size())
				var dist := PONTOS.map(func(q): return Vector2(q.x - p.x, q.z - p.z).length() + 2.5 * absf(q.y - p.y))
				ordem.sort_custom(func(a, b): return dist[a] < dist[b])
				var fechado: bool = not livre.call(p, p + Vector3(0, 4.5, 0))
				var c := -1
				for j in ordem:
					if (j == COBERTO) == fechado and livre.call(p, PONTOS[j]):
						c = j
						break
				if c < 0:
					c = COBERTO if fechado else ordem.filter(func(j): return j != COBERTO)[0]
				qual.append(c)
				conta[c] += 1
	var f := FileAccess.open_compressed(Dados.D + Ilha.I + "luz/reflexos_mapa.bin", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD)
	f.store_buffer(qual)
	f.close()
	print("lugares por reflexo: ", conta)
	quit()
