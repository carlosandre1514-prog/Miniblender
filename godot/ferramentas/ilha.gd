extends SceneTree
# Monta os dados da Ilha do Mirante a partir do que ferramentas/mapa/morro deixou pronto. Uso:
#   godot --headless --path godot --script res://ferramentas/ilha.gd -- <pasta do mundo> <pasta das texturas .tx> <pasta das miúdas> [blocos] [mata] [luz] [texturas]
const D := "res://dados/ilha/"
const UM := Mesh.ARRAY_CUSTOM_R_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT # o desenho do celular só lê direito os canais de sobra em número quebrado: vai tudo num número só
var S := ""
var T := ""
var U := ""
var bruto: PackedByteArray

func _init() -> void:
	var a := OS.get_cmdline_user_args()
	S = a[0].trim_suffix("/") + "/"
	T = a[1].trim_suffix("/") + "/"
	U = a[2].trim_suffix("/") + "/"
	var q := a.slice(3)
	for p in ["", "tex", "luz"]:
		DirAccess.make_dir_recursive_absolute(D + p)
	var t := Time.get_ticks_msec()
	for f in ["blocos", "mata", "luz", "texturas"]:
		if q.is_empty() or f in q:
			call("_" + f)
			print(f, " ", Time.get_ticks_msec() - t, " ms")
			t = Time.get_ticks_msec()
	quit()

func json(f: String) -> Variant:
	return JSON.parse_string(FileAccess.get_file_as_string(f))

func v3(o: int, n: int) -> PackedVector3Array:
	return bruto.slice(o, o + 12 * n).to_vector3_array()

func v2(o: int, n: int) -> PackedVector2Array:
	return bruto.slice(o, o + 8 * n).to_vector2_array()

## construções: o número da tinta (mais 128 se a luz vem da folha); arame: 1 na rede; chão: capim, trilha e areia
var tintas := []
func _sobra(f: int, o: int, n: int) -> PackedFloat32Array:
	var r := PackedFloat32Array()
	r.resize(n)
	for k in n:
		var q := bruto.slice(o + 4 * k, o + 4 * k + 4)
		if f == 1:
			r[k] = 1.0 if q[1] > 127 else 0.0
		elif f == 3:
			r[k] = q[0] + 256 * q[1] + 65536 * q[2]
		else:
			var x := [q[0], q[1], q[2], q[3] & 127]
			var i := tintas.find(x)
			if i < 0:
				i = tintas.size()
				tintas.append(x)
			r[k] = i + (q[3] & 128)
	return r

func _dono(n: Node, d: Node) -> void:
	for c in n.get_children():
		c.owner = d
		_dono(c, d)

func aperta(f: String, para: String) -> void:
	var b := FileAccess.get_file_as_bytes(S + f)
	var g := FileAccess.open_compressed(D + para, FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD)
	g.store_buffer(b)
	g.close()

# ---------- construções, chão, pedra e colisão ----------
func _blocos() -> void:
	bruto = FileAccess.get_file_as_bytes(S + "mapa.bin")
	var J: Dictionary = json(S + "mapa.json")
	var raiz := Node3D.new()
	raiz.name = "Ilha"
	var mats := []
	for n in ["casa", "arame", "luz", "chao", "pedra"]:
		var m := ShaderMaterial.new()
		m.shader = load("res://luz/ilha_%s.gdshader" % n)
		m.resource_name = n
		mats.append(m)
	mats[1].render_priority = 1
	mats.append(null)
	mats.append(mats[0]) # 6: os fios, numa malha só e sem versão simplificada, que de longe viraria tracejado
	var soma := {}
	for i in J.blocos.size():
		var b: Dictionary = J.blocos[i]
		var f := int(b.f)
		var n := int(b.n)
		var A := []
		A.resize(Mesh.ARRAY_MAX)
		A[Mesh.ARRAY_VERTEX] = v3(b.p, n)
		A[Mesh.ARRAY_NORMAL] = v3(b.nm, n)
		if f != 3:
			A[Mesh.ARRAY_TEX_UV] = v2(b.uv, n)
		if f == 0:
			A[Mesh.ARRAY_TEX_UV2] = v2(b.uvl, n)
		var C := PackedColorArray()
		C.resize(n)
		for k in n:
			var o := int(b.luz) + 4 * k
			C[k] = Color8(bruto[o], bruto[o + 1], bruto[o + 2], bruto[o + 3])
		A[Mesh.ARRAY_COLOR] = C
		var fmt := 0
		if f in [0, 1, 3, 6]:
			A[Mesh.ARRAY_CUSTOM0] = _sobra(f, b.cu, n)
			fmt = UM
		A[Mesh.ARRAY_INDEX] = bruto.slice(b.ix, b.ix + 4 * int(b.i)).to_int32_array()
		if f != 3:
			var so := A.duplicate() # a conta das tangentes não aceita o canal de sobra
			so[Mesh.ARRAY_CUSTOM0] = null
			var st := SurfaceTool.new()
			st.create_from_arrays(so)
			st.generate_tangents()
			A[Mesh.ARRAY_TANGENT] = st.commit_to_arrays()[Mesh.ARRAY_TANGENT]
		var im := ImporterMesh.new()
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, mats[f], "", fmt | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
		if f != 6:
			im.generate_lods(60.0, 25.0, [])
		var o := MeshInstance3D.new()
		o.name = "b%d" % i
		o.mesh = im.get_mesh()
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		raiz.add_child(o)
		o.set_meta("f", f)
		var q: Array = soma.get(f, [0, 0, 0])
		soma[f] = [q[0] + 1, q[1] + n, q[2] + int(b.i) / 3]
	print("  ", tintas.size(), " tintas; por família [blocos, cantos, triângulos]: ", soma)
	_dono(raiz, raiz)
	load("res://ferramentas/aperta.gd").cena(raiz, "ilha/mapa.scn")
	raiz.free()
	# colisão que não sai da malha que se vê: a da receita, o fundo da praia e as paredes invisíveis
	var col := FileAccess.get_file_as_bytes(S + "colisao.bin")
	var c := Node3D.new()
	c.name = "Colisao"
	for q in json(S + "colisao.json"):
		if int(q.tris) == 0:
			continue
		var P := col.slice(q.at, q.at + 36 * int(q.tris)).to_vector3_array()
		var ids := {}
		var V := PackedVector3Array()
		var I := PackedInt32Array()
		for p in P:
			var k := Vector3i((p * 400).round())
			if not ids.has(k):
				ids[k] = V.size()
				V.append(p)
			I.append(ids[k])
		var A := []
		A.resize(Mesh.ARRAY_MAX)
		A[Mesh.ARRAY_VERTEX] = V
		A[Mesh.ARRAY_INDEX] = I
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
		var o := MeshInstance3D.new()
		o.name = q.tipo
		o.mesh = m
		c.add_child(o)
	_dono(c, c)
	load("res://ferramentas/aperta.gd").cena(c, "ilha/colisao.scn")
	c.free()
	# o que o jogo precisa saber do lugar
	var nos := {}
	for k: String in J.jogo:
		for i in J.jogo[k].size():
			var p: Array = J.jogo[k][i]
			nos["%s_%d" % [k, i] if J.jogo[k].size() > 1 else k] = {at = [p[0], p[1], p[2]], giro = p[3]}
	var g := FileAccess.open(D + "mapa.json", FileAccess.WRITE)
	g.store_string(JSON.stringify({sol = J.sol, mar = J.mar, nos = nos, lampadas = J.lampadas, fio = tintas.find(J.fio.map(func(x): return int(x))), camadas = J.camadas, ganho = J.ganho, tintas = tintas.map(func(q): return [snappedf(pow(q[0] / 255.0, 2), 1e-4), snappedf(pow(q[1] / 255.0, 2), 1e-4), snappedf(pow(q[2] / 255.0, 2), 1e-4), q[3]])}))
	g.close()

# ---------- mata ----------
func _mata() -> void:
	aperta("mata.bin", "mata.bin")
	aperta("plantas.bin", "plantas.bin")
	DirAccess.copy_absolute(S + "mata.json", D + "mata.json")
	aperta("visao.bin", "visao.bin")

# ---------- luz ----------
func _luz() -> void:
	for f in ["luz_mata"]:
		var b := FileAccess.get_file_as_bytes(S + f + ".rgba")
		Image.create_from_data(b.decode_u32(0), b.decode_u32(4), false, Image.FORMAT_RGBA8, b.slice(8)).save_png(D + "luz/" + f + ".fig")
	DirAccess.copy_absolute(S + "luz.webp", D + "luz/luz.fig")
	# sondas em colunas: para cada canto da grade de 1,25 m, os andares de baixo para cima
	var b := FileAccess.get_file_as_bytes(S + "sondas.bin")
	var nx := 160
	var nz := 152
	var L := []
	for i in b.size() / 36:
		L.append([roundi((b.decode_float(36 * i + 8) + 90) / 1.25) * nx + roundi((b.decode_float(36 * i) + 100) / 1.25), b.decode_float(36 * i + 4), i])
	L.sort_custom(func(p, q): return p[0] < q[0] or (p[0] == q[0] and p[1] < q[1]))
	var ini := PackedInt32Array()
	ini.resize(nx * nz + 1)
	for q in L:
		ini[q[0] + 1] += 1
	for i in nx * nz:
		ini[i + 1] += ini[i]
	var y := PackedFloat32Array()
	var c := PackedByteArray()
	for q in L:
		y.append(q[1])
		c.append_array(b.slice(36 * q[2] + 12, 36 * q[2] + 36))
	var g := FileAccess.open_compressed(D + "sondas.bin", FileAccess.WRITE, FileAccess.COMPRESSION_ZSTD)
	g.store_32(nx)
	g.store_32(nz)
	g.store_32(L.size())
	g.store_buffer(ini.to_byte_array())
	g.store_buffer(y.to_byte_array())
	g.store_buffer(c)
	g.close()

# ---------- texturas ----------
func _texturas() -> void:
	for f in DirAccess.get_files_at(T):
		if f.ends_with(".tx"):
			var b := FileAccess.get_file_as_bytes(T + f)
			b[b.decode_u32(48) + 14] = 1 # sem o aviso de "cor de tela": com ele o motor abre a textura solta (8 vezes maior) e muda as cores; quem converte é o sombreador
			FileAccess.open(D + "tex/" + f, FileAccess.WRITE).store_buffer(b)
	for f in DirAccess.get_files_at(U):
		DirAccess.copy_absolute(U + f, D + "tex/" + f.replace(".png", ".fig"))
	DirAccess.copy_absolute(T + "padroes.json", D + "padroes.json")
