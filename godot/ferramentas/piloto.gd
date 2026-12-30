extends SceneTree
# Joga sozinho, para conferir a partida sem celular. Uso:
#   godot --path godot --script res://ferramentas/piloto.gd -- partida nivel=medio [passos]
# passos: arma=awm pele=akm,cristal hora=noite p=x,y,z yaw=180 pitch=5 mira atira=10 solta espera=20 anda=x,y corre recarrega noite troca pula agacha
#         mostra=pintura (no arsenal) toca=x,y arrasta=x,y,dx,dy foto=arquivo.png tira folha=arquivo.jpg,colunas hud leve diz
var J: Node
var fila := []
var espera := 0
var foto := ""
var quadros := 0
var tira := false
var quer := "" # arma que ainda está abrindo
var folha: Array[Image] = []
var _mede := 0
var _quadro_a_quadro := PackedFloat32Array()
var _antes := 0
var _tomba: Bot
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
	var agora := Time.get_ticks_usec()
	_quadro_a_quadro.append((agora - _antes) / 1000.0)
	_antes = agora
	if _tomba and not foto and not tira:
		_tomba.op.tomba(DT)
	if not J.pronto or not (J.jogando or J.get("na_doca")):
		if Time.get_ticks_msec() > 45000: # sem desenhar, os quadros voam: o limite é de tempo
			print("não abriu")
			quit()
		return false
	if foto:
		espera -= 1
		if espera <= 0:
			root.get_texture().get_image().save_png(foto)
			print(Time.get_ticks_msec() / 1000, " s  foto ", foto.get_file(), " chamadas ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " triângulos ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
			foto = ""
			RenderingServer.render_loop_enabled = false
		return false
	if tira:
		espera -= 1
		if espera <= 0:
			var im := root.get_texture().get_image()
			im.convert(Image.FORMAT_RGB8)
			folha.append(im)
			print(Time.get_ticks_msec() / 1000, " s  imagem ", folha.size())
			tira = false
			RenderingServer.render_loop_enabled = false
		return false
	if quer:
		if J.partida.na_mao(quer):
			quer = ""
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
		"arma":
			quer = v
			J.lobby._arma_de = v
			P.pega(J.info(v))
		"pele": # arma,pintura ou skin
			J.perfil.pinta_id[v.get_slice(",", 0)] = v.get_slice(",", 1)
		"mostra": # escolhe um cartão do arsenal ou da loja
			for q in Perfil.PINTURAS:
				if q.id == v:
					J.lobby._escolhe(q)
			espera = 40
		"hora":
			J.mundo.poe_hora(v)
			P._ilumina(0.03, true)
			P.alvos.hora(J.mundo)
		"p": P.p = Vector3(f[0], f[1], f[2])
		"yaw": P.yaw = deg_to_rad(f[0])
		"pitch": P.pitch = deg_to_rad(f[0])
		"mira": P.quer_mira(not P.mirando)
		"atira":
			P.gatilho(true)
			espera = int(f[0])
		"solta": P.gatilho(false)
		"espera": espera = int(f[0])
		"mede": # quanto o processador gasta por quadro (com --headless, só a parte de fora da placa)
			espera = int(f[0])
			_mede = Time.get_ticks_usec()
			fila.push_front("mediu=%d" % int(f[0]))
		"trecho": # quadro a quadro: média, os piores e quando foram. trecho=quadros
			_quadro_a_quadro = PackedFloat32Array()
			espera = int(f[0])
			fila.push_front("contou")
		"contou":
			var L := Array(_quadro_a_quadro)
			var S := L.duplicate()
			S.sort()
			print("média %.2f  meio %.2f  95%% %.2f  piores %s nos quadros %s" % [L.reduce(func(a, b): return a + b, 0.0) / L.size(), S[S.size() / 2], S[int(S.size() * 0.95)], S.slice(-6).map(func(q): return snappedf(q, 0.1)), S.slice(-6).map(func(q): return L.find(q))])
		"mediu": print("%.2f ms por quadro (%d peças para a placa)" % [(Time.get_ticks_usec() - _mede) / 1000.0 / f[0], Performance.get_monitor(Performance.OBJECT_NODE_COUNT)])
		"anda": J.tela.eixo = Vector2(f[0], f[1])
		"modo": # equipe, todos ou treino, antes de entrar
			J.perfil.aj.modo = v
		"dif": J.perfil.aj.dif = v
		"luta": # começa uma partida contra os bots, já dentro do mapa: luta=equipe
			J.perfil.aj.modo = v
			P.alvos.visible = v == "treino"
			P.combate.comeca(v, J.perfil.aj.dif)
			espera = 40
		"assiste": # a vista segue um bot, por trás: assiste=número
			P.vigia = P.combate.bots[int(v)]
			P.combate.eu.vivo = false
			P.combate.eu.volta = 1e9
			if not P.caido:
				P.cai(P.vigia)
		"posa": # um bot parado na frente de quem joga: posa=número,distância,giro[,agachado]
			var b: Bot = P.combate.bots[int(f[0])]
			b.p = P.p + Vector3(sin(P.yaw), 0, cos(P.yaw)) * f[1]
			b.yaw = P.yaw + deg_to_rad(f[2])
			b.v = Vector3.ZERO
			b.alvo = null
			b._visto_t = P.combate.agora
			b.op.visible = true
			b.op.estado = "mira"
			b.op.anda_com("Agachado mirando" if f.size() > 3 else "Mirar")
			b.op.detalhe(0)
			P.combate.ilumina(b)
			b.op.position = b.p
			b.op.rotation.y = b.yaw
			b.op.segura.visible = true
			for i in 20:
				b.op.segura.global_transform = b.op.global_transform
				b.op.quadro(0.03)
		"tomba": # derruba o bot número n, com o tiro vindo de quem olha; tomba=n,parte
			P.combate.ativo = false
			_tomba = P.combate.bots[int(f[0])]
			_tomba.op.cai(-P.cam.global_transform.basis.z, 2.1, Vector3.ZERO, int(f[1]) if f.size() > 1 else 1, P._bate)
		"leva": # quem joga leva um tiro do bot n: leva=n,dano
			P.combate.eu.nasceu = -9.0
			var b: Bot = P.combate.bots[int(f[0])]
			P.combate.acerta(b, P.combate.eu, f[1] * 2, 1, (P.p - b.p).normalized(), P.p)
		"acaba": # põe o placar a um abate do fim e derruba o bot n
			P.combate.placar = [29, 24]
			var b: Bot = P.combate.bots[int(f[0])]
			b.vida = 1.0
			b.nasceu = -9.0
			P.combate.meu_tiro({g = b, t = 5.0, parte = 0}, P.arma, Vector3(0, 0, 1), b.olho())
		"congela": P.combate.ativo = not P.combate.ativo
		"placar":
			print(int(P.combate.agora), " s  ", P.combate.placar, "  ", P.combate.tabela().map(func(g): return "%s %d/%d" % [g.nome, g.mata, g.morre]))
		"corre": J.tela.corre = not J.tela.corre
		"recarrega": P.recarrega()
		"noite": P.vira_noite()
		"troca":
			quer = P.outra().id
			P.troca(P.outra())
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
		"tira": # guarda a imagem para a folha
			tira = true
			espera = 2
			RenderingServer.render_loop_enabled = true
		"folha": # junta tudo numa imagem só: arquivo,colunas
			var c := int(f[1])
			var z := folha[0].get_size()
			var im := Image.create(z.x * c, z.y * ceili(float(folha.size()) / c), false, Image.FORMAT_RGB8)
			for i in folha.size():
				im.blit_rect(folha[i], Rect2i(Vector2i.ZERO, z), Vector2i(i % c, i / c) * z)
			im.save_jpg(v.get_slice(",", 0), 0.88)
			print(Time.get_ticks_msec() / 1000, " s  folha ", folha.size())
			folha.clear()
		"lugar": # x,z,giro : onde fica o palco da tela inicial
			J.doca.ponto = Vector3(f[0], P._piso(f[0], f[1], f[3] if f.size() > 3 else 1.1), f[1])
			J.doca.frente = deg_to_rad(f[2])
			J.doca.entra()
		"pagina":
			J.lobby.vai(v)
			espera = 14
		"derruba": # de mentira: tantos alvos no chão, metade na cabeça
			for i in int(v):
				P._acertou({alvo = P.alvos.lista[i], cabeca = i % 2 == 0})
				P.ganho.tiros += 2
				P.ganho.pegou += 1
		"par": # muda um número do desenho da arma, para experimentar: nome,x[,y,z,w]
			f = f.slice(1)
			for m: ShaderMaterial in J.op.arma.mats:
				m.set_shader_parameter(v.get_slice(",", 0), f[0] if f.size() == 1 else Vector2(f[0], f[1]) if f.size() == 2 else Vector3(f[0], f[1], f[2]) if f.size() == 3 else Vector4(f[0], f[1], f[2], f[3]))
		"some": # tira uma parte do desenho, para medir quanto ela pesa
			match v:
				"mapa": J.mundo.malhas.visible = false
				"corpo": J.op.K.get_parent().visible = false
				"arma": J.op.arma.no.visible = false
				"perto": J.op.segura.visible = false
				"alvos": P.alvos.visible = false
				"viva": J.mundo._viva.render_target_update_mode = SubViewport.UPDATE_DISABLED
				"ceu": J.mundo._domo.visible = false
				"tela": J.tela.visible = false
		"pecas": # quantos triângulos tem cada peça visível
			var L := []
			for o in root.find_children("*", "MeshInstance3D", true, false):
				if o.is_visible_in_tree() and o.mesh:
					var tri := 0
					for k in o.mesh.get_surface_count():
						tri += (o.mesh.surface_get_array_index_len(k) if o.mesh is ArrayMesh else 0) / 3
					L.append([tri, str(o.get_path()).get_slice("Node/", 1).right(60)])
			L.sort_custom(func(a, b): return a[0] > b[0])
			for q in L.slice(0, 22):
				print(q[0], "  ", q[1])
			print("peças ", L.size())
		"capa":
			J.cortina.capa(v)
			J.cortina.passo(0.62, "Vestindo o operador")
			espera = 14
		"moedas": J.perfil.moedas = int(v)
		"joga": J.joga()
		"volta": J.volta()
		"folha_de": J._abre_folha(v)
		"aperta": # botão da tela pelo lugar: x,y
			fila.push_front("toca=" + v)
		"vitrine": J.doca.mostra_arma(v == "1")
		"hud": J.tela.visible = not J.tela.visible
		"leve": # sem suavização: a placa de mentira demora demais com ela
			root.msaa_3d = Viewport.MSAA_DISABLED
			root.scaling_3d_scale = 1.0
		"memoria": print("memória: texturas %d MB, malhas %d MB, resto %d MB" % [RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED) / 1048576, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_BUFFER_MEM_USED) / 1048576, OS.get_static_memory_usage() / 1048576])
		"diz": print("%s p %s giro %.1f %.1f %s %d tiros [%s %s] mira %.2f expo %.2f %s/%s alvos %d de %d moedas %d" % [v, P.p.snappedf(0.01), rad_to_deg(P.yaw), rad_to_deg(P.pitch), P.arma.id, P.cofre[P.arma.id], P.acao, P.op.acao.get("clipe", ""), P.mira, J.mundo.expo, J.tela._lugar, P._tipo, P.ganho.alvos, P.ganho.tiros, P.ganho.moedas])
