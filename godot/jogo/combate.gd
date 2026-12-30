class_name Combate
extends Node3D
# A partida contra os bots: quem está nela, os times, a vida, o dano, o placar, o relógio e onde cada um volta.
# Os bots brigam entre si pelas mesmas contas de quem joga; ninguém sabe onde o outro está sem ver, ouvir ou ser avisado.
signal acabou
const MODOS := {
	equipe = {nome = "Equipes", conta = "4 contra 4", meta = 30, dura = 360.0},
	todos = {nome = "Todos contra todos", conta = "8 jogadores", meta = 15, dura = 360.0},
	treino = {nome = "Treino de tiro", conta = "Alvos de aço", meta = 0, dura = 0.0},
}
const DIFICULDADES := {facil = "Fácil", normal = "Normal", dificil = "Difícil"}
const NOMES := ["Navalha", "Mestre", "Cabo Reis", "Sombra", "Faísca", "Bento", "Ventania", "Duda", "Ferrugem", "Lince Zero", "Marujo", "Trovão", "Nina", "Pixote", "Cordel", "Saci", "Zeca", "Maré Baixa", "Tijolo", "Rocha"]
## dano no tronco de perto e de longe, e entre que distâncias ele cai
const DANO := {m4a1mk2 = [28, 20, 18, 45], akm = [34, 25, 18, 45], scarl = [30, 22, 20, 48], parafal = [42, 34, 24, 55], mp5a3 = [24, 15, 9, 26], ump45 = [29, 17, 9, 25], rem870 = [17, 4, 6, 18], puma = [62, 45, 15, 40], awm = [115, 115, 90, 100], glock17 = [26, 16, 10, 28]}
const PARTE := [1.55, 1.0, 0.82]
const PAGA := {mata = 50, cabeca = 75, ajuda = 20, vence = 150}
const VOLTA := 3.5
const DESCANSA := 4.5 # segundos sem levar tiro até a vida voltar
var P: Partida
var rota: Rota
var gente: Array[Gente] = []
var eu := Gente.new()
var bots: Array[Bot] = []
var modo := "treino"
var dif := "normal"
var ativo := false
var fim := false
var placar := [0, 0]
var agora := 0.0
var resta := 0.0
var vez := 0
var _calor := PackedFloat32Array() # onde houve tiro há pouco, por lugar do mapa
var _nasce := [[], []] # os pontos de cada base: [lugar, giro]
var _fogos := []
var _if := 0
var _t_ouve := 0.0
var _meus_passos := 0.0
var _acabou_t := 0.0
var _reflexo := []

func prepara(p: Partida) -> void:
	P = p
	rota = Rota.new(P.mundo.J.nos)
	_calor.resize(rota.polos.size())
	for k: String in P.mundo.J.nos:
		if k.begins_with("NASCE_"):
			var a: Array = P.mundo.J.nos[k].at
			var i := rota.perto(Vector3(a[0], a[1], a[2]))
			var de := k.begins_with("NASCE_D")
			_nasce[1 if de else 0].append([rota.P[i], 0.0 if de else PI])
	eu.eu = true
	for i in 6:
		var o := MeshInstance3D.new()
		var q := QuadMesh.new()
		q.size = Vector2(1.7, 1.7)
		o.mesh = q
		var k := ShaderMaterial.new()
		k.shader = load("res://luz/fogo.gdshader")
		k.set_shader_parameter("t_fogo", load("res://efeitos/fogo.png"))
		k.render_priority = 8
		o.material_override = k
		o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		o.custom_aabb = AABB(Vector3(-2, -2, -2), Vector3(4, 4, 4))
		o.visible = false
		add_child(o)
		_fogos.append([o, 0.0])

# ---------- começo e fim ----------
## modo e dificuldade escolhidos na tela inicial. Abre as armas dos bots e põe cada um na sua base
func comeca(m: String, d: String) -> void:
	encerra()
	modo = m
	dif = d
	if m == "treino":
		return
	Boneco.apronta(P.op)
	var quais := ["akm", "m4a1mk2", "mp5a3", "scarl", "rem870", "ump45", "awm"]
	quais = quais.slice(0, 5) if P.nv.id == "baixo" else quais
	var L := []
	for id in quais:
		var a: Dictionary = P.lista.filter(func(x): return x.id == id)[0]
		await Boneco.abre(a, P.nv)
		var v := a.duplicate()
		v.modelo = id
		L.append(v)
	var nomes := NOMES.duplicate()
	nomes.shuffle()
	var fardas := Perfil.FARDAS.duplicate()
	fardas.shuffle()
	eu.nome = P.perfil.nome
	eu.time = 0
	gente = [eu]
	for i in 7:
		var b := Bot.new(self, nomes[i], (0 if i < 3 else 1) if m == "equipe" else i + 1)
		b.nv = Bot.NIVEIS[d]
		b.arma = L[i % L.size()]
		b.op = Boneco.new()
		add_child(b.op)
		# nas equipes cada lado tem a sua farda; no cada um por si, uma para cada
		var f: Dictionary = Perfil.acha(Perfil.FARDAS, "urbano" if b.time == 0 else "carmim") if m == "equipe" else fardas[i % fardas.size()]
		b.op.monta(P.op, f.get("partes"))
		bots.append(b)
		gente.append(b)
		if i % 2 == 1:
			await get_tree().process_frame
	placar = [0, 0]
	agora = 0.0
	resta = MODOS[m].dura
	fim = false
	_calor.fill(0.0)
	for g in gente:
		g.mata = 0
		g.morre = 0
		g.ajuda = 0
	ativo = true
	var usados := [0, 0]
	var espalha := _lugares_de_volta()
	espalha.shuffle()
	for i in gente.size():
		var g := gente[i]
		var q: Array
		if m == "equipe":
			q = _nasce[g.time][usados[g.time] * 2 % _nasce[g.time].size()]
			usados[g.time] += 1
		else: # longe uns dos outros
			var melhor := -1.0
			for x in espalha:
				var l := 99.0
				for k in i:
					l = minf(l, gente[k].p.distance_to(x[0]))
				if l > melhor:
					melhor = l
					q = x
		_poe(g, q)
	for b in bots:
		_reflexo = P.reflexo_de_agora()
		ilumina(b)

func encerra() -> void:
	ativo = false
	for b in bots:
		b.some()
	bots.clear()
	gente.clear()
	for f in _fogos:
		f[0].visible = false

## os bots são feitos e aquecidos na abertura: a primeira vez que um aparece não engasga
func _poe(g: Gente, q: Array) -> void:
	if g is Bot:
		g.nasce(q[0], q[1])
	else:
		g.p = q[0]
		g.vida = 100.0
		g.vivo = true
		g.danos = {}
		g.nasceu = agora
		g.levou = -99.0
		P.renasce(q[0], q[1])

func contra(a: Gente, b: Gente) -> bool:
	return a != b and a.time != b.time

# ---------- o que os bots perguntam ----------
## nada do mapa no meio
func limpo(a: Vector3, b: Vector3) -> bool:
	var d := b - a
	var l := d.length()
	return l < 0.05 or P._bate(a, d / l, l - 0.05).is_empty()

func avisa_time(quem: Bot, g: Gente) -> void:
	for b in bots:
		if b != quem and b.vivo and b.time == quem.time and b.p.distance_to(quem.p) < 45:
			b.radio(g, g.p)

func mirando_em(g: Gente) -> int:
	var n := 0
	for b in bots:
		if b.vivo and b.alvo == g:
			n += 1
	return n

## alguém já está neste canto, ou indo para ele
func ocupado(i: int, quem: Gente) -> bool:
	for b in bots:
		if b != quem and b.vivo and (b.p.distance_to(rota.P[i]) < 1.0 or (b.plano == "cobre" and b._ids.size() and b._ids[-1] == i)):
			return true
	return false

## para onde ir quando não se sabe de ninguém: onde houve tiro há pouco, um lugar em que ainda não esteve, ou o lado do outro time
func lugar_quente(b: Bot) -> int:
	var melhor := -1
	var nota := -1e9
	for k in rota.polos.size():
		var q := rota.P[rota.polos[k]]
		var d := q.distance_to(b.p)
		if d < 7:
			continue
		var n := randf() * 1.6 + minf(1.6, _calor[k] * 0.35) * (0.5 + b.bravo) - d / 45.0
		n -= 1.3 * maxf(0, 1 - (agora - b.foi.get(k, -99.0)) / 40.0)
		if modo == "equipe" and agora < 25: # no começo todos sabem de que lado o outro vem
			n += (0.9 if (q.z < 0) == (b.time == 0) else 0.0)
		for o in bots: # os parceiros se dividem
			if o != b and o.vivo and o.time == b.time and o.rumo_polo == k:
				n -= 0.9
		if n > nota:
			nota = n
			melhor = k
	b.foi[melhor] = agora
	b.rumo_polo = melhor
	return rota.polos[melhor]

func _esquenta(p: Vector3, q: float) -> void:
	for k in rota.polos.size():
		if rota.P[rota.polos[k]].distance_to(p) < 13:
			_calor[k] = minf(5, _calor[k] + q)

# ---------- barulho ----------
func _espalha(g: Gente, raio: float) -> void:
	if raio > 0:
		for b in bots:
			if b != g:
				b.ouve(g, raio)

func som_em(b: Bot, n: String, ganho: float, raio: float) -> void:
	P.som.onde(n, b.p + Vector3(0, 0.2, 0), ganho, Som.perto(0.05))
	_espalha(b, raio)

func passo(b: Bot, tipo: String, ganho: float, raio: float) -> void:
	if raio > 0 and b.p.distance_to(P.p) < 26:
		P.som.passo_em(tipo, b.p, ganho)
	_espalha(b, raio)

# ---------- tiro ----------
func _dano(arma: Dictionary, longe: float, parte: int) -> float:
	var q: Array = DANO.get(arma.id, DANO.m4a1mk2)
	return lerpf(q[0], q[1], clampf(inverse_lerp(q[2], q[3], longe), 0, 1)) * (PARTE[parte] if not (arma.id == "awm" and parte == 1) else 1.0)

## quem a linha pega primeiro: { g, t, parte }
func no_caminho(quem: Gente, o: Vector3, d: Vector3, longe: float) -> Dictionary:
	var m := {}
	for g in gente:
		if g.vivo and contra(quem, g):
			var h := g.no_caminho(o, d, m.t if m else longe)
			if h:
				m = h
				m.g = g
	return m

func tiro_de_bot(b: Bot, solto: float) -> void:
	_espalha(b, 60 if b.arma.som > 0.6 else 75)
	_esquenta(b.p, 0.12)
	var o := b.olho()
	var f := b.frente()
	var ve := b.op.visible
	var boca: Vector3 = b.op.arma.nos.soquete_boca.global_position if ve else o + f * 0.6 - Vector3(0, 0.12, 0)
	P.som.tiro_em(b.arma.modelo, boca, P.p.distance_to(b.p))
	if ve:
		_fogo(boca, b.arma.classe)
	var n := int(b.arma.get("chumbos", 1))
	var cam := P.cam.global_position
	var zuniu := false
	for k in n:
		var s := 0.034 if n > 1 else solto
		var d := (f + Vector3(randf_range(-s, s), randf_range(-s, s), randf_range(-s, s))).normalized()
		var h := P._bate(o, d, 160)
		var m := no_caminho(b, o, d, h.t if h else 160.0)
		var fim_: Vector3 = o + d * float(m.t if m else h.t if h else 90.0)
		if m:
			acerta(b, m.g, _dano(b.arma, m.t, m.parte), m.parte, d, fim_)
		elif h and k < 4 and fim_.distance_to(cam) < 38 and P.cam.is_position_in_frustum(fim_):
			P.fx.impacto(fim_, h.n, h.tipo, false, P._luz_do_lugar() * 0.8)
			if fim_.distance_to(cam) < 16 and k == 0:
				P.som.bate(h.tipo, fim_, fim_.distance_to(cam))
		if k < 2 and (ve or fim_.distance_to(cam) < 25):
			P.fx.rastro(boca, fim_, false)
		# a bala que passa raspando por quem joga
		if not zuniu and eu.vivo and contra(b, eu) and (not m or m.g != eu):
			var c := cam - o
			var t := c.dot(d)
			if t > 4 and t < fim_.distance_to(o) and (c - d * t).length() < 1.1:
				zuniu = true
				P.som.zune(o + d * t)

func _fogo(p: Vector3, classe: String) -> void:
	var f: Array = _fogos[_if % _fogos.size()]
	_if += 1
	var m: ShaderMaterial = f[0].material_override
	var c: Dictionary = Efeitos.FOGO.quente
	m.set_shader_parameter("borda", c.borda)
	m.set_shader_parameter("meio", c.meio)
	m.set_shader_parameter("miolo", c.miolo)
	m.set_shader_parameter("jeito", Vector4(Efeitos.TAMANHO.get(classe, Efeitos.TAMANHO.Fuzil)[0] * randf_range(0.8, 1.2), randf() * TAU, randi() % 4, 1.0))
	f[0].global_position = p
	f[0].visible = true
	f[1] = 0.055

## o tiro de quem joga pegou em alguém; true se derrubou
func meu_tiro(m: Dictionary, arma: Dictionary, d: Vector3, onde: Vector3) -> bool:
	var g: Gente = m.g
	acerta(eu, g, _dano(arma, m.t, m.parte), m.parte, d, onde)
	return not g.vivo

func eu_atirei(arma: Dictionary) -> void:
	eu.atirou = agora
	_espalha(eu, 60 if arma.som > 0.6 else 75)
	_esquenta(eu.p, 0.12)

func acerta(quem: Gente, g: Gente, dano: float, parte: int, d: Vector3, onde: Vector3) -> void:
	if not g.vivo or fim or agora - g.nasceu < 1.0: # acabou de voltar: um segundo de proteção
		return
	if g.eu:
		dano *= {facil = 0.5, normal = 0.75, dificil = 1.0}[dif]
	g.vida -= dano
	g.levou = agora
	g.danos[quem] = g.danos.get(quem, 0.0) + dano
	if g is Bot:
		g.apanha(quem)
		P.fx.fumaca(onde, -d, 0.35, 0.09, 1.2, 0.35, Color("#6a5a52")) # poeira da farda, sem sangue
	else:
		P.levei(quem, dano)
	if g.vida <= 0:
		_abate(quem, g, parte, d)

func _abate(quem: Gente, g: Gente, parte: int, d: Vector3) -> void:
	g.vida = 0.0
	g.vivo = false
	g.morre += 1
	g.matador = quem
	g.volta = agora + VOLTA
	quem.mata += 1
	_esquenta(g.p, 0.8)
	if modo == "equipe":
		placar[quem.time] += 1
	for a: Gente in g.danos:
		if a != quem and a.time == quem.time and a != g and g.danos[a] > 25:
			a.ajuda += 1
			if a.eu:
				P.ajudei(g)
	P.tela.abate(quem, g, parte == 0)
	if g is Bot:
		g.abatido(d, 3.4 if quem.arma.get("som", 1.0) < 0.7 else 2.1, parte)
		P.som.onde("queda", g.p, 0.7, Som.perto(), 0.45)
	else:
		P.cai(quem)
	if quem.eu:
		P.derrubei(g, parte == 0)
	if lider() >= MODOS[modo].meta:
		termina()

func lider() -> int:
	if modo == "equipe":
		return maxi(placar[0], placar[1])
	var m := 0
	for g in gente:
		m = maxi(m, g.mata)
	return m

func tabela() -> Array:
	var L := gente.duplicate()
	L.sort_custom(func(a, b): return a.mata > b.mata or (a.mata == b.mata and a.morre < b.morre))
	return L

## 1 venci, 0 empate, -1 perdi
func resultado() -> int:
	if modo == "equipe":
		return signi(placar[0] - placar[1])
	var L := tabela()
	return 1 if L[0] == eu else 0 if L[0].mata == eu.mata else -1

func termina() -> void:
	if fim:
		return
	fim = true
	_acabou_t = 4.2
	P.acabou(resultado())

# ---------- volta ----------
func _lugares_de_volta() -> Array:
	var L: Array = _nasce[0] + _nasce[1]
	for i in rota.polos:
		L.append([rota.P[i], randf() * TAU])
	return L

## o mais longe possível de inimigo, sem ninguém olhando; nas equipes, de preferência na própria base ou perto dos parceiros
func _onde_volta(g: Gente) -> Array:
	var melhor := []
	var nota := -1e9
	for q in _lugares_de_volta():
		var n := randf() * 6
		for o in gente:
			if o == g or not o.vivo:
				continue
			var l: float = o.p.distance_to(q[0])
			if contra(g, o):
				n -= 30 * exp(-l / 9.0)
				if l < 45 and limpo(o.olho(), q[0] + Vector3(0, 1.4, 0)):
					n -= 25
			else:
				n -= 8 if l < 1.5 else 0
				n += 3 * exp(-l / 14.0)
		if modo == "equipe" and _nasce[g.time].has(q):
			n += 7
		if g.matador and g.matador.vivo:
			n -= 10 * exp(-g.matador.p.distance_to(q[0]) / 14.0)
		if n > nota:
			nota = n
			melhor = q
	return melhor

# ---------- luz ----------
func ilumina(b: Bot) -> void:
	var S := P.mundo.sonda(b.p + Vector3(0, 1, 0))
	if S.is_empty() or _reflexo.is_empty():
		return
	b.op.ilumina(S, _reflexo[0], _reflexo[1], Partida.acende_perto(P.mundo, 1.0, 3.0, S))

# ---------- quadro ----------
func quadro(dt: float) -> void:
	if not ativo:
		return
	agora += dt
	vez += 1
	eu.p = P.p
	eu.v = P.v
	eu.yaw = P.yaw
	eu.pitch = P.pitch
	eu.alto = P.alto
	eu.arma = P.arma
	if fim:
		_acabou_t -= dt
		if _acabou_t <= 0 and _acabou_t > -50:
			_acabou_t = -99
			acabou.emit()
	else:
		resta -= dt
		if resta <= 0:
			resta = 0
			termina()
	_reflexo = P.reflexo_de_agora()
	for k in _calor.size():
		_calor[k] *= exp(-dt / 14.0)
	# os passos de quem joga também se ouvem
	if eu.vivo and P.no_chao and P.veloz > 5 and not P.agachado:
		_meus_passos += dt
		if _meus_passos > 0.3:
			_meus_passos = 0
			_espalha(eu, 15)
	for g in gente:
		if g.vivo:
			if agora - g.levou > DESCANSA and g.vida < 100:
				g.vida = minf(100, g.vida + dt * 45)
				if g.vida >= 100:
					g.danos.clear()
		elif not fim and agora >= g.volta:
			_poe(g, _onde_volta(g))
	for f in _fogos:
		if f[1] > 0:
			f[1] -= dt
			f[0].visible = f[1] > 0
	var h := dt * (0.25 if fim else 1.0) # no fim, tudo em câmera lenta
	for b in bots:
		b.quadro(h)
