class_name Doca
extends Node3D
# O palco da tela inicial: o operador em pé num canto do próprio mapa, com câmera de cinema, gestos e a vitrine das armas.
const GR := PI / 180.0
## distância, altura do olho, altura do alvo, quanto a pessoa sai do meio da tela (metros), abertura
const VISTAS := {
	inicio = [3.9, 1.18, 1.0, 0.0, 31.0], personagem = [3.5, 1.16, 0.99, 0.62, 31.0], loja = [3.6, 1.16, 0.99, 0.03, 31.0], mercado = [3.4, 1.3, 1.16, 0.0, 31.0],
	perfil = [2.3, 1.42, 1.36, 0.52, 31.0], ajustes = [3.9, 1.18, 1.0, 0.75, 31.0], resultado = [3.1, 1.2, 1.06, 0.66, 31.0], arsenal = [3.9, 1.18, 1.0, 0.0, 31.0],
}
## sem ninguém tocando, ele vigia o cais: olha para um lado, para o outro, confere a arma e volta. [giro, altura, segundos]
const VIGIA := [[38, 2, 2.4], [0, 0, 5.5], [-30, 3, 2.1], [0, 0, 4.5], [7, -17, 1.5], [0, 0, 6.5]]
const GESTOS := ["recarga", "visor_liga", "visor_desliga"]
var mundo: Mundo
var op: Operador
var perfil: Perfil
var som: Som
var cam: Camera3D
var ponto := Vector3(-1, 0, 22)
var frente := 0.0
var pagina := "inicio"
var vitrine := false # a arma sozinha, girando
var giro := 0.0
var brilho := 0.0 # pisca quando troca de roupa
var _solto := 0.0 # embalo do arrasto
var _v := [3.9, 1.18, 1.0, 0.0, 31.0]
var _g := 0.0
var _olha := Vector2.ZERO
var _i := 5
var _t := 4.5
var _gesto := 0
var _tempo := 0.0
var _sonda := PackedVector3Array()
var _meio := {}
var _giro_arma := 0.0
var _vem := 0.0
var _veu: MeshInstance3D
var _escuro := 0.0

func _ready() -> void:
	cam = Camera3D.new()
	cam.near = 0.05
	cam.cull_mask = 1
	add_child(cam)
	# com a arma na vitrine, o mapa fica mais escuro atrás dela
	_veu = MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(2, 2)
	_veu.mesh = q
	_veu.extra_cull_margin = 100
	var m := ShaderMaterial.new()
	m.shader = load("res://luz/veu.gdshader")
	_veu.material_override = m
	_veu.visible = false
	add_child(_veu)

## o palco fica num canto de cada mapa
func poe_mundo(m: Mundo) -> void:
	mundo = m
	ponto = m.palco
	frente = m.palco_olha
	cam.far = maxf(400, m.longe)
	recomeca_luz()

## começa a mostrar: quem estava na partida volta para cá
func entra() -> void:
	op.visao(false)
	op.abertura(Vector4.ZERO)
	op.visible = true
	op.estado = "doca"
	op.pesos = {doca = 1.0, pronta = 0.0, corre = 0.0, mira = 0.0}
	op.passo = 0.0
	op.giro_pernas = 0.0
	op.alto = 0.0
	op.para()
	op.position = ponto
	op.anda_com("Arma baixa", 1.0, false, 0.0)
	giro = 0.0
	_g = 0.0
	_v = VISTAS[pagina].duplicate()
	cam.make_current()
	_sonda = PackedVector3Array()
	quadro(0.016)

## a hora do dia mudou: a luz nele troca na mesma hora
func recomeca_luz() -> void:
	_sonda = PackedVector3Array()

func vai(p: String) -> void:
	if p == pagina:
		return
	pagina = p
	if p in ["inicio", "arsenal"]:
		giro = 0.0

func mostra_arma(q: bool) -> void:
	if q != vitrine:
		vitrine = q
		_giro_arma = 0.0
		_solto = 0.0
		_vem = 0.0

func arrasta(d: float) -> void:
	giro += d * 0.0085
	_giro_arma += d * 0.0085
	_solto = d * 0.0085 * 30

## toque nele: um gesto de cada vez
func toca() -> void:
	if vitrine or not op.acao.is_empty():
		return
	var g: String = GESTOS[_gesto % GESTOS.size()]
	_gesto += 1
	if g == "visor_liga":
		op.noite_quer = true
	elif g == "visor_desliga":
		op.noite_quer = false
	op.faz("gesto", g)

func pisca() -> void:
	brilho = 1.0

func quadro(dt: float) -> void:
	_tempo += dt
	var V: Array = VISTAS[pagina]
	for i in 5:
		_v[i] += (V[i] - _v[i]) * (1 - exp(-dt * 6.5))
	giro += _solto * dt
	_giro_arma += _solto * dt
	_solto *= exp(-dt * 4)
	if pagina == "inicio" and absf(_solto) < 0.02: # na tela inicial ele volta a encarar quem joga
		giro *= exp(-dt * 0.8)
	var k := 1 - exp(-dt * 5)
	_g += (giro - _g) * minf(1, dt * 14)
	# câmera: respira um pouco, como na mão
	var f := Vector3(sin(frente), 0, cos(frente))
	var lado := Vector3(f.z, 0, -f.x)
	var o: Vector3 = ponto + f * _v[0] + lado * (sin(_tempo * 0.21) * 0.05 + _v[3]) + Vector3(0, _v[1] + sin(_tempo * 0.33) * 0.012, 0)
	var alvo: Vector3 = ponto + lado * _v[3] + Vector3(0, _v[2], 0)
	cam.look_at_from_position(o, alvo)
	cam.fov = _v[4]
	mundo.ve(cam.position)
	op.rotation.y = frente + _g
	# olhar
	_t -= dt
	if pagina != "inicio" or not op.acao.is_empty():
		_i = 5
		_t = 4.5
	elif _t < 0:
		_i = (_i + 1) % VIGIA.size()
		_t = VIGIA[_i][2] * randf_range(0.85, 1.25)
	_olha += (Vector2(VIGIA[_i][0], VIGIA[_i][1]) - _olha) * minf(1, dt * 2.6)
	op.olha = _olha
	op.anda_com("Mirar pistola" if op.arma.info.get("pistola", false) else "Arma baixa", 1.0, false, 0.25)
	op.estado = "doca"
	op.segura.global_transform = op.global_transform
	op.quadro(dt)
	for m in op.corpo:
		if vitrine:
			m.visible = false
	if vitrine:
		_mostra(dt)
	elif not op.corpo[0].visible:
		op.visao(false)
	op.segura.visible = true
	_escuro += ((1.0 if vitrine else 0.0) - _escuro) * minf(1, dt * 7)
	_veu.visible = _escuro > 0.01
	(_veu.material_override as ShaderMaterial).set_shader_parameter("forca", smoothstep(0.0, 0.96, _escuro))
	_estuda(vitrine and _escuro > 0.96)
	_luz(dt, k)

## a arma sozinha na frente da câmera, de lado, girando com o dedo
func _mostra(dt: float) -> void:
	var a := op.arma
	if not _meio.has(a.id):
		_meio[a.id] = _mede(a)
	var c: AABB = _meio[a.id]
	_vem = minf(1, _vem + dt * 2.6)
	var e := 1 - pow(1 - _vem, 3)
	var d := maxf(0.75, c.size.x * 1.28) / (2 * tan(cam.fov * GR / 2)) * 1.02
	var fora := Vector2(-0.03, 0.075)
	if pagina == "mercado": # o nome e a fila ficam embaixo
		d *= 1.1
		fora = Vector2(0, 0.06)
	elif pagina == "loja": # a coluna da direita e a ficha de baixo ocupam a tela: a arma fica no que sobra
		var janela := cam.get_viewport().get_visible_rect().size
		d *= 1.0 * maxf(1, 2.2 / janela.aspect())
		fora = Vector2(-0.34 * janela.aspect(), 0.24) * tan(cam.fov * GR / 2)
	var centro := cam.global_transform * Vector3(fora.x * d, fora.y * d - 0.05 * (1 - e), -d)
	var b := cam.global_transform.basis
	var g := sin(_tempo * 0.5) * 0.16 + _giro_arma - (1 - e) * 0.7
	var X := (b.x * cos(g) - b.z * -sin(g)).normalized()
	var Y := b.y
	var B := Basis(X, Y, X.cross(Y)) * Basis(Vector3(1, 0, 0), 0.10)
	var T := Transform3D(B, centro) * Transform3D(Basis.IDENTITY, -c.get_center())
	op.segura.global_transform = Transform3D.IDENTITY
	a.no.transform = T
	(_veu.material_override as ShaderMaterial).set_shader_parameter("longe", d + c.size.x * 0.5 + 0.12)

func _mede(a: Operador.Arma) -> AABB:
	var r := AABB()
	var primeiro := true
	var I := a.no.global_transform.affine_inverse()
	for o in a.nos.values():
		if o is MeshInstance3D and o.is_visible_in_tree():
			var q: AABB = I * o.global_transform * o.get_aabb()
			r = q if primeiro else r.merge(q)
			primeiro = false
	return r

## liga e desliga o estúdio: com a parede fechada, o mapa nem é desenhado
func _estuda(q: bool) -> void:
	if q == _no_estudio:
		return
	_no_estudio = q
	mundo.mostra(not q)
	alvos.visible = not q
var _no_estudio := false
var _claro := false
var _cubo: Cubemap
var alvos: Node3D

func sai() -> void:
	_estuda(false)
	if _claro:
		_claro = false
		mundo.estudio(false)
	_escuro = 0.0
	vitrine = false
	_veu.visible = false

func _luz(dt: float, k: float) -> void:
	if vitrine != _claro:
		_claro = vitrine
		mundo.estudio(vitrine)
	if vitrine:
		if not _cubo:
			_cubo = Dados.cubo("reflexo_dia_meio")
		var E := PackedVector3Array([Vector3(0.95, 1.0, 1.08), Vector3(0.95, 1.0, 1.08), Vector3(1.7, 1.72, 1.76), Vector3(0.42, 0.42, 0.46), Vector3(1.05, 1.08, 1.12), Vector3(0.8, 0.83, 0.9)])
		op.ilumina(E, [_cubo, _cubo, 0.0], Vector3(0, 2.0, 1.0), Vector4(2.5, 2.4, 2.25, 1.4))
		return
	var N := mundo.sonda(ponto + Vector3(0, 1, 0))
	if N.size():
		if _sonda.is_empty():
			_sonda = N
		else:
			for i in 6:
				_sonda[i] = _sonda[i].lerp(N[i], k)
	mundo.olho(cam.position, dt, true)
	mundo.acende(cam.position)
	mundo.segue_sombra(ponto)
	if _sonda.is_empty():
		return
	brilho = maxf(0, brilho - dt * 3.2)
	var S := _sonda.duplicate()
	for i in 6:
		S[i] = S[i] * 1.8 + Vector3.ONE * (brilho * brilho * 2.2)
	var r := mundo.reflexo(ponto + Vector3(0, 1, 0), dt)
	var L := Partida.acende_perto(mundo, (1.35 if vitrine else 1.15) * (1 + 1.8 * mundo.clima.luzes), 2.4, _sonda)
	# de noite, um refletor do cais ilumina quem está no palco
	var q := Vector3(L.x, L.y, L.z)
	q = q.lerp(Vector3(1.12, 0.84, 0.56) * maxf(0.75, q.length() * 0.95), 0.85 * mundo.clima.luzes)
	op.ilumina(S, r, Vector3(r[2], mundo.nivel_do_reflexo(), 1.0), Vector4(q.x, q.y, q.z, L.w))
