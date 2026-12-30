extends SceneTree
# Monta os dados do jogo a partir do que saiu do jogo do navegador (ferramentas/godot). Uso:
#   godot --headless --path godot --script res://ferramentas/monta.gd -- <pasta> [mapa] [operador] [armas] [movimentos] [luz] [resto] [sons]
#   só os sons gravados: … -- . gravados
## o nome de cada arma no jogo, sempre de arma, nunca de bicho: o militar, quando existe, ou o tipo e o calibre. Glock, MP5, UMP, Remington e
## Rossi são marca de fabricante. L131A1, L74A1 e L115A3 são os nomes do exército britânico para a Glock 17, a Remington 870 e a AWM; M1892 é
## o modelo de 1892 da carabina de alavanca. Os mesmos nomes estão gravados no metal (ferramentas/godot/gravacao)
const NOMES := {m4a1mk2 = "M4A1", akm = "AK-47", parafal = "ParaFAL", scarl = "MK16", awm = "L115A3", glock17 = "L131A1", mp5a3 = "SMG-9", ump45 = "SMG-45", rem870 = "L74A1", puma = "M1892"}
const D := "res://dados/"
var S := ""
var bruto: PackedByteArray

func _init() -> void:
	var a := OS.get_cmdline_user_args()
	S = a[0].trim_suffix("/") + "/"
	var q := a.slice(1)
	var tudo := q.is_empty()
	for p in ["", "tex", "som", "mov", "luz"]:
		DirAccess.make_dir_recursive_absolute(D + p)
	var t := Time.get_ticks_msec()
	for f in ["mapa", "operador", "armas", "movimentos", "luz", "resto", "sons"]:
		if tudo or f in q:
			call("_" + f)
			print(f, " ", Time.get_ticks_msec() - t, " ms")
			t = Time.get_ticks_msec()
	if "gravados" in q:
		_gravados()
	quit()

func json(f: String) -> Variant:
	return JSON.parse_string(FileAccess.get_file_as_string(S + f))

func f32(o: int, n: int) -> PackedFloat32Array:
	return bruto.slice(o, o + 4 * n).to_float32_array()

func v3(o: int, n: int) -> PackedVector3Array:
	return bruto.slice(o, o + 12 * n).to_vector3_array()

func v2(o: int, n: int) -> PackedVector2Array:
	return bruto.slice(o, o + 8 * n).to_vector2_array()

func i32(o: int, n: int) -> PackedInt32Array:
	return bruto.slice(o, o + 4 * n).to_int32_array()

func guarda(r: Resource, f: String) -> void:
	var e := ResourceSaver.save(r, D + f, ResourceSaver.FLAG_COMPRESS)
	if e:
		push_error("%s: %d" % [f, e])

func empacota(n: Node, f: String) -> void:
	_dono(n, n)
	if f == "chao.scn":
		var p := PackedScene.new()
		p.pack(n)
		guarda(p, f)
	else:
		load("res://ferramentas/aperta.gd").cena(n, f)
	n.free()

func _dono(n: Node, d: Node) -> void:
	for c in n.get_children():
		c.owner = d
		_dono(c, d)

## tangentes calculadas pelo motor, para o relevo
func tangentes(A: Array) -> Array:
	var st := SurfaceTool.new()
	st.create_from_arrays(A)
	st.generate_tangents()
	A[Mesh.ARRAY_TANGENT] = st.commit_to_arrays()[Mesh.ARRAY_TANGENT]
	return A

func malha(superficies: Array, fmt := 0, angulo := 60.0, aperta := true) -> ArrayMesh:
	var im := ImporterMesh.new()
	for s in superficies:
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, s[0], [], {}, s[1], s[2], fmt | (Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES if aperta else 0))
	im.generate_lods(angulo, 25.0, [])
	return im.get_mesh()

# ---------- mapa ----------
func _mapa() -> void:
	bruto = FileAccess.get_file_as_bytes(S + "mapa/mapa.bin")
	var J: Dictionary = json("mapa/mapa.json")
	var raiz := Node3D.new()
	raiz.name = "Mapa"
	var mats := []
	var tex := {}
	for f in DirAccess.get_files_at(S + "tex"):
		tex[f.get_basename()] = true
	for i in J.materiais.size():
		var m: Dictionary = J.materiais[i]
		var k := ShaderMaterial.new()
		k.shader = load("res://luz/mapa%s.gdshader" % {"OPAQUE": "", "MASK": "_corta", "BLEND": "_vidro"}[m.modo])
		k.resource_name = m.nome
		var tem := Vector3(tex.has("mapa_%d_cor" % i), tex.has("mapa_%d_normal" % i), tex.has("mapa_%d_orm" % i))
		k.set_shader_parameter("tem", tem)
		k.set_meta("i", i)
		if m.brilho:
			var c := Color.html(m.nome.get_slice("#", 1)).srgb_to_linear()
			k.set_shader_parameter("tinta", Vector4(c.r, c.g, c.b, 1))
			k.set_shader_parameter("emite", Vector3(c.r, c.g, c.b) * 9.0)
		if m.nome == "Telha translúcida":
			var c := Color("#b8c0a4").srgb_to_linear()
			k.set_shader_parameter("emite", Vector3(c.r, c.g, c.b) * 1.6)
		k.render_priority = (3 if m.nome.begins_with("Telha") else 1 if m.nome.begins_with("Pintura") else 2) if m.modo == "BLEND" else 0
		mats.append(k)
	var tris := 0
	for n in J.blocos.size():
		var b: Dictionary = J.blocos[n]
		var A := []
		A.resize(Mesh.ARRAY_MAX)
		A[Mesh.ARRAY_VERTEX] = v3(b.p, b.n)
		A[Mesh.ARRAY_NORMAL] = v3(b.nm, b.n)
		A[Mesh.ARRAY_TEX_UV] = v2(b.uv, b.n)
		A[Mesh.ARRAY_TEX_UV2] = v2(b.uvl, b.n)
		var L := bruto.slice(b.luz, b.luz + 4 * int(b.n))
		var C := PackedColorArray()
		C.resize(b.n)
		for i in int(b.n):
			C[i] = Color8(L[4 * i], L[4 * i + 1], L[4 * i + 2], L[4 * i + 3])
		A[Mesh.ARRAY_COLOR] = C
		A[Mesh.ARRAY_INDEX] = i32(b.ix, b.i)
		tris += int(b.i) / 3
		var o := MeshInstance3D.new()
		o.name = "b%d" % n
		o.mesh = malha([[tangentes(A), mats[b.m], ""]])
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		raiz.add_child(o)
	print("  blocos ", J.blocos.size(), " triângulos ", tris)
	empacota(raiz, "mapa.scn")
	# colisão: uma forma por tipo de material, para o som e o furo certos
	var fis := StaticBody3D.new()
	fis.name = "Chao"
	for c in J.colisao:
		var s := ConcavePolygonShape3D.new()
		s.backface_collision = true
		s.set_faces(v3(c.em, 3 * int(c.tris)))
		var f := CollisionShape3D.new()
		f.name = c.tipo
		f.shape = s
		fis.add_child(f)
	empacota(fis, "chao.scn")
	var sd := FileAccess.open(D + "sondas.bin", FileAccess.WRITE)
	sd.store_buffer(bruto.slice(J.sondas.em, int(J.sondas.em) + int(J.sondas.tam)))
	sd.close()
	var no := FileAccess.open(D + "mapa.json", FileAccess.WRITE)
	no.store_string(JSON.stringify({"sondas": J.sondas, "sol": J.sol, "nos": J.nos}))
	no.close()

# ---------- operador ----------
func transf(b: Dictionary) -> Transform3D:
	return Transform3D(Basis(Quaternion(b.q[0], b.q[1], b.q[2], b.q[3]).normalized()), Vector3(b.p[0], b.p[1], b.p[2]))

## arrays de uma malha do operador ou de uma arma; obj: de onde sai o lugar em descanso (camuflagem)
func arrays(m: Dictionary, M: Transform3D, corpo: bool) -> Array:
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	var n: int = m.n
	A[Mesh.ARRAY_VERTEX] = v3(m.p, n)
	A[Mesh.ARRAY_NORMAL] = v3(m.nm, n)
	A[Mesh.ARRAY_TEX_UV] = v2(m.uv, n)
	A[Mesh.ARRAY_INDEX] = i32(m.ix, m.i)
	if m.has("tg"):
		A[Mesh.ARRAY_TANGENT] = f32(m.tg, 4 * n)
	else:
		tangentes(A)
	var X := PackedByteArray() # quatro meios números por vértice
	X.resize(8 * n)
	var V: PackedVector3Array = A[Mesh.ARRAY_VERTEX]
	for i in n:
		var p := M * V[i]
		if corpo:
			p = (p - Vector3(0, 0.924, 0.006)) / 0.9245
		X.encode_half(8 * i, p.x)
		X.encode_half(8 * i + 2, p.y)
		X.encode_half(8 * i + 4, p.z)
		X.encode_half(8 * i + 6, float(bruto[int(m.parte) + i]) if m.has("parte") else 8.0)
	A[Mesh.ARRAY_CUSTOM0] = X
	return A

const MEIO := Mesh.ARRAY_CUSTOM_RGBA_HALF << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT

func _operador() -> void:
	bruto = FileAccess.get_file_as_bytes(S + "operador.bin")
	var J: Dictionary = json("operador.json")
	var raiz := Node3D.new()
	raiz.name = "Operador"
	var K := Skeleton3D.new()
	K.name = "Ossos"
	raiz.add_child(K)
	var skin := Skin.new()
	for i in J.ossos.size():
		K.add_bone(J.ossos[i].nome)
	for i in J.ossos.size():
		var b: Dictionary = J.ossos[i]
		if b.pai >= 0:
			K.set_bone_parent(i, b.pai)
	for i in J.ossos.size():
		var b: Dictionary = J.ossos[i]
		var g := transf(b)
		var l := g if b.pai < 0 else transf(J.ossos[b.pai]).affine_inverse() * g
		K.set_bone_rest(i, l)
		K.set_bone_pose_rotation(i, l.basis.get_rotation_quaternion())
		K.set_bone_pose_position(i, Vector3(b.local[0], b.local[1], b.local[2]) if b.nome != "hips" else l.origin)
		skin.add_bind(i, g.affine_inverse())
	var mats := {}
	for m in J.malhas:
		if not mats.has(m.mat):
			var k := ShaderMaterial.new()
			k.shader = load("res://luz/%s.gdshader" % ("corpo_vidro" if "lente" in m.mat else "corpo"))
			k.resource_name = m.mat
			mats[m.mat] = k
		var A := arrays(m, transf(J.ossos[m.osso]) if m.tipo == "presa" else Transform3D.IDENTITY, true)
		var fmt := MEIO
		if m.tipo != "presa":
			var jo := i32(m.jo, 4 * int(m.n))
			A[Mesh.ARRAY_BONES] = jo
			A[Mesh.ARRAY_WEIGHTS] = f32(m.pe, 4 * int(m.n))
		var o := MeshInstance3D.new()
		o.name = m.nome
		o.mesh = malha([[A, mats[m.mat], ""]], fmt, 60.0, m.tipo == "presa") # malha com ossos não pode ser apertada: o motor erra a conta
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		o.set_meta("tipo", m.tipo)
		if m.tipo == "presa":
			o.set_meta("pistola", true)
			var bo := BoneAttachment3D.new()
			bo.name = "Em_" + m.nome
			bo.bone_name = J.ossos[m.osso].nome
			K.add_child(bo)
			bo.add_child(o)
		else:
			o.skin = skin
			if m.tipo == "perto": # os braços de perto têm um descanso só deles
				o.skin = Skin.new()
				for i in m.ordem.size():
					var p: Array = m.presa[i]
					o.skin.add_bind(int(m.ordem[i]), Transform3D(Basis(Quaternion(p[3], p[4], p[5], p[6]).normalized()).scaled_local(Vector3.ONE * float(p[7])), Vector3(p[0], p[1], p[2])).affine_inverse())
			o.skeleton = NodePath("..")
			K.add_child(o)
	empacota(raiz, "operador.scn")
	var f := FileAccess.open(D + "mov/ossos.json", FileAccess.WRITE)
	f.store_string(JSON.stringify({"CIMA": J.CIMA, "BAIXO": J.BAIXO}))
	f.close()

# ---------- armas ----------
func _armas() -> void:
	var T: Dictionary = json("materiais.json")
	for arq in DirAccess.get_files_at(S):
		if not (arq.begins_with("arma_") and arq.ends_with(".json")):
			continue
		var id := arq.trim_prefix("arma_").trim_suffix(".json")
		bruto = FileAccess.get_file_as_bytes(S + "arma_%s.bin" % id)
		var J: Dictionary = json(arq)
		# a pedra e a mira viva são as que a ferramenta exportou para o estande da arma
		var pac := ProjectSettings.globalize_path("res://").path_join("../vitrine/dados/%s/arma.json" % id)
		var pacote: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(pac)) if FileAccess.file_exists(pac) else {}
		var nos := []
		var lugar := []
		var mats := {}
		var total := 0
		for i in J.nos.size():
			var q: Dictionary = J.nos[i]
			var t := transf(q)
			lugar.append(t if q.pai < 0 else lugar[q.pai] * t)
			var por := {}
			for m in q.malhas:
				if m.mat == "":
					continue # a lente é feita na hora pelo jogo
				if not por.has(m.mat):
					por[m.mat] = []
				por[m.mat].append(m)
			var no: Node3D
			if por.is_empty():
				no = Node3D.new()
			else:
				var sup := []
				for k in por:
					var info: Dictionary = T["%s/%s" % [id, k]]
					if not mats.has(k):
						var sm := ShaderMaterial.new()
						sm.shader = load("res://luz/%s.gdshader" % ("cristal" if J.info.get("cristal", false) else "gema" if k.ends_with("_GEMA") else "arma_brilho" if info.emite else "arma"))
						sm.resource_name = k
						sm.set_meta("tex", info)
						if info.emite:
							var f: float = info.ext.KHR_materials_emissive_strength.emissiveStrength
							sm.set_shader_parameter("emite", Vector3(f, f, f))
						if J.info.get("cristal", false):
							sm.set_shader_parameter("pedra", 0.0 if k.ends_with("_CRISTAL") else 1.0)
						if k.ends_with("_GEMA"):
							var g: Dictionary = pacote.gema
							var c := Color(g.cor).srgb_to_linear() if g.has("cor") else Color(-1, g.get("cheia", 0.0), 0)
							sm.set_shader_parameter("gema", Vector4(g.tam * 1.25, g.luz * (0.8 if g.has("cor") else 0.57), g.ambiente * 0.15, g.ior)) # ao ar livre a pedra pede menos luz própria do que na gruta do estande
							sm.set_shader_parameter("gema_cor", Vector4(c.r, c.g, c.b, 0))
							sm.set_shader_parameter("gema_capa", Vector4(g.capa, g.capaAspera, g.espelho, 0))
						mats[k] = sm
					var S0 := []
					for m in por[k]:
						S0.append(arrays(m, lugar[i], false))
					var A := junta(S0)
					total += A[Mesh.ARRAY_INDEX].size() / 3
					sup.append([A, mats[k], k])
				no = MeshInstance3D.new()
				no.mesh = malha(sup, MEIO)
				no.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			no.name = q.nome
			no.transform = t
			nos.append(no)
			if q.pai >= 0:
				nos[q.pai].add_child(no)
		print("  ", id, " ", total)
		empacota(nos[0], "arma_%s.scn" % id)
		J.info.nome = NOMES.get(id, J.info.nome)
		var f := FileAccess.open(D + "mov/arma_%s.json" % id, FileAccess.WRITE)
		f.store_string(JSON.stringify({"info": J.info, "cabo": J.cabo, "vivas": J.vivas, "olho": J.olho, "M": J.M}.merged({"optica": pacote.optica} if pacote.has("optica") else {})))
		f.close()

# ---------- movimentos ----------
## um quadro atrás do outro, com os giros todos do mesmo lado: misturar poses vira uma soma simples
func _movimentos() -> void:
	var O: Dictionary = json("operador.json")
	var lugar := {}
	for b in O.ossos:
		lugar[b.nome] = Vector3(b.local[0], b.local[1], b.local[2])
	for arq in DirAccess.get_files_at(S):
		if not (arq.begins_with("mov_") and arq.ends_with(".json")):
			continue
		var id := arq.trim_prefix("mov_").trim_suffix(".json")
		bruto = FileAccess.get_file_as_bytes(S + "mov_%s.bin" % id)
		var J: Dictionary = json(arq)
		var n: int = J.n
		var q4 := func(o) -> PackedVector4Array: return bruto.slice(int(o), int(o) + 16 * n).to_vector4_array()
		var Q: Array[PackedVector4Array] = []
		for o in J.ossos:
			Q.append(q4.call(o))
		Q.append(q4.call(J.peito))
		Q.append(q4.call(J.armaQ))
		var P: Array[PackedVector3Array] = [v3(J.cot[0], n), v3(J.cot[1], n), v3(J.K, n), v3(J.armaP, n)]
		var F: Array[PackedFloat32Array] = [f32(J.bolso, n)]
		# a mão esquerda em relação à arma
		var mq := PackedVector4Array()
		var mp := PackedVector3Array()
		var cadeia := {}
		for l in ["L", "R"]:
			cadeia[l] = ["clavicle_", "upperarm_", "forearm_", "hand_"].map(func(x): return [O.CIMA.find(x + l), lugar[x + l]])
		for i in n:
			var m := {}
			for l in cadeia:
				var t := Transform3D.IDENTITY
				for c in cadeia[l]:
					t = t * Transform3D(Basis(quat(Q[c[0]][i])), c[1])
				m[l] = t
			var w: Transform3D = m.R * Transform3D(Basis(quat(Q[54][i])), P[3][i])
			var e: Transform3D = w.affine_inverse() * m.L
			var k := e.basis.get_rotation_quaternion()
			mq.append(Vector4(k.x, k.y, k.z, k.w))
			mp.append(e.origin)
		Q.append(mq)
		P.append(mp)
		var nomes := []
		for k in J.pecas:
			nomes.append(k)
			Q.append(q4.call(J.pecas[k].q))
			P.append(v3(J.pecas[k].p, n))
			F.append(f32(J.pecas[k].v, n))
		var inicio := {}
		for c in J.clipes.values():
			inicio[int(c.de)] = true
		for x in Q.size():
			var a := Q[x]
			for i in n:
				var de := a[1] if inicio.has(i) else a[i - 1]
				if a[i].dot(de) < 0:
					a[i] = -a[i]
			Q[x] = a
		var sq := PackedVector4Array()
		var sp := PackedVector3Array()
		var sf := PackedFloat32Array()
		for i in n:
			for a in Q:
				sq.append(a[i])
			for a in P:
				sp.append(a[i])
			for a in F:
				sf.append(a[i])
		var g := FileAccess.open(D + "mov/%s.bin" % id, FileAccess.WRITE)
		for b in [sq.to_byte_array(), sp.to_byte_array(), sf.to_byte_array()]:
			g.store_buffer(b)
		g.close()
		g = FileAccess.open(D + "mov/%s.json" % id, FileAccess.WRITE)
		g.store_string(JSON.stringify({"n": n, "clipes": J.clipes, "pecas": nomes, "nq": Q.size(), "np": P.size(), "nf": F.size()}))
		g.close()
	# pernas: a 30 quadros por segundo; bacia (lugar) e onze giros
	bruto = FileAccess.get_file_as_bytes(S + "pernas.bin")
	var J: Dictionary = json("pernas.json")
	var sq := PackedVector4Array()
	var sp := PackedVector3Array()
	var fim := {}
	var ref := PackedVector4Array()
	for k in J:
		var c: Dictionary = J[k]
		fim[k] = {"de": sp.size(), "n": c.n, "dur": c.dur}
		for i in int(c.n):
			var v := f32(int(c.em) + i * 47 * 4, 47)
			sp.append(Vector3(v[0], v[1], v[2]))
			for b in 11:
				var q := Vector4(v[3 + 4 * b], v[4 + 4 * b], v[5 + 4 * b], v[6 + 4 * b])
				if ref.size() < 11:
					ref.append(q)
				var de := ref[b] if i == 0 else sq[sq.size() - 11]
				sq.append(-q if q.dot(de) < 0 else q)
	var g := FileAccess.open(D + "mov/pernas.bin", FileAccess.WRITE)
	g.store_buffer(sq.to_byte_array())
	g.store_buffer(sp.to_byte_array())
	g.close()
	g = FileAccess.open(D + "mov/pernas.json", FileAccess.WRITE)
	g.store_string(JSON.stringify({"n": sp.size(), "clipes": fim}))
	g.close()

func quat(v: Vector4) -> Quaternion:
	return Quaternion(v.x, v.y, v.z, v.w).normalized()

func junta(L: Array) -> Array:
	var A: Array = L[0]
	for k in range(1, L.size()):
		var B: Array = L[k]
		var de: int = A[Mesh.ARRAY_VERTEX].size()
		for c in [Mesh.ARRAY_VERTEX, Mesh.ARRAY_NORMAL, Mesh.ARRAY_TANGENT, Mesh.ARRAY_TEX_UV, Mesh.ARRAY_CUSTOM0]:
			A[c].append_array(B[c])
		var I: PackedInt32Array = B[Mesh.ARRAY_INDEX]
		for i in I.size():
			I[i] += de
		A[Mesh.ARRAY_INDEX].append_array(I)
	return A

# ---------- luz: reflexos, sombra do sol e luz assada ----------
func _luz() -> void:
	DirAccess.copy_absolute(S + "mapa/luz.webp", D + "luz/luz.fig")
	for arq in DirAccess.get_files_at(S):
		if arq.begins_with("reflexo_") and arq.ends_with(".bin"):
			var cru := FileAccess.get_file_as_bytes(S + arq)
			var um := cru.size() / 6
			var lado := 128 if "_meio" in arq else 64 if "_dia_" in arq else 32
			var g := FileAccess.open_compressed(D + "luz/" + arq, FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD)
			g.store_32(lado)
			for f in 6:
				var x := cru.slice(f * um, (f + 1) * um)
				# faltam os tamanhos 4, 2 e 1: a média do último
				var ult := Image.create_from_data(8, 8, false, Image.FORMAT_RGBE9995, x.slice(um - 256))
				for s in [4, 2, 1]:
					var i := Image.create_empty(s, s, false, Image.FORMAT_RGBF)
					var q := 8 / int(s)
					for yy in int(s):
						for xx in int(s):
							var c := Color(0, 0, 0)
							for yk in q:
								for xk in q:
									c += ult.get_pixel(xx * q + xk, yy * q + yk)
							i.set_pixel(xx, yy, c / float(q * q))
					i.convert(Image.FORMAT_RGBE9995)
					x.append_array(i.get_data())
				g.store_buffer(x)
			g.close()
	for x in ["reflexos.json", "reflexos_mapa.bin", "sombra.json"]:
		DirAccess.copy_absolute(S + x, D + "luz/" + x)
	var b := FileAccess.get_file_as_bytes(S + "sombra.bin")
	var im := Image.create_from_data(4096, 4096, false, Image.FORMAT_LA8, b)
	im.save_png(D + "luz/sombra4096.fig")
	for l in [2048, 1024]:
		var p := Image.create_from_data(4096, 4096, false, Image.FORMAT_LA8, b)
		p.resize(l, l, Image.INTERPOLATE_NEAREST)
		p.save_png(D + "luz/sombra%d.fig" % l)
	# ruído de 32 cubos de lado que se repete
	var s := 7
	var d := PackedByteArray()
	d.resize(131072)
	for i in d.size():
		s = (s * 1103515245 + 12345) & 0xffffffff
		d[i] = (s >> 23) & 255
	var r := FileAccess.open(D + "luz/ruido.bin", FileAccess.WRITE)
	r.store_buffer(d)
	r.close()

# ---------- texturas e sons ----------
func _resto() -> void:
	for f in DirAccess.get_files_at(S + "tex"):
		var b := FileAccess.get_file_as_bytes(S + "tex/" + f)
		# relevo em UASTC: avisa que tem quatro canais, para o celular abrir em ASTC, que não borra o relevo
		var dfd := b.decode_u32(48)
		b[dfd + 14] = 1 # as cores ficam como estão no arquivo: quem converte é o desenho
		if b[dfd + 12] == 166:
			b[dfd + 4 + 24 + 3] = (b[dfd + 4 + 24 + 3] & 0xf0) | 3
		var g := FileAccess.open(D + "tex/" + f.get_basename() + ".tx", FileAccess.WRITE)
		g.store_buffer(b)
		g.close()
	var T := FileAccess.open(D + "tex/materiais.json", FileAccess.WRITE)
	T.store_string(FileAccess.get_file_as_string(S + "materiais.json"))
	T.close()
	DirAccess.make_dir_recursive_absolute(D + "fig")
	var lb := ProjectSettings.globalize_path("res://").path_join("../jogo/dados/lobby/")
	for f in DirAccess.get_files_at(lb):
		if f.ends_with(".webp"):
			DirAccess.copy_absolute(lb + f, D + "fig/" + f.replace(".webp", ".fig"))

# ---------- sons: um arquivo só, em QOA ----------
func _sons() -> void:
	var js := ProjectSettings.globalize_path("res://").path_join("../jogo/dados/sons/")
	var b := FileAccess.get_file_as_bytes(js + "pacote.bin")
	var n := b.decode_u32(0)
	var J: Dictionary = JSON.parse_string(b.slice(4, 4 + n).get_string_from_utf8())
	var L := {}
	for k in J:
		var o := 4 + n + int(J[k][0])
		L[k] = AudioStreamWAV.load_from_buffer(b.slice(o, o + int(J[k][1])), {"compress/mode": 2})
	for p in [js, S + "sons/"]:
		for f in DirAccess.get_files_at(p):
			if f.ends_with(".wav"):
				L[f.get_basename()] = AudioStreamWAV.load_from_buffer(FileAccess.get_file_as_bytes(p + f), {"compress/mode": 2})
	# música e porto: a cauda do eco passa para o começo e a volta fica sem emenda
	for q in [["tema", 41.7391], ["porto", 24.0]]:
		var m := AudioStreamMP3.load_from_buffer(FileAccess.get_file_as_bytes(js + q[0] + ".mp3"))
		var tx := int(AudioServer.get_mix_rate())
		var toca := m.instantiate_playback()
		toca.start(0.0)
		var x := toca.mix_audio(1.0, int(m.get_length() * tx))
		var v := roundi(q[1] * tx)
		var y := PackedFloat32Array()
		y.resize(v)
		for i in x.size():
			y[i % v] += x[i].x
		var w := PackedByteArray()
		w.resize(2 * v)
		for i in v:
			w.encode_s16(2 * i, clampi(roundi(y[i] * 32767), -32768, 32767))
		var a := AudioStreamWAV.new()
		a.format = AudioStreamWAV.FORMAT_16_BITS
		a.mix_rate = tx
		a.data = w
		a.save_to_wav("user://volta.wav")
		a = AudioStreamWAV.load_from_buffer(FileAccess.get_file_as_bytes("user://volta.wav"), {"compress/mode": 2})
		a.loop_mode = AudioStreamWAV.LOOP_FORWARD
		a.loop_begin = 0
		a.loop_end = v
		L[q[0]] = a
	_guarda_sons(L)

## só troca o que vem de gravação real (ferramentas/godot/gravados), sem refazer o resto
func _gravados() -> void:
	_guarda_sons((load(D + "som/sons.res") as Resource).get_meta("sons"))

func _guarda_sons(L: Dictionary) -> void:
	var g := ProjectSettings.globalize_path("res://").path_join("../ferramentas/godot/gravados/")
	for f in DirAccess.get_files_at(g):
		if f.ends_with(".wav"):
			L[f.get_basename()] = AudioStreamWAV.load_from_buffer(FileAccess.get_file_as_bytes(g + f), {"compress/mode": 2})
	for k in L.keys():
		if "ak47dragao" in k: # arma que saiu do jogo
			L.erase(k)
	var r := Resource.new()
	r.set_meta("sons", L)
	guarda(r, "som/sons.res")
	print("  ", L.size(), " sons")
