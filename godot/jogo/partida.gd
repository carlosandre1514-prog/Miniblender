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
	pistolaBaixa = [0.14, -0.44, 0.22, 0.0, -46.0, 0.0, 60.0], escorrega = [0.085, -0.16, 0.25, 15.0, 5.0, -24.0, 64.0], pistolaEscorrega = [0.06, -0.14, 0.37, 9.0, 7.0, -20.0, 62.0],
}
## o ritmo do jogo: velocidades em metros por segundo, na medida dos jogos de tiro de hoje
const PASSO := {anda = 4.5, corre = 6.7, mira = 2.9, agacha = 2.4}
const LEVE := {Pistola = 1.06, Submetralhadora = 1.04, "Precisão" = 0.94} # quem leva arma leve anda mais
const MIRA_T := {Pistola = 0.14, Submetralhadora = 0.16, "Precisão" = 0.28} # segundos até a mira chegar ao olho; as outras, 0,2
const GESTO := {recarga = 1.35, cartucho = 1.6, troca = 1.55, pistola = 2.0, visor = 1.5, ciclo = 1.4} # quantas vezes mais rápido que a gravação
const GRAVIDADE := 19.0
const PULO := 5.55 # sobe os mesmos 80 cm, em menos tempo
const ESCORREGAO := {dura = 0.85, sai = 8.8, chega = 3.4, espera = 0.25, alto = 1.08}
const NASCE := Vector3(-1, 0, 27.4)
var nv: Dictionary
var mundo: Mundo
var op: Operador
var cam: Camera3D
var fx: Efeitos
var alvos: Alvos
var combate: Combate # a partida contra os bots; parado no treino
var luneta: Luneta
var vidro: Mira
var som: Som
var tela: Tela
var perfil: Perfil
var lista: Array = [] # as dez armas
var modelos := {} # dados das skins que são uma malha própria: modelo -> info
var cofre := {} # munição de cada arma
var arma := {} # dados da arma na mão; id é a arma, modelo é a malha que está na mão
var ultima := {}
# quem joga
var p := NASCE
var v := Vector3.ZERO
var yaw := PI
var pitch := 0.0
var no_chao := true
var alto := 1.78
var agachado := false
var mirando := false
var correndo := false
var escorregando := false
var fogo := false
var soltou := true
var noite := false
var mira := 0.0
var veloz := 0.0
var sobe := 0.0
var acao := ""
var abrindo := false
var _pedido := 0
var quer_recarga := false
var ganho := {moedas = 0, alvos = 0, cabecas = 0, tiros = 0, pegou = 0}
var caido := false # abatido, esperando voltar
var _caiu_t := 0.0
var _quem: Gente
var vigia: Gente
var tempo := 0.0
var _prox := 0.0
var _atirou := -9.0
var _pulo := -9.0
var _esc := 0.0 # há quanto tempo escorrega
var _esc_v := 0.0
var _esc_d := Vector2.ZERO
var _esc_livre := 0.0
var _esc_quer := -9.0 # pediu para escorregar no ar: sai assim que tocar o chão
var _esc_po := 0.0
var _passos := 0.0
var _tipo := "concreto"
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
var _degrau := 0.0 # quanto a vista ainda falta subir ou descer depois de um degrau
var _co := 0.0 # quanto da corrida já está nos braços
var _lado := 0.0
var _rola := 0.0
var _treme := 0.0
var _fov := 74.0
var _solta_pente := false

func prepara(niv: Dictionary) -> void:
	nv = niv
	cam = Camera3D.new()
	cam.near = 0.045
	cam.far = nv.longe
	cam.cull_mask = 19 # o mapa, os braços com a arma e os vidros da mira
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
	combate = Combate.new()
	add_child(combate)
	combate.prepara(self)
	luneta = Luneta.new()
	add_child(luneta)
	luneta.prepara(nv, tela.camada_lente)
	vidro = Mira.new()
	add_child(vidro)
	vidro.prepara(nv, tela.camada_lente)

## mostra de uma vez, atrás da abertura, tudo o que só apareceria no meio do jogo: o primeiro tiro não pode engasgar
func aquece() -> void:
	p = NASCE
	yaw = PI
	_chega()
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
	mira = 0.0
	sai()

# ---------- armas ----------
func outra() -> Dictionary:
	if arma.get("pistola", false):
		return ultima
	for a in lista:
		if a.get("pistola", false):
			return vestida(a)
	return vestida(lista[0])

## a arma com a skin que está nela: munição, nome e pontaria são da arma; malha, som e brilho são do modelo da skin
func vestida(a: Dictionary, q := perfil.pintura(a.id)) -> Dictionary:
	var m := Perfil.modelo(a.id, q)
	var v: Dictionary = (modelos.get(m, a) as Dictionary).duplicate()
	v.id = a.id
	v.nome = a.nome
	v.modelo = m
	return v

## se é esta a arma, já com a malha da skin dela
func na_mao(id: String) -> bool:
	return arma.id == id and arma.modelo == Perfil.modelo(id, perfil.pintura(id))

## abre (se preciso) e põe na mão, sem gesto nenhum. q: outra skin só para ver, sem usar
func pega(a: Dictionary, q := perfil.pintura(a.id)) -> void:
	a = vestida(a, q)
	_pedido += 1
	var n := _pedido
	if not op.armas.has(a.modelo):
		abrindo = true
		await op.abre_arma(a, nv)
		if n != _pedido: # enquanto abria, pediram outra
			return
	abrindo = false
	arma = a
	if not a.get("pistola", false):
		ultima = a
	op.poe_arma(a.modelo)
	op.vazia = cofre[a.id] <= 0
	luneta.poe(op.arma)
	vidro.poe(op.arma)
	perfil.pinta(op, a.id, q)
	_w_ok = false
	mostra_municao()

func troca(a: Dictionary) -> void:
	if a.is_empty() or a.id == arma.id or abrindo or not acao in ["", "Recarregar"]:
		return
	if acao == "Recarregar": # trocar de arma larga a recarga no meio
		larga()
		op.esconde = ""
		_fecha = 0.0
	a = vestida(a)
	if not op.armas.has(a.modelo):
		abrindo = true
		tela.avisa("Abrindo " + a.nome)
		await op.abre_arma(a, nv)
		abrindo = false
		if acao != "":
			return
	quer_recarga = false
	var solta := func():
		pega(a)
		som.mao(a.modelo, "pano")
		_age("Trocar", "saca" if a.get("pistola", false) else "levanta", Callable(), GESTO.pistola if a.get("pistola", false) else GESTO.troca)
	_age("Trocar", "guarda" if arma.get("pistola", false) else "abaixa", solta, GESTO.pistola if arma.get("pistola", false) else GESTO.troca)

## uma ação das mãos; enquanto ela dura, acao diz qual é
func _age(nome: String, clipe: String, fim := Callable(), vel := 1.0) -> void:
	acao = nome
	var acaba := func():
		if acao == nome:
			acao = ""
		if fim.is_valid():
			fim.call()
	op.faz(nome, clipe, acaba, 0.0, vel)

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
	_age("Recarregar", "recarga_vazia" if op.vazia or cofre[arma.id] <= 0 else "recarga", Callable(), GESTO.cartucho if arma.get("cartucho", false) else GESTO.recarga)
	_solta_pente = false

## o que as mãos fizeram: barulho, munição e o carregador que cai
func ouve(o: String, a: Variant, b: Variant) -> void:
	if o == "som":
		som.mao(arma.modelo, a, b if b != null else 0.5)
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
	_age("nvg", "visor_liga" if noite else "visor_desliga", Callable(), GESTO.visor)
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
	var cicla: bool = arma.has("cicla")
	var puxa: bool = arma.has("direita")
	var g: float = GESTO.ciclo if cicla or puxa else 1.0
	_prox = (_prox if tempo - _prox < 0.05 else tempo) + arma.cad / g # em rajada, a cadência é a da arma em qualquer taxa de quadros
	_atirou = tempo
	cofre[id] -= 1
	ganho.tiros += 1
	var cristal: bool = arma.get("cristal", false)
	var malha: String = arma.modelo
	som.tiro(malha, cristal)
	if combate.ativo:
		combate.eu_atirei(arma)
	var frente := Vector3(sin(yaw), 0, cos(yaw))
	var direita := Vector3(-cos(yaw), 0, sin(yaw))
	fx.capsula(arma.calibre, arma.has("chumbos"), func(): return _pra_cena(op.arma.nos.soquete_ejecao.global_transform).origin, direita, frente, Vector3(v.x, 0, v.z), 0.44 / g if cicla else 0.62 / g if puxa else 0.02)
	op.dispara(g)
	vidro.tiro(minf(1.4, arma.get("som", 1.0) if arma.get("som", 1.0) > 1 else 1.0))
	op.vazia = cofre[id] <= 0
	mostra_municao()
	if cicla:
		som.mao(malha, "abre", 0.55, 0.43 / g)
		som.mao(malha, "fecha", 0.6, 0.64 / g)
	if puxa:
		som.mao(malha, "abre", 0.5, 0.56 / g)
		som.mao(malha, "fecha", 0.55, 1.02 / g)
	var forte: float = 2.6 if arma.som < 0.7 else 1.0
	var o := cam.global_position
	var dir := -cam.global_transform.basis.z
	var solto: float = (0.0012 if mirando else 0.011) + minf(0.02, veloz * 0.0022) + (0.0 if no_chao else 0.012)
	_acha_boca()
	if cristal:
		_clarao = 1.0
		fx.lasca(_boca, dir, 6, 7.0, 0.42, 0.0085, 0.42)
	var luz := _luz_do_lugar()
	var pegou := false
	var matou := false
	var cabeca := false
	var chumbos := int(arma.get("chumbos", 1))
	for k in chumbos:
		var s: float = 0.028 if chumbos > 1 else solto
		var d := (dir + Vector3(randf_range(-s, s), randf_range(-s, s), randf_range(-s, s))).normalized()
		var h := _bate(o, d, 160)
		var al: Dictionary = combate.no_caminho(combate.eu, o, d, h.t if h else 160.0) if combate.ativo else alvos.no_caminho(o, d, h.t if h else 160.0)
		var fim: Vector3 = o + d * float(al.t if al else h.t if h else 90.0)
		if al:
			pegou = true
			if combate.ativo:
				cabeca = cabeca or al.parte == 0
				if al.g.vivo:
					matou = combate.meu_tiro(al, arma, d, fim) or matou
				if k < 3:
					fx.rastro(_boca, fim, cristal)
				continue
			_acertou(al)
			som.bate("alvo", fim, al.t)
			fx.faisca(fim - d * 0.03, -d, 9, cristal)
		elif h:
			fx.impacto(fim, h.n, h.tipo, cristal, luz * (0.55 + 0.45 * maxf(0, h.n.dot(mundo.sol))))
			if cristal:
				fx.lasca(fim, h.n, 5, 2.6, 0.9, 0.013, 0.6)
			if k == 0:
				som.bate(h.tipo, fim, h.t)
		if k < 3:
			fx.rastro(_boca, fim, cristal)
	if pegou:
		ganho.pegou += 1
		if combate.ativo and not matou:
			som.acerto(cabeca)
			tela.marca_acerto(cabeca, false)
	tela.treino(ganho)
	fx.dispara(arma.classe, cristal, 0.8)
	fx.fumaca(_boca, dir, 0.17, 0.4 if chumbos > 1 else 0.25, 1.7, 0.75, Color("#c9b4ff") if cristal else Color.WHITE)
	# o cano sobe; parte volta quando o dedo solta
	var q := (0.0055 + randf() * 0.004) * forte * (0.7 if mirando else 1.0)
	pitch = minf(1.35, pitch + q)
	sobe = minf(0.14, sobe + q * 0.75)
	yaw += (randf() - 0.5) * 0.007 * forte
	_treme = clampf(_treme + (randf() - 0.5) * 0.016 * forte, -0.03, 0.03)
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

# ---------- contra os bots ----------
## começa de novo num ponto do mapa, de vida e pente cheios
func renasce(onde: Vector3, giro: float) -> void:
	p = onde
	v = Vector3.ZERO
	yaw = giro
	pitch = 0.0
	sobe = 0.0
	alto = 1.78
	agachado = false
	escorregando = false
	_esc_quer = -9.0
	no_chao = true
	_degrau = 0.0
	_vy = yaw
	_yp = 0.0
	_yaw0 = yaw
	_pitch0 = 0.0
	_acerta_corpo()
	tela.marca("agacha", false)
	if caido:
		caido = false
		for k in cofre:
			cofre[k] = maxi(cofre[k], int(lista.filter(func(a): return a.id == k)[0].tiros))
		op.vazia = false
		op.segura.visible = true
		op.visible = true
		mostra_municao()
		tela.volta_ao_jogo()

func levei(quem: Gente, dano: float) -> void:
	tela.levou(quem.p, dano)
	som.levei(dano)
	pitch += minf(0.02, dano * 0.0004)
	_treme = clampf(_treme + randf_range(-0.0008, 0.0008) * dano, -0.04, 0.04)
	if perfil.aj.vibra:
		Input.vibrate_handheld(28)

func cai(quem: Gente) -> void:
	caido = true
	_caiu_t = 0.0
	_quem = quem
	fogo = false
	soltou = true
	quer_mira(false)
	mira = 0.0
	larga()
	op.esconde = ""
	escorregando = false
	correndo = false
	op.segura.visible = false
	op.visible = false
	luneta.quadro(cam, null, 0, 60, false)
	vidro.apaga()
	tela.solta_tudo()
	tela.caiu(quem)
	som.queda(_tipo, 2.0)

func derrubei(g: Gente, cabeca: bool) -> void:
	var q: int = Combate.PAGA.cabeca if cabeca else Combate.PAGA.mata
	ganho.moedas += q
	ganho.alvos += 1
	if cabeca:
		ganho.cabecas += 1
	perfil.derrubou(q, cabeca)
	som.acerto(cabeca)
	som.toca("alvo1", 0.4, 0.8, 0.05, true)
	_seq[0] = _seq[0] + 1 if tempo - _seq[1] < 4 else 1
	_seq[1] = tempo
	tela.marca_acerto(cabeca, true)
	tela.pontua(q, cabeca, _seq[0], g.nome)
	if perfil.aj.vibra:
		Input.vibrate_handheld(24)

func ajudei(g: Gente) -> void:
	var q: int = Combate.PAGA.ajuda
	ganho.moedas += q
	perfil.ganhou(q)
	tela.ajudou(q, g.nome)

func acabou(r: int) -> void:
	fogo = false
	quer_mira(false)
	tela.solta_tudo()
	if r > 0:
		ganho.moedas += Combate.PAGA.vence
		perfil.ganhou(Combate.PAGA.vence)
	tela.fim(r)
	som.buzina()

func reflexo_de_agora() -> Array:
	return [_refl, _refl_q] if _refl else []
var _refl := []
var _refl_q := Vector3.ZERO

## abatido: a vista cai no chão e olha para quem acertou
func _no_chao_caido(dt: float) -> void:
	_caiu_t += dt
	if vigia: # para conferir os bots: a vista vai atrás de um deles
		var f := Vector3(sin(vigia.yaw), 0, cos(vigia.yaw))
		var a := vigia.olho() + Vector3(0, 0.1, 0)
		var s := (Vector3(-f.z, 0, f.x) * 0.35 - f + Vector3(0, 0.22, 0)).normalized()
		var h := _bate(a, s, 3.2)
		cam.position = a + s * ((h.t if h else 3.2) - 0.2)
		cam.look_at(a + f * 3)
		mundo.ve(cam.position)
		p = vigia.p
		return
	var k := minf(1, _caiu_t / 0.55)
	k = k * k
	var o := p + Vector3(0, lerpf(alto * 0.925, 0.32, k), 0)
	if _quem:
		var d := _quem.peito() - o
		var u := minf(1, dt * 4.5) * minf(1, _caiu_t * 2)
		yaw += angle_difference(yaw, atan2(d.x, d.z)) * u
		pitch += (clampf(atan2(d.y, Vector2(d.x, d.z).length()), -0.5, 0.9) - pitch) * u
	cam.position = o
	cam.look_at(o + Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)))
	cam.rotate_object_local(Vector3.BACK, -0.42 * k)
	cam.fov = lerpf(cam.fov, 68, minf(1, dt * 6))
	mundo.ve(cam.position)

## um lugar da arma na tela, no lugar do mapa em que ele aparece
func _pra_cena(t: Transform3D) -> Transform3D:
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
	var s := sin(yaw)
	var c := cos(yaw)
	var leve: float = LEVE.get(arma.get("classe", ""), 1.0)
	var quer_correr: bool = (tela.corre or Input.is_key_pressed(KEY_SHIFT)) and e.y > 0.4
	var rumo := Vector2(s * e.y - c * e.x, c * e.y + s * e.x)
	if escorregando:
		_no_escorregao(dt, rumo, quer_correr)
	if not escorregando:
		correndo = quer_correr and not mirando and not agachado and not fogo
		if tempo - _esc_quer < 0.7 and _da_pra_escorregar(leve):
			_escorrega(leve)
		else:
			var vm: float = (PASSO.agacha if agachado else PASSO.mira if mirando else PASSO.corre if correndo else PASSO.anda) * leve * (1 - 0.14 * maxf(0, -e.y))
			var a := 1 - exp(-dt * (16.0 if no_chao else 2.6))
			v.x += (rumo.x * vm - v.x) * a
			v.z += (rumo.y * vm - v.z) * a
	veloz = Vector2(v.x, v.z).length()
	tela.corrida(correndo or escorregando)
	var h0 := alto
	alto += ((ESCORREGAO.alto if escorregando else 1.25 if agachado else 1.78) - alto) * minf(1, dt * 14)
	if not agachado and not escorregando and alto > 1.4 and _teto(p.y + 1) < p.y + 1.7:
		agachado = true
		tela.marca("agacha", true)
	if absf(alto - h0) > 1e-4:
		_acerta_corpo()
	if veloz > 0.01:
		var de := Vector2(p.x, p.z)
		_desliza(Vector3(v.x, 0, v.z) * dt)
		if escorregando and Vector2(p.x, p.z).distance_to(de) < veloz * dt * 0.45: # bateu na parede
			_fim_do_escorregao(true)
	v.y -= GRAVIDADE * dt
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
			som.queda(_tipo_piso, minf(2, -v.y / 3.6))
			_vp -= minf(0.06, -v.y * 0.008)
		p.y = minf(piso, y0 + dt * 3.2 + (piso - y0) * minf(1, dt * 14)) if piso > y0 else maxf(piso, y0 - dt * 4 - (y0 - piso) * minf(1, dt * 14))
		_degrau = clampf(_degrau + (y0 - p.y if no_chao else 0.0), -0.5, 0.5)
		v.y = 0
		no_chao = true
		_tipo = _tipo_piso
	else:
		p.y = y
		no_chao = false
	if p.y < -4:
		p = NASCE + Vector3(0, 0.1, 0)
		v = Vector3.ZERO
		_degrau = 0.0
	if no_chao and veloz > 0.5 and not escorregando:
		_passos += veloz * dt
		if _passos > _passada():
			_passos = 0
			som.passo(_tipo, (1.3 if correndo else 0.7) * (0.35 if agachado else 1.0))

## metros de um passo ao outro
func _passada() -> float:
	return 1.9 if correndo else 1.0 if agachado else 1.15 if mirando else 1.45

# ---------- escorregão ----------
func _da_pra_escorregar(leve := 1.0) -> bool:
	return no_chao and not escorregando and tempo > _esc_livre and (veloz > PASSO.corre * 0.8 * leve or (correndo and veloz > PASSO.anda * 0.75 * leve))

## vinha correndo e agachou: joga o corpo para a frente e vai no embalo, com a arma pronta
func _escorrega(leve := 1.0) -> void:
	escorregando = true
	agachado = false
	correndo = false
	_esc = 0.0
	_esc_quer = -9.0
	_esc_po = 0.0
	_esc_d = Vector2(v.x, v.z).normalized()
	_esc_v = maxf(ESCORREGAO.sai * leve, veloz)
	_passos = 0.0
	tela.marca("agacha", true)
	som.escorrega(_tipo)

func _no_escorregao(dt: float, rumo: Vector2, quer_correr: bool) -> void:
	_esc += dt
	var k: float = _esc / ESCORREGAO.dura
	if k >= 1 or not no_chao:
		_fim_do_escorregao(not quer_correr and no_chao)
		return
	if rumo.length() > 0.3: # dá para entortar um pouco o caminho
		_esc_d = _esc_d.rotated(clampf(_esc_d.angle_to(rumo), -1, 1) * dt * 1.3)
	var q := lerpf(_esc_v, ESCORREGAO.chega, pow(k, 1.5))
	v.x = _esc_d.x * q
	v.z = _esc_d.y * q
	_esc_po -= dt
	if _esc_po <= 0 and q > 4.5:
		_esc_po = 0.07
		var d := Vector3(_esc_d.x, 0, _esc_d.y)
		var w := Vector3(-d.z, 0, d.x) * randf_range(-0.55, 0.55)
		fx.fumaca(p + d * 1.5 + w + Vector3(0, 0.06, 0), d + w * 0.6, 0.12, 0.3, q * 0.55, 0.7, Color("#cfc6b8"))

## acabou o embalo: fica agachado ou, se o dedo continua na corrida, levanta e segue
func _fim_do_escorregao(baixo: bool) -> void:
	escorregando = false
	_esc_livre = tempo + ESCORREGAO.espera
	agachado = baixo
	tela.marca("agacha", baixo)

# ---------- gestos de quem joga ----------
func pula() -> void:
	if escorregando: # o pulo corta o escorregão e leva o embalo junto
		_fim_do_escorregao(false)
	if agachado:
		agacha()
	elif no_chao:
		v.y = PULO
		no_chao = false
		_pulo = tempo

## parado ou andando, agacha; correndo, escorrega; no meio do escorregão, levanta
func agacha() -> void:
	var leve: float = LEVE.get(arma.get("classe", ""), 1.0)
	if escorregando:
		_fim_do_escorregao(false)
	elif not agachado and _da_pra_escorregar(leve):
		_escorrega(leve)
	elif not agachado and veloz > PASSO.anda * 1.1 * leve: # no ar, ou logo depois de outro: sai assim que der
		_esc_quer = tempo
	else:
		agachado = not agachado
		tela.marca("agacha", agachado)

func quer_mira(q: bool) -> void:
	mirando = q
	tela.marca("mira", q)

func gatilho(q: bool) -> void:
	fogo = q
	soltou = true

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
	_degrau = 0.0

# ---------- corpo e braços ----------
## na tela só aparecem os braços e a arma; o corpo acompanha para a sombra no chão sair certa
func _anima(dt: float) -> void:
	op.position = p
	if quer_recarga and op.acao.is_empty():
		recarrega()
	var andando := veloz > 0.35
	var giro := angle_difference(yaw, atan2(v.x, v.z)) if andando else 0.0
	var re := 1.0
	if absf(giro) > 1.75: # de costas ele anda para trás
		giro = wrapf(giro + PI, -PI, PI)
		re = -1.0
	giro = clampf(giro, -1.45, 1.45)
	var b := "Mirar pistola" if arma.get("pistola", false) else "Mirar"
	var vb := 1.0
	if not no_chao and tempo - _pulo < 1.2:
		b = "Pular"
		re = 1.0
	elif escorregando:
		b = "Agachado mirando"
		giro = 0.0
		re = 1.0
	elif andando:
		var c: Array = [0.4, "Agachado andando"] if agachado else [0.58, "Andar mirando"] if mirando else [0.34, "Correr com arma"]
		b = c[1]
		vb = veloz / _passada() * c[0] # um ciclo da gravação são dois passos
	elif agachado:
		b = "Agachado mirando"
	op.anda_com(b, vb * re)
	op.rotation.y = yaw
	op.giro_pernas += (giro - op.giro_pernas) * minf(1, dt * 14)
	op.passo += ((minf(1, veloz / PASSO.anda) if andando and no_chao and not agachado and not escorregando else 0.0) - op.passo) * minf(1, dt * 12)
	_poe_vista(dt)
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
	elif escorregando:
		n = "escorrega"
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
	var u := 1 - exp(-dt * (26.0 if nome == "aponta" or nome == "pistola" else 22.0 if nome.ends_with("aixa") else 14.0)) if _w_ok else 1.0
	for i in 7:
		_w[i] += (P[i] - _w[i]) * u
	_w_ok = true
	var k := mira * mira * (3 - 2 * mira)
	var l := 1 - k
	var i := 1 / maxf(dt, 0.004)
	var a := minf(1, dt * 14)
	_an += (minf(1, veloz / PASSO.corre) * (0.15 if escorregando or not no_chao else 1.0) - _an) * a
	_co += ((1.0 if nome.to_lower().ends_with("corre") else 0.0) - _co) * a
	_lado += (clampf((v.x * -cos(yaw) + v.z * sin(yaw)) / PASSO.anda, -1, 1) - _lado) * minf(1, dt * 10)
	_gx += (clampf(angle_difference(_vy, yaw) * i * 0.014, -0.07, 0.07) - _gx) * a
	_gy += (clampf((pitch - _yp) * i * 0.014, -0.06, 0.06) - _gy) * a
	_vy = yaw
	_yp = pitch
	_queda += ((0.0 if no_chao else clampf(-v.y * 0.012, -0.05, 0.05)) - _queda) * a
	_vp += (0.0 - _vp) * minf(1, dt * 10) # a chegada do pulo empurra a arma para baixo e ela volta
	var f := _bal
	var c := cos(f)
	var s := absf(sin(f))
	var ax := 0.02 * _an + 0.022 * _co # na corrida os braços balançam de um lado para o outro
	var ay := 0.022 * _an + 0.014 * _co
	var ar := 0.04 * _an + 0.075 * _co
	var K := op.tranco
	var lente: bool = arma.has("lente")
	var o := Mira.olho(op.arma)
	if lente:
		o.x = op.arma.J.olho[0] - Luneta.recuo(op.arma)
	var z := 0.25 if lente else 1.0
	op.lugar = Vector3(lerpf(_w[0] + c * ax - _lado * 0.006, 0, k), lerpf(_w[1] - s * ay + sin(tempo * 1.5) * 0.0022 + _queda + _vp, -o.y, k), lerpf(_w[2] - K[0] * 1.6, -o.x - K[0] * z, k))
	op.giro = giro_arma((_w[3] + (c * (0.02 * _an + 0.05 * _co) - _gx) / GR) * l, (_w[4] + (sin(f * 2) * (0.014 * _an + 0.022 * _co) - _gy) / GR + K[1] * 1.3) * l, (_w[5] - (c * ar - _gx * 0.8 + _lado * 0.045) / GR) * l)
	_abre = lerpf(_w[6], 50, k)
var _yp := 0.0

## os olhos de quem joga: é a única câmera da partida
func _camera(dt: float) -> void:
	var dir := Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
	var lado := Vector3(-cos(yaw), 0, sin(yaw))
	if no_chao and not escorregando:
		_bal += dt * veloz * PI / _passada() # um balanço por passo
	_degrau *= exp(-dt * 16)
	_treme *= exp(-dt * 12)
	_rola += ((0.03 if mirando else 0.075) * (1.0 if escorregando else 0.0) - _lado * 0.012 * (1 - mira) - _rola) * minf(1, dt * 11)
	var passo := _an * (1 - mira * 0.85)
	var pe := p.y + _degrau + alto * 0.925 + _vp * 0.7 # a chegada do pulo também dobra os joelhos
	cam.position = Vector3(p.x, pe + cos(_bal * 2) * 0.02 * passo, p.z) + lado * (cos(_bal) * 0.014 * passo)
	cam.look_at(cam.position + dir)
	cam.rotate_object_local(Vector3.BACK, _rola + _treme + cos(_bal) * 0.006 * _co)
	mundo.ve(cam.position)
	_fov += ((88.0 if escorregando else 82.0 if correndo else 74.0) - _fov) * minf(1, dt * 9)
	var fov := lerpf(_fov, 50, mira * mira * (3 - 2 * mira))
	if absf(cam.fov - fov) > 0.02:
		cam.fov = fov
	_zoom = arma.luneta * 0.55 if arma.has("luneta") and mira > 0.6 else 1.0
	# os braços e a arma têm abertura própria: não esticam quando a do mapa muda
	op.segura.global_transform = cam.global_transform * op.camera_dos_bracos.affine_inverse()
	var a := Vector4(1, tan(cam.fov * GR / 2) / tan(_abre * GR / 2), 0, 0)
	op.abertura(a)
	luneta.visao(a)
	_visao = a
var _visao := Vector4.ZERO
var _giro_x := 0.0
var _giro_y := 0.0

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
	var f := perfil.freio(arma.id)
	var g := 1 + 1.2 * f
	for i in 6:
		S[i] *= g
	var perto := acende_perto(mundo, 1.05 * f * (0.5 if arma.has("claro") else 1.0), 3.0, _sonda)
	var r := mundo.reflexo(p + Vector3(0, 1, 0), dt)
	var q := Vector3(r[2], mundo.nivel_do_reflexo(), 1.0)
	_refl = r
	_refl_q = q
	op.ilumina(S, r, q, perto)
	fx.ilumina(_sonda, r, q, _luz_do_lugar())

# ---------- quadro ----------
func quadro(dt: float) -> void:
	tempo += dt
	_quadros += 1
	if caido:
		_no_chao_caido(dt)
		_ilumina(dt)
		fx.quadro(dt, _boca, Vector3.RIGHT)
		combate.quadro(dt)
		mundo.segue_sombra(p)
		tela.mira_abre(12, false)
		if tempo - _t_mini > 0.066:
			_t_mini = tempo
			tela.mapa(p, yaw, [], mundo.J.nos)
			tela.luta(combate)
		return
	if combate.fim:
		fogo = false
		dt *= 0.25
	var vezes := maxi(1, ceili(dt / 0.035)) # em aparelho lento o passo é dividido: o jogo não perde velocidade
	for x in vezes:
		_anda(dt / vezes)
	if fogo and not correndo and _apontada() and not combate.fim:
		atira()
	if sobe > 0 and tempo - _atirou > 0.13:
		var x := sobe if sobe < 2e-4 else sobe * (1 - exp(-dt * 9))
		sobe -= x
		pitch -= x
	var puxa: bool = arma.get("puxa", false) and op.acao.get("nome", "") == "ciclo" and op.acao.t > 0.22 and op.acao.dur - op.acao.t > 0.25
	mira = move_toward(mira, 1.0 if mirando and acao == "" and not puxa else 0.0, dt / (MIRA_T.get(arma.get("classe", ""), 0.2) * (1.0 if mirando else 0.8)))
	_anima(dt)
	_camera(dt)
	_ilumina(dt)
	if fx._boca.visible:
		_acha_boca()
	fx.quadro(dt, _boca, op.arma.no.global_transform.basis.x.normalized())
	if combate.ativo:
		combate.quadro(dt / (0.25 if combate.fim else 1.0))
		if caido:
			return
	else:
		alvos.quadro(dt, p)
	var m := clampf((mira - 0.3) / 0.45, 0, 1)
	m = m * m * (3 - 2 * m)
	var i := 1 / maxf(dt, 0.004)
	var gx := angle_difference(_yaw0, yaw)
	var gy := pitch - _pitch0
	luneta.anda(dt, gx * i * 0.16, gy * i * -0.16, mirando and acao == "", op.tranco[0])
	_giro_x += (clampf(gx * i * 0.12, -0.5, 0.5) - _giro_x) * minf(1, dt * 9)
	_giro_y += (clampf(gy * i * 0.12, -0.5, 0.5) - _giro_y) * minf(1, dt * 9)
	vidro.quadro(dt, cam, op, mira * mira * (3 - 2 * mira), _giro_x, _giro_y, true, _visao)
	_yaw0 = yaw
	_pitch0 = pitch
	luneta.quadro(cam, op.arma, m, _abre, true)
	# energia da arma de cristal: respira devagar e estoura no tiro
	if arma.get("cristal", false):
		_clarao *= exp(-dt * 13)
		RenderingServer.global_shader_parameter_set("g_energia", Vector4(fmod(tempo, 6000), 0.86 + 0.3 * (0.5 - 0.5 * cos(tempo * 2.07)), _clarao, mira * mira * (3 - 2 * mira))) # e recolhe os espinhos que tapariam a mira
	var nvg := noite and acao != "nvg"
	RenderingServer.global_shader_parameter_set("g_noite", Vector4(1 if nvg else 0, clampf(1.05 + (mundo.expo - 0.62) * 2.2, 1, 2.7), 0, 0))
	tela.tubo(nvg)
	mundo.segue_sombra(p)
	tela.mira_abre((5.0 if mirando else 9 + veloz * 1.9 + (0.0 if no_chao else 10.0) + op.tranco[0] * 60), mira <= 0.5)
	tela.anel(op.acao.t / op.acao.dur if acao == "Recarregar" and not op.acao.is_empty() else -1.0)
	if tempo - _t_mini > 0.066:
		_t_mini = tempo
		tela.mapa(p, yaw, [] if combate.ativo else alvos.lista, mundo.J.nos)
		if combate.ativo:
			tela.luta(combate)
		_olha_alvo()
		som.abafa(_dentro)
		var n: int = cofre[arma.id]
		tela.falta("" if acao != "" or n > ceili(arma.tiros * 0.2) else "Pouca munição" if n else "Sem munição")

## vindo da corrida, o cano leva um instante para virar para a frente; o tiro espera por ele
func _apontada() -> bool:
	return absf(_w[3]) < 16 or mira > 0.6 or acao != ""

## a mira fica vermelha em cima de um alvo; no toque, o olhar segura um pouco perto dele
func _olha_alvo() -> void:
	var o := cam.position
	var d := -cam.global_transform.basis.z
	_sobre = 0
	if combate.ativo:
		var h := _bate(o, d, 90)
		var g := combate.no_caminho(combate.eu, o, d, h.t if h else 90.0)
		_sobre = 2 if g else 0
		if not g: # perto dele, o olhar segura
			for b in combate.bots:
				if b.vivo and combate.contra(combate.eu, b):
					var e := b.peito() - o
					var l := e.length()
					if l < 60 and d.angle_to(e / l) < 0.55 / maxf(4, l) and b.op.visible:
						_sobre = 1
		tela.no_alvo(_sobre == 2, g.g.nome if g else "")
		return
	var m := alvos.no_caminho(o, d, 70, 0.3)
	if m and not _bate(o, d, m.t):
		_sobre = 2 if alvos.no_caminho(o, d, 70) else 1
	tela.no_alvo(_sobre == 2)

## sai da doca, onde se vê o operador inteiro, para os olhos dele
func _chega() -> void:
	op.visao(true)
	op.estado = "mira"
	op.olha = Vector2.ZERO
	op.alto = 0
	op.visible = true
	op.segura.visible = true
	_w_ok = false
	cam.make_current()

## entra no mapa com a arma escolhida; na primeira vez, na base de ataque
func entra(a: Dictionary) -> void:
	ganho = {moedas = 0, alvos = 0, cabecas = 0, tiros = 0, pegou = 0}
	tela.treino(ganho)
	_seq = [0, -9.0]
	noite = false
	op.noite_quer = false
	op.noite = 0.0
	for k in cofre: # quem volta para a doca volta de pente cheio
		cofre[k] = maxi(cofre[k], 0)
	await pega(a)
	larga()
	_chega()
	alvos.visible = perfil.aj.modo == "treino"
	await combate.comeca(perfil.aj.modo, perfil.aj.dif)
	tela.marca("noite", false)
	quer_mira(false)
	fogo = false
	v = Vector3.ZERO
	mira = 0.0
	escorregando = false
	_degrau = 0.0
	alvos.hora(mundo)
	quadro(0.016)
	_ilumina(0.016, true)
	quadro(0.016)

func sai() -> void:
	fogo = false
	combate.encerra()
	caido = false
	quer_mira(false)
	correndo = false
	escorregando = false
	_esc_quer = -9.0
	larga()
	op.esconde = ""
	op.noite_quer = false
	op.noite = 0.0
	op.visao(false)
	op.abertura(Vector4.ZERO)
	fx.apaga()
	luneta.quadro(cam, null, 0, 60, false)
	vidro.apaga()
	RenderingServer.global_shader_parameter_set("g_noite", Vector4(0, 1, 0, 0))
	som.abafa(false)
