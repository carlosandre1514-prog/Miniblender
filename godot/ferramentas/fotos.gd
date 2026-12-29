extends SceneTree
# Fotografa as roupas e as armas pintadas, com fundo transparente, para os cartões da loja e do arsenal. Uso:
#   godot --path godot --script res://ferramentas/fotos.gd -- <pasta de saída> [fardas] [arma=id ...]
# Depois: python3 ferramentas/godot/fotos.py <pasta de saída> godot/dados/fig
var J: Node
var fila := []
var vp: SubViewport
var cam: Camera3D
var saida := ""
var passo := 0
var agora := {}

func _initialize() -> void:
	RenderingServer.render_loop_enabled = false
	J = (load("res://jogo/principal.tscn") as PackedScene).instantiate()
	root.add_child(J)

func _prepara() -> void:
	var a := OS.get_cmdline_user_args()
	saida = a[0].trim_suffix("/") + "/"
	DirAccess.make_dir_recursive_absolute(saida)
	J.mundo.poe_hora("dia")
	J.mundo.mostra(false)
	for h in J.mundo._halos:
		h.visible = false
	J.partida.alvos.visible = false
	J.doca._veu.layers = 2 # a parede escura da vitrine não entra: a foto tem fundo transparente
	root.size = Vector2i(16, 16)
	vp = SubViewport.new()
	vp.transparent_bg = true
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	vp.mesh_lod_threshold = 0.0
	root.add_child(vp)
	cam = Camera3D.new()
	cam.cull_mask = 1
	vp.add_child(cam)
	if "icone" in a: # o rosto do operador, para o ícone do aplicativo
		fila.append({tipo = "icone", id = "operador", partes = null})
	if "fardas" in a:
		for f in Perfil.FARDAS:
			fila.append({tipo = "farda", id = f.id, partes = f.get("partes")})
	for x in a.slice(1):
		if x.begins_with("arma="):
			for q in Perfil.pinturas(x.substr(5)):
				fila.append({tipo = "arma", id = x.substr(5), pintura = q, modelo = Perfil.modelo(x.substr(5), q)})

func _process(_d: float) -> bool:
	if not J.pronto or not J.na_doca:
		return false
	if not vp:
		_prepara()
	if passo > 0:
		passo -= 1
		if passo == 3:
			RenderingServer.render_loop_enabled = true
		if passo == 0:
			RenderingServer.render_loop_enabled = false
			var n := "%s-%s" % [agora.tipo, agora.id] if agora.tipo != "arma" else Perfil.foto(agora.id, agora.pintura).trim_prefix("foto-")
			vp.get_texture().get_image().save_png(saida + n + ".png")
			agora = {}
		return false
	if agora.is_empty():
		if fila.is_empty():
			print("fotos prontas ", Time.get_ticks_msec() / 1000, " s")
			quit()
			return true
		agora = fila.pop_front()
		if agora.tipo == "arma":
			J.partida.pega(J.info(agora.id), agora.pintura)
	if agora.tipo == "arma" and J.op.arma.id != agora.modelo:
		return false
	J.doca.mostra_arma(agora.tipo == "arma")
	if agora.tipo != "arma":
		J.op.farda(agora.partes)
		vp.size = Vector2i(640, 768) if agora.tipo == "farda" else Vector2i(1536, 1536)
		J.doca.frente = 0.0
	else:
		vp.size = Vector2i(1024, 400)
	if agora.tipo == "icone":
		J.mundo.poe_hora("tarde")
		J.mundo.mostra(false)
		for h in J.mundo._halos:
			h.visible = false
	J.doca._tempo = 0.0
	J.doca._vem = 1.0
	J.doca._giro_arma = 0.0
	for i in 40: # a pose assenta antes da foto
		J.doca.quadro(1 / 30.0)
		J.doca._tempo = 0.0
	J.na_doca = false
	_enquadra.call_deferred()
	return false

func _enquadra() -> void:
	J.na_doca = true
	if agora.tipo == "icone":
		var p: Vector3 = J.doca.ponto
		cam.fov = 24
		cam.look_at_from_position(p + Vector3(0.62, 1.66, 1.9), p + Vector3(0.02, 1.56, 0))
	elif agora.tipo == "farda":
		var p: Vector3 = J.doca.ponto
		cam.fov = 26
		cam.look_at_from_position(p + Vector3(0.42, 1.36, 2.85), p + Vector3(0.03, 1.235, 0))
	else:
		cam.global_transform = J.doca.cam.global_transform
		var c: AABB = J.doca._meio[agora.modelo]
		var centro: Vector3 = J.op.arma.no.global_transform * c.get_center()
		cam.fov = 20
		cam.look_at_from_position(centro + J.doca.cam.global_transform.basis.z * maxf(c.size.x / 2.56, c.size.y) * 1.12 / (2 * tan(deg_to_rad(10))), centro)
	passo = 4
