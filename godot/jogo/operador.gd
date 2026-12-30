class_name Operador
extends Node3D
# O operador: esqueleto, pernas pelos clipes, e tronco, braços e arma pelas poses gravadas do manejo militar de cada arma.
# Uma pose é a soma de alguns quadros gravados com pesos que somam 1. A mão esquerda termina presa à arma por dois ossos.
signal aviso(o: String, a: Variant, b: Variant)

const TRANCO := {m4a1mk2 = [0.42, 42, 13], scarl = [0.46, 46, 15], ump45 = [0.4, 38, 12], mp5a3 = [0.28, 26, 8], ak47dragao = [0.58, 62, 20], akcristal = [0.58, 62, 20], akm = [0.58, 62, 20], parafal = [0.78, 82, 27], awm = [1.5, 150, 62], rem870 = [1.4, 165, 60], puma = [0.75, 95, 28], glock17 = [0.4, 150, 7]}
const MOLA0 := [30.0, 24.0, 16.0] # as molas em que os números de cima foram medidos
const MOLA := [38.0, 30.0, 21.0] # as do jogo: mesmo tamanho de tranco, volta mais seca
const FASE := {"Andar com arma": 0.2, "Andar mirando": 0.19, "Correr com arma": 0.33}
const PEITO := 53
const ARMA := 54
const MAO := 55

class Mov:
	var q: PackedVector4Array
	var p: PackedVector3Array
	var f: PackedFloat32Array
	var n := 0
	var nq := 0
	var np := 0
	var nf := 0
	var clipes := {}
	var pecas: Array = []
	var pico := 0
	var fundo := 0
	var forca := 1.0
	func _init(id: String) -> void:
		var J: Dictionary = Dados.json("mov/%s.json" % id)
		n = J.n
		nq = J.nq
		np = J.np
		nf = J.nf
		clipes = J.clipes
		pecas = J.pecas
		for c in clipes.values(): # os números vêm do arquivo como fração
			c.de = int(c.de)
			c.n = int(c.n)
		var b := FileAccess.get_file_as_bytes(Dados.D + "mov/%s.bin" % id)
		var a := n * nq * 16
		var e := a + n * np * 12
		q = b.slice(0, a).to_vector4_array()
		p = b.slice(a, e).to_vector3_array()
		f = b.slice(e).to_float32_array()
		var t: Dictionary = clipes.tiro
		for i in t.n: # o ponto mais fundo do coice
			if p[(t.de + i) * np + 2].x > p[(t.de + pico) * np + 2].x:
				pico = i
		pico += t.de
		fundo = t.de + t.n - 1
		forca = maxf(1e-4, p[pico * np + 2].x)

class Arma:
	var info := {}
	var id := ""
	var no: Node3D
	var sombra: Node3D
	var nos := {}
	var rep := {}
	var mats: Array[ShaderMaterial] = []
	var mov: Mov
	var J := {}
	var cabo := Vector3.ZERO
	var novo: Node3D # o segundo carregador, que entra na recarga
	var soltas := {}
	var forma: Array[ShaderMaterial] = [] # o carregador de cristal que se forma na mão
	# acessórios (acessorios.gd)
	var ac := ""
	var mat_ac: ShaderMaterial
	var mat_vidro: ShaderMaterial
	var guardadas := {} # malhas de fábrica
	var trocadas := []
	var cortes := {}
	var rep_boca := Vector3.ZERO
	var mao := {} # onde a mão esquerda segura, quando não é no lugar de fábrica
	var granada: MeshInstance3D # o cartucho na boca do lança-granadas
	var boca_granada := Vector3.ZERO
	var pernas: MeshInstance3D # as do bipé
	var foco := [] # [peça, ponto] de onde sai a luz da lanterna
	var raio := [] # e o do laser

var K: Skeleton3D
var corpo: Array[MeshInstance3D] = []
var perto: Array[MeshInstance3D] = []
var pistola: Array[MeshInstance3D] = []
var segura: Node3D # o que as mãos seguram, no espaço do corpo
var mats: Array[ShaderMaterial] = []
var armas := {}
var arma: Arma
var ic: PackedInt32Array
var ib: PackedInt32Array
var _io := {}
var _lug := {}
# pernas
var _pq: PackedVector4Array
var _pp: PackedVector3Array
var _pc := {}
var _pernas := {} # nome -> [tempo, peso]
var perna := ""
var perna_vel := 1.0
var perna_some := 0.16
var giro_pernas := 0.0
var fase := 0.0
# tronco e braços
var estado := "pronta"
var pesos := {doca = 0.0, pronta = 1.0, corre = 0.0, mira = 0.0}
var passo := 0.0
var alto := 0.0 # para onde a arma aponta, em graus, em terceira pessoa
var olha := Vector2.ZERO # cabeça: giro e altura, em graus
var tranco := PackedFloat32Array([0, 0, 0, 0, 0, 0])
var acao := {}
var peso_acao := 0.0
var tiro_t := 99.0 # tempo das peças da arma desde o último tiro
var vazia := false
var noite := 0.0
var noite_quer := false
var primeira := false
# a vista de primeira pessoa
var lugar := Vector3(0.1, -0.17, 0.25)
var giro := Quaternion.IDENTITY
var camera_dos_bracos := Transform3D.IDENTITY
# saída do quadro
var W := Transform3D.IDENTITY # cabo da arma no espaço do corpo
var _qf := PackedInt32Array()
var _qw := PackedFloat32Array()
var _pose := PackedVector4Array()
var _t := 0.0

func carrega(nv: Dictionary, avisa := Callable()) -> void:
	var c: Node3D = Dados.cena("operador")
	add_child(c)
	K = c.get_node("Ossos")
	var N: Dictionary = Dados.json("mov/ossos.json")
	for x in N.CIMA:
		ic.append(K.find_bone(x))
	for x in N.BAIXO:
		ib.append(K.find_bone(x))
	for i in K.get_bone_count():
		_io[K.get_bone_name(i)] = i
		_lug[K.get_bone_name(i)] = K.get_bone_pose_position(i)
	segura = Node3D.new()
	segura.name = "Segura"
	segura.top_level = true
	add_child(segura)
	var T: Dictionary = Dados.json("tex/materiais.json")
	var lista := []
	var feitos := {}
	for o in c.find_children("*", "MeshInstance3D", true, false):
		var m := o as MeshInstance3D
		var mat: ShaderMaterial = m.mesh.surface_get_material(0)
		if not feitos.has(mat):
			feitos[mat] = T.get("%s/%s" % ["bracos" if m.get_meta("tipo") == "perto" else "operador", mat.resource_name], T.get("operador/%s" % mat.resource_name))
			mats.append(mat)
			for k in ["cor", "normal", "orm"]:
				if feitos[mat] and feitos[mat][k]:
					lista.append([feitos[mat][k], nv.arma])
		if m.get_meta("tipo") == "perto":
			perto.append(m)
		else:
			corpo.append(m)
			if m.has_meta("pistola"):
				pistola.append(m)
	if not Dados.tex.has("ruido"): # o acaso em volume, da camuflagem e da energia dos cristais
		Dados.tex["ruido"] = Dados.ruido()
	await Dados.texturas(lista, avisa)
	for m in feitos:
		_veste(m, feitos[m])
	for m in perto: # os braços de perto andam com a câmera, presos ao mesmo esqueleto
		m.reparent(segura, false)
		m.transform = Transform3D.IDENTITY
		m.skeleton = m.get_path_to(K)
		m.custom_aabb = AABB(Vector3(-3, -3, -3), Vector3(6, 6, 6))
		m.lod_bias = 100
	var b := FileAccess.get_file_as_bytes(Dados.D + "mov/pernas.bin")
	var J: Dictionary = Dados.json("mov/pernas.json")
	_pq = b.slice(0, int(J.n) * 176).to_vector4_array()
	_pp = b.slice(int(J.n) * 176).to_vector3_array()
	_pc = J.clipes
	for k in _pc:
		_pc[k].de = int(_pc[k].de)
		_pc[k].n = int(_pc[k].n)
	_pose.resize(56)
	anda_com("Mirar")
	visao(false)

func _veste(m: ShaderMaterial, t: Variant) -> void:
	m.set_shader_parameter("t_ruido", Dados.tex.get("ruido"))
	m.set_shader_parameter("t_sombra", Dados.tex.get("sombra"))
	m.set_shader_parameter("t_viva", Dados.tex.get("viva"))
	if not t:
		return
	var tem := Vector4(0, 0, 0, t.get("aspera", 1.0))
	for k in [["cor", 0], ["normal", 1], ["orm", 2], ["emite", 3]]:
		var n: Variant = t.get(k[0])
		if n and Dados.tex.has(n):
			m.set_shader_parameter("t_" + k[0], Dados.tex[n])
			if k[1] < 3:
				tem[k[1]] = 1.0
	m.set_shader_parameter("tem", tem)

# ---------- armas ----------
## abre o modelo, as texturas e os movimentos de uma arma, uma vez só
func abre_arma(info: Dictionary, nv: Dictionary) -> Arma:
	var id: String = info.get("modelo", info.id)
	while _abrindo.has(id): # já estão abrindo esta
		await get_tree().process_frame
	if armas.has(id):
		return armas[id]
	_abrindo[id] = true
	var a := Arma.new()
	a.id = id
	a.J = Dados.json("mov/arma_%s.json" % id)
	a.info = info
	a.cabo = Vector3(a.J.cabo[0], a.J.cabo[1], a.J.cabo[2])
	a.mov = Mov.new(id)
	a.no = Dados.cena("arma_%s" % id)
	a.no.position = -a.cabo
	for o in [a.no] + a.no.find_children("*", "", true, false):
		a.nos[String(o.name)] = o
	for k in a.nos:
		if k.begins_with("eixo_"):
			a.rep[k] = a.nos[k].transform
	var c: MeshInstance3D = a.nos.get("eixo_carregador")
	var v: Node3D = a.nos.get("eixo_carregador_novo")
	if c and v: # dois carregadores, o que sai e o que entra: a mesma malha
		var o := MeshInstance3D.new()
		o.mesh = c.mesh
		v.add_child(o)
		v.visible = false
		a.novo = v
	var lista := []
	var vistos := {}
	for o in a.nos.values() + (v.get_children() if v else []):
		if o is MeshInstance3D:
			for i in o.mesh.get_surface_count():
				var m: ShaderMaterial = o.mesh.surface_get_material(i)
				if not vistos.has(m):
					vistos[m] = true
					a.mats.append(m)
					var t: Dictionary = m.get_meta("tex")
					for k in ["cor", "normal", "orm", "emite"]:
						if t.get(k):
							lista.append([t[k], nv.arma])
	await Dados.texturas(lista)
	for m in a.mats:
		_veste(m, m.get_meta("tex"))
		m.set_shader_parameter("claro", info.get("claro", 1.15))
	if info.get("cristal", false) and a.novo: # o pente novo tem materiais só dele: nasce aos poucos, em lascas
		var o: MeshInstance3D = a.novo.get_child(0)
		for i in o.mesh.get_surface_count():
			var m: ShaderMaterial = o.mesh.surface_get_material(i).duplicate()
			o.set_surface_override_material(i, m)
			a.mats.append(m)
			a.forma.append(m)
	armas[id] = a
	_abrindo.erase(id)
	return a

var _abrindo := {}

## põe na mão uma arma já aberta
func poe_arma(id: String) -> void:
	if arma and arma.no.get_parent():
		segura.remove_child(arma.no)
		if arma.sombra:
			remove_child(arma.sombra)
	arma = armas[id]
	segura.add_child(arma.no)
	if arma.sombra:
		add_child(arma.sombra)
	tiro_t = 99.0
	acao = {}
	peso_acao = 0.0
	tranco.fill(0.0)
	_solta()
	visao(primeira)

func _solta() -> void:
	for k in arma.rep:
		var o: Node3D = arma.nos[k]
		o.transform = arma.rep[k]
		o.visible = o != arma.novo and k not in ["eixo_capsula", "eixo_cartucho"]

## quem aparece: em primeira pessoa só os braços e a arma; o corpo fica só para a sombra
func visao(p: bool) -> void:
	primeira = p
	for m in corpo:
		m.layers = 8 if p else 9
		m.visible = not (m in pistola and arma and arma.info.get("pistola", false))
	for m in perto:
		m.visible = p
		m.layers = 2
	if arma:
		for o in arma.nos.values() + (arma.novo.get_children() if arma.novo else []):
			if o is MeshInstance3D:
				o.layers = 2 if p else 9
				o.custom_aabb = AABB(Vector3(-3, -3, -3), Vector3(6, 6, 6)) if p else AABB()
				o.lod_bias = 100.0 if p else 1.0

func pinta_arma(id: String, tons: Variant, p: Variant) -> void:
	if not armas.has(id):
		return
	for m: ShaderMaterial in armas[id].mats:
		if tons:
			m.set_shader_parameter("tons", PackedVector3Array(tons.map(func(x): return cor(x))))
			m.set_shader_parameter("tom", Vector4(1, p[0], p[1], p[2]))
		else:
			m.set_shader_parameter("tom", Vector4(0, -1, 0.5, 0))

static func cor(x: String) -> Vector3:
	var c := Color(x).srgb_to_linear()
	return Vector3(c.r, c.g, c.b)

const PARTES := ["capacete", "rosto", "colete", "mochila", "camisa", "luva", "calca", "bota", "fixo"]
## farda: { parte: { tons, desenho, tamanho, metal } }; o que faltar fica com a cor de fábrica
func farda(partes: Variant) -> void:
	var t := PackedVector3Array()
	var c := PackedVector4Array()
	t.resize(36)
	for i in 9:
		var q: Variant = partes.get(PARTES[i]) if partes else null
		c.append(Vector4(1, q.desenho, q.tamanho, q.metal) if q else Vector4(0, 0, 1, 0))
		if q:
			for k in 4:
				t[4 * i + k] = cor(q.tons[k])
	for m in mats:
		m.set_shader_parameter("tons_r", t)
		m.set_shader_parameter("camo", c)

## vale para tudo que está à vista: luz do lugar, reflexo e luzes de perto
func ilumina(sonda: PackedVector3Array, r: Array, reflete: Vector3, perto_luz: Vector4) -> void:
	for m in mats + (arma.mats if arma else []):
		m.set_shader_parameter("sonda", sonda)
		m.set_shader_parameter("t_reflexo", r[0])
		m.set_shader_parameter("t_reflexo2", r[1])
		m.set_shader_parameter("reflete", reflete)
		m.set_shader_parameter("perto", perto_luz)

func abertura(v: Vector4) -> void:
	for m in mats + (arma.mats if arma else []):
		m.set_shader_parameter("visao", v)

# ---------- ações ----------
## toca um clipe gravado por cima da postura. fim: o que fazer quando ele acaba
func faz(nome: String, clipe: String, fim := Callable(), de := 0.0, vel := 1.0) -> void:
	var c: Dictionary = arma.mov.clipes[clipe]
	_salto = [0.0, 0.0]
	acao = {nome = nome, clipe = clipe, c = c, t = de, dur = float(c.get("dur", (c.n - 1) / 60.0)), i = 0, vel = vel, fim = fim, avisos = c.get("avisos", []), solta = 0.1}
	while acao.i < acao.avisos.size() and acao.avisos[acao.i][0] < de:
		acao.i += 1

## pula para outro momento da ação que está tocando, passando macio de uma pose para a outra
func salta(t: float) -> void:
	if acao.is_empty():
		return
	_salto = [acao.t, 1.0]
	acao.t = minf(t, acao.dur)
	acao.i = 0
	while acao.i < acao.avisos.size() and acao.avisos[acao.i][0] <= acao.t:
		acao.i += 1
var _salto := [0.0, 0.0]
var esconde := "" # peça que caiu e não aparece até a mão trazer outra

## a mesma peça com materiais próprios, para existir fora da arma
func solto(o: MeshInstance3D) -> Mesh:
	if not arma.soltas.has(o):
		var m := o.mesh.duplicate() as ArrayMesh
		for i in m.get_surface_count():
			var k: ShaderMaterial = o.mesh.surface_get_material(i).duplicate()
			k.set_shader_parameter("visao", Vector4.ZERO)
			k.set_shader_parameter("perto", Vector4.ZERO)
			m.surface_set_material(i, k)
		arma.soltas[o] = m
	return arma.soltas[o]

func para() -> void:
	if not acao.is_empty():
		acao = {}
		_solta()

## o tiro: empurrão no ombro e as peças andando; nas armas de ciclar, a mão trabalha junto
func dispara(vel := 1.0, coice := 1.0) -> void:
	var t: Array = TRANCO[arma.id]
	for i in 3:
		tranco[i + 3] += t[i] * coice * MOLA[i] / MOLA0[i]
	tiro_t = 0.0
	if ciclo():
		faz("ciclo", "tiro", Callable(), 0.0, vel)

func ciclo() -> bool:
	return arma.info.has("cicla") or arma.info.has("direita")

func anda_com(nome: String, vel := 1.0, do0 := false, some := 0.16) -> void:
	perna_vel = vel
	perna_some = some
	if nome == perna and not do0:
		return
	if do0 or not _pernas.has(nome):
		_pernas[nome] = [0.0, _pernas[nome][1] if _pernas.has(nome) else 0.0]
	perna = nome

func _poe(f: int, w: float) -> void:
	if absf(w) > 0.002:
		_qf.append(f)
		_qw.append(w)

func _entre(x: float, de: int, n: int, w: float) -> void:
	x = clampf(x, 0, n - 1)
	var i := mini(int(x), n - 2) if n > 1 else 0
	var k := x - i
	_poe(de + i, w * (1 - k))
	if n > 1:
		_poe(de + i + 1, w * k)

func _q(v: Vector4) -> Quaternion:
	return Quaternion(v.x, v.y, v.z, v.w).normalized()

func quadro(dt: float) -> void:
	_t += dt
	# ---- pernas ----
	var soma := 0.0
	for k in _pernas.keys():
		var e: Array = _pernas[k]
		e[1] = minf(1, e[1] + dt / perna_some) if k == perna else maxf(0, e[1] - dt / perna_some)
		if e[1] <= 0 and k != perna:
			_pernas.erase(k)
			continue
		var d: float = _pc[k].dur
		e[0] += dt * (perna_vel if k == perna else 1.0)
		e[0] = minf(e[0], d) if k == "Pular" else fposmod(e[0], d)
		soma += e[1]
	var hp := Vector3.ZERO
	var L := PackedVector4Array()
	L.resize(11)
	for k in _pernas:
		var e: Array = _pernas[k]
		var c: Dictionary = _pc[k]
		var x: float = e[0] / c.dur * (c.n - 1)
		var i := mini(int(x), c.n - 2)
		var f := x - i
		var w: float = e[1] / soma
		var o: int = c.de + i
		hp += _pp[o].lerp(_pp[o + 1], f) * w
		o *= 11
		var a := w * (1 - f)
		var b := w * f
		for j in 11:
			L[j] += _pq[o + j] * a + _pq[o + 11 + j] * b
	if perna:
		fase = _pernas[perna][0] / float(_pc[perna].dur) + FASE.get(perna, 0.0)
	var hq := _q(L[0])
	var hq0 := hq
	if absf(giro_pernas) > 0.01: # o quadril vira até metade do caminho e o resto é da coxa
		hq = Quaternion(Vector3.UP, giro_pernas * 0.55) * hq
	K.set_bone_pose_position(ib[0], hp)
	K.set_bone_pose_rotation(ib[0], hq)
	for j in range(1, 11):
		var q := _q(L[j])
		if (j == 1 or j == 6) and absf(giro_pernas) > 0.01:
			q = hq.inverse() * Quaternion(Vector3.UP, giro_pernas * 0.45) * (hq * q)
		K.set_bone_pose_rotation(ib[j], q)
	if not arma:
		return
	# ---- tronco, braços e arma ----
	var M := arma.mov
	for k in pesos:
		pesos[k] += ((1.0 if k == estado else 0.0) - pesos[k]) * (1 - exp(-dt * (15.0 if estado == "mira" else 10.0)))
	var w3 := MOLA
	var n := maxi(1, ceili(dt * 90))
	var h := dt / n
	for r in n:
		for i in 3:
			tranco[i + 3] += (-w3[i] * w3[i] * tranco[i] - 1.5 * w3[i] * tranco[i + 3]) * h
			tranco[i] += tranco[i + 3] * h
	tiro_t += dt
	_qf.clear()
	_qw.clear()
	var quer := 0.0
	var acabou := Callable()
	if not acao.is_empty():
		acao.t += dt * float(acao.vel)
		quer = 1.0
		while acao.i < acao.avisos.size() and acao.avisos[acao.i][0] <= acao.t:
			var a: Array = acao.avisos[acao.i]
			acao.i += 1
			aviso.emit(a[1], a[2], a[3] if a.size() > 3 else null)
		if acao.t >= acao.dur - acao.solta:
			quer = 0.0
		if acao.t >= acao.dur:
			acabou = acao.fim
			_ultima = acao
			acao = {}
	else:
		_ultima = {}
	peso_acao += clampf(quer - peso_acao, -dt / 0.12, dt / 0.09)
	var A: Dictionary = acao if not acao.is_empty() else _ultima
	var base := 1.0
	if peso_acao > 0 and not A.is_empty():
		var s := peso_acao * peso_acao * (3 - 2 * peso_acao)
		if _salto[1] > 0:
			_entre(_salto[0] * 60.0, A.c.de, A.c.n, s * _salto[1])
			_entre(A.t * 60.0, A.c.de, A.c.n, s * (1 - _salto[1]))
			_salto[1] = maxf(0, _salto[1] - dt / 0.12)
		else:
			_entre(A.t * 60.0, A.c.de, A.c.n, s)
		base -= s
	if base > 0.001:
		var tot := 0.0
		for k in pesos:
			tot += pesos[k]
		for k in pesos:
			var w: float = pesos[k] / tot * base
			if w < 0.003:
				continue
			var a: Dictionary = M.clipes.get(k + "_anda", {})
			if passo > 0.01 and not a.is_empty():
				_poe(M.clipes[k].de, w * (1 - passo))
				_entre(fposmod(fase, 1.0) * (a.n - 1), a.de, a.n, w * passo)
			else:
				_poe(M.clipes[k].de, w)
		if absf(alto) > 0.3: # a arma acompanha o olhar para cima e para baixo
			var c: Dictionary = M.clipes.alturas
			var w: float = base * (0.25 + 0.75 * pesos.mira / tot)
			_entre(clampf(alto / 27.5 + 2, 0, 4), c.de, 5, w)
			_poe(c.de + 2, -w)
	var coice := clampf(tranco[0] / M.forca, -0.3, 1.6)
	if absf(coice) > 0.01 and base > 0.5:
		_poe(M.pico, coice)
		_poe(M.fundo, -coice)
	var nq := M.nq
	var np := M.np
	var nt := _qf.size()
	for b in 56:
		var v := M.q[_qf[0] * nq + b] * _qw[0]
		for j in range(1, nt):
			v += M.q[_qf[j] * nq + b] * _qw[j]
		_pose[b] = v
	var P := PackedVector3Array()
	P.resize(np)
	for j in nt:
		var o := _qf[j] * np
		for b in 5:
			P[b] += M.p[o + b] * _qw[j]
	# noite: o braço do visor fica embaixo
	noite += clampf((1.0 if noite_quer else 0.0) - noite, -dt * 9, dt * 9)
	if noite > 0 and (acao.is_empty() or acao.nome != "nvg"):
		var c: Dictionary = M.clipes.visor_liga
		var o: int = (c.de + c.n - 1) * nq
		for b in range(50, 53):
			_pose[b] = M.q[o + b]
	var mao_nova := 0.0
	if arma.mao:
		mao_nova = 1.0 if A.is_empty() or A.nome == "ciclo" or (A.nome == "Trocar" and not arma.info.get("pistola", false)) else base
		var D: PackedVector4Array = arma.mao.dedos
		for b in D.size():
			var x := _pose[6 + b].normalized()
			_pose[6 + b] = x.lerp(D[b] if D[b].dot(x) > 0 else -D[b], mao_nova)
	var peito := _q(_pose[PEITO])
	var sq := hq0.slerp(peito, 0.5)
	K.set_bone_pose_rotation(_io.spine, hq.inverse() * sq)
	K.set_bone_pose_rotation(_io.chest, sq.inverse() * peito)
	for b in 53:
		K.set_bone_pose_rotation(ic[b], _q(_pose[b]))
	if absf(olha.x) + absf(olha.y) > 0.3: # a cabeça segue a câmera: metade no pescoço, metade no crânio
		var e := Quaternion(Vector3.UP, deg_to_rad(olha.x) * 0.5) * Quaternion(Vector3.RIGHT, -deg_to_rad(olha.y) * 0.5)
		var nq0 := peito * _q(_pose[0])
		var ng := e * nq0
		K.set_bone_pose_rotation(ic[0], peito.inverse() * ng)
		K.set_bone_pose_rotation(ic[1], ng.inverse() * (e * e * nq0 * _q(_pose[1])))
	K.set_bone_pose_position(_io.Apoio_do_cotovelo_L, P[0])
	K.set_bone_pose_position(_io.Apoio_do_cotovelo_R, P[1])
	# ---- a arma na mão direita e a mão esquerda na arma ----
	var sp: Vector3 = hp + hq * _lug.spine
	var C := Transform3D(Basis(peito), sp + sq * _lug.chest)
	var R := _osso(26, "clavicle_R") * _osso(27, "upperarm_R") * _osso(28, "forearm_R") * _osso(29, "hand_R")
	W = R * Transform3D(Basis(_q(_pose[ARMA])), P[3])
	var alvo := Transform3D(Basis(_q(_pose[MAO])), P[4])
	if mao_nova > 0.001: # segurando o acessório: a mão vai para ele e os dedos fecham do jeito dele
		var g: Transform3D = arma.mao.t
		if arma.mao.pai:
			g.origin += arma.nos[arma.mao.pai].position - arma.rep[arma.mao.pai].origin
		alvo = Transform3D(Basis(alvo.basis.get_rotation_quaternion().slerp(g.basis.get_rotation_quaternion(), mao_nova)), alvo.origin.lerp(g.origin, mao_nova))
	_mao_esquerda(W * alvo)
	W = C * W
	arma.no.transform = W * Transform3D(Basis.IDENTITY, -arma.cabo)
	_pecas(A)
	if arma.forma.size():
		var v := arma.novo.visible
		if v and not _forma_vista:
			_forma = 0.0
		_forma_vista = v
		if v and _forma < 1:
			_forma = minf(1, _forma + dt / 0.5)
			for m in arma.forma:
				m.set_shader_parameter("forma", Vector2(_forma, 0.35 * (1 - _forma)))
	var bol := M.f[(_qf[0]) * M.nf] if not A.is_empty() else 0.0
	K.set_bone_pose_scale(_io.Carregador_3, Vector3.ONE * (1.0 if bol > 0.5 else 1e-4))
	# de onde a primeira pessoa vê: a câmera vai para onde a arma fica no lugar certo da tela
	var ol := W.basis.get_rotation_quaternion() * giro.inverse()
	camera_dos_bracos = Transform3D(Basis(ol * Quaternion(0, 1, 0, 0)), W.origin - ol * Vector3(-lugar.x, lugar.y, lugar.z))
	if acabou.is_valid():
		acabou.call()
var _ultima := {}
var _forma := 1.0
var _forma_vista := false

func _osso(b: int, nome: String) -> Transform3D:
	return Transform3D(Basis(_q(_pose[b])), _lug[nome])

func _mao_esquerda(alvo: Transform3D) -> void:
	var c := _osso(2, "clavicle_L")
	var u := c * _osso(3, "upperarm_L")
	var f := u * _osso(4, "forearm_L")
	var m := f * _osso(5, "hand_L")
	if m.origin.distance_squared_to(alvo.origin) < 1e-6:
		return
	var S := u.origin
	var a := f.origin - S
	var b := m.origin - f.origin
	var l1 := a.length()
	var l2 := b.length()
	var d := alvo.origin - S
	var D := clampf(d.length(), absf(l1 - l2) * 1.01, (l1 + l2) * 0.9995)
	var dir := d.normalized()
	var q0 := Quaternion((m.origin - S).normalized(), dir)
	var a0 := q0 * a
	var polo := (a0 - dir * a0.dot(dir)).normalized()
	var x := (l1 * l1 + D * D - l2 * l2) / (2 * D)
	var e := dir * x + polo * sqrt(maxf(0, l1 * l1 - x * x))
	var r1 := Quaternion(a0.normalized(), e.normalized()) * q0
	var ub := Basis(r1) * u.basis
	var b1 := r1 * b
	var fb := Basis(Quaternion(b1.normalized(), (dir * D - e).normalized())) * (Basis(r1) * f.basis)
	K.set_bone_pose_rotation(ic[3], (c.basis.transposed() * ub).get_rotation_quaternion())
	K.set_bone_pose_rotation(ic[4], (ub.transposed() * fb).get_rotation_quaternion())
	K.set_bone_pose_rotation(ic[5], (fb.transposed() * alvo.basis).get_rotation_quaternion())

## as peças da arma: do clipe que está tocando, do tiro, ou no lugar; sem munição o ferrolho fica atrás
func _pecas(A: Dictionary) -> void:
	var M := arma.mov
	var c: Dictionary = {}
	var x := 0.0
	if not A.is_empty():
		c = A.c
		x = A.t * 60.0
	elif tiro_t < 0.6:
		c = M.clipes.tiro
		x = tiro_t * 60.0
	if vazia and (A.is_empty() or A.nome in ["Trocar", "nvg"]) and M.clipes.has("recarga_vazia") and not ciclo():
		c = M.clipes.recarga_vazia
		x = 0.0
	if c.is_empty():
		if _peca_solta:
			_peca_solta = false
			_solta()
		return
	_peca_solta = true
	x = clampf(x, 0, c.n - 1)
	var i := mini(int(x), maxi(0, c.n - 2))
	var k := x - i
	var a: int = c.de + i
	var b := a + (1 if c.n > 1 else 0)
	for j in M.pecas.size():
		var o: Node3D = arma.nos.get(M.pecas[j])
		if not o:
			continue
		var v := M.f[a * M.nf + 1 + j] > 0.5
		v = v and M.pecas[j] != esconde
		o.visible = v
		if v:
			o.position = M.p[a * M.np + 5 + j].lerp(M.p[b * M.np + 5 + j], k)
			o.quaternion = _q(M.q[a * M.nq + 56 + j].lerp(M.q[b * M.nq + 56 + j], k))
var _peca_solta := false

## um ponto da arma no mundo, onde ela aparece de verdade para quem joga
func ponto(nome: String) -> Vector3:
	var o: Node3D = arma.nos.get(nome)
	return o.global_position if o else segura.global_transform * W.origin
