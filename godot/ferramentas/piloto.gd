extends SceneTree
# Joga sozinho, para conferir a partida sem celular. Uso:
#   godot --path godot --script res://ferramentas/piloto.gd -- partida nivel=medio [passos]
# passos: arma=awm hora=noite p=x,y,z yaw=180 pitch=5 vista mira atira=10 solta espera=20 anda=x,y corre recarrega noite troca pula agacha
#         toca=x,y arrasta=x,y,dx,dy foto=arquivo.png diz
var J: Node
var fila := []
var espera := 0
var foto := ""
var quadros := 0
const DT := 1.0 / 30.0

func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	for a in OS.get_cmdline_user_args():
		if a != "partida" and not a.begins_with("nivel="):
			fila.append(a)
	J = (load("res://jogo/principal.tscn") as PackedScene).instantiate()
	root.add_child(J)

func _process(_d: float) -> bool:
	quadros += 1
	if not J.pronto or not (J.jogando or J.get("na_doca")):
		return quadros > 6000
	if foto:
		espera -= 1
		if espera <= 0:
			root.get_texture().get_image().save_png(foto)
			print("foto ", foto, " chamadas ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " triângulos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
			foto = ""
			RenderingServer.render_loop_enabled = false
		return false
	if espera > 0:
		espera -= 1
		return false
	if fila.is_empty():
		quit()
		return true
	_faz(fila.pop_front())
	return false

func _toque(i: int, p: Vector2, q: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = i
	e.position = root.get_final_transform() * p
	e.pressed = q
	Input.parse_input_event(e)

func _faz(x: String) -> void:
	var n := x.get_slice("=", 0)
	var v := x.substr(n.length() + 1)
	var f := Array(v.split(",")).map(func(s): return s.to_float())
	var P: Partida = J.partida
	match n:
		"arma": await P.pega(J.info(v))
		"hora":
			J.mundo.poe_hora(v)
			P._ilumina(0.03, true)
			P.alvos.hora(J.mundo)
		"p": P.p = Vector3(f[0], f[1], f[2])
		"yaw":
			P.yaw = deg_to_rad(f[0])
			P.corpo = P.yaw
		"pitch": P.pitch = deg_to_rad(f[0])
		"vista": P.troca_vista()
		"mira": P.quer_mira(not P.mirando)
		"atira":
			P.gatilho(true)
			espera = int(f[0])
		"solta": P.gatilho(false)
		"espera": espera = int(f[0])
		"anda": J.tela.eixo = Vector2(f[0], f[1])
		"corre": J.tela.corre = not J.tela.corre
		"recarrega": P.recarrega()
		"noite": P.vira_noite()
		"troca": P.troca(P.outra())
		"pula": P.pula()
		"agacha": P.agacha()
		"toca":
			_toque(0, Vector2(f[0], f[1]), true)
			espera = 2
			fila.push_front("larga=%f,%f" % [f[0], f[1]])
		"larga": _toque(0, Vector2(f[0], f[1]), false)
		"arrasta":
			_toque(0, Vector2(f[0], f[1]), true)
			for i in 8:
				var e := InputEventScreenDrag.new()
				e.index = 0
				e.position = root.get_final_transform() * (Vector2(f[0], f[1]) + Vector2(f[2], f[3]) * (i + 1) / 8.0)
				e.relative = root.get_final_transform().basis_xform(Vector2(f[2], f[3]) / 8.0)
				Input.parse_input_event(e)
			espera = 3
			fila.push_front("larga=%f,%f" % [f[0] + f[2], f[1] + f[3]])
		"foto":
			foto = v
			espera = 4
			RenderingServer.render_loop_enabled = true
		"diz": print("p ", P.p, " yaw ", snappedf(rad_to_deg(P.yaw), 0.1), " pitch ", snappedf(rad_to_deg(P.pitch), 0.1), " v ", P.v, " arma ", P.arma.id, " tiros ", P.cofre[P.arma.id], " acao ", P.acao, " mira ", snappedf(P.mira, 0.01), " lugar ", J.tela._lugar, " chão ", P._tipo, " ganho ", P.ganho)
