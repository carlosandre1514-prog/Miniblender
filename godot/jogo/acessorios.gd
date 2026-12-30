class_name Acessorios
# Os acessórios das armas: abre as malhas, tira da arma as peças que saem, põe as novas no lugar e diz para onde foram a mira, a boca e a mão.
# As malhas são feitas por ferramentas/acessorios (pecas.js → monta.mjs) e os cortes por cortes.py; aqui não há textura nenhuma.
const D := "res://acessorios/"
static var J := {}
static var C := {}
static var MAO := {}
static var _bin := PackedByteArray()
static var _cortes := PackedByteArray()
static var _malhas := {}

static func _abre() -> void:
	if J:
		return
	J = JSON.parse_string(FileAccess.get_file_as_string(D + "pecas.json"))
	C = JSON.parse_string(FileAccess.get_file_as_string(D + "cortes.json"))
	MAO = JSON.parse_string(FileAccess.get_file_as_string(D + "mao.json"))
	_bin = FileAccess.get_file_as_bytes(D + "pecas.bin").decompress(int(J.cru), FileAccess.COMPRESSION_ZSTD)
	_cortes = FileAccess.get_file_as_bytes(D + "cortes.bin").decompress(int(C.cru), FileAccess.COMPRESSION_ZSTD)

static func medidas(peca: String) -> Dictionary:
	_abre()
	return J.medidas.get(peca, {})

## a malha de uma peça, em metros, deslocada de d. Guardada: a segunda vez é de graça
static func malha(nome: String, d := Vector3.ZERO) -> ArrayMesh:
	var chave := "%s %s" % [nome, d]
	if _malhas.has(chave):
		return _malhas[chave]
	_abre()
	var q: Dictionary = J.pecas[nome]
	var n := int(q.v)
	var ni := int(q.i)
	var o := int(q.de)
	var lo := Vector3(q.lo[0], q.lo[1], q.lo[2]) + d
	var k := (Vector3(q.hi[0], q.hi[1], q.hi[2]) + d - lo) / 16383.0
	var P := PackedVector3Array()
	var N := PackedVector3Array()
	var cor := PackedColorArray()
	var U := PackedVector2Array()
	var V := PackedVector2Array()
	P.resize(n)
	N.resize(n)
	cor.resize(n)
	U.resize(n)
	V.resize(n)
	var pal := []
	for m in J.materiais:
		var c := Color(m[0], m[1], m[2]).linear_to_srgb()
		pal.append([c, Vector2(m[3], m[4]), Vector2(m[5], m[6])])
	var a := Vector3i.ZERO
	for i in n:
		for e in 3:
			var z := _bin[o + 2 * n * e + i] | _bin[o + (2 * e + 1) * n + i] << 8
			a[e] += -((z + 1) >> 1) if z & 1 else z >> 1
		P[i] = lo + Vector3(a) * k
		var x := _bin[o + 6 * n + i] / 127.5 - 1.0
		var y := _bin[o + 7 * n + i] / 127.5 - 1.0
		var w := 1 - absf(x) - absf(y)
		if w < 0:
			var x0 := x
			x = (1 - absf(y)) * (1.0 if x >= 0 else -1.0)
			y = (1 - absf(x0)) * (1.0 if y >= 0 else -1.0)
		N[i] = Vector3(x, y, w).normalized()
		var m: Array = pal[_bin[o + 8 * n + i]]
		var c: Color = m[0]
		c.a = _bin[o + 9 * n + i] / 248.0
		cor[i] = c
		U[i] = m[1]
		V[i] = m[2]
	var I := PackedInt32Array()
	I.resize(ni)
	var maior := 0
	o += 10 * n
	for i in range(0, ni, 3): # o motor quer a frente do triângulo no outro sentido
		for e in 3:
			var x := maior - (_bin[o + i + e] | _bin[o + ni + i + e] << 8)
			if x == maior:
				maior += 1
			I[i + 2 - e] = x
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	A[Mesh.ARRAY_VERTEX] = P
	A[Mesh.ARRAY_NORMAL] = N
	A[Mesh.ARRAY_COLOR] = cor
	A[Mesh.ARRAY_TEX_UV] = U
	A[Mesh.ARRAY_TEX_UV2] = V
	A[Mesh.ARRAY_INDEX] = I
	var r := ArrayMesh.new()
	r.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
	_malhas[chave] = r
	return r

# ---------- escolha ----------
## só o que cabe na malha que está na mão: a skin de malha própria não troca cano, coronha nem o guarda-mão
static func cabe(info: Dictionary, q: Dictionary) -> Dictionary:
	if info.get("modelo", info.id) == info.id or q.is_empty():
		return q
	var r := {}
	for k in q:
		if k in encaixes_da_skin(info):
			r[k] = q[k]
	return r

static func encaixes_da_skin(info: Dictionary) -> Array:
	return ["mira", "boca", "baixo", "lado"] + ([] if info.get("cristal", false) else ["pente"])

## os dados da arma com os acessórios: munição, efeitos, luneta e onde fica o olho. vez: aumento escolhido nas miras que variam
static func veste(info: Dictionary, J0: Dictionary, q: Dictionary, vez := 0) -> void:
	q = Catalogo.arruma(info.id, cabe(info, q))
	var ef := Catalogo.efeitos(info.id, q)
	info.ac = q
	info.ef = ef
	info.vez = 0
	if ef.tiros:
		info.tiros = float(ef.tiros)
	if ef.get("calibre"):
		info.calibre = ef.calibre
	info.cad = float(info.cad) * ef.cad
	var m: String = q.get("mira", "")
	if not m:
		return
	var a: Dictionary = Catalogo.ARMAS[info.id]
	var d := Catalogo.item(info.id, "mira", m)
	var at := Vector2(a.trilho[0], a.trilho[1]) * 0.001
	for k in ["lente", "ocular", "luneta", "reticulo", "capa"]:
		info.erase(k)
	var M := medidas("m_holo" if m == "m_hibrida" else m)
	if m == "m_hibrida":
		info.zooms = [1.0, 3.0]
		info.vez = vez % 2
		if info.vez:
			M = medidas("m_lupa").duplicate()
			M.reticulo = 7
			at.x -= 0.050
		else:
			at.x += 0.037
	elif M.get("zoom") is Array:
		var b: Array = M.zoom
		info.zooms = [b[0], roundf(sqrt(b[0] * b[1])), b[1]]
		if b[0] < 2:
			info.zooms[1] = 3.0
		info.vez = vez % 3
	var y: float = at.y + M.alt * 0.001
	if d.has("alt"):
		y = d.alt[1] * 0.001
		at.x = d.alt[0] * 0.001
	info.olho = [J0.olho[0], y - float(J0.cabo[1])]
	if M.has("lente"):
		info.lente = [at.x + M.lente[0] * 0.001, y, M.lente[1] * 0.001]
		info.ocular = [at.x + M.ocular[0] * 0.001, M.ocular[1] * 0.001, M.ocular[2] * 0.001]
		info.luneta = info.zooms[info.vez] if info.has("zooms") else float(M.zoom)
		info.reticulo = float(M.get("reticulo", 1))
		info.capa = M.get("capa", "#7f9bff")
		info.termica = M.get("termica", false)
		info.capuz = M.get("capuz", 0.0) * 0.001
	else:
		info.olho[0] = at.x - float(J0.cabo[0])
		info.atras = M.get("atras", 0.15)
		if M.has("vidro"):
			info.vidro = {x = at.x + M.vidro.x * 0.001, y = y, w = M.vidro.get("w", M.vidro.get("r", 0)) * 0.001, h = M.vidro.get("h", M.vidro.get("r", 0)) * 0.001, k = M.vidro.get("k", M.vidro.get("r", 0)) * 0.001, tipo = float(M.tipo)}

# ---------- montagem ----------
## deixa a arma com os acessórios de info.ac. Só mexe se algo mudou
static func monta(a: Operador.Arma, info: Dictionary) -> bool:
	var q: Dictionary = info.get("ac", {})
	var chave := JSON.stringify([q, info.get("vez", 0) if q.get("mira", "") == "m_hibrida" else 0], "", true)
	a.info = info
	if a.ac == chave or (a.ac == "" and q.is_empty()):
		return false
	_abre()
	_desmonta(a)
	a.ac = chave
	if q.is_empty():
		return true
	var G: Dictionary = Catalogo.ARMAS[info.id]
	var pele: bool = info.get("modelo", info.id) != info.id
	if not a.mat_ac:
		a.mat_ac = ShaderMaterial.new()
		a.mat_ac.shader = load("res://luz/acessorio.gdshader")
		a.mat_ac.set_shader_parameter("tem", Vector4(0, 0, 0, 0.5))
		a.mat_ac.set_shader_parameter("t_ruido", Dados.tex.get("ruido"))
		a.mat_ac.set_shader_parameter("t_sombra", Dados.tex.get("sombra"))
		a.mat_ac.set_shader_parameter("t_viva", Dados.tex.get("viva"))
		a.mat_ac.set_shader_parameter("claro", info.get("claro", 1.15))
		a.mats.append(a.mat_ac)
	var tira := {} # peça da arma -> até que x ela sai (INF: inteira)
	var fora := func(L: Array) -> void:
		for x: String in L:
			tira[x.get_slice("<", 0)] = x.get_slice("<", 1).to_float() * 0.001 if "<" in x else INF
	var cano: Dictionary = Catalogo.item(info.id, "cano", q.get("cano", "")) if G.has("cano") else {}
	# mira
	var m: String = q.get("mira", "")
	if m:
		var d := Catalogo.item(info.id, "mira", m)
		fora.call(G.get("tira_mira", []))
		fora.call(d.get("tira", []))
		if d.has("p"):
			_pecas(a, d.p.map(func(x): return [x[0], [cano.massa, x[1][1], 0]] if cano.has("massa") and x[0] == "m_massa_alta" else x), G.get("pai_mira", ""))
		else:
			if G.has("base"):
				_pecas(a, [G.base])
			var t := Vector3(G.trilho[0], G.trilho[1], 0)
			if m == "m_hibrida":
				_peca(a, "m_holo", t + Vector3(37, 0, 0))
				_peca(a, "m_lupa_base", t + Vector3(-50, 0, 0))
				var l := _peca(a, "m_lupa", t + Vector3(-50, 0, 0))
				if not info.get("vez", 0): # tombada para a direita, em volta do pino
					var e: Array = medidas("m_lupa").eixo
					var p0 := Vector3(0, e[0], e[1]) * 0.001
					l.transform = Transform3D(Basis.IDENTITY, t * 0.001 + Vector3(-0.05, 0, 0) + p0) * Transform3D(Basis(Vector3.RIGHT, deg_to_rad(118)), Vector3.ZERO) * Transform3D(Basis.IDENTITY, -p0)
			else:
				_peca(a, m, t, G.get("pai_mira", ""))
		if d.get("massa_esc"):
			fora.call(["Base da massa", "Massa de mira"])
			_peca(a, "m_massa_esc", Vector3(cano.get("boca", G.ponta) - 34, 11.6, 0))
		if info.has("vidro"):
			_vidro(a, info.vidro, G.get("pai_mira", ""))
	# cano e boca
	var ponta: float = cano.get("boca", G.ponta)
	var fecha: bool = cano.get("fecha", "") == "boca"
	if cano:
		fora.call(cano.get("tira", []))
		_pecas(a, cano.get("p", []))
	var b: String = q.get("boca", "")
	var s0: Vector3 = a.rep_boca
	if b:
		var d := Catalogo.item(info.id, "boca", b)
		if not pele:
			fora.call(G.tira_boca)
		_peca(a, b, Vector3(ponta, 0, 0), d.get("pai", G.get("pai_boca", "")))
		a.nos.soquete_boca.position = Vector3((ponta + medidas(b).boca) * 0.001, 0, 0)
	elif fecha:
		a.nos.soquete_boca.position = Vector3(ponta * 0.001, 0, 0)
	elif ponta != G.ponta:
		var dx: float = (ponta - G.ponta) * 0.001
		if G.tira_boca: # a boca de fábrica anda junto com a ponta do cano
			var L := {}
			for x in G.tira_boca:
				L[x] = INF
			fora.call(G.tira_boca)
			var o := MeshInstance3D.new()
			o.mesh = _corta(a, "corpo", L, true)
			o.position.x = dx
			_poe(a, o, a.no)
		a.nos.soquete_boca.position = s0 + Vector3(dx, 0, 0)
	# embaixo
	var i: String = q.get("baixo", "")
	var em: Array = cano.get("baixo", G.get("onde_baixo", [0, 0]))
	if i or cano.get("solta", false):
		fora.call(G.get("tira_baixo", []))
	var d := Catalogo.item(info.id, "baixo", i) if G.has("onde_baixo") else {}
	a.mao = {}
	if d:
		em = [minf(em[0], d.em[0]), d.em[1]] if d.has("em") else em # no cano curto o trilho acaba antes
		fora.call(d.get("tira", []))
		var pai: String = G.get("pai_baixo", "")
		if d.has("p"):
			_pecas(a, d.p)
			if d.get("telha", false): # as barras que empurram o ferrolho ficam
				a.nos.eixo_telha.mesh = _corta(a, "eixo_telha", {"Telha" = INF}, false)
				a.trocadas.append("eixo_telha")
		elif i and i != "nada":
			if G.has("calco"):
				_peca(a, G.calco, Vector3(em[0], em[1], 0), pai)
			var x := Vector3(em[0] + (34.0 if d.get("mao") == "lanca" else 0.0), em[1], 0)
			_peca(a, i, x, pai)
			if d.get("granada", false):
				a.granada = _peca(a, i + "_tiro", x, pai)
				a.boca_granada = (x + Vector3(medidas(i).boca[0], medidas(i).boca[1], 0)) * 0.001
			if d.get("bipe", false):
				a.pernas = _peca(a, "i_bipe_pernas", x + Vector3(0, medidas("i_bipe_pernas").eixo[1], 0), pai)
				a.pernas.rotation.z = PI / 2 - 0.06
		if d.has("mao"):
			_mao(a, d.mao, Vector3(em[0], em[1], 0) * 0.001, pai)
	if not i and cano.get("solta", false): # guarda-mão novo e mais curto: o punho de fábrica vem junto
		_peca(a, "i_vert", Vector3(em[0], em[1], 0))
		_mao(a, "punho", Vector3(em[0], em[1], 0) * 0.001, "")
	# de lado
	var l: String = q.get("lado", "")
	if G.has("onde_lado"):
		var dl := Catalogo.item(info.id, "lado", l)
		fora.call(dl.get("tira", []))
		if cano.get("solta", false):
			fora.call(Catalogo.LASER_M4 + Catalogo.LANTERNA_M4)
		if dl.has("p"):
			_pecas(a, dl.p)
		elif (l and l != "nada" and not dl.get("fabrica", false)) or (cano.get("solta", false) and l != "nada"):
			var z: Array = cano.get("lado", G.onde_lado)
			var L := []
			if dl.get("lanterna", false):
				L.append(["l_lanterna", -1])
			if dl.get("laser", false):
				L.append(["l_laser", 1 if L else -1])
			for x in L:
				var t := Vector3(z[0], z[1], z[2] * x[1])
				if G.has("calco_lado"):
					_peca(a, G.calco_lado, t, "", x[1] < 0)
				var o := _peca(a, x[0], t, "", x[1] < 0)
				var mm := medidas(x[0])
				if mm.has("foco"):
					a.foco = [o, Vector3(mm.foco[0], mm.foco[1], mm.foco[2]) * 0.001]
				if mm.has("raio"):
					a.raio = [o, Vector3(mm.raio[0], mm.raio[1], mm.raio[2]) * 0.001]
	if d.has("foco"):
		for n in a.nos:
			if a.nos[n].has_meta("peca") and a.nos[n].get_meta("peca") == d.foco:
				var mm := medidas(d.foco)
				if mm.has("foco"):
					a.foco = [a.nos[n], Vector3(mm.foco[0], mm.foco[1], mm.foco[2]) * 0.001]
				if mm.has("raio"):
					a.raio = [a.nos[n], Vector3(mm.raio[0], mm.raio[1], mm.raio[2]) * 0.001]
	# coronha e extra
	if q.get("coronha", ""):
		var x := Catalogo.item(info.id, "coronha", q.coronha)
		fora.call(G.tira_coronha)
		fora.call(x.get("tira", []))
		_peca(a, q.coronha, Vector3.ZERO)
	if q.get("extra", ""):
		_pecas(a, Catalogo.item(info.id, "extra", q.extra).p)
	# carregador: a malha troca no próprio eixo, e com isso a recarga e o pente que cai já saem certos
	if q.get("pente", ""):
		var x := Catalogo.item(info.id, "pente", q.pente)
		if x.has("p"):
			fora.call(x.get("tira", []))
			_pecas(a, x.p)
		else:
			var e: MeshInstance3D = a.nos.eixo_carregador
			var r := (malha(q.pente, -a.rep.eixo_carregador.origin + Vector3(G.get("pente_dx", 0) * 0.001, 0, 0)).duplicate()) as ArrayMesh
			r.surface_set_material(0, a.mat_ac)
			e.mesh = r
			a.trocadas.append("eixo_carregador")
			if a.novo:
				(a.novo.get_child(0) as MeshInstance3D).mesh = r
			a.soltas.clear()
	if tira and not pele:
		(a.no as MeshInstance3D).mesh = _corta(a, "corpo", tira, false)
		a.trocadas.append("corpo")
	return true

static func _desmonta(a: Operador.Arma) -> void:
	for k in a.nos.keys():
		if String(k).begins_with("ac_"):
			a.nos[k].get_parent().remove_child(a.nos[k])
			a.nos[k].queue_free()
			a.nos.erase(k)
	if not a.guardadas:
		a.rep_boca = a.nos.soquete_boca.position
		a.guardadas = {corpo = a.no.mesh}
		for k in ["eixo_carregador", "eixo_telha"]:
			if a.nos.get(k) is MeshInstance3D:
				a.guardadas[k] = a.nos[k].mesh
	for k in a.trocadas:
		(a.no if k == "corpo" else a.nos[k]).mesh = a.guardadas[k]
		if k == "eixo_carregador" and a.novo:
			(a.novo.get_child(0) as MeshInstance3D).mesh = a.guardadas[k]
	a.trocadas = []
	a.soltas.clear()
	a.nos.soquete_boca.position = a.rep_boca
	a.mao = {}
	a.granada = null
	a.pernas = null
	a.foco = []
	a.raio = []

static func _poe(a: Operador.Arma, o: MeshInstance3D, pai: Node3D) -> void:
	o.name = "ac_%d" % a.nos.size()
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	pai.add_child(o)
	if a.no.layers == 2: # em primeira pessoa: a câmera da luneta não vê a própria arma
		o.layers = 2
		o.custom_aabb = AABB(Vector3(-3, -3, -3), Vector3(6, 6, 6))
	else:
		o.layers = a.no.layers
	a.nos["ac_%d" % a.nos.size()] = o

## at em milímetros, no espaço da arma; pai: eixo que leva a peça junto; vira: para o outro lado da arma
static func _peca(a: Operador.Arma, nome: String, at: Vector3, pai := "", vira := false) -> MeshInstance3D:
	var o := MeshInstance3D.new()
	o.mesh = malha(nome)
	o.material_override = a.mat_ac
	o.set_meta("peca", nome)
	var p: Node3D = a.nos.get(pai, a.no) if pai else a.no
	o.position = at * 0.001 - (a.rep[pai].origin if pai and a.rep.has(pai) else Vector3.ZERO)
	if vira:
		o.rotation.x = PI
	_poe(a, o, p)
	return o

## o vidro das miras sem aumento, com o desenho aceso
static func _vidro(a: Operador.Arma, V: Dictionary, pai: String) -> void:
	var P := PackedVector3Array([Vector3.ZERO])
	var U := PackedVector2Array([Vector2.ZERO])
	var I := PackedInt32Array()
	for i in 41:
		var g := i / 40.0 * TAU
		var c := Vector2(cos(g), sin(g))
		var k: float = V.k
		var q := Vector2(clampf(c.x * 9, -1, 1) * (V.w - k) + c.x * k, clampf(c.y * 9, -1, 1) * (V.h - k) + c.y * k)
		P.append(Vector3(0, q.y, q.x))
		U.append(c)
		if i:
			I.append_array([0, i, i + 1])
	var A := []
	A.resize(Mesh.ARRAY_MAX)
	A[Mesh.ARRAY_VERTEX] = P
	A[Mesh.ARRAY_TEX_UV] = U
	A[Mesh.ARRAY_INDEX] = I
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A)
	if not a.mat_vidro:
		a.mat_vidro = ShaderMaterial.new()
		a.mat_vidro.shader = load("res://luz/reflexo.gdshader")
		a.mats.append(a.mat_vidro)
	a.mat_vidro.set_shader_parameter("tipo", V.tipo)
	var o := MeshInstance3D.new()
	o.mesh = m
	o.material_override = a.mat_vidro
	o.position = Vector3(V.x, V.y, 0) - (a.rep[pai].origin if pai and a.rep.has(pai) else Vector3.ZERO)
	_poe(a, o, a.nos.get(pai, a.no) if pai else a.no)
	o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

static func _pecas(a: Operador.Arma, L: Array, pai := "") -> void:
	for x in L:
		_peca(a, x[0], Vector3(x[1][0], x[1][1], x[1][2]), x[2].pai if x.size() > 2 else pai)

## a malha de um pedaço da arma sem as peças de tira; so: ao contrário, só elas
static func _corta(a: Operador.Arma, no: String, tira: Dictionary, so: bool) -> ArrayMesh:
	var chave := "%s %s %s" % [no, tira, so]
	if a.cortes.has(chave):
		return a.cortes[chave]
	var m: ArrayMesh = a.guardadas[no]
	var Q: Dictionary = C[a.id]
	var o := int(Q.nos[no][0])
	var limite := []
	for n in Q.pecas:
		limite.append(tira.get(n, -INF))
	var r := ArrayMesh.new()
	for s in m.get_surface_count():
		var A := m.surface_get_arrays(s)
		var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]
		var P: PackedVector3Array = A[Mesh.ARRAY_VERTEX]
		var F := PackedInt32Array()
		var n := I.size() / 3
		var i := 0
		while i < n: # de trecho em trecho com a mesma peça
			var x := _cortes[o + i]
			var f := i + 1
			while f < n and _cortes[o + f] == x:
				f += 1
			var lim: float = limite[x]
			if lim == -INF or lim == INF:
				if (lim == INF) == so:
					F.append_array(I.slice(i * 3, f * 3))
			else:
				for t in range(i * 3, f * 3, 3):
					if (minf(P[I[t]].x, minf(P[I[t + 1]].x, P[I[t + 2]].x)) < lim) == so:
						F.append_array(I.slice(t, t + 3))
			i = f
		o += n
		if F.is_empty():
			continue
		A[Mesh.ARRAY_INDEX] = F
		r.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, m.surface_get_format(s) & ~Mesh.ARRAY_FLAG_USE_DYNAMIC_UPDATE)
		r.surface_set_material(r.get_surface_count() - 1, m.surface_get_material(s))
	if a.cortes.size() > 5:
		a.cortes.erase(a.cortes.keys()[0])
	a.cortes[chave] = r
	return r

## onde a mão esquerda segura. p: ponto do encaixe, em metros, no espaço da arma
static func _mao(a: Operador.Arma, jeito: String, p: Vector3, pai: String) -> void:
	var G: Dictionary = MAO.punho if jeito == "punho" else MAO.guarda
	var q := Quaternion(G.q[0], G.q[1], G.q[2], G.q[3])
	var o := Vector3(G.p[0], G.p[1], G.p[2])
	var s: Vector3 = {punho = Vector3(0, -0.049, 0), angular = Vector3(-0.012, -0.030, 0), stop = Vector3(-0.056, -0.006, 0), lanca = Vector3(0.10, -0.052, 0), guarda = Vector3.ZERO}[jeito]
	var g: float = {angular = 0.5}.get(jeito, 0.0)
	var B := Basis(Vector3(0, 0, 1), g)
	var D := PackedVector4Array()
	for x in G.dedos:
		D.append(Vector4(x[0], x[1], x[2], x[3]))
	a.mao = {t = Transform3D(B, p + s - a.cabo) * Transform3D(Basis(q), o), dedos = D, pai = pai}
