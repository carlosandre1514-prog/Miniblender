extends SceneTree
# Partidas inteiras só de bots, sem desenhar, para medir se eles jogam como gente. Quem joga fica de fora.
# Uso: godot --headless --path godot --fixed-fps 30 --script res://ferramentas/ensaio.gd -- equipe|todos facil|normal|dificil segundos
var J: Node
var C: Combate
var q := 0
var modo := "equipe"
var dif := "normal"
var dura := 120.0
var anda := 0.0
var parado := {}
var planos := {}
var usec := 0
var pior := 0
var tempo_ms := PackedFloat32Array()
var de := {}
var onde := {}
var tirou := {}
var fases := 0

func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	modo = a[0]
	dif = a[1]
	dura = a[2].to_float()
	seed(7)
	RenderingServer.render_loop_enabled = false
	J = (load("res://jogo/principal.tscn") as PackedScene).instantiate()
	root.add_child(J)

func _process(_d: float) -> bool:
	if fases == 0:
		if J.pronto and J.na_doca:
			fases = 1
			J.perfil.aj.modo = modo
			J.perfil.aj.dif = dif
			J.joga()
		return false
	if fases == 1:
		if J.jogando and J.partida.combate.ativo:
			fases = 2
			C = J.partida.combate
			C.resta = 9999
			J.set_process(false)
			J.partida.alto = 1.78
		return false
	C.eu.vivo = false # fora do jogo
	C.eu.volta = 1e9
	J.partida.p = Vector3(0, 60, 0)
	var t := Time.get_ticks_usec()
	C.quadro(1 / 30.0)
	t = Time.get_ticks_usec() - t
	usec += t
	tempo_ms.append(t / 1000.0)
	q += 1
	for b in C.bots:
		if not b.vivo:
			parado[b] = 0.0
			continue
		var l: float = b.p.distance_to(de.get(b, b.p))
		if l < 1:
			anda += l
		de[b] = b.p
		planos[b.plano] = planos.get(b.plano, 0) + 1
		onde["%d,%d,%d" % [floori(b.p.x / 6), floori(b.p.z / 6), 1 if b.p.y > 2.4 else 0]] = 1
		parado[b] = parado.get(b, 0.0) + 1 / 30.0 if l < 0.01 else 0.0
		if parado[b] > 6 and not tirou.has(b.nome + b.plano):
			tirou[b.nome + b.plano] = 1
			print("  parado há 6 s: ", b.nome, " plano ", b.plano, " em ", b.p, " ids ", b._ids.size(), " ri ", b._ri)
	if C.agora > dura or C.lider() >= Combate.MODOS[modo].meta:
		var s := 0
		for k in planos:
			s += planos[k]
		tempo_ms.sort()
		var tiros := 0
		print("%s %s: %d s, placar %s, cada bot andou %.1f m/s, %d quadras visitadas" % [modo, dif, C.agora, C.placar, anda / (s / 30.0), onde.size()])
		print("  ", C.tabela().map(func(g): return "%s(%s) %d/%d/%d" % [g.nome, g.arma.get("nome", ""), g.mata, g.morre, g.ajuda]))
		print("  tempo em cada plano: ", planos.keys().map(func(k): return "%s %d%%" % [k, 100 * planos[k] / s]))
		print("  conta por quadro: média %.2f ms, 95%% abaixo de %.2f, pior %.2f" % [usec / 1000.0 / q, tempo_ms[int(tempo_ms.size() * 0.95)], tempo_ms[-1]])
		quit()
	return false
