extends Node
# Começo do jogo: escolhe o nível de imagem, abre o mapa e o operador uma vez só, e alterna entre a tela inicial e a partida.
const ARMAS := ["m4a1mk2", "ak47dragao", "akcristal", "akm", "scarl", "parafal", "mp5a3", "ump45", "rem870", "puma", "awm", "glock17"]
var perfil := Perfil.new()
var nv: Dictionary
var mundo: Mundo
var op: Operador
var partida: Partida
var tela: Tela
var som: Som
var lista: Array = []
var jogando := false
var pronto := false
var _args := OS.get_cmdline_user_args()
var _ms := 16.0
var _calma := 0.0
var _escala := 1.0

func _ready() -> void:
	get_tree().auto_accept_quit = true
	nv = Nivel.TODOS.get(perfil.aj.nivel, Nivel.TODOS[Nivel.escolhe()])
	for a in _args:
		if a.begins_with("nivel="):
			nv = Nivel.TODOS[a.substr(6)]
	_aplica_nivel()
	for id in ARMAS:
		lista.append(Dados.json("mov/arma_%s.json" % id).info)
	som = Som.new()
	add_child(som)
	Ui.Botao.ao_tocar = som.botao
	_acerta_som()
	mundo = Mundo.new()
	add_child(mundo)
	await mundo.carrega(nv, _avisa.bind(0.0, 0.62))
	mundo.poe_hora(perfil.aj.hora)
	op = Operador.new()
	add_child(op)
	await op.carrega(nv, _avisa.bind(0.62, 0.86))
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
	for a in lista:
		partida.cofre[a.id] = int(a.tiros)
	tela.partida = partida
	add_child(partida)
	op.aviso.connect(func(o, a, b): if jogando: partida.ouve(o, a, b))
	await partida.prepara(nv)
	pronto = true
	if "partida" in _args:
		joga()

func _avisa(_p: float, _de: float, _ate: float) -> void:
	pass

func info(id: String) -> Dictionary:
	for a in lista:
		if a.id == id:
			return a
	return lista[0]

func _aplica_nivel() -> void:
	var v := get_viewport()
	_escala = nv.escala
	v.scaling_3d_scale = _escala
	v.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][nv.msaa]
	v.mesh_lod_threshold = nv.lod
	v.positional_shadow_atlas_size = 0
	Engine.max_fps = mini(nv.fps, perfil.aj.quadros)

func _acerta_som() -> void:
	som.volume = perfil.aj.som
	som.musica = perfil.aj.musica
	som.acerta()

func joga() -> void:
	await partida.entra(info(perfil.arma_id))
	tela.visible = true
	tela.travada = false
	som.lugar("partida")
	jogando = true
	tela.chegada("Doca 7", "Derrube os alvos laranja: 25 moedas, 50 na cabeça")

func _process(dt: float) -> void:
	if jogando:
		partida.quadro(minf(dt, 0.05))
