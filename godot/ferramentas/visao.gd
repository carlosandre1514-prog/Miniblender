extends SceneTree
# Descobre o que dá para ver de cada canto do mapa, para o jogo nem desenhar o que está atrás das paredes. Uso:
#   godot --headless --path godot --script res://ferramentas/visao.gd -- prepara <pasta>
#   gcc -O3 -march=native -ffast-math -pthread -o <pasta>/raios godot/ferramentas/raios.c -lm
#   <pasta>/raios <pasta>/cena.bin <pasta>/conta.bin 300000 4
#   godot --headless --path godot --script res://ferramentas/visao.gd -- junta <pasta>
const CELA := Vector3(2, 1.5, 2)
const DE := Vector3(-39, 0, -32)
const N := Vector3i(39, 6, 32)
const FINO := 0.5
var a: PackedStringArray

func _initialize() -> void:
	a = OS.get_cmdline_user_args()
	if a[0] == "junta":
		_junta()
	else:
		await _prepara()
	quit()

## tudo que o lançador de raios precisa: triângulos com o número do bloco e os pontos por onde a câmera passa, por cela
func _prepara() -> void:
	var chao: Node3D = (load("res://dados/chao.scn") as PackedScene).instantiate()
	chao.collision_layer = 1
	root.add_child(chao)
	var malhas: Node3D = (load("res://dados/mapa.scn") as PackedScene).instantiate()
	await physics_frame
	await physics_frame
	var V := PackedVector3Array()
	var I := PackedInt32Array()
	var i := 0
	for o: MeshInstance3D in malhas.get_children():
		var sh := (o.mesh.surface_get_material(0) as ShaderMaterial).shader
		# grade, planta e vidro não tapam o que está atrás; e há peças que se veem pelos dois lados
		var marca := i | (0 if sh.resource_path.ends_with("mapa.gdshader") else 1 << 16) | (1 << 17 if "cull_disabled" in sh.code else 0)
		for s in o.mesh.get_surface_count():
			var A := o.mesh.surface_get_arrays(s)
			var P: PackedVector3Array = o.transform * (A[Mesh.ARRAY_VERTEX] as PackedVector3Array)
			for x in A[Mesh.ARRAY_INDEX]:
				V.append(P[x])
			for x in A[Mesh.ARRAY_INDEX].size() / 3:
				I.append(marca)
		i += 1
	var celas := _celas()
	var K := celas.keys()
	K.sort()
	var ini := PackedInt32Array([0])
	var Q := PackedVector3Array()
	for k in K:
		Q.append_array(PackedVector3Array(celas[k]))
		ini.append(Q.size())
	var f := FileAccess.open(a[1] + "/cena.bin", FileAccess.WRITE)
	f.store_buffer(PackedInt32Array([I.size(), i, K.size(), Q.size()]).to_byte_array())
	f.store_buffer(V.to_byte_array())
	f.store_buffer(I.to_byte_array())
	f.store_buffer(PackedInt32Array(K).to_byte_array())
	f.store_buffer(ini.to_byte_array())
	f.store_buffer(Q.to_byte_array())
	f.close()
	malhas.free()
	print(I.size(), " triângulos em ", i, " blocos; ", K.size(), " celas com ", Q.size(), " pontos; ", Time.get_ticks_msec(), " ms")

func _livre(e: PhysicsDirectSpaceState3D, p: Vector3, q: Vector3) -> bool:
	var r := PhysicsRayQueryParameters3D.create(p, q, 1)
	r.hit_back_faces = true
	return e.intersect_ray(r).is_empty()

## por onde a câmera passa: anda pelo chão a partir das bases e, de cada passo, olha até onde a câmera de trás alcança
func _celas() -> Dictionary:
	var e := root.world_3d.direct_space_state
	var J: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://dados/mapa.json"))
	var chao := func(x: float, z: float, y: float) -> float:
		var r := PhysicsRayQueryParameters3D.create(Vector3(x, y, z), Vector3(x, y - 12, z), 1)
		var h := e.intersect_ray(r)
		return h.position.y if h and absf(h.normal.y) > 0.5 else -99.0
	var foi := {}
	var L := []
	for k: String in J.nos:
		if k.begins_with("NASCE") or k.begins_with("LUGAR") or k.begins_with("BOMBA"):
			var at: Array = J.nos[k].at
			var x := roundf(at[0] / FINO) * FINO
			var z := roundf(at[2] / FINO) * FINO
			var y: float = chao.call(x, z, at[1] + 1.0)
			if y > -50:
				L.append(Vector3(x, y, z))
	var h := 0
	while h < L.size():
		var p: Vector3 = L[h]
		h += 1
		var k := Vector3i(roundi(p.x / FINO), roundi(p.y / 0.4), roundi(p.z / FINO))
		if foi.has(k):
			continue
		foi[k] = p
		for d: Vector2 in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1)]:
			var x := p.x + d.x * FINO
			var z := p.z + d.y * FINO
			if absf(x) > 39 or absf(z) > 32 or not _livre(e, p + Vector3(0, 0.6, 0), Vector3(x, p.y + 0.6, z)) or not _livre(e, p + Vector3(0, 1.1, 0), Vector3(x, p.y + 1.1, z)):
				continue
			var y: float = chao.call(x, z, p.y + 1.2) # sobe pulando até um metro e pouco; desce de qualquer altura
			if y > -50 and not foi.has(Vector3i(roundi(x / FINO), roundi(y / 0.4), roundi(z / FINO))):
				L.append(Vector3(x, y, z))
	var celas := {}
	var poe := func(p: Vector3) -> void:
		var c := Vector3i(((p - DE) / CELA).floor())
		if c.x < 0 or c.y < 0 or c.z < 0 or c.x >= N.x or c.y >= N.y or c.z >= N.z:
			return
		var k := (c.y * N.z + c.z) * N.x + c.x
		if not celas.has(k):
			celas[k] = []
		if celas[k].size() < 40 and not celas[k].any(func(q): return q.distance_squared_to(p) < 0.12):
			celas[k].append(p)
	for p: Vector3 in foi.values():
		for y in [1.15, 1.65, 2.35]:
			if _livre(e, p + Vector3(0, 0.9, 0), p + Vector3(0, y, 0)):
				poe.call(p + Vector3(0, y, 0))
		var o := p + Vector3(0, 1.55, 0)
		for i in 12:
			for el in [-20.0, 12.0, 48.0]:
				var d := Vector3(cos(i * TAU / 12) * cos(deg_to_rad(el)), sin(deg_to_rad(el)), sin(i * TAU / 12) * cos(deg_to_rad(el)))
				var r := e.intersect_ray(PhysicsRayQueryParameters3D.create(o, o + d * 2.6, 1))
				var t: float = o.distance_to(r.position) - 0.12 if r else 2.6
				while t > 0.4:
					poe.call(o + d * t)
					t -= 0.7
	return celas

func _junta() -> void:
	var n: int = (load("res://dados/mapa.scn") as PackedScene).instantiate().get_child_count()
	var f := FileAccess.open(a[1] + "/cena.bin", FileAccess.READ)
	var cab := f.get_buffer(16).to_int32_array()
	f.seek(16 + 40 * cab[0])
	var K := f.get_buffer(4 * cab[2]).to_int32_array()
	f.close()
	var conta := FileAccess.get_file_as_bytes(a[1] + "/conta.bin")
	var T := {}
	for i in K.size():
		T[K[i]] = i * n
	var um := (n + 7) / 8
	var idx := PackedInt32Array()
	idx.resize(N.x * N.y * N.z)
	idx.fill(-1)
	var B := PackedByteArray()
	var soma := 0
	var iguais := {}
	for k in T:
		var b := PackedByteArray()
		b.resize(um)
		var quantos := PackedInt32Array()
		quantos.resize(n)
		var c := Vector3i(k % N.x, k / (N.x * N.z), k / N.x % N.z)
		for d: Vector3i in [Vector3i.ZERO, Vector3i(1, 0, 0), Vector3i(-1, 0, 0), Vector3i(0, 0, 1), Vector3i(0, 0, -1), Vector3i(0, 1, 0), Vector3i(0, -1, 0)]: # a cela e as vizinhas, para nada piscar na divisa
			var j := c + d
			if j.x < 0 or j.y < 0 or j.z < 0 or j.x >= N.x or j.y >= N.y or j.z >= N.z:
				continue
			var de: int = T.get((j.y * N.z + j.z) * N.x + j.x, -1)
			if de >= 0:
				for i in n:
					quantos[i] += conta.decode_u16(2 * (de + i))
		for i in n:
			if quantos[i] > 2: # um ou dois raios em milhões: ninguém percebe
				b[i >> 3] |= 1 << (i & 7)
		for x in b:
			for q in 8:
				soma += (x >> q) & 1
		var s := b.hex_encode()
		if not iguais.has(s):
			iguais[s] = B.size() / um
			B.append_array(b)
		idx[k] = iguais[s]
	f = FileAccess.open_compressed("res://dados/visao.bin", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD)
	for x in [n, um, N.x, N.y, N.z, B.size() / um]:
		f.store_32(x)
	f.store_buffer(idx.to_byte_array())
	f.store_buffer(B)
	f.close()
	print(T.size(), " celas, ", iguais.size(), " diferentes; em média ", snappedf(float(soma) / T.size(), 0.1), " de ", n, " blocos; ", FileAccess.get_file_as_bytes("res://dados/visao.bin").size() / 1024, " KB")
