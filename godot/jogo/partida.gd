class_name Partida
extends Node3D
# A partida no mapa: andar, olhar, mirar, atirar, recarregar, trocar de arma, visão noturna e os alvos de aço.
signal quer_sair
const GR := PI / 180.0
const PAGA := {alvo = 25, cabeca = 50}
## cabo na vista [direita, cima, frente] em metros, arma [para a esquerda, para cima, tombada para a direita] em graus, e abertura da câmera
const POSTURAS := {
	aponta = [0.1, -0.165, 0.24, 3.0, 1.0, -3.0, 60.0], pronta = [0.1, -0.178, 0.26, 9.0, -4.0, -5.0, 62.0], corre = [0.06, -0.21, 0.26, 48.0, 12.0, 14.0, 64.0],
	recarga = [0.1, -0.15, 0.27, 10.0, 14.0, 10.0, 62.0], baixa = [0.12, -0.42, 0.2, 14.0, -42.0, 0.0, 62.0], pistola = [0.055, -0.13, 0.4, 0.0, 0.0, 0.0, 60.0],
	pistolaPronta = [0.05, -0.17, 0.36, 12.0, 6.0, -6.0, 60.0], pistolaCorre = [0.07, -0.19, 0.33, 22.0, 26.0, -6.0, 60.0], pistolaRecarga = [0.07, -0.075, 0.36, 6.0, 30.0, 32.0, 60.0],
	recargaDireita = [0.085, -0.15, 0.29, 14.0, 16.0, -26.0, 62.0], visor = [0.05, -0.19, 0.26, 8.0, -8.0, 0.0, 64.0], pistolaVisor = [0.05, -0.16, 0.36, 6.0, 0.0, 0.0, 60.0],
	pistolaBaixa = [0.14, -0.44, 0.22, 0.0, -46.0, 0.0, 60.0],
}
const NASCE := Vector3(-1, 0, 27.4)
var nv: Dictionary
var mundo: Mundo
var op: Operador
var cam: Camera3D
var fx: Efeitos
var alvos: Alvos
var luneta: Luneta
var som: Som
var tela: Tela
var perfil: Perfil
var lista: Array = [] # as doze armas
var cofre := {} # munição de cada arma
var arma := {} # dados da arma na mão
var ultima := {}
# quem joga
var p := NASCE
var v := Vector3.ZERO
var yaw := PI
var pitch := 0.0
var corpo := PI
var no_chao := true
var alto := 1.78
var agachado := false
var mirando := false
var correndo := false
var fogo := false
var soltou := true
var primeira := false
var noite := false
var mira := 0.0
var veloz := 0.0
var sobe := 0.0
var acao := ""
var abrindo := false
var quer_recarga := false
var ganho := {moedas = 0, alvos = 0, cabecas = 0, tiros = 0, pegou = 0}
var tempo := 0.0
var _prox := 0.0
var _atirou := -9.0
var _pulo := -9.0
var _passos := 0.0
var _tipo := "concreto"
var _virando := false
var _dentro := false
var _corpo: CharacterBody3D
var _forma: CapsuleShape3D
var _lugar: CollisionShape3D
var _raio := PhysicsRayQueryParameters3D.new()
var _tipos: Array[String] = []
var _sonda := PackedVector3Array()
var _quadros := 0
var _t_mini := 0.0
var _seq := [0, -9.0]
var _boca := Vector3.ZERO
var _sobre := 0
var _yaw0 := 0.0
var _pitch0 := 0.0
# a vista de primeira pessoa
var _w := PackedFloat32Array([0, 0, 0, 0, 0, 0, 60])
var _w_ok := false
var _bal := 0.0
var _an := 0.0
var _gx := 0.0
var _gy := 0.0
var _vy := 0.0
var _vp := 0.0
var _queda := 0.0
var _abre := 60.0
var _olho_y := 1.66
var _alto3 := 1.52
var _dist := 2.35
var _solta_pente := false

func prepara(niv: Dictionary) -> void:
	nv = niv
	cam = Camera3D.new()
	cam.near = 0.045
	cam.far = nv.longe
	cam.cull_mask = 3
	add_child(cam)
	fx = Efeitos.new()
	add_child(fx)
	fx.prepara(nv)
	fx.bateu.connect(func(o, c, f): som.capsula(o, c, f))
	_corpo = CharacterBody3D.new()
	_corpo.collision_layer = 0
	_corpo.collision_mask = 1
	_forma = CapsuleShape3D.new()
	_forma.radius = 0.29
	_lugar = CollisionShape3D.new()
	_lugar.shape = _forma
	_corpo.add_child(_lugar)
	add_child(_corpo)
	_acerta_corpo()
	_raio.collision_mask = 1
	for c in mundo.chao.get_children():
		_tipos.append(String(c.name))
	await get_tree().physics_frame
	await get_tree().physics_frame
	alvos = Alvos.new()
	add_child(alvos)
	alvos.prepara(func(x, z, l): return _piso(x, z, l), mundo)
	luneta = Luneta.new()
	add_child(luneta)
	luneta.prepara(nv, tela.camada_lente)

## mostra de uma vez, atrás da abertura, tudo o que só apareceria no meio do jogo: o primeiro tiro não pode engasgar
func aquece() -> void:
	p = NASCE
	yaw = PI
	op.visao(true)
	primeira = true
	cam.make_current()
	alvos.hora(mundo)
	quadro(0.016)
	_ilumina(0.016, true)
	for k in 5:
		var d := -cam.global_transform.basis.z
		var q := cam.global_position + d * 1.6
		fx.dispara("Fuzil", k % 2 == 1, 1.0)
		fx.fumaca(q, d)
		fx.rastro(q, q + d * 3, k % 2 == 1)
		fx.faisca(q, -d, 6, k % 2 == 1)
		fx.lasca(q, d, 6)
		fx.impacto(q, -d, ["concreto", "metal", "madeira", "saco", "vidro"][k], k == 1, Vector3.ONE)
		mirando = k > 1
		mira = 1.0 if k > 1 else 0.0
		RenderingServer.global_shader_parameter_set("g_noite", Vector4(1 if k == 4 else 0, 1.5, 0, 0))
		quadro(0.016)
		await get_tree().process_frame
	fx.limpa_marcas()
	primeira = false
	mira = 0.0
	sai()

# ---------- armas ----------
func outra() -> Dictionary:
	if arma.get("pistola", false):
		return ultima
	for a in lista:
		if a.get("pistola", false):
			return a
	return lista[0]

## abre (se preciso) e põe na mão, sem gesto nenhum
func pega(a: Dictionary) -> void:
	if not op.armas.has(a.id):
		abrindo = true
		await op.abre_arma(a, nv)
		abrindo = false
	arma = a
	if not a.get("pistola", false):
		ultima = a
	op.poe_arma(a.id)
	op.vazia = cofre[a.id] <= 0
	luneta.poe(op.arma)
	perfil.pinta(op, a.id)
	_w_ok = false
	mostra_municao()

func troca(a: Dictionary) -> void:
	if a.is_empty() or a.id == arma.id or acao != "" or abrindo:
		return
	if not op.armas.has(a.id):
		abrindo = true
		tela.avisa("Abrindo " + a.nome)
		await op.abre_arma(a, nv)
		abrindo = false
		if acao != "":
			return
	quer_recarga = false
	var solta := func():
		pega(a)
		som.mao(a.id, "pano")
		_age("Trocar", "saca" if a.get("pistola", false) else "levanta")
	_age("Trocar", "guarda" if arma.get("pistola", false) else "abaixa", solta)

## uma ação das mãos; enquanto ela dura, acao diz qual é
func _age(nome: String, clipe: String, fim := Callable()) -> void:
	acao = nome
	op.faz(nome, clipe, func():
		if acao == nome:
			acao = ""
		if fim.is_valid():
			fim.call())

func larga() -> void:
	acao = ""
	quer_recarga = false
	op.para()

func recarrega() -> void:
	if acao != "" or abrindo or cofre[arma.id] >= int(arma.tiros):
		return
	if not op.acao.is_empty(): # primeiro termina a bomba, a alavanca ou o ferrolho
		quer_recarga = true
		return
	quer_recarga = false
	_age("Recarregar", "recarga_vazia" if op.vazia or cofre[arma.id] <= 0 else "recarga")
	_solta_pente = false

## o que as mãos fizeram: barulho, munição e o carregador que cai
func ouve(o: String, a: Variant, b: Variant) -> void:
	if o == "som":
		som.mao(arma.id, a, b if b != null else 0.5)
	elif o == "conta":
		cofre[arma.id] = mini(int(arma.tiros), cofre[arma.id] + int(a))
		op.vazia = op.vazia and arma.get("cartucho", false)
		mostra_municao()
		if arma.get("cartucho", false):
			_cartucho()
	elif o == "pente":
		var c: MeshInstance3D = op.arma.nos.get("eixo_carregador")
		if a == "cai" and c:
			var de := _pra_cena(c.global_transform)
			if arma.get("cristal", false): # o pente velho estoura em lascas assim que a mão o larga
				fx.lasca(de.origin, null, 26, 2.1, 0.6, 0.012, 0.95, p.y + 0.012, 0.045)
				som.toca("cristal_quebra", 0.8, Som.perto())
				som.toca("cristal_forma", 0.7, 1.0, 0.12)
			else:
				fx.pente(op.solto(c), de, Vector3(v.x, -0.8, v.z))
			op.esconde = "eixo_carregador"
		elif a == "arma":
			op.esconde = ""

## cartucho por cartucho: a gravação tem três; o do meio se repete até encher
func _cartucho() -> void:
	var t: float = op.acao.get("t", 0.0)
	var k := clampi(roundi((t - 0.7) / 0.6), 0, 2)
	var falta := int(arma.tiros) - int(cofre[arma.id])
	if falta <= 0 or tempo < _fecha:
		_fecha = 0.0
		op.salta(t + (2 - k) * 0.6)
	elif k == 1 and falta > 1:
		op.salta(t - 0.6)
var _fecha := 0.0

func vira_noite() -> void:
	if acao != "" or abrindo or not op.acao.is_empty():
		return
	noite = not noite
	op.noite_quer = noite
	_age("nvg", "visor_liga" if noite else "visor_desliga")
	tela.marca("noite", noite)

func mostra_municao() -> void:
	tela.municao(arma, cofre[arma.id], outra())

# ---------- tiro ----------
func atira() -> void:
	var id: String = arma.id
	if acao == "Recarregar" and arma.get("cartucho", false) and soltou and cofre[id] > 0: # municiando um por um, o gatilho interrompe
		soltou = false
		_fecha = tempo + 0.7
		return
	if tempo < _prox or acao != "" or abrindo:
		return
	if cofre[id] <= 0:
		if soltou:
			som.seco()
			soltou = false
			recarrega()
		return
	if not arma.get("auto", false) and not soltou:
		return
	soltou = false
	_prox = tempo + arma.cad
	_atirou = tempo
	cofre[id] -= 1
	ganho.tiros += 1
	var cristal: bool = arma.get("cristal", false)
	som.tiro(id, cristal)
	var frente := Vector3(sin(yaw), 0, cos(yaw))
	var direita := Vector3(-cos(yaw), 0, sin(yaw))
	var cicla: bool = arma.has("cicla")
	var puxa: bool = arma.has("direita")
	fx.capsula(arma.calibre, arma.has("chumbos"), func(): return _pra_cena(op.arma.nos.soquete_ejecao.global_transform).origin, direita, frente, Vector3(v.x, 0, v.z), 0.44 if cicla else 0.62 if puxa else 0.02)
	op.dispara()
	op.vazia = cofre[id] <= 0
	mostra_municao()
	if cicla:
		som.mao(id, "abre", 0.55, 0.43)
		som.mao(id, "fecha", 0.6, 0.64)
	if puxa:
		som.mao(id, "abre", 0.5, 0.56)
		som.mao(id, "fecha", 0.55, 1.02)
	var forte: float = 2.6 if arma.som < 0.7 else 1.0
	var o := cam.global_position
	var dir := -cam.global_transform.basis.z
	var solto: float = (0.0012 if mirando else 0.011) + minf(0.03, veloz * 0.004)
	_acha_boca()
	if cristal:
		_clarao = 1.0
		fx.lasca(_boca, dir, 6, 7.0 if primeira else 5.0, 0.42, 0.0085, 0.42)
	var luz := _luz_do_lugar()
	var pegou := false
	var chumbos := int(arma.get("chumbos", 1))
	for k in chumbos:
		var s: float = 0.028 if chumbos > 1 else solto
		var d := (dir + Vector3(randf_range(-s, s), randf_range(-s, s), randf_range(-s, s))).normalized()
		var h := _bate(o, d, 160)
		var al := alvos.no_caminho(o, d, h.t if h else 160.0)
		var fim: Vector3 = o + d * float(al.t if al else h.t if h else 90.0)
		if al:
			pegou = true
			_acertou(al)
			som.bate("alvo", fim, al.t)
			fx.faisca(fim - d * 0.03, -d, 9, cristal)
		elif h and (primeira or fim.distance_to(_boca) > 0.4):
			fx.impacto(fim, h.n, h.tipo, cristal, luz * (0.55 + 0.45 * maxf(0, h.n.dot(mundo.sol))))
			if cristal:
				fx.lasca(fim, h.n, 5, 2.6, 0.9, 0.013, 0.6)
			if k == 0:
				som.bate(h.tipo, fim, h.t)
		if k < 3:
			fx.rastro(_boca, fim, cristal)
	if pegou:
		ganho.pegou += 1
	tela.treino(ganho)
	fx.dispara(arma.classe, cristal, 0.8 if primeira else 1.0)
	fx.fumaca(_boca, dir, 0.17 if primeira else 0.26, 0.4 if chumbos > 1 else 0.25, 1.7, 0.75, Color("#c9b4ff") if cristal else Color.WHITE)
	# o cano sobe; parte volta quando o dedo solta
	var q := (0.0055 + randf() * 0.004) * forte * (0.7 if mirando else 1.0)
	pitch = minf(1.35, pitch + q)
	sobe = minf(0.14, sobe + q * 0.75)
	yaw += (randf() - 0.5) * 0.007 * forte
var _clarao := 0.0

func _acertou(m: Dictionary) -> void:
	alvos.derruba(m.alvo)
	var g: int = PAGA.cabeca if m.cabeca else PAGA.alvo
	ganho.moedas += g
	ganho.alvos += 1
	if m.cabeca:
		ganho.cabecas += 1
	perfil.derrubou(g, m.cabeca)
	som.acerto(m.cabeca)
	_seq[0] = _seq[0] + 1 if tempo - _seq[1] < 4 else 1
	_seq[1] = tempo
	tela.pontua(g, m.cabeca, _seq[0])
	if perfil.aj.vibra:
		Input.vibrate_handheld(24 if m.cabeca else 10)

## um lugar da arma, visto na primeira pessoa, no lugar do mapa em que ele aparece
func _pra_cena(t: Transform3D) -> Transform3D:
	if primeira:
		var q := cam.global_transform.affine_inverse() * t.origin
		var k := tan(cam.fov * GR / 2) / tan(_abre * GR / 2)
		t.origin = cam.global_transform * Vector3(q.x * k, q.y * k, q.z)
	return t

func _acha_boca() -> void:
	_boca = _pra_cena(op.arma.nos.soquete_boca.global_transform).origin

func _luz_do_lugar() -> Vector3:
	if _sonda.is_empty():
		return Vector3.ONE
	var s := Vector3.ZERO
	for x in _sonda:
		s += x
	return s / 6.0 * 1.35 + (Vector3.ZERO if _dentro else mundo.clima.sol * 0.22)

# ---------- chão, parede e bala ----------
func _bate(o: Vector3, d: Vector3, longe: float) -> Dictionary:
	_raio.from = o
	_raio.to = o + d * longe
	var h := get_world_3d().direct_space_state.intersect_ray(_raio)
	if h.is_empty():
		return h
	var n: Vector3 = h.normal
	return {t = o.distance_to(h.position), n = -n if n.dot(d) > 0 else n, tipo = _tipos[h.shape] if h.shape < _tipos.size() else "concreto"}

## altura do piso mais alto abaixo de um limite, numa rodela em volta do ponto; -100 se não houver
func _piso(x: float, z: float, limite: float, r := 0.16) -> float:
	var m := -100.0
	for d in [Vector2.ZERO, Vector2(r, 0), Vector2(-r, 0), Vector2(0, r), Vector2(0, -r)]:
		var o := Vector3(x + d.x, limite, z + d.y)
		var h := _bate(o, Vector3.DOWN, 60)
		if h and h.n.y < 0.35:
			h = _bate(o - Vector3(0, h.t + 0.02, 0), Vector3.DOWN, 60)
			if h:
				h.t += 0.02
		if h and h.n.y >= 0.35 and limite - h.t > m:
			m = limite - h.t
			_tipo_piso = h.tipo
	return m
var _tipo_piso := "concreto"

func _teto(y: float) -> float:
	var h := _bate(Vector3(p.x, y, p.z), Vector3.UP, 6)
	return y + h.t if h and absf(h.n.y) > 0.5 else INF

func _acerta_corpo() -> void:
	_forma.height = maxf(0.6, alto - 0.42)
	_lugar.position.y = 0.42 + _forma.height / 2

func _desliza(m: Vector3) -> void:
	_corpo.global_position = p
	for i in 4:
		var c := _corpo.move_and_collide(m, false, 0.004, true)
		if not c:
			break
		var n := c.get_normal()
		n.y = 0
		if n.length_squared() < 1e-6:
			break
		n = n.normalized()
		m = c.get_remainder()
		m.y = 0
		m -= n * minf(0, m.dot(n))
		if m.length_squared() < 1e-9:
			break
	p.x = _corpo.global_position.x
	p.z = _corpo.global_position.z

func _anda(dt: float) -> void:
	var e := tela.eixo
	var k := func(a, b): return 1.0 if Input.is_physical_key_pressed(a) or Input.is_physical_key_pressed(b) else 0.0
	e += Vector2(k.call(KEY_D, KEY_RIGHT) - k.call(KEY_A, KEY_LEFT), k.call(KEY_W, KEY_UP) - k.call(KEY_S, KEY_DOWN))
	e = e.limit_length(1)
	correndo = (tela.corre or Input.is_key_pressed(KEY_SHIFT)) and e.y > 0.4 and not mirando and not agachado and not fogo and acao == ""
	var vm := 1.25 if agachado else 1.5 if mirando else 4.7 if correndo else 2.35
	var s := sin(yaw)
	var c := cos(yaw)
	var a := 1 - exp(-dt * (11.0 if no_chao else 2.0))
	v.x += ((s * e.y - c * e.x) * vm - v.x) * a
	v.z += ((c * e.y + s * e.x) * vm - v.z) * a
	veloz = Vector2(v.x, v.z).length()
	var h0 := alto
	alto += ((1.25 if agachado else 1.78) - alto) * minf(1, dt * 10)
	if not agachado and alto > 1.4 and _teto(p.y + 1) < p.y + 1.7:
		agachado = true
		tela.marca("agacha", true)
	if absf(alto - h0) > 1e-4:
		_acerta_corpo()
	if veloz > 0.01:
		_desliza(Vector3(v.x, 0, v.z) * dt)
	v.y -= 13.5 * dt
	var y0 := p.y
	var y := y0 + v.y * dt
	if v.y > 0:
		var t := _teto(y0 + 1)
		if y + alto > t:
			y = t - alto
			v.y = 0
	var piso := _piso(p.x, p.z, y0 + 0.44)
	if v.y <= 0 and (y <= piso or (no_chao and y0 - piso < 0.36)):
		if not no_chao:
			som.queda(_tipo_piso, minf(2, -v.y / 3))
			_vp -= minf(0.05, -v.y * 0.007)
		p.y = minf(piso, y0 + dt * 3.2 + (piso - y0) * minf(1, dt * 14)) if piso > y0 else maxf(piso, y0 - dt * 4 - (y0 - piso) * minf(1, dt * 14))
		v.y = 0
		no_chao = true
		_tipo = _tipo_piso
	else:
		p.y = y
		no_chao = false
	if p.y < -4:
		p = NASCE + Vector3(0, 0.1, 0)
		v = Vector3.ZERO
	if no_chao and veloz > 0.5:
		_passos += veloz * dt
		if _passos > (1.15 if correndo else 0.72):
			_passos = 0
			som.passo(_tipo, (1.3 if correndo else 0.7) * (0.35 if agachado else 1.0))

# ---------- gestos de quem joga ----------
func pula() -> void:
	if agachado:
		agacha()
	elif no_chao:
		v.y = 4.6
		no_chao = false
		_pulo = tempo

func agacha() -> void:
	agachado = not agachado
	tela.marca("agacha", agachado)

func quer_mira(q: bool) -> void:
	mirando = q
	tela.marca("mira", q)

func gatilho(q: bool) -> void:
	fogo = q
	soltou = true

func troca_vista() -> void:
	primeira = not primeira
	perfil.ajuste("primeira", primeira)
	op.visao(primeira)
	_w_ok = false
	tela.vista(primeira)

## arrasto do dedo ou do mouse, em pontos da tela
func olha(d: Vector2, s := 1.0) -> void:
	var k: float = 0.0024 * perfil.aj.sens * s
	var z := (0.62 / maxf(1, _zoom * 0.8) if mirando else 1.0) * (0.62 if tela.toque and _sobre else 1.0)
	yaw -= d.x * k * z
	pitch = clampf(pitch - d.y * k * z, -1.35, 1.35)
	if d.y > 0 and sobe > 0:
		sobe = maxf(0, sobe - d.y * k * z)
var _zoom := 1.0

func vai_para(nome: String) -> void:
	var at: Array = mundo.J.nos[nome].at
	p = Vector3(at[0], at[1], at[2])
	var y := _piso(p.x, p.z, p.y + 1)
	if y > -50:
		p.y = y
	v = Vector3.ZERO
	if nome.begins_with("NASCE_A"):
		yaw = PI
	if nome.begins_with("NASCE_D"):
		yaw = 0.0
	_olho_y = p.y + 1.65

# ---------- corpo e braços ----------
func _anima(dt: float) -> void:
	op.position = p
	if quer_recarga and op.acao.is_empty():
		recarrega()
	var pist: bool = arma.get("pistola", false)
	var apontando := mirando or fogo or tempo - _atirou < 0.9
	var aponta: bool = primeira or apontando or agachado or pist
	var andando := veloz > 0.35
	var rumo := atan2(v.x, v.z)
	var d := angle_difference(corpo, yaw)
	var alvo := yaw
	if not aponta and andando and acao == "":
		alvo = rumo
	elif not aponta and not andando and acao == "":
		alvo = yaw if absf(d) > 1.0 or _virando else corpo
	_virando = absf(d) > 0.05 and (_virando or absf(d) > 1.0)
	corpo += angle_difference(corpo, alvo) * (1.0 if primeira else minf(1, dt * (18 if aponta else 8)))
	var giro := angle_difference(corpo, rumo) if andando else 0.0
	var re := 1.0
	if absf(giro) > 1.75: # de costas ele anda para trás
		giro = wrapf(giro + PI, -PI, PI)
		re = -1.0
	giro = clampf(giro, -1.45, 1.45)
	var b := "Arma baixa"
	var vb := 1.0
	if not no_chao and tempo - _pulo < 1.2:
		b = "Pular"
		re = 1.0
	elif agachado:
		b = "Agachado mirando"
	elif andando:
		if correndo:
			b = "Correr com arma"
			vb = veloz / 3.3 * 0.92
		elif aponta:
			b = "Andar mirando"
			vb = veloz / 0.79 * 0.72
		else:
			b = "Andar com arma"
			vb = veloz / 1.2 * 0.82
	else:
		b = "Mirar pistola" if pist else "Mirar" if aponta else "Arma baixa"
	op.anda_com(b, vb * re)
	op.rotation.y = corpo
	op.estado = "mira" if primeira or apontando or agachado else "corre" if correndo else "pronta"
	op.giro_pernas += (giro - op.giro_pernas) * minf(1, dt * 9)
	op.passo += ((minf(1, veloz / (4.5 if correndo else 2.2)) if andando and no_chao and not agachado else 0.0) - op.passo) * minf(1, dt * 8)
	# sem mirar, só a cabeça segue a câmera, até onde o pescoço vai
	var y := angle_difference(corpo, yaw) / GR
	var q := clampf(pitch / GR, -55, 55)
	if op.estado != "mira":
		y = clampf(y, -50, 50) * clampf((140 - absf(y)) / 40, 0, 1)
		q = clampf(q * 0.6, -28, 28)
	var f := minf(1, dt * (26 if op.estado == "mira" else 9))
	if primeira:
		op.olha = Vector2.ZERO
		op.alto = 0
		_poe_vista(dt)
	else:
		op.alto += ((q if op.estado == "mira" else 0.0) - op.alto) * f
		op.olha += (Vector2(y, q if op.estado != "mira" else q * 0.35) - op.olha) * f
	op.quadro(dt)

func _postura() -> String:
	var n := "pronta"
	if acao == "Trocar":
		n = "baixa" if op.acao.get("clipe", "") in ["abaixa", "guarda"] or op.acao.get("t", 1.0) < 0.06 else "aponta"
	elif acao == "nvg":
		n = "visor"
	elif acao == "Recarregar":
		n = "recargaDireita" if arma.has("direita") and arma.get("cartucho", false) else "recarga"
	elif fogo or mirando or tempo - _atirou < 0.75:
		n = "aponta"
	elif correndo:
		n = "corre"
	if arma.get("pistola", false):
		return "pistola" if n == "aponta" else "pistola" + n[0].to_upper() + n.substr(1)
	return n

static func giro_arma(y: float, q: float, r: float) -> Quaternion:
	return Quaternion.from_euler(Vector3(-q * GR, y * GR, r * GR)) * Quaternion(0, -0.70710678, 0, 0.70710678)

## a arma no lugar certo da tela: descansa de lado, sobe para apontar e, ao mirar, a linha de mira vem para o olho
func _poe_vista(dt: float) -> void:
	var nome := _postura()
	var P: Array = POSTURAS[nome]
	var u := 1 - exp(-dt * (17.0 if nome == "aponta" or nome == "pistola" else 12.0 if nome.ends_with("aixa") else 8.0)) if _w_ok else 1.0
	for i in 7:
		_w[i] += (P[i] - _w[i]) * u
	_w_ok = true
	var k := mira * mira * (3 - 2 * mira)
	var l := 1 - k
	var i := 1 / maxf(dt, 0.004)
	var a := minf(1, dt * 10)
	_an += (minf(1, veloz / 4.7) * (1.0 if no_chao else 0.2) - _an) * a
	_gx += (clampf(angle_difference(_vy, yaw) * i * 0.014, -0.07, 0.07) - _gx) * a
	_gy += (clampf((pitch - _yp) * i * 0.014, -0.06, 0.06) - _gy) * a
	_vy = yaw
	_yp = pitch
	_queda += ((0.0 if no_chao else clampf(-v.y * 0.012, -0.05, 0.05)) - _queda) * a
	_vp += (0.0 - _vp) * minf(1, dt * 7) # a chegada do pulo empurra a arma para baixo e ela volta
	var f := _bal * (0.82 if correndo else 1.0)
	var c := cos(f)
	var s := absf(sin(f))
	var K := op.tranco
	var lente: bool = arma.has("lente")
	var o: Array = op.arma.J.olho
	var ox: float = o[0] - (Luneta.recuo(op.arma) if lente else float(arma.get("atras", 0.15)))
	var z := 0.25 if lente else 1.0
	op.lugar = Vector3(lerpf(_w[0] + c * 0.026 * _an, 0, k), lerpf(_w[1] - s * 0.03 * _an + sin(tempo * 1.5) * 0.0022 + _queda + _vp, -o[1], k), lerpf(_w[2] - K[0] * 1.6, -ox - K[0] * z, k))
	op.giro = giro_arma((_w[3] + (c * 0.03 * _an - _gx) / GR) * l, (_w[4] + (sin(f * 2) * 0.02 * _an - _gy) / GR + K[1] * 1.3) * l, (_w[5] - (c * 0.05 * _an - _gx * 0.8) / GR) * l)
	_abre = lerpf(_w[6], 50, k)
var _yp := 0.0

func _camera(dt: float) -> void:
	var dir := Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
	var lado := Vector3(-cos(yaw), 0, sin(yaw))
	var fov := 72.0
	_zoom = 1.0
	if primeira:
		_bal += dt * (veloz * 2.1 if no_chao else 0.0)
		var pe := p.y + alto * 0.925
		var passo := minf(1, veloz / 3) * (1 - mira * 0.8)
		_olho_y += (pe - _olho_y) * minf(1, dt * 16)
		if absf(pe - _olho_y) > 0.6:
			_olho_y = pe
		cam.position = Vector3(p.x, _olho_y + sin(_bal * 2) * 0.014 * passo, p.z) + lado * (cos(_bal) * 0.01 * passo)
		fov = lerpf(80.0 if correndo else 74.0, 50, mira)
		if arma.has("luneta") and mira > 0.6:
			_zoom = arma.luneta * 0.55
	else:
		_alto3 += ((1.12 if agachado else 1.52) - _alto3) * minf(1, dt * 9)
		var o := Vector3(p.x, p.y + _alto3, p.z)
		var l := lerpf(0.42, 0.46, mira)
		var h := _bate(o, lado, l + 0.2)
		o += lado * (maxf(0, h.t - 0.2) if h else l)
		var D := lerpf(2.35, 1.15, mira)
		h = _bate(o, -dir, D + 0.2)
		var q: float = maxf(0.25, h.t - 0.2) if h else D
		_dist = q if q < _dist else lerpf(_dist, q, minf(1, dt * 6))
		cam.position = o - dir * _dist + Vector3(0, 0.1 * (_dist / D), 0)
		fov = lerpf(74.0 if correndo else 68.0, 50, mira)
		op.visible = _dist > 0.55
	cam.look_at(cam.position + dir)
	mundo.ve(cam.position)
	if absf(cam.fov - fov) > 0.05:
		cam.fov = lerpf(cam.fov, fov, minf(1, dt * 14))
	if primeira:
		op.visible = true
		op.segura.global_transform = cam.global_transform * op.camera_dos_bracos.affine_inverse()
		var a := Vector4(1, tan(cam.fov * GR / 2) / tan(_abre * GR / 2), 0, 0)
		op.abertura(a)
		luneta.visao(a)
	else:
		op.segura.global_transform = op.global_transform
		op.segura.visible = op.visible
		op.abertura(Vector4.ZERO)
	op.segura.visible = primeira or op.visible

# ---------- luz ----------
## duas luzes que andam com a câmera, na cor do lugar: quanto e de que lado
static func acende_perto(m: Mundo, k: float, lado: float, S: PackedVector3Array) -> Vector4:
	var s := Vector3.ZERO
	for x in S:
		s += x
	var l := s.dot(Vector3(0.3, 0.55, 0.15))
	var q := k * clampf(l, 0.1, 3) / maxf(1e-4, l)
	var h: Vector3 = m.clima.amb
	return Vector4(s.x * q * pow(h.x, 0.35), s.y * q * pow(h.y, 0.35), s.z * q * pow(h.z, 0.35), lado)

func _ilumina(dt: float, ja := false) -> void:
	if ja or _quadros % 3 == 1:
		var N := mundo.sonda(p + Vector3(0, 1, 0))
		if N.size():
			if _sonda.is_empty() or ja:
				_sonda = N
			else:
				for i in 6:
					_sonda[i] = _sonda[i].lerp(N[i], 0.35)
	mundo.olho(cam.position, dt, ja)
	_dentro = mundo.dentro
	if ja or _quadros % 8 == 2:
		mundo.acende(cam.position)
	if _sonda.is_empty():
		return
	var S := _sonda.duplicate()
	var perto: Vector4
	if primeira:
		var f := perfil.freio(arma.id)
		var g := 1 + 1.2 * f
		for i in 6:
			S[i] *= g
		perto = acende_perto(mundo, 1.05 * f * (0.5 if arma.has("claro") else 1.0), 3.0, _sonda)
	else:
		for i in 6:
			S[i] *= 1.8
		perto = acende_perto(mundo, 0.9 * (1 + 1.8 * mundo.clima.luzes), 2.8, _sonda)
	var r := mundo.reflexo(p + Vector3(0, 1, 0), dt)
	var q := Vector3(r[2], mundo.nivel_do_reflexo(), 1.0)
	op.ilumina(S, r, q, perto)
	fx.ilumina(_sonda, r, q, _luz_do_lugar())

# ---------- quadro ----------
func quadro(dt: float) -> void:
	tempo += dt
	_quadros += 1
	_anda(dt)
	if fogo and not correndo:
		atira()
	if sobe > 0 and tempo - _atirou > 0.13:
		var x := sobe if sobe < 2e-4 else sobe * (1 - exp(-dt * 7))
		sobe -= x
		pitch -= x
	var puxa: bool = arma.get("puxa", false) and op.acao.get("nome", "") == "ciclo" and op.acao.t > 0.22 and op.acao.dur - op.acao.t > 0.25
	mira += ((1.0 if mirando and acao == "" and not puxa else 0.0) - mira) * minf(1, dt * 13)
	_anima(dt)
	_camera(dt)
	_ilumina(dt)
	if fx._boca.visible:
		_acha_boca()
	fx.quadro(dt, _boca, op.arma.no.global_transform.basis.x.normalized())
	alvos.quadro(dt, p)
	var m := clampf((mira - 0.3) / 0.45, 0, 1)
	m = m * m * (3 - 2 * m)
	var i := 1 / maxf(dt, 0.004)
	luneta.anda(dt, angle_difference(_yaw0, yaw) * i * 0.16, (pitch - _pitch0) * i * -0.16, mirando and acao == "", op.tranco[0])
	_yaw0 = yaw
	_pitch0 = pitch
	luneta.quadro(cam, op.arma, m, _abre, primeira)
	# energia da arma de cristal: respira devagar e estoura no tiro
	if arma.get("cristal", false):
		_clarao *= exp(-dt * 13)
		RenderingServer.global_shader_parameter_set("g_energia", Vector4(fmod(tempo, 6000), 0.86 + 0.3 * (0.5 - 0.5 * cos(tempo * 2.07)), _clarao, 0))
	var nvg := noite and primeira and acao != "nvg"
	RenderingServer.global_shader_parameter_set("g_noite", Vector4(1 if nvg else 0, clampf(1.05 + (mundo.expo - 0.62) * 2.2, 1, 2.7), 0, 0))
	tela.tubo(nvg)
	mundo.segue_sombra(p)
	tela.mira_abre((5.0 if mirando else 9 + veloz * 3 + op.tranco[0] * 60), not (primeira and mira > 0.5))
	tela.anel(op.acao.t / op.acao.dur if acao == "Recarregar" and not op.acao.is_empty() else -1.0)
	if tempo - _t_mini > 0.066:
		_t_mini = tempo
		tela.mapa(p, yaw, alvos.lista, mundo.J.nos)
		_olha_alvo()
		som.abafa(_dentro)
		var n: int = cofre[arma.id]
		tela.falta("" if acao != "" or n > ceili(arma.tiros * 0.2) else "Pouca munição" if n else "Sem munição")

## a mira fica vermelha em cima de um alvo; no toque, o olhar segura um pouco perto dele
func _olha_alvo() -> void:
	var o := cam.position
	var d := -cam.global_transform.basis.z
	var m := alvos.no_caminho(o, d, 70, 0.3)
	_sobre = 0
	if m and not _bate(o, d, m.t):
		_sobre = 2 if alvos.no_caminho(o, d, 70) else 1
	tela.no_alvo(_sobre == 2)

## entra no mapa com a arma escolhida; na primeira vez, na base de ataque
func entra(a: Dictionary) -> void:
	ganho = {moedas = 0, alvos = 0, cabecas = 0, tiros = 0, pegou = 0}
	tela.treino(ganho)
	_seq = [0, -9.0]
	primeira = perfil.aj.get("primeira", false)
	noite = false
	op.noite_quer = false
	op.noite = 0.0
	for k in cofre: # quem volta para a doca volta de pente cheio
		cofre[k] = maxi(cofre[k], 0)
	await pega(a)
	larga()
	op.visao(primeira)
	op.estado = "pronta"
	op.visible = true
	tela.vista(primeira)
	tela.marca("noite", false)
	quer_mira(false)
	fogo = false
	v = Vector3.ZERO
	mira = 0.0
	cam.make_current()
	alvos.hora(mundo)
	quadro(0.016)
	_ilumina(0.016, true)
	quadro(0.016)

func sai() -> void:
	fogo = false
	quer_mira(false)
	correndo = false
	larga()
	op.esconde = ""
	op.noite_quer = false
	op.noite = 0.0
	op.visao(false)
	op.abertura(Vector4.ZERO)
	fx.apaga()
	luneta.quadro(cam, null, 0, 60, false)
	RenderingServer.global_shader_parameter_set("g_noite", Vector4(0, 1, 0, 0))
	som.abafa(false)
