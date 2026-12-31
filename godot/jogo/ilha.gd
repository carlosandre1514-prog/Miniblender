class_name Ilha
extends Mundo
# A Ilha do Mirante: um morro com casas, mata e mar. A malha das construções, do chão e da pedra vem pronta; a mata é plantada quando o mapa
# abre, a partir da lista de plantas, e a sombra do sol é desenhada na placa do próprio aparelho, na mesma hora.
const I := "ilha/"
const GRADE := 1.25
## [metal, quanto a mancha do tempo pega, quanto a chuva escorre] de cada camada da textura; quanto ela clareia vem com o mapa
const CAMADA := {
	concreto = [0, 0.5, 0.45], chapisco = [0, 0.5, 0.4], paralele = [0, 0.4, 0], terra = [0, 0.4, 0], asfalto = [0, 0.4, 0], tijolo = [0, 0.32, 0.3], rua = [0, 0.4, 0], areiao = [0, 0.3, 0],
	telha_nova = [0.35, 0.3, 0.2], telha_gasta = [0.33, 0.32, 0.3], telha_velha = [0.12, 0.32, 0.3], madeira = [0, 0.22, 0.2], tabua = [0, 0.22, 0.2], reboco = [0, 0.5, 0.5], tinta = [0, 0.22, 0.25], lataria = [0, 0.12, 0.05],
	zinco = [0.91, 0.2, 0.1], ferro = [0, 0.2, 0.1], demao = [0, 0.4, 0.15], lona = [0, 0.25, 0.2], borracha = [0, 0.15, 0], vidro = [0, 0.1, 0.1], grama = [0, 0.3, 0], brita = [0, 0.3, 0], rocha = [0, 0.3, 0], areia = [0, 0.2, 0], capim = [0, 0.2, 0],
}
var _col := PackedInt32Array() # onde começa cada coluna de sondas
var _alt := PackedFloat32Array()
var _cor := PackedByteArray()
var _nx := 0
var _nz := 0
var _celas_em := Vector3.ZERO
var _celas_tam := Vector3.ONE
var _mata: Array[MeshInstance3D] = [] # na ordem dos blocos que a lista de vista conhece
var _extra: Array[MeshInstance3D] = [] # a segunda malha de cada pedaço de mata (de longe)
var cru := false # as fotos dos reflexos pedem luz sem a curva da câmera

func _init() -> void:
	id = "ilha"
	nome = "Ilha do Mirante"
	cidade = 0.22 # a cidade fica do outro lado da baía
	_minhas = I
	nasce = Vector3(0.4, 0, 49.5)
	palco = Vector3(0.4, 0, 45.2)
	fundura = -5.0
	longe = 330.0
	planta = "res://efeitos/planta_ilha.png"
	planta_em = Rect2(-100, -84, 200, 180)
	lugares = {LUGAR_Entrada = "Entrada", LUGAR_Estacionamento = "Estacionamento", LUGAR_Escadaria = "Escadaria", LUGAR_Beco = "Beco", BOMBA_B = "Área B, feira", LUGAR_Obra = "Obra", LUGAR_Bairro_Baixo = "Bairro baixo", LUGAR_Escada_Ingreme = "Escada íngreme",
		LUGAR_Ladeira = "Ladeira", LUGAR_Predio = "Prédio", BOMBA_A = "Área A, terraço", LUGAR_Caixa_dAgua = "Caixa d'água", LUGAR_Campo = "Campinho", LUGAR_Mirante = "Mirante", LUGAR_Trilha = "Trilha", NASCE_ATAQUE_3 = "Base de ataque", NASCE_DEFESA_3 = "Base de defesa"}
	postos = [[-6.4, 44.2, 0.0], [-22.0, 50.0, 0.0], [4.9, 29.2, 6.5], [-1.4, 29.5, 6.5], [-7.2, 16.6, 13.0], [11.5, 11.6, 13.0], [-15.4, -1.8, 15.2], [-9.6, 2.6, 15.2],
		[2.8, -4.6, 21.7], [29.4, -27.0, 23.5], [13.4, -13.8, 23.5], [48.0, -18.2, 23.5], [6.0, -16.4, 23.5], [-40.2, 25.4, 2.2], [40.0, 31.2, 6.4], [52.6, 1.0, 15.5]] # achados por ferramentas/postos_ilha.gd
	atalhos = [["NASCE_ATAQUE_3", "Base de ataque"], ["BOMBA_B", "Feira"], ["BOMBA_A", "Terraço"], ["LUGAR_Obra", "Obra"], ["LUGAR_Campo", "Campinho"], ["LUGAR_Mirante", "Mirante"], ["LUGAR_Bairro_Baixo", "Bairro baixo"], ["LUGAR_Ladeira", "Ladeira"]]
	horas = {
		dia = {sol = Vector3(3.3, 2.75, 2.05), amb = Vector3(1.3, 1.27, 1.22), nevoa = Color("#a9b6c2"), perto = 70.0, longe = 900.0, luzes = 0.0, abre = 1.12, ceu = Vector2(0, 0)},
		tarde = {sol = Vector3(5.2, 2.05, 0.62), amb = Vector3(0.86, 0.62, 0.68), nevoa = Color("#c98a6a"), perto = 40.0, longe = 620.0, luzes = 0.45, abre = 1.15, ceu = Vector2(1, 0)},
		noite = {sol = Vector3(0.24, 0.33, 0.58), amb = Vector3(0.15, 0.2, 0.34), nevoa = Color("#0e1522"), perto = 25.0, longe = 420.0, luzes = 1.0, abre = 1.5, ceu = Vector2(0, 1)},
	}
	TIPOS_L = {poste = {c = Vector3(34, 22, 11), a = 13.0, halo = 230.0}, campo = {c = Vector3(75, 62, 46), a = 30.0, halo = 190.0}}

func carrega(nv: Dictionary, avisa := Callable()) -> void:
	J = Dados.json(I + "mapa.json")
	sol = Vector3(J.sol[0], J.sol[1], J.sol[2]).normalized()
	_abre_sondas()
	malhas = Dados.cena(I + "mapa")
	var por := {}
	for o: MeshInstance3D in malhas.get_children():
		var m: ShaderMaterial = o.mesh.surface_get_material(0)
		por[m.resource_name] = m
	mats.assign(por.values())
	var P: Dictionary = Dados.json(I + "padroes.json")
	var nomes: Array = J.camadas
	var passo := func(a: float, b: float) -> Callable: return func(x: float) -> void: if avisa.is_valid(): avisa.call(lerpf(a, b, x))
	var cor := await Dados.camadas(nomes.map(func(n): return I + "tex/cor_" + n), nv.corta, passo.call(0.0, 0.42))
	var nr := await Dados.camadas(nomes.map(func(n): return I + "tex/nr_" + n), nv.corta, passo.call(0.42, 0.55))
	await Dados.texturas(["folhas", "pedra_cor", "pedra_nr", "chao_cor"].map(func(n): return [I + "tex/" + n, nv.corta]), passo.call(0.55, 0.72))
	var tx := func(n: String) -> Texture2D: return Dados.tex[I + "tex/" + n]
	var luz := ImageTexture.create_from_image(_webp(I + "luz/luz.fig"))
	Dados.tex["luz_mapa"] = luz
	var sujo := _miuda("sujo")
	var tab := PackedVector4Array()
	for n: String in nomes:
		var c: Array = CAMADA[n]
		tab.append(Vector4(c[0], c[1], c[2], J.ganho.get(n, 1.0)))
	while tab.size() < 28:
		tab.append(Vector4.ZERO)
	var media := func(n: String) -> Vector3: return Vector3(P[n].media[0], P[n].media[1], P[n].media[2])
	for m in mats:
		m.set_shader_parameter("t_cor", cor)
		m.set_shader_parameter("t_nr", nr)
		m.set_shader_parameter("t_luz", luz)
		m.set_shader_parameter("t_sujo", sujo)
	por.casa.set_shader_parameter("camada", tab)
	var tintas := PackedVector4Array()
	for q: Array in J.tintas:
		tintas.append(Vector4(q[0], q[1], q[2], q[3]))
	tintas.resize(80)
	por.casa.set_shader_parameter("tinta", tintas)
	por.casa.set_shader_parameter("fio", int(J.get("fio", -1)))
	por.pedra.set_shader_parameter("t_pedra", tx.call("pedra_cor"))
	por.pedra.set_shader_parameter("t_relevo", tx.call("pedra_nr"))
	por.pedra.set_shader_parameter("qual", float(nomes.find("rocha")))
	por.pedra.set_shader_parameter("media", media.call("rocha"))
	por.chao.set_shader_parameter("t_cima", tx.call("chao_cor"))
	por.chao.set_shader_parameter("folha", Vector4(-100, -92, 200, 0))
	por.chao.set_shader_parameter("quais", Vector3(nomes.find("capim"), nomes.find("terra"), nomes.find("areia")))
	for n in ["capim", "terra", "areia"]:
		por.chao.set_shader_parameter("m_" + n, media.call(n))
	por.chao.set_shader_parameter("mar", float(J.mar))
	_planta(tx.call("folhas"))
	if avisa.is_valid():
		avisa.call(0.86)
	await get_tree().process_frame
	_colide()
	add_child(malhas)
	add_child(chao)
	await _desenha_sombra(nv)
	for m in mats:
		m.set_shader_parameter("t_sombra", Dados.tex["sombra"])
	if FileAccess.file_exists(Dados.D + I + "luz/reflexos_mapa.bin"):
		_onde = Dados.aberto(I + "luz/reflexos_mapa.bin")
	_abre_visao()
	_lampadas()
	_faz_ceu()
	_sombra_viva(nv)
	muda_nivel(nv)
	if avisa.is_valid():
		avisa.call(1.0)

func _miuda(n: String, mips := true) -> ImageTexture:
	var i := Image.new()
	i.load_png_from_buffer(FileAccess.get_file_as_bytes(Dados.D + I + "tex/" + n + ".fig"))
	if mips:
		i.generate_mipmaps()
	return ImageTexture.create_from_image(i)

# ---------- a mata ----------
## junta as plantas de cada pedaço do terreno numa malha só. Tudo é cartão de quatro cantos, então uma lista de índices serve para todos
func _planta(folhas: Texture2D) -> void:
	var M: Dictionary = Dados.json(I + "mata.json")
	var b := Dados.aberto(I + "mata.bin")
	var pl := Dados.aberto(I + "plantas.bin")
	var tipos := []
	var maior := 0
	for n: String in M.nomes:
		var L := []
		for p: Array in M.plantas[n]:
			var c := 4 * int(p[1])
			var f := pl.slice(p[0], int(p[0]) + c * 44).to_float32_array()
			var V := PackedVector3Array()
			var N := PackedVector3Array()
			var T2 := PackedVector2Array()
			var C := PackedFloat32Array()
			V.resize(c)
			N.resize(c)
			T2.resize(c)
			C.resize(c)
			for i in c:
				var o := 11 * i
				V[i] = Vector3(f[o], f[o + 1], f[o + 2])
				N[i] = Vector3(f[o + 3], f[o + 4], f[o + 5])
				T2[i] = Vector2(f[o + 6], f[o + 7])
				C[i] = int(f[o + 10]) + (clampi(roundi(f[o + 8] / 1.2 * 255), 0, 255) << 8) + (clampi(roundi(f[o + 9] * 255), 0, 255) << 16)
			L.append({v = V, n = N, t = T2, c = C, q = c})
		tipos.append(L)
	var luz := ImageTexture.create_from_image(_png(I + "luz/luz_mata.fig"))
	var mat := ShaderMaterial.new()
	mat.shader = load("res://luz/ilha_folha.gdshader")
	mat.set_shader_parameter("t_folha", folhas)
	mat.set_shader_parameter("t_cacho", luz)
	var mc := mat.duplicate() as ShaderMaterial
	mc.set_shader_parameter("alcance", 24.0)
	mats.append(mat)
	mats.append(mc)
	var vazia := func() -> Array: return [PackedVector3Array(), PackedVector3Array(), PackedVector2Array(), PackedFloat32Array(), PackedFloat32Array()]
	var ped := []
	for p in M.pedacos:
		ped.append([vazia.call(), vazia.call()])
	for x: Array in M.faixas:
		var L: Array = tipos[int(x[1])]
		var par: Array = ped[int(x[0])]
		for i in range(int(x[2]), int(x[2]) + int(x[3])):
			var o := 28 * i
			var at := Vector3(b.decode_u16(o), b.decode_u16(o + 2), b.decode_u16(o + 4)) * (256.0 / 65535.0) - Vector3(128, 16, 128)
			var e := 4.0 / 32767.0
			var B := Basis(Vector3(b.decode_s16(o + 6), b.decode_s16(o + 8), b.decode_s16(o + 10)) * e, Vector3(b.decode_s16(o + 12), b.decode_s16(o + 14), b.decode_s16(o + 16)) * e, Vector3(b.decode_s16(o + 18), b.decode_s16(o + 20), b.decode_s16(o + 22)) * e)
			var k := b.decode_u32(o + 24)
			var base := [k & 0xfffff, (k & 0xfffff) + (k >> 20)]
			for l in 2:
				if l >= L.size() and M.pedacos[int(x[0])] == "g":
					continue
				var li := mini(l, L.size() - 1)
				var t: Dictionary = L[li]
				var d: Array = par[l]
				d[0].append_array(Transform3D(B, at) * (t.v as PackedVector3Array))
				d[1].append_array(Transform3D(B, Vector3.ZERO) * (t.n as PackedVector3Array))
				d[2].append_array(t.t)
				d[3].append_array(t.c)
				var u := PackedFloat32Array()
				u.resize(t.q)
				u.fill(base[li])
				d[4].append_array(u)
	for p in ped:
		for d in p:
			maior = maxi(maior, d[0].size() / 4)
	var ind := PackedInt32Array()
	ind.resize(6 * maior)
	for i in maior:
		var v := 4 * i
		ind[6 * i] = v
		ind[6 * i + 1] = v + 1
		ind[6 * i + 2] = v + 2
		ind[6 * i + 3] = v
		ind[6 * i + 4] = v + 2
		ind[6 * i + 5] = v + 3
	var fmt := (Mesh.ARRAY_CUSTOM_R_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_R_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT) | Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES
	for i in ped.size():
		var capim: bool = M.pedacos[i] == "g"
		for l in 2:
			var d: Array = ped[i][l]
			var o := MeshInstance3D.new()
			o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if d[0].size():
				var A := []
				A.resize(Mesh.ARRAY_MAX)
				A[Mesh.ARRAY_VERTEX] = d[0]
				A[Mesh.ARRAY_NORMAL] = d[1]
				A[Mesh.ARRAY_TEX_UV] = d[2]
				A[Mesh.ARRAY_CUSTOM0] = d[3]
				A[Mesh.ARRAY_CUSTOM1] = d[4]
				A[Mesh.ARRAY_INDEX] = ind.slice(0, 6 * (d[0].size() / 4))
				var m := ArrayMesh.new()
				m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, fmt)
				m.surface_set_material(0, mc if capim else mat)
				o.mesh = m
			o.set_meta("f", 5)
			if capim:
				o.visibility_range_end = 34.0
			elif l == 0:
				o.visibility_range_end = PERTO
			else:
				o.visibility_range_begin = PERTO
			add_child(o)
			(_mata if l == 0 else _extra).append(o)
const PERTO := 30.0

func _png(f: String) -> Image:
	var i := Image.new()
	i.load_png_from_buffer(FileAccess.get_file_as_bytes(Dados.D + f))
	return i

# ---------- em que se pisa e se bate ----------
func _colide() -> void:
	chao = StaticBody3D.new()
	chao.name = "Chao"
	chao.collision_layer = 1
	var c := Dados.cena(I + "colisao")
	var F := {}
	for o: MeshInstance3D in c.get_children():
		F[String(o.name)] = o.mesh.get_faces()
	c.free()
	for o: MeshInstance3D in malhas.get_children():
		var f: int = o.get_meta("f")
		if f == 3 or f == 4:
			var n := "terra" if f == 3 else "pedra"
			var A: PackedVector3Array = F.get(n, PackedVector3Array())
			A.append_array(o.mesh.get_faces())
			F[n] = A
	for n: String in F:
		var s := ConcavePolygonShape3D.new()
		s.backface_collision = true
		s.set_faces(F[n])
		var q := CollisionShape3D.new()
		q.name = n
		q.shape = s
		if n == "limite": # a parede invisível segura quem anda, não a bala
			var l := StaticBody3D.new()
			l.name = "Limite"
			l.collision_layer = 2
			l.add_child(q)
			add_child(l)
		else:
			chao.add_child(q)

# ---------- a sombra do sol, desenhada aqui ----------
func _desenha_sombra(nv: Dictionary) -> void:
	var L := Transform3D.IDENTITY.looking_at(-sol, Vector3.UP).basis # x, y na folha; z para o sol
	var lo := Vector3(INF, INF, INF)
	var hi := -lo
	var todos: Array[MeshInstance3D] = []
	for o: MeshInstance3D in malhas.get_children():
		if not o.get_meta("f") in [1, 6]: # a rede e os fios são finos demais para a folha da sombra
			todos.append(o)
	for i in _mata.size():
		if _mata[i].mesh and _mata[i].visibility_range_end == PERTO:
			todos.append(_mata[i])
	for o in todos:
		var a := o.mesh.get_aabb()
		for k in 8:
			var q := a.get_endpoint(k) * L
			lo = lo.min(q)
			hi = hi.max(q)
	var lado := maxf(hi.x - lo.x, hi.y - lo.y) + 1.0
	var fundo := hi.z - lo.z + 4.0
	var meio := (lo + hi) * 0.5
	var vp := SubViewport.new()
	vp.size = Vector2i(nv.sombra, nv.sombra)
	vp.own_world_3d = true
	vp.msaa_3d = Viewport.MSAA_DISABLED
	vp.positional_shadow_atlas_size = 0
	vp.mesh_lod_threshold = 0.0
	vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = lado
	cam.near = 0.05
	cam.far = fundo
	cam.transform = Transform3D(L, L * Vector3(meio.x, meio.y, hi.z + 2.0))
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color.WHITE
	cam.environment = e
	vp.add_child(cam)
	var ms := [ShaderMaterial.new(), ShaderMaterial.new()]
	for i in 2:
		ms[i].shader = load("res://luz/ilha_sol.gdshader")
		ms[i].set_shader_parameter("folha", float(i))
		ms[i].set_shader_parameter("fundo", fundo)
	ms[1].set_shader_parameter("t_folha", Dados.tex[I + "tex/folhas"])
	for o in todos:
		var c := MeshInstance3D.new()
		c.mesh = o.mesh
		c.material_override = ms[1 if o.get_meta("f") == 5 else 0]
		c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		vp.add_child(c)
	add_child(vp)
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var im := vp.get_texture().get_image()
	im.convert(Image.FORMAT_RG8)
	_guarda_sombra(Image.create_from_data(im.get_width(), im.get_height(), false, Image.FORMAT_LA8, im.get_data()))
	var P := Projection(Vector4(1 / lado, 0, 0, 0), Vector4(0, -1 / lado, 0, 0), Vector4(0, 0, -1 / fundo, 0), Vector4(0.5, 0.5, 0, 1))
	_sol_m = P * Projection(cam.global_transform.affine_inverse())
	g("g_sol_m", _sol_m)
	vp.queue_free()

func _lista_de_lampadas() -> Array:
	return J.lampadas.map(func(l): return [[l[0], l[1], l[2]], l[3]])

# ---------- o que se vê de cada canto ----------
func _abre_visao() -> void:
	var f := FileAccess.open_compressed(Dados.D + I + "visao.bin", FileAccess.READ, FileAccess.COMPRESSION_ZSTD)
	if not f or f.get_32() != malhas.get_child_count() + _mata.size():
		push_warning("A lista do que se vê não é deste mapa")
		return
	_um = f.get_32()
	_celas = Vector3i(f.get_32(), f.get_32(), f.get_32())
	var n := f.get_32()
	_celas_em = Vector3(f.get_float(), f.get_float(), f.get_float())
	_celas_tam = Vector3(f.get_float(), f.get_float(), f.get_float())
	_onde_ve = f.get_buffer(4 * _celas.x * _celas.y * _celas.z).to_int32_array()
	_vis = f.get_buffer(n * _um)
	for o: MeshInstance3D in malhas.get_children():
		_blocos.append([o.get_instance()])
	for i in _mata.size():
		_blocos.append([_mata[i].get_instance(), _extra[i].get_instance()])
	_ligados.resize(_um)
	_ligados.fill(255)

func _cela_de(p: Vector3) -> int:
	var c := Vector3i(((p - _celas_em) / _celas_tam).floor())
	if c != c.clamp(Vector3i.ZERO, _celas - Vector3i.ONE):
		return -1
	return _onde_ve[(c.y * _celas.z + c.z) * _celas.x + c.x]

func mostra(q: bool) -> void:
	if malhas.visible == q:
		return
	super(q)
	for i in _mata.size():
		_mata[i].visible = q
		_extra[i].visible = q

func _domo_sombreador() -> ShaderMaterial:
	var d := ShaderMaterial.new()
	d.shader = load("res://luz/domo_mar.gdshader")
	d.set_shader_parameter("mar", float(J.mar))
	d.set_shader_parameter("t_onda", _miuda("onda"))
	d.set_shader_parameter("t_fundo", _miuda("fundo", false))
	return d

# ---------- luz do lugar ----------
func _abre_sondas() -> void:
	var b := Dados.aberto(I + "sondas.bin")
	_nx = b.decode_u32(0)
	_nz = b.decode_u32(4)
	var n := b.decode_u32(8)
	var o := 12
	_col = b.slice(o, o + 4 * (_nx * _nz + 1)).to_int32_array()
	o += 4 * (_nx * _nz + 1)
	_alt = b.slice(o, o + 4 * n).to_float32_array()
	o += 4 * n
	_cor = b.slice(o, o + 24 * n)

## o lugar mais perto dessa altura na coluna (x, z) da grade
func _andar(x: int, z: int, y: float, folga: float) -> int:
	if x < 0 or z < 0 or x >= _nx or z >= _nz:
		return -1
	var k := z * _nx + x
	var m := -1
	var d := folga
	for i in range(_col[k], _col[k + 1]):
		var e := absf(_alt[i] - y)
		if e < d:
			d = e
			m = i
	return m

func sonda(p: Vector3) -> PackedVector3Array:
	var fx := (p.x + 100.0) / GRADE
	var fz := (p.z + 90.0) / GRADE
	var x0 := floori(fx)
	var z0 := floori(fz)
	var w := 0.0
	var sai := PackedVector3Array()
	sai.resize(6)
	for d in 4:
		var i := _andar(x0 + (d & 1), z0 + (d >> 1), p.y - 1.0, 2.2)
		if i < 0:
			continue
		var q := (fx - x0 if d & 1 else 1 - fx + x0) * (fz - z0 if d >> 1 else 1 - fz + z0) + 1e-3
		w += q
		var o := 24 * i
		for f in 6:
			var c := Vector3(_cor[o + 4 * f], _cor[o + 4 * f + 1], _cor[o + 4 * f + 2]) / 255.0
			c *= c
			sai[f] += Vector3(c.x / (1.004 - c.x), c.y / (1.004 - c.y), c.z / (1.004 - c.z)) * q
	if w <= 0:
		return PackedVector3Array()
	for f in 6:
		sai[f] /= w
	return sai

func _cubo_do_meio() -> Cubemap:
	return Dados.cubo(I + "luz/reflexo_%s_meio" % hora)

func _cubo(i: int) -> Cubemap:
	if not _cubos.has(i):
		_cubos[i] = Dados.cubo(I + "luz/reflexo_%s_%d" % [hora, i])
	return _cubos[i]

func _qual_cubo(p: Vector3) -> int:
	if _onde.is_empty():
		return 0
	var x := roundi((p.x + 100.0) / GRADE)
	var z := roundi((p.z + 90.0) / GRADE)
	var i := _andar(x, z, p.y - 1.0, 4.0)
	if i < 0:
		return maxi(cubo_a, 0)
	return _onde[i]

## coberto é debaixo de laje ou de telhado: a mata também é escura, mas nela o som não tem eco
func olho(c: Vector3, dt: float, ja := false) -> void:
	super(c, dt, ja)
	_t_teto -= dt
	if ja or _t_teto <= 0:
		_t_teto = 0.35
		var q := PhysicsRayQueryParameters3D.create(c, c + Vector3(0, 6, 0), 1)
		_coberto = is_inside_tree() and not get_world_3d().direct_space_state.intersect_ray(q).is_empty()
	dentro = _coberto
var _t_teto := 0.0
var _coberto := false
