extends SceneTree
# Mapa de caminhos dos bots: por onde dá para andar, passar agachado, pular e descer, e de que lado cada canto protege. Só muda quando o mapa muda:
#   godot --headless --path godot --script res://ferramentas/rota.gd -- [desenho.png]
# Grava dados/rota.bin (lido por jogo/rota.gd).
const PASSO := 0.5
const X0 := -39.0
const Z0 := -32.0
const NX := 157
const NZ := 129
const LADOS := [Vector2i(1, 0), Vector2i(1, 1), Vector2i(0, 1), Vector2i(-1, 1), Vector2i(-1, 0), Vector2i(-1, -1), Vector2i(0, -1), Vector2i(1, -1)]
var E: PhysicsDirectSpaceState3D
var raio := PhysicsRayQueryParameters3D.new()
var forma := PhysicsShapeQueryParameters3D.new()
var caps := CapsuleShape3D.new()
var chao: StaticBody3D

func _initialize() -> void:
	chao = (load("res://dados/chao.scn") as PackedScene).instantiate()
	chao.collision_layer = 1
	root.add_child(chao)
	for i in 4:
		await physics_frame
	E = root.world_3d.direct_space_state
	raio.hit_from_inside = false
	forma.shape = caps
	_faz()
	quit()

func bate(o: Vector3, d: Vector3) -> Dictionary:
	raio.from = o
	raio.to = o + d
	return E.intersect_ray(raio)

## cabe uma pessoa com os pés em p? alto: 1,78 em pé, 1,25 agachada
func cabe(p: Vector3, alto: float, r := 0.3, sola := 0.43) -> bool:
	caps.radius = r
	caps.height = maxf(2 * r, alto - sola)
	forma.transform = Transform3D(Basis.IDENTITY, p + Vector3(0, sola + caps.height / 2, 0))
	return E.intersect_shape(forma, 1).is_empty()

func _faz() -> void:
	var t0 := Time.get_ticks_msec()
	var P := PackedVector3Array()
	var baixo := PackedByteArray()
	var em := {} # Vector2i -> [nós]
	for j in NZ:
		for i in NX:
			var x := X0 + i * PASSO
			var z := Z0 + j * PASSO
			var y := 9.0
			for k in 12:
				var h := bate(Vector3(x, y, z), Vector3(0, -12, 0))
				if h.is_empty():
					break
				y = h.position.y
				if h.normal.y > 0.7 and y > -0.5:
					var p := Vector3(x, y, z)
					var c := 0 if cabe(p, 1.78) else 1 if cabe(p, 1.25) else 2
					# as quatro beiradas do pé também têm chão: nada de nó pendurado na quina
					var firme := 0
					for d in [Vector2(0.14, 0), Vector2(-0.14, 0), Vector2(0, 0.14), Vector2(0, -0.14)]:
						if bate(p + Vector3(d.x, 0.4, d.y), Vector3(0, -0.85, 0)):
							firme += 1
					if c < 2 and firme >= 3:
						if not em.has(Vector2i(i, j)):
							em[Vector2i(i, j)] = []
						em[Vector2i(i, j)].append(P.size())
						P.append(p)
						baixo.append(c)
				y -= 0.12
	print("cantos possíveis ", P.size(), "  ", Time.get_ticks_msec() - t0, " ms")
	var L := {} # de -> [[para, tipo]] ; 0 anda, 1 pula para subir, 2 desce
	var anda := {}
	for c: Vector2i in em:
		for a: int in em[c]:
			for l in LADOS:
				for b: int in em.get(c + l, []):
					if b <= a:
						continue
					if _liga(P[a], P[b], baixo[a] or baixo[b]):
						anda.get_or_add(a, []).append(b)
						anda.get_or_add(b, []).append(a)
	for c: Vector2i in em:
		for a: int in em[c]:
			for l in LADOS:
				for k in [1, 2]:
					if k == 2 and l.x and l.y:
						continue
					for b: int in em.get(c + l * k, []):
						var dy := P[b].y - P[a].y
						if baixo[a] or baixo[b] or b in anda.get(a, []):
							continue
						if dy > 0.38 and dy < 0.74 and _salta(P[a], P[b]): # sobe com um pulo
							L.get_or_add(a, []).append([b, 1])
						elif dy < -0.38 and dy > -3.8 and _cai(P[a], P[b]):
							L.get_or_add(a, []).append([b, 2])
	# só fica o que se alcança a pé a partir das bases, e de onde se volta
	var J: Dictionary = Dados.json("mapa.json")
	var ini := -1
	var d0 := 1e9
	var at: Array = J.nos.NASCE_ATAQUE_1.at
	for i in P.size():
		var d := P[i].distance_to(Vector3(at[0], at[1], at[2]))
		if d < d0:
			d0 = d
			ini = i
	var vai := func(volta: bool) -> Dictionary:
		var G := {}
		for a in anda:
			G[a] = anda[a].duplicate()
		for a in L:
			for q in L[a]:
				if volta:
					G.get_or_add(q[0], []).append(a)
				else:
					G.get_or_add(a, []).append(q[0])
		var foi := {ini: true}
		var F := [ini]
		while F.size():
			var a: int = F.pop_back()
			for b in G.get(a, []):
				if not foi.has(b):
					foi[b] = true
					F.append(b)
		return foi
	var ida: Dictionary = vai.call(false)
	var volta: Dictionary = vai.call(true)
	var novo := PackedInt32Array()
	novo.resize(P.size())
	novo.fill(-1)
	var Q := PackedVector3Array()
	var B := PackedByteArray()
	for i in P.size():
		if ida.has(i) and volta.has(i):
			novo[i] = Q.size()
			Q.append(P[i])
			B.append(baixo[i])
	var pares := PackedInt32Array()
	for a in anda:
		for b in anda[a]:
			if b > a and novo[a] >= 0 and novo[b] >= 0:
				pares.append_array([novo[a], novo[b]])
	var saltos := PackedInt32Array()
	for a in L:
		for q in L[a]:
			if novo[a] >= 0 and novo[q[0]] >= 0:
				saltos.append_array([novo[a], novo[q[0]], q[1]])
	# de que lado há proteção encostada: baixa (agachado) e alta (em pé)
	var cb := PackedByteArray()
	var ca := PackedByteArray()
	var livre := PackedByteArray() # quanto se enxerga daqui: a média das distâncias em volta, em metros
	for p in Q:
		var x := 0
		var y := 0
		var s := 0.0
		for k in 8:
			var d := Vector3(LADOS[k].x, 0, LADOS[k].y).normalized()
			if bate(p + Vector3(0, 0.75, 0), d * 1.25):
				x |= 1 << k
			var h := bate(p + Vector3(0, 1.5, 0), d * 40)
			var m := p.distance_to(h.position) if h else 40.0
			s += m / 8
			if m < 1.5:
				y |= 1 << k
		cb.append(x)
		ca.append(y)
		livre.append(int(minf(255, s * 6)))
	var f := FileAccess.open("res://dados/rota.bin", FileAccess.WRITE)
	var b := var_to_bytes({p = Q, baixo = B, pares = pares, saltos = saltos, cb = cb, ca = ca, livre = livre})
	f.store_32(b.size())
	f.store_buffer(b.compress(FileAccess.COMPRESSION_ZSTD))
	f.close()
	print("%d cantos, %d ligações, %d saltos e descidas, %d agachado, %d KB, %d ms" % [Q.size(), pares.size() / 2, saltos.size() / 3, Array(B).count(1), FileAccess.get_file_as_bytes("res://dados/rota.bin").size() / 1024, Time.get_ticks_msec() - t0])
	for n in J.nos:
		if n.begins_with("LUGAR") or n.begins_with("BOMBA") or n.begins_with("NASCE"):
			var w := Vector3(J.nos[n].at[0], J.nos[n].at[1], J.nos[n].at[2])
			var m := 1e9
			for p in Q:
				m = minf(m, p.distance_to(w))
			if m > 1.2:
				print("  longe do caminho: ", n, " ", w, " ", snappedf(m, 0.1))
	var a := OS.get_cmdline_user_args()
	if a.size():
		_desenha(a[0], Q, B, saltos, ca)

## dois cantos vizinhos ligados a pé: o corpo passa pelo meio sem encostar e o piso não some
func _liga(a: Vector3, b: Vector3, agacha: bool) -> bool:
	if absf(a.y - b.y) > 0.38:
		return false
	var h := 1.25 if agacha else 1.78
	for k in [0.33, 0.66]:
		var m := a.lerp(b, k)
		var q := bate(Vector3(m.x, maxf(a.y, b.y) + 0.42, m.z), Vector3(0, -1.3, 0))
		if q.is_empty() or q.position.y < minf(a.y, b.y) - 0.38:
			return false
		m.y = q.position.y
		if not cabe(m, h, 0.27, 0.45):
			return false
	return true

func _salta(a: Vector3, b: Vector3) -> bool:
	var m := Vector3(a.x, b.y, a.z)
	return cabe(m, 1.78, 0.27, 0.1) and cabe(m.lerp(b, 0.5), 1.78, 0.27, 0.1) and cabe(b, 1.78, 0.27, 0.1)

func _cai(a: Vector3, b: Vector3) -> bool:
	var m := Vector3(b.x, a.y, b.z)
	if not cabe(m, 1.78, 0.27, 0.3) or not cabe(a.lerp(m, 0.5), 1.78, 0.27, 0.3):
		return false
	var h := bate(m + Vector3(0, 0.3, 0), Vector3(0, -6, 0))
	return not h.is_empty() and absf(h.position.y - b.y) < 0.1

func _desenha(f: String, Q: PackedVector3Array, B: PackedByteArray, saltos: PackedInt32Array, ca: PackedByteArray) -> void:
	var im := Image.create(NX * 6 * 2 + 10, NZ * 6, false, Image.FORMAT_RGB8)
	im.fill(Color(0.08, 0.09, 0.1))
	var em := func(p: Vector3) -> Vector2i:
		return Vector2i(int((p.x - X0) / PASSO) * 6 + (NX * 6 + 10 if p.y > 2.4 else 0), int((p.z - Z0) / PASSO) * 6)
	for i in Q.size():
		var c := Color.from_hsv(0.33 - clampf(fmod(Q[i].y, 3.0) / 3.0, 0, 1) * 0.33, 0.7, 0.75)
		if B[i]:
			c = Color(1, 0, 1)
		im.fill_rect(Rect2i(em.call(Q[i]), Vector2i(5, 5)), c)
	for i in range(0, saltos.size(), 3):
		im.fill_rect(Rect2i(em.call(Q[saltos[i]]) + Vector2i(1, 1), Vector2i(3, 3)), Color(1, 1, 1) if saltos[i + 2] == 1 else Color(0.2, 0.5, 1))
	im.save_png(f)
