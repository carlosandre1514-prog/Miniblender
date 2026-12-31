extends Node
# Começo do jogo: escolhe o nível de imagem, abre o mapa e o operador uma vez só, e alterna entre a tela inicial e a partida.
const ARMAS := ["m4a1mk2", "akm", "scarl", "parafal", "mp5a3", "ump45", "rem870", "puma", "awm", "glock17"]
var perfil := Perfil.new()
var nv: Dictionary
var mundo: Mundo
var op: Operador
var partida: Partida
var tela: Tela
var doca: Doca
var lobby: Lobby
var folha: Folha
var cortina: Cortina
var fluidez: Fluidez
var som: Som
var lista: Array = []
var modelos := {} # dados das skins que trocam a arma inteira
var jogando := false
var na_doca := false
var pronto := false
var _ocupado := false # o portão está passando
var _voltou := -9.0
var _args := OS.get_cmdline_user_args()

func _ready() -> void:
	get_tree().quit_on_go_back = false
	Input.use_accumulated_input = true
	nv = Nivel.TODOS.get(perfil.aj.nivel, Nivel.TODOS[Nivel.escolhe()])
	for a in _args:
		if a.begins_with("nivel="):
			nv = Nivel.TODOS[a.substr(6)]
	cortina = Cortina.new()
	add_child(cortina)
	cortina.capa(perfil.aj.hora)
	_passo(0.02, "Abrindo o mapa")
	await _quadro()
	fluidez = Fluidez.new()
	fluidez.perfil = perfil
	fluidez.nv = nv
	add_child(fluidez)
	_aplica_nivel()
	if nv.id == "baixo":
		Nivel.alivia()
	for id in ARMAS:
		lista.append(_ficha(id))
	for q in Perfil.PINTURAS:
		if q.has("modelo"):
			modelos[q.modelo] = _ficha(q.modelo)
	som = Som.new()
	add_child(som)
	Ui.Botao.ao_tocar = som.botao
	_acerta_som()
	mundo = _novo_mundo(perfil.aj.mapa)
	add_child(mundo)
	await mundo.carrega(nv, _avisa.bind(0.04, 0.6))
	mundo.poe_hora(perfil.aj.hora)
	_passo(0.6, "Vestindo o operador")
	op = Operador.new()
	add_child(op)
	await op.carrega(nv, _avisa.bind(0.6, 0.86))
	perfil.veste(op)
	tela = Tela.new()
	tela.visible = false
	add_child(tela)
	partida = Partida.new()
	partida.mundo = mundo
	partida.op = op
	partida.som = som
	partida.tela = tela
	partida.perfil = perfil
	partida.lista = lista
	partida.modelos = modelos
	for a in lista:
		partida.cofre[a.id] = int(a.tiros)
	tela.partida = partida
	add_child(partida)
	op.aviso.connect(func(o, a, b):
		if jogando:
			partida.ouve(o, a, b)
		elif na_doca and o == "som":
			som.mao(op.arma.id, a, (b if b != null else 0.5) * 0.6))
	_passo(0.88, "Montando os alvos")
	await partida.prepara(nv)
	doca = Doca.new()
	doca.op = op
	doca.perfil = perfil
	doca.som = som
	doca.alvos = partida.alvos
	add_child(doca)
	doca.poe_mundo(mundo)
	lobby = Lobby.new()
	lobby.perfil = perfil
	lobby.som = som
	lobby.doca = doca
	lobby.partida = partida
	lobby.visible = false
	add_child(lobby)
	lobby.joga.connect(joga)
	lobby.mudou_hora.connect(func(h):
		mundo.poe_hora(h)
		partida.alvos.hora(mundo)
		doca.recomeca_luz())
	lobby.mudou_mapa.connect(troca_mapa)
	lobby.mudou_ajuste.connect(_ajustou)
	folha = Folha.new()
	folha.perfil = perfil
	folha.partida = partida
	add_child(folha)
	folha.fechou.connect(func():
		perfil.guarda_se_mudou()
		tela.travada = not jogando)
	folha.mudou_ajuste.connect(_ajustou)
	folha.vai_para.connect(partida.vai_para)
	folha.quer_arma.connect(partida.troca)
	folha.sair.connect(volta)
	tela.abre_ajustes.connect(_abre_folha.bind("ajustes"))
	tela.abre_armas.connect(_abre_folha.bind("armas"))
	partida.quer_sair.connect(volta)
	_passo(0.94, "Preparando as armas")
	await partida.pega(info(perfil.arma_id))
	await partida.mostra_tudo()
	await partida.aquece()
	_passo(1.0, "Pronto")
	pronto = true
	if "partida" in _args:
		await _entra()
	else:
		_vai_para_doca("inicio")
	await _quadro()
	await _quadro()
	cortina.some()
	fluidez.ligada = not Array(_args).any(func(a): return a.begins_with("nivel="))

## os dados da arma e onde ficam o cabo e o olho nela: os acessórios partem daí
func _ficha(id: String) -> Dictionary:
	var J: Dictionary = Dados.json("mov/arma_%s.json" % id)
	J.info.base = {olho = J.olho, cabo = J.cabo}
	return J.info

func _quadro() -> void:
	await get_tree().process_frame

func _avisa(p: float, de: float, ate: float) -> void:
	cortina.passo(lerpf(de, ate, p))

func _passo(p: float, t: String) -> void:
	cortina.passo(p, t)

func _novo_mundo(id: String) -> Mundo:
	return Ilha.new() if id == "ilha" else Mundo.new()

## outro mapa, com o portão fechado. O antigo sai inteiro da memória antes de o novo entrar
func troca_mapa(id: String) -> void:
	if _ocupado or jogando or not pronto or mundo.id == id:
		return
	_ocupado = true
	perfil.ajuste("mapa", id)
	perfil.guarda()
	som.comporta()
	await cortina.fecha()
	na_doca = false
	var novo := _novo_mundo(id)
	cortina.espera("Abrindo: " + novo.nome)
	await _quadro()
	mundo.larga()
	remove_child(mundo)
	mundo.free()
	mundo = novo
	add_child(mundo)
	await mundo.carrega(nv, func(x: float): cortina.passo(x * 0.9))
	mundo.poe_hora(perfil.aj.hora)
	await partida.poe_mundo(mundo)
	await partida.mostra_tudo()
	cortina.passo(1.0)
	doca.poe_mundo(mundo)
	doca.entra()
	lobby.redesenha()
	na_doca = true
	fluidez._zera(2.0)
	await _quadro()
	await _quadro()
	await cortina.abre()
	_ocupado = false

func info(id: String) -> Dictionary:
	for a in lista:
		if a.id == id:
			return a
	return lista[0]

func _aplica_nivel() -> void:
	var v := get_viewport()
	v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][nv.msaa]
	v.mesh_lod_threshold = Nivel.folga(nv, DisplayServer.window_get_size().x)
	v.positional_shadow_atlas_size = 0
	fluidez.acerta()

func _acerta_som() -> void:
	som.volume = perfil.aj.som
	som.musica = perfil.aj.musica
	som.acerta()

func _ajustou(k: String) -> void:
	if k in ["som", "musica"]:
		_acerta_som()
	elif k == "nitidez":
		fluidez.acerta()
	elif k == "quadros":
		fluidez.acerta()
	elif k == "nivel":
		fluidez.nv = Nivel.TODOS.get(perfil.aj.nivel, Nivel.TODOS[Nivel.escolhe()])
		var v := get_viewport()
		v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][fluidez.nv.msaa]
		v.mesh_lod_threshold = Nivel.folga(fluidez.nv, DisplayServer.window_get_size().x)
		fluidez.acerta()

# ---------- da doca para a partida e de volta ----------
func joga() -> void:
	if _ocupado or jogando:
		return
	_ocupado = true
	perfil.guarda_se_mudou()
	som.comporta()
	await cortina.fecha()
	await _entra()
	await _quadro()
	await _quadro()
	await cortina.abre()
	_ocupado = false

func _entra() -> void:
	na_doca = false
	lobby.fecha()
	await partida.entra(info(perfil.arma_id))
	tela.visible = true
	tela.travada = false
	som.lugar("partida")
	jogando = true
	tela.chegada(mundo.nome, "Derrube os alvos laranja: 25 moedas, 50 na cabeça")

func volta() -> void:
	if _ocupado or not jogando:
		return
	_ocupado = true
	tela.solta_tudo()
	tela.travada = true
	som.comporta()
	await cortina.fecha()
	var g := partida.ganho
	jogando = false
	partida.sai()
	tela.visible = false
	for a in lista: # volta de pente cheio
		partida.cofre[a.id] = int(a.tiros)
	op.vazia = false
	if g.tiros > 0:
		perfil.partidas += 1
	perfil.guarda()
	if not partida.na_mao(perfil.arma_id):
		await partida.pega(info(perfil.arma_id))
	lobby.ganho = g
	lobby.antes = perfil.derrubados - int(g.alvos)
	_vai_para_doca("resultado" if g.tiros > 0 else "inicio")
	await _quadro()
	await _quadro()
	await cortina.abre()
	_ocupado = false

func _vai_para_doca(p: String) -> void:
	na_doca = true
	som.lugar("doca")
	lobby.abre(p)

func _abre_folha(qual: String) -> void:
	if not jogando or _ocupado or folha.aberta:
		return
	tela.solta_tudo()
	tela.travada = true
	partida.gatilho(false)
	folha.abre(qual)

func _process(dt: float) -> void:
	dt = minf(dt, 0.1) # um engasgo não vira salto, e um aparelho lento não vira câmera lenta
	if jogando:
		if not folha.aberta:
			partida.quadro(dt)
	elif na_doca:
		doca.quadro(dt)

func _notification(q: int) -> void:
	if q == NOTIFICATION_WM_GO_BACK_REQUEST:
		_botao_voltar()
	elif q in [NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST]:
		if pronto:
			perfil.guarda()
			if jogando:
				_abre_folha("ajustes")
	elif q == NOTIFICATION_APPLICATION_FOCUS_IN and fluidez:
		fluidez._zera(1.5)

## o botão voltar do aparelho: fecha a folha, volta uma página ou, na tela inicial, pede dois toques para sair
func _botao_voltar() -> void:
	if not pronto or _ocupado:
		return
	if folha.aberta:
		folha.fecha()
	elif jogando:
		_abre_folha("ajustes")
	elif lobby.pagina != "inicio":
		lobby.volta()
	else:
		var t := Time.get_ticks_msec() / 1000.0
		if t - _voltou < 2.5:
			perfil.guarda()
			get_tree().quit()
		else:
			_voltou = t
			lobby.avisa("Toque de novo em voltar para sair do jogo")
