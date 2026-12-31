class_name Som
extends Node
# Sons do jogo: tiro em mais de uma gravação, mãos na arma, passos conforme o piso, batidas no lugar do mapa em que a bala pegou, eco de galpão.
const FAMILIA := {m4a1mk2 = "ar", scarl = "ar", parafal = "ar", ak47dragao = "ak", akcristal = "ak", akm = "ak", mp5a3 = "submetralhadora", ump45 = "submetralhadora", glock17 = "pistola", rem870 = "escopeta", puma = "escopeta", awm = "ferrolho"}
const PORTE := {parafal = [0.9, 1.1], mp5a3 = [1.08, 1.0], ump45 = [0.94, 1.0], puma = [1.12, 0.9], m4a1mk2 = [1.04, 1.0]}
const PISO := {concreto = "chao", metal = "grade", grade = "grade", madeira = "madeira", saco = "saco", vidro = "chao", borracha = "saco", terra = "saco", pedra = "chao", tecido = "saco"}
const BATE := {concreto = "bala_concreto", metal = "bala_metal", grade = "bala_metal", madeira = "bala_madeira", saco = "bala_terra", vidro = "bala_concreto", borracha = "bala_terra", terra = "bala_terra", pedra = "bala_concreto", tecido = "bala_terra"}
var volume := 1.0
var musica := 0.6
var dentro := false
var _S := {}
var _voz: AudioStreamPlaybackPolyphonic
var _tela: AudioStreamPlaybackPolyphonic
var _calada: AudioStreamPlaybackPolyphonic
var _no_mapa: Array[AudioStreamPlayer3D] = []
var _im := 0
var _fila := []
var _caudas := []
var _fundo := {}
var _quer := {tema = 0.0, porto = 0.0}
var _vez := 0
var _passo := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_S = (load(Dados.D + "som/sons.res") as Resource).get_meta("sons")
	_S.escorrega = load("res://efeitos/escorrega.wav")
	for b in [["Jogo", "Master"], ["Mapa", "Jogo"], ["Calado", "Jogo"], ["Tela", "Master"], ["Musica", "Master"], ["Porto", "Master"]]:
		var i := AudioServer.bus_count
		AudioServer.add_bus()
		AudioServer.set_bus_name(i, b[0])
		AudioServer.set_bus_send(i, b[1])
	# segura só os picos: o tiro continua tendo pancada
	var c := AudioEffectCompressor.new()
	c.threshold = -9
	c.ratio = 9
	c.attack_us = 1500
	c.release_ms = 130
	var r := AudioEffectReverb.new()
	r.room_size = 0.62
	r.damping = 0.55
	r.wet = 0.2
	r.dry = 1.0
	r.hipass = 0.12
	r.predelay_msec = 38
	var j := AudioServer.get_bus_index("Jogo")
	AudioServer.add_bus_effect(j, r)
	AudioServer.add_bus_effect(j, c)
	AudioServer.set_bus_effect_enabled(j, 0, false)
	var f := AudioEffectLowPassFilter.new()
	f.cutoff_hz = 9000
	AudioServer.add_bus_effect(AudioServer.get_bus_index("Porto"), f)
	var y := AudioEffectLowPassFilter.new() # tiro com supressor: só o corpo do som, sem o estalo
	y.cutoff_hz = 1500
	AudioServer.add_bus_effect(AudioServer.get_bus_index("Calado"), y)
	_voz = _boca("Jogo", 28)
	_calada = _boca("Calado", 10)
	_tela = _boca("Tela", 8)
	for i in 8:
		var p := AudioStreamPlayer3D.new()
		p.bus = "Mapa"
		p.unit_size = 6
		p.max_db = 0
		p.max_distance = 140
		p.panning_strength = 0.8
		p.attenuation_filter_cutoff_hz = 6000
		p.attenuation_filter_db = -14
		add_child(p)
		_no_mapa.append(p)
	for k in ["tema", "porto"]:
		var p := AudioStreamPlayer.new()
		p.stream = _S[k]
		p.bus = "Musica" if k == "tema" else "Porto"
		p.volume_db = -80
		add_child(p)
		_fundo[k] = p
	acerta()

func _boca(onde: String, vozes: int) -> AudioStreamPlaybackPolyphonic:
	var p := AudioStreamPlayer.new()
	var s := AudioStreamPolyphonic.new()
	s.polyphony = vozes
	p.stream = s
	p.bus = onde
	add_child(p)
	p.play()
	return p.get_stream_playback()

func _process(dt: float) -> void:
	for i in range(_fila.size() - 1, -1, -1):
		_fila[i][0] -= dt
		if _fila[i][0] <= 0:
			var f: Callable = _fila[i][1]
			_fila.remove_at(i)
			f.call()
	for k in _fundo:
		var p: AudioStreamPlayer = _fundo[k]
		var alvo: float = _quer[k] * (musica * 0.75 if k == "tema" else volume * 0.55)
		var g := db_to_linear(p.volume_db)
		g += (alvo - g) * minf(1, dt * 2.2)
		p.volume_db = linear_to_db(maxf(g, 1e-4))
		if alvo > 0 and not p.playing:
			p.play()
		elif alvo <= 0 and g < 0.002 and p.playing:
			p.stop()

## volumes escolhidos nos ajustes
func acerta() -> void:
	for b in ["Jogo", "Tela"]:
		AudioServer.set_bus_volume_db(AudioServer.get_bus_index(b), linear_to_db(maxf(volume * 0.9, 1e-4)))
		AudioServer.set_bus_mute(AudioServer.get_bus_index(b), volume <= 0)

func lugar(onde: String) -> void:
	_quer = {tema = 1.0, porto = 0.3} if onde == "doca" else {tema = 0.0, porto = 0.5}

## dentro do galpão o porto fica abafado e os sons ganham eco
func abafa(d: bool) -> void:
	if d == dentro:
		return
	dentro = d
	var f: AudioEffectLowPassFilter = AudioServer.get_bus_effect(AudioServer.get_bus_index("Porto"), 0)
	create_tween().tween_property(f, "cutoff_hz", 420.0 if d else 9000.0, 0.5)
	AudioServer.set_bus_effect_enabled(AudioServer.get_bus_index("Jogo"), 0, d)

static func perto(a := 0.04) -> float:
	return 1 - a + randf() * a * 2

func toca(n: String, ganho := 1.0, vel := 1.0, atraso := 0.0, na_tela := false) -> int:
	if atraso > 0.008:
		_fila.append([atraso, toca.bind(n, ganho, vel, 0.0, na_tela)])
		return -1
	if not _S.has(n) or volume <= 0:
		return -1
	return (_tela if na_tela else _voz).play_stream(_S[n], 0, linear_to_db(maxf(ganho, 1e-4)), vel)

## um som num lugar do mapa: a distância e o lado são do motor
func onde(n: String, p: Vector3, ganho := 1.0, vel := 1.0, atraso := 0.0) -> void:
	if atraso > 0.008:
		_fila.append([atraso, onde.bind(n, p, ganho, vel)])
		return
	if not _S.has(n) or volume <= 0:
		return
	var o := _no_mapa[_im % _no_mapa.size()]
	_im += 1
	o.stop()
	o.stream = _S[n]
	o.pitch_scale = vel
	o.volume_db = linear_to_db(maxf(ganho, 1e-4))
	o.global_position = p
	o.play()

# ---------- o que cada coisa soa ----------
func tiro(id: String, cristal: bool, calado := 0.0) -> void:
	var v := -1
	if calado > 0:
		var n := "tiro_%s_dentro" % id
		if volume > 0 and _S.has(n):
			_calada.play_stream(_S[n], 0, linear_to_db(calado * 1.5), perto(0.03) * 1.22)
			toca("cristal_tiro%d" % (1 + randi() % 4) if cristal else "seco", 0.22, perto(0.05) * 1.3)
		return
	if cristal:
		_vez = (_vez + 1 + randi() % 2) % 4
		v = toca("cristal_tiro%d" % (1 + _vez), 0.95, perto(0.02))
	else:
		v = toca("tiro_%s_dentro" % id if dentro else "tiro_%s_fora%d" % [id, 1 + randi() % 2], 0.95, perto(0.025))
	if v < 0:
		return
	_caudas.append(v) # em rajada só as últimas caudas continuam soando
	while _caudas.size() > 5:
		_voz.stop_stream(_caudas.pop_front())

func mao(id: String, oque: String, ganho := 0.5, atraso := 0.0) -> void:
	var f: String = FAMILIA.get(id, "ar")
	var q: Array = PORTE.get(id, [1.0, 1.0])
	if oque == "pano":
		toca("pano", 0.1, perto(), atraso)
	elif oque == "bate":
		toca("escopeta_cartucho1", ganho * 0.8, 0.72, atraso)
	elif oque == "cartucho":
		toca("escopeta_cartucho%d" % (1 + randi() % 2), ganho, perto() * q[0], atraso)
	else:
		var n := "%s_%s" % [f, oque]
		if f == "escopeta":
			n = {abre = "escopeta_bomba_tras", fecha = "escopeta_bomba_frente"}.get(oque, "")
		if _S.has(n):
			toca(n, ganho * q[1], perto(0.02) * q[0], atraso)

func passo(tipo: String, forte: float) -> void:
	_passo = (_passo + 1 + randi() % 4) % 5
	toca("passo_%s%d" % [PISO.get(tipo, "chao"), 1 + _passo], 0.34 * forte, perto(0.06) * (0.86 if tipo == "metal" else 1.0))

## o corpo raspando no chão no escorregão
func escorrega(tipo: String) -> void:
	toca("escorrega", 0.55, perto(0.05) * (1.18 if tipo in ["metal", "grade"] else 1.0))
	toca("pano", 0.16, perto())

func queda(tipo: String, forte: float) -> void:
	if forte > 0.9:
		toca("queda", minf(0.8, 0.4 * forte), perto(0.05))
	else:
		passo(tipo, forte * 1.4)

func bate(tipo: String, p: Vector3, d: float) -> void:
	var a := d / 340.0
	if tipo == "alvo":
		onde("alvo%d" % (1 + randi() % 2), p, 1.0, perto(0.05), a)
		return
	onde("%s%d" % [BATE.get(tipo, "bala_concreto"), 1 + randi() % 3], p, 0.75, perto(0.08), a)
	if d > 5 and tipo in ["concreto", "metal", "grade", "pedra"] and randf() < 0.14:
		onde("ricochete%d" % (1 + randi() % 2), p, 0.4, perto(0.12), a + 0.02)

func capsula(p: Vector3, cartucho: bool, forte: float) -> void:
	onde("cartucho%d" % (1 + randi() % 2) if cartucho else "capsula%d" % (1 + randi() % 3), p, 0.3 * forte, perto(0.08))

## o lança-granadas: a saída é um baque oco, e a explosão é grave e longa
func granada() -> void:
	toca("tiro_rem870_dentro", 0.6, 0.62)
	toca("escopeta_bomba_tras", 0.4, 0.8, 0.75)
	toca("escopeta_bomba_frente", 0.45, 0.78, 1.25)
func explode(p: Vector3, d: float) -> void:
	onde("tiro_awm_fora1", p, 2.2, 0.42, d / 340.0)
	onde("tiro_rem870_fora2", p, 1.6, 0.36, d / 340.0 + 0.03)

func seco() -> void:
	toca("seco", 0.5)
func acerto(cabeca: bool) -> void:
	toca("tela_acerto", 0.75 if cabeca else 0.55, 1.28 if cabeca else 1.0, 0.0, true)
func botao() -> void:
	toca("tela_clique", 0.35, 1.0, 0.0, true)
func caixa() -> void:
	toca("tela_confirmar", 0.5, 1.0, 0.0, true)
func nega() -> void:
	toca("tela_negar", 0.4, 1.0, 0.0, true)
func comporta() -> void:
	toca("comporta", 0.9, 1.0, 0.0, true)
func buzina() -> void:
	toca("buzina", 0.9, 1.0, 0.0, true)
func agua() -> void:
	toca("agua", 0.35, 1.0, 0.0, true)
