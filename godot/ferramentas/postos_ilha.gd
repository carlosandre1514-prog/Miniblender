extends SceneTree
# Procura, perto de cada lugar pedido, o ponto mais aberto e plano da ilha para pôr um alvo; escreve a lista para jogo/ilha.gd.
#   godot --headless --path godot --script res://ferramentas/postos_ilha.gd
const PEDIDOS := [["entrada", -7.0, 0.0, 41.8], ["estacionamento", -22.0, 0.0, 50.0], ["escadaria", 5.5, 6.5, 28.6], ["beco", -5.6, 6.5, 25.9], ["feira", -6.0, 13.0, 13.0], ["feira fundo", 14.5, 13.0, 8.0], ["obra", -16.0, 15.2, -6.0], ["obra porta", -9.0, 15.2, -1.0],
	["terraço", 4.0, 21.7, -7.0], ["campinho", 30.0, 23.5, -27.0], ["campinho gol", 17.0, 23.5, -18.0], ["mirante", 45.0, 23.5, -20.0], ["caixa", 9.0, 23.5, -20.0], ["bairro", -42.0, 2.0, 26.0], ["ladeira", 40.0, 6.0, 30.0], ["trilha", 52.6, 17.0, 1.0]]

func _initialize() -> void:
	var m := Ilha.new()
	root.add_child(m)
	m.J = Dados.json(Ilha.I + "mapa.json")
	m._abre_sondas()
	m.malhas = Dados.cena(Ilha.I + "mapa")
	m._colide()
	m.add_child(m.chao)
	for i in 3:
		await physics_frame
	var e := root.get_world_3d().direct_space_state
	var raio := func(a: Vector3, b: Vector3) -> Vector3:
		var h := e.intersect_ray(PhysicsRayQueryParameters3D.create(a, b, 3))
		return h.position if h else b
	for q: Array in PEDIDOS:
		var melhor := [-1.0, Vector3.ZERO]
		for x in range(-7, 8):
			for z in range(-7, 8):
				var p := Vector3(q[1] + x * 0.6, q[2] + 1.6, q[3] + z * 0.6)
				var c: Vector3 = raio.call(p, p - Vector3(0, 4, 0))
				if absf(c.y - q[2]) > (1.6 if q[0] == "trilha" else 0.4):
					continue
				var plano := true
				for g in 8:
					var a := g * TAU / 8
					var o := c + Vector3(cos(a), 0, sin(a)) * 0.45 + Vector3(0, 0.5, 0)
					var k: Vector3 = raio.call(o, o - Vector3(0, 1.5, 0))
					plano = plano and absf(k.y - c.y) < (0.24 if q[0] == "trilha" else 0.09)
				if not plano:
					continue
				var s := 0.0
				var perto := 99.0
				for g in 24:
					var a := g * TAU / 24
					var o := c + Vector3(0, 1.1, 0)
					var l: float = o.distance_to(raio.call(o, o + Vector3(cos(a), 0, sin(a)) * 18))
					s += l / 24
					perto = minf(perto, l)
				if perto < 0.9:
					continue
				s -= 0.5 * Vector2(x, z).length() * 0.6
				if s > melhor[0]:
					melhor = [s, c]
		print("[%.1f, %.1f, %.2f], # %s, aberto %.1f m" % [melhor[1].x, melhor[1].z, melhor[1].y, q[0], melhor[0]])
	quit()
