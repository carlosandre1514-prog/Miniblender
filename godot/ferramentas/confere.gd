extends SceneTree
# Joga e mexe na tela inicial sozinho, sem desenhar, e confere as contas: compra, venda, uso, ajustes, tiro, recarga, alvos, folhas, botão
# voltar e o que fica guardado. Uso: godot --headless --path godot --fixed-fps 30 --script res://ferramentas/confere.gd -- [lobby] [armas] [jogo] [bots]
# (mexe em user://perfil.json: guarda uma cópia antes e devolve no fim)
var J: Node
var certo := 0
var errado := 0
var _antigo := PackedByteArray()

func ok(q: bool, t: String) -> void:
	if q:
		certo += 1
		if "tudo" in OS.get_cmdline_user_args():
			print("  certo: ", t)
	else:
		errado += 1
		print("  ERRADO: ", t)

func quadros(n: int) -> void:
	for i in n:
		await process_frame

## até acontecer, com limite de segundos de jogo
func ate(f: Callable, seg := 8.0) -> bool:
	for i in int(seg * 30):
		if f.call():
			return true
		await process_frame
	return f.call()

## espera a arma chegar na mão: as texturas abrem em outras linhas, então o limite é de tempo de verdade
func chega(f: Callable) -> bool:
	var t := Time.get_ticks_msec()
	while not f.call() and Time.get_ticks_msec() - t < 12000:
		await process_frame
	return await ate(func(): return f.call() and J.partida.acao == "", 4)

## um dedo na tela, do jeito que o celular manda (i = qual dedo)
func dedo(i: int, p: Vector2, q: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = i
	e.position = root.get_final_transform() * p
	e.pressed = q
	Input.parse_input_event(e)

func desliza(i: int, de: Vector2, para: Vector2, passos := 6) -> void:
	for k in passos:
		var e := InputEventScreenDrag.new()
		e.index = i
		e.position = root.get_final_transform() * de.lerp(para, (k + 1) / float(passos))
		e.relative = root.get_final_transform().basis_xform((para - de) / passos)
		Input.parse_input_event(e)
		await process_frame

func aperta(b: Control) -> void:
	var p := b.get_global_rect().get_center()
	for q in [true, false]:
		dedo(0, p, q)
		await quadros(2)

func _initialize() -> void:
	if FileAccess.file_exists(Perfil.ARQUIVO):
		_antigo = FileAccess.get_file_as_bytes(Perfil.ARQUIVO)
		DirAccess.remove_absolute(Perfil.ARQUIVO)
	J = (load("res://jogo/principal.tscn") as PackedScene).instantiate()
	root.add_child(J)
	while not (J.pronto and J.na_doca) and Time.get_ticks_msec() < 40000: # sem desenhar, os quadros voam: aqui o limite é de tempo
		await process_frame
	ok(J.pronto and J.na_doca, "abre na tela inicial")
	if not J.pronto:
		quit(1)
		return
	await quadros(20)
	ok(J.perfil.aj.modo == "equipe", "quem abre pela primeira vez cai na partida em equipes")
	var a := OS.get_cmdline_user_args()
	if a.is_empty() or "bots" in a:
		await _bots()
	J.perfil.aj.modo = "treino" # o resto se confere com os alvos de aço
	if a.is_empty() or "lobby" in a:
		await _lobby()
	if a.is_empty() or "armas" in a:
		await _armas()
	if a.is_empty() or "jogo" in a:
		await _jogo()
	if _antigo.is_empty():
		DirAccess.remove_absolute(Perfil.ARQUIVO)
	else:
		var f := FileAccess.open(Perfil.ARQUIVO, FileAccess.WRITE)
		f.store_buffer(_antigo)
		f.close()
	print("%d certos, %d errados, %d s" % [certo, errado, Time.get_ticks_msec() / 1000])
	quit(1 if errado else 0)

## a partida contra os bots, dos dois jeitos
func _bots() -> void:
	var L: Lobby = J.lobby
	var P: Partida = J.partida
	var C := P.combate
	# escolher o modo pela tela
	L.vai("modo")
	await quadros(12)
	for m in ["todos", "treino", "equipe"]:
		var b := L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.dado is String and c.dado == m and not c.is_queued_for_deletion())
		await aperta(b[0])
		await quadros(12)
		ok(J.perfil.aj.modo == m and L.pagina == "modo", "escolhe o modo " + m)
	J.perfil.aj.dif = "normal"
	var moedas: int = J.perfil.moedas
	var derrubados: int = J.perfil.derrubados
	await _joga()
	ok(C.ativo and C.gente.size() == 8 and C.bots.size() == 7, "oito na partida")
	ok(C.gente.filter(func(g): return g.time == 0).size() == 4, "quatro de cada lado")
	ok(not P.alvos.visible, "sem os alvos de aço")
	var de := C.bots.map(func(b): return b.p)
	await quadros(60)
	var andou := 0
	for i in 7:
		if C.bots[i].p.distance_to(de[i]) > 2:
			andou += 1
	ok(andou >= 6, "em dois segundos quase todos já saíram do lugar: %d" % andou)
	# parede protege e o bot não vê através dela
	ok(not C.limpo(Vector3(-1, 1.6, 27), Vector3(-1, 1.6, -27)) or not C.limpo(Vector3(20, 1.6, 27), Vector3(20, 1.6, -27)), "o mapa tapa a vista")
	# deixa brigarem, com quem joga escondido fora do mapa
	C.eu.nasceu = 1e9 # ninguém acerta
	ok(await ate(func(): return C.placar[0] + C.placar[1] >= 3, 90), "os bots se abatem entre si: %s" % [C.placar])
	ok(C.bots.any(func(b): return b.morre > 0 and b.vivo) or await ate(func(): return C.bots.any(func(b): return b.morre > 0 and b.vivo), 6), "quem foi abatido volta")
	ok(C.bots.all(func(b): return not b.vivo or R_perto(C, b)), "ninguém fora do caminho")
	# quem joga acerta um deles: dano, cabeça, moedas e placar
	var alvo: Bot = C.bots.filter(func(b): return b.time == 1)[0]
	await ate(func(): return alvo.vivo and C.agora - alvo.nasceu > 1.2, 12)
	P.p = Vector3(0, 0, -28)
	P.yaw = 0.0
	P.pitch = 0.0
	var antes: Array = C.placar.duplicate()
	var meus: int = C.eu.mata
	alvo.vida = 100.0 # podia vir ferido da briga
	var m := {g = alvo, t = 5.0, parte = 1}
	C.meu_tiro(m, P.arma, Vector3(0, 0, 1), alvo.peito())
	ok(is_equal_approx(alvo.vida, 72.0) and alvo.vivo, "um tiro no peito com a M4A1 tira 28: %.0f" % alvo.vida)
	ok(alvo.mem.has(C.eu), "quem leva o tiro fica sabendo de onde veio")
	alvo.vida = 40.0
	m.parte = 0
	C.meu_tiro(m, P.arma, Vector3(0, 0, 1), alvo.olho())
	ok(not alvo.vivo and alvo.op.caido and C.eu.mata == meus + 1 and C.placar[0] == antes[0] + 1, "na cabeça derruba, e o time marca")
	ok(J.perfil.moedas == moedas + 75 and J.perfil.derrubados == derrubados + 1 and P.ganho.alvos == 1 and P.ganho.cabecas == 1, "paga 75 pela cabeça")
	# a mira de quem joga acha o corpo: um bot parado na frente, tiro de verdade
	var outro: Bot = C.bots.filter(func(b): return b.time == 1 and b != alvo)[0]
	await ate(func(): return outro.vivo and C.agora - outro.nasceu > 1.2, 12)
	ok(_acha(C, P, outro), "a bala acha o bot em que se mira")
	var amigo: Bot = C.bots.filter(func(b): return b.time == 0)[0]
	await ate(func(): return amigo.vivo, 8)
	ok(not _acha(C, P, amigo), "e passa pelo parceiro")
	# levar tiro, cair e voltar
	C.eu.nasceu = C.agora - 5
	C.eu.vida = 100.0
	var quem: Bot = C.bots.filter(func(b): return b.time == 1 and b.vivo)[0]
	C.acerta(quem, C.eu, 40, 1, Vector3.FORWARD, P.p)
	ok(C.eu.vida <= 70.5 and J.tela._golpes.size() > 0 and not P.caido, "leva tiro: vida %.0f e o aviso de onde veio" % C.eu.vida)
	C.eu.vida = 10
	C.acerta(quem, C.eu, 40, 1, Vector3.FORWARD, P.p)
	ok(P.caido and not C.eu.vivo and not J.tela._fixo.visible, "sem vida, cai")
	var cofre: int = P.cofre[P.arma.id]
	P.cofre[P.arma.id] = 0
	ok(await ate(func(): return not P.caido, 6), "volta sozinho")
	ok(C.eu.vivo and C.eu.vida == 100 and P.cofre[P.arma.id] == int(P.arma.tiros) and J.tela._fixo.visible and J.op.visible, "de vida e pente cheios (tinha %d)" % cofre)
	C.eu.nasceu = 1e9
	# ir direto a um lugar não vale aqui
	var p0 := P.p
	J._abre_folha("ajustes")
	await quadros(4)
	var parado: float = C.agora
	await quadros(10)
	ok(C.agora == parado, "com a folha aberta a partida espera")
	J.folha.fecha()
	await quadros(4)
	# fim: vitória, placar e moedas
	C.placar[0] = 29
	moedas = J.perfil.moedas
	var ult: Bot = C.bots.filter(func(b): return b.time == 1 and b.vivo)[0]
	ult.vida = 1.0
	ult.nasceu = -9.0
	C.meu_tiro({g = ult, t = 5.0, parte = 1}, P.arma, Vector3(0, 0, 1), ult.peito())
	ok(C.fim and J.tela._fim.r == 1 and J.perfil.moedas == moedas + 50 + 150, "trinta abates: vitória, com prêmio")
	ok(await ate(func(): return not J.jogando and J.na_doca and not J._ocupado, 15), "volta para a doca sozinho")
	ok(L.pagina == "resultado" and L.ganho.modo == "equipe" and L.ganho.tabela.size() == 8 and L.ganho.venceu == 1, "mostra o placar com os oito")
	ok(C.bots.is_empty() and C.get_children().filter(func(c): return c is Boneco and not c.is_queued_for_deletion()).is_empty(), "os bots saem da memória")
	# cada um por si
	J.perfil.aj.modo = "todos"
	J.perfil.aj.dif = "dificil"
	await _joga()
	C.eu.nasceu = 1e9
	var dois := 1e9
	for a in C.gente:
		for b in C.gente:
			if a != b:
				dois = minf(dois, a.p.distance_to(b.p))
	ok(dois > 8, "começam longe uns dos outros: %.0f m" % dois)
	ok(C.gente.all(func(g): return C.contra(g, C.eu) or g == C.eu), "todos são adversários")
	ok(await ate(func(): return C.bots.reduce(func(s, b): return s + b.mata, 0) >= 3, 90), "e se abatem")
	J.volta()
	ok(await ate(func(): return not J.jogando and J.na_doca and not J._ocupado, 15) and L.ganho.fim == false, "dá para sair no meio")

func R_perto(C: Combate, b: Bot) -> bool:
	return not b.no_chao or C.rota.P[C.rota.A.get_closest_point(b.p)].distance_to(b.p) < 1.3

func _acha(C: Combate, P: Partida, b: Bot) -> bool:
	var o := b.p + Vector3(sin(b.yaw), 0, cos(b.yaw)) * 1.2 + Vector3(0, b.alto * 0.7, 0)
	return C.no_caminho(C.eu, o, (b.peito() - o).normalized(), 3.0).get("g") == b

func _lobby() -> void:
	var L: Lobby = J.lobby
	var P: Perfil = J.perfil
	ok(P.moedas == Perfil.INICIO and P.farda_id == "urbano" and P.arma_id == "m4a1mk2", "começa com o perfil novo")
	for p in ["personagem", "loja", "arsenal", "mercado", "perfil", "ajustes", "inicio"]:
		L.vai(p)
		await quadros(12)
		ok(L.pagina == p, "abre a página " + p)
	# cartões e abas pela tela, com toque de verdade
	L.vai("loja")
	await quadros(12)
	var n := L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree()).size()
	ok(n > 8, "a loja mostra os cartões (%d botões)" % n)
	var cara: Dictionary = Perfil.a_venda().filter(func(i): return i.preco > 1200)[0]
	P.moedas = 100
	L._compra(cara, cara.preco)
	ok(P.moedas == 100 and not P.possui(cara), "sem moedas não compra")
	for tipo in ["farda", "pintura"]:
		var i: Dictionary = Perfil.a_venda().filter(func(x): return x.tipo == tipo)[1]
		P.moedas = 5000
		L._aba = tipo
		L.vai("inicio")
		await quadros(8)
		L.vai("loja")
		await quadros(12)
		L._escolhe(i)
		await quadros(6)
		var b := L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree() and c.dado is Dictionary and c.dado.get("t", "") == "Comprar")
		ok(b.size() == 1, "aparece o botão de comprar " + tipo)
		if b.size():
			await aperta(b[0])
			ok(not P.possui(i), "o primeiro toque só pede para confirmar")
			await aperta(b[0])
			await quadros(4)
		ok(P.possui(i) and P.moedas == 5000 - int(i.preco), "compra %s: %d moedas" % [i.nome, P.moedas])
		L._usa(i)
		await quadros(6)
		ok((P.farda_id == i.id) if tipo == "farda" else (P.pintura(L._da_vez()).id == i.id), "usa " + i.nome)
		var antes := P.moedas
		L._vende(i)
		await quadros(6)
		ok(not P.possui(i) and P.moedas == antes + Perfil.usado(i) and P.farda_id == "urbano" and P.pinta_id.is_empty(), "vende " + i.nome)
	# arma da mão pelo arsenal
	L.vai("arsenal")
	await quadros(20)
	var akm := L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree())
	ok(akm.size() >= 14, "o arsenal mostra armas e pinturas (%d botões)" % akm.size())
	await _skins()
	# ajustes
	for x in [["sens", 1.4], ["nitidez", 0.8], ["som", 0.5], ["musica", 0.0], ["quadros", 1], ["quadros", 2], ["quadros", 0], ["nivel", "alto"], ["nivel", "medio"], ["nivel", "baixo"], ["vibra", false]]:
		P.ajuste(x[0], x[1])
		L.mudou_ajuste.emit(x[0])
		await quadros(2)
	for h in ["tarde", "noite", "dia"]:
		P.ajuste("hora", h)
		L.mudou_hora.emit(h)
		await quadros(4)
		ok(J.mundo.hora == h, "muda para " + h)
	P.guarda()
	var Q := Perfil.new()
	ok(Q.aj == P.aj and Q.moedas == P.moedas, "os ajustes ficam guardados: %s" % [Q.aj])
	# botão voltar
	L.vai("perfil")
	await quadros(8)
	J._notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST)
	await quadros(8)
	ok(L.pagina == "inicio", "voltar sai da página")
	J._notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST)
	await quadros(4)
	ok(J.na_doca, "um voltar na tela inicial só avisa")
	J._voltou = -9.0

## as skins que são uma arma inteira: só na arma delas, dá para ver antes de usar, e o resto do jogo continua chamando pela arma
func _skins() -> void:
	var L: Lobby = J.lobby
	var P: Perfil = J.perfil
	var N: Array = J.lista.map(func(a): return a.nome)
	ok(N == ["M4A1", "AK-47", "MK16", "ParaFAL", "SMG-9", "SMG-45", "L74A1", "M1892", "L115A3", "L131A1"], "nomes de arma: %s" % [N])
	var cartoes := func() -> Array: return L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree() and not c.is_queued_for_deletion() and c.dado is Dictionary and c.dado.has("item"))
	var abre := func(id: String) -> void:
		L.vai("inicio")
		await quadros(8)
		L._arma_de = id
		L.vai("arsenal")
		await chega(func(): return J.partida.arma.id == id)
		await quadros(12)
	var cartao := func(id: String) -> Control: return cartoes.call().filter(func(c): return c.dado.item.id == id)[0]
	# as armas que têm desenho especial: id, nome, os dois desenhos com o modelo de cada um
	for w in [["m4a1mk2", "M4A1", "esmeralda", "m4a1esmeralda", "dragao", "m4a1dragao"], ["akm", "AK-47", "cristal", "akcristal", "cristal", "akcristal"]]:
		var id: String = w[0]
		var nome: String = J.info(id).nome
		await abre.call(id)
		var ids: Array = cartoes.call().map(func(c): return c.dado.item.id)
		ok(ids.size() == (8 if w[2] != w[4] else 7) and w[2] in ids and w[4] in ids and J.op.arma.id == id, "a %s tem as pinturas e os dois desenhos dela: %s" % [w[1], ids])
		ok(nome.begins_with(w[1]), "%s chama-se %s" % [id, nome])
		for q in Perfil.pinturas(id):
			ok(Ui.figura(Perfil.foto(id, q)) != null, "foto da %s com %s" % [w[1], q.nome])
		await aperta(cartao.call(w[2]))
		ok(await chega(func(): return J.op.arma.id == w[3]) and P.pintura(id).id == "fabrica", "um toque só mostra a %s" % w[3])
		await abre.call(id)
		ok(J.op.arma.id == id, "sair sem aplicar volta para a %s que estava" % w[1])
		L._escolhe(cartao.call(w[2]).dado.item)
		L._escolhe(cartao.call(w[4]).dado.item) # antes de a primeira abrir
		ok(await chega(func(): return J.op.arma.id == w[5]), "tocando em duas seguidas, fica a última")
		await quadros(30)
		ok(J.op.arma.id == w[5] and J.partida.arma.id == id and J.partida.arma.nome == nome, "a %s é uma %s" % [w[5], w[1]])
		for x in [[w[2], w[3]], [w[4], w[5]], ["ouro", id], [w[2], w[3]]]:
			if P.pintura(id).id == x[0]:
				continue
			if x[0] == "ouro":
				P.tem.append("pintura:ouro")
			L._escolhe(cartao.call(x[0]).dado.item)
			await quadros(4)
			var b := L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree() and not c.is_queued_for_deletion() and c.dado is Dictionary and c.dado.get("t", "") == "Aplicar")
			if b.size() == 1:
				await aperta(b[0])
			await quadros(6)
			ok(b.size() == 1 and P.pintura(id).id == x[0] and J.op.arma.id == x[1], "aplica %s: na mão, %s" % [x[0], J.op.arma.id])
		P.tem.erase("pintura:ouro")
		ok(P.arma_id == id and P.pintura("awm").id == "fabrica", "a skin não passa para as outras armas")
		ok(Perfil.new().pintura(id).id == w[2], "a skin fica guardada")
	# quem vem da versão em que os dragões eram armas à parte
	var guardado := FileAccess.get_file_as_string(Perfil.ARQUIVO)
	for x in [["akcristal", "cristal"], ["ak47dragao", ""]]: # a segunda saiu do jogo
		var V: Dictionary = JSON.parse_string(guardado)
		V.arma = x[0]
		V.pinta = {x[0]: "ouro", "awm": "ouro"}
		var f := FileAccess.open(Perfil.ARQUIVO, FileAccess.WRITE)
		f.store_string(JSON.stringify(V))
		f.close()
		var Q := Perfil.new()
		ok(Q.arma_id == "akm" and Q.pinta_id == ({"akm": x[1], "awm": "ouro"} if x[1] else {"awm": "ouro"}), "perfil antigo com %s: %s %s" % [x[0], Q.arma_id, Q.pinta_id])
	P.pinta_id = {}
	P.arma_id = "m4a1mk2"
	P.guarda()
	await abre.call("m4a1mk2")

func _joga() -> void:
	J.joga()
	var t := Time.get_ticks_msec() # as armas dos bots abrem em outras linhas: limite de relógio, não de quadros
	while not (J.jogando and not J._ocupado) and Time.get_ticks_msec() - t < 25000:
		await process_frame
	ok(J.jogando and not J._ocupado, "entra na partida")
	await quadros(10)

func _armas() -> void:
	await _joga()
	var P: Partida = J.partida
	var L := J.lista.map(func(a): return [a, "fabrica"]) as Array
	for q in Perfil.PINTURAS:
		if q.has("modelo"):
			L.append([J.info(q.arma), q.id])
			L.append([J.info("glock17"), ""]) # entre uma skin e outra, larga a arma
	for x in L:
		var a: Dictionary = x[0]
		if x[1]:
			J.perfil.pinta_id[a.id] = x[1]
		if not P.na_mao(a.id):
			P.troca(a)
		ok(await chega(func(): return P.na_mao(a.id)), "pega %s (%s)" % [a.nome, J.op.arma.id])
		if not x[1]:
			continue
		var mudos := Som.tiros_de(P.arma.modelo, P.arma.get("cristal", false)).filter(func(n): return not J.som._S.has(n))
		ok(mudos.is_empty(), "%s (%s) tem som de tiro %s" % [a.nome, P.arma.modelo, mudos])
		P.cofre[a.id] = int(a.tiros)
		P.gatilho(true)
		await quadros(50)
		P.gatilho(false)
		ok(P.cofre[a.id] < int(a.tiros), "%s atira (%d de %d)" % [a.nome, P.cofre[a.id], a.tiros])
		await ate(func(): return P.acao == "", 4)
		P.recarrega()
		ok(await ate(func(): return P.cofre[a.id] == int(a.tiros) and P.acao == "", 14), "%s recarrega (%d de %d, %s)" % [a.nome, P.cofre[a.id], a.tiros, P.acao])
		P.quer_mira(true)
		await quadros(16)
		ok(P.mira > 0.9, "%s mira (%.2f)" % [a.nome, P.mira])
		P.quer_mira(false)
		await quadros(16)
		P.cofre[a.id] = 1 # último tiro: recarrega sozinha ou no próximo toque
		P.gatilho(true)
		await quadros(8)
		P.gatilho(false)
		await quadros(20)
		P.recarrega()
		ok(await ate(func(): return P.cofre[a.id] == int(a.tiros) and P.acao == "", 16), a.nome + " recarrega vazia")
	J.perfil.pinta_id = {}
	J.volta()
	ok(await ate(func(): return J.na_doca and not J._ocupado, 20), "volta para a tela inicial")

## a partida só com os dedos: andar com um, atirar com outro e olhar com o terceiro, tudo junto; depois cada botão
func _dedos() -> void:
	var P: Partida = J.partida
	var T: Tela = J.tela
	var B := func(n: String) -> Vector2: return T._bt[n].c
	var anda: Vector2 = T._base
	var olha := Vector2(T.raiz.size.x * 0.6, T.raiz.size.y * 0.35)
	var de := P.p
	var yaw := P.yaw
	var balas: int = P.cofre[P.arma.id]
	dedo(0, anda, true)
	await desliza(0, anda, anda + Vector2(0, -70))
	dedo(1, B.call("fogo"), true)
	dedo(2, olha, true)
	await desliza(2, olha, olha + Vector2(120, 0), 10)
	await quadros(20)
	ok(P.p.distance_to(de) > 0.6 and P.cofre[P.arma.id] < balas and absf(P.yaw - yaw) > 0.05, "três dedos: anda %.1f m, gasta %d balas, vira %.2f" % [P.p.distance_to(de), balas - P.cofre[P.arma.id], absf(P.yaw - yaw)])
	yaw = P.yaw
	await desliza(1, B.call("fogo"), B.call("fogo") + Vector2(-60, 0))
	ok(P.fogo and absf(P.yaw - yaw) > 0.02, "arrastar o botão de tiro mira sem parar de atirar")
	dedo(1, B.call("fogo"), false)
	dedo(2, olha, false)
	await quadros(3)
	ok(not P.fogo and T.eixo.y > 0.5, "soltar o tiro não solta a alavanca")
	await desliza(0, anda + Vector2(0, -70), anda + Vector2(0, -150))
	await quadros(4)
	ok(T.corre, "alavanca até o fim corre")
	dedo(0, anda, false)
	await quadros(12)
	ok(T.eixo == Vector2.ZERO and not T.corre and P.veloz < 0.3, "tirar o dedo para")
	var bate := func(p: Vector2, n := 6) -> void:
		dedo(3, p, true)
		await quadros(2)
		dedo(3, p, false)
		await quadros(n)
	await bate.call(B.call("mira"))
	ok(P.mirando, "botão da mira")
	await bate.call(B.call("mira"))
	await bate.call(B.call("agacha"))
	ok(P.agachado, "botão de agachar")
	await bate.call(B.call("agacha"), 14)
	var y := P.p.y
	await bate.call(B.call("pula"), 5)
	ok(P.p.y > y + 0.15, "botão de pular")
	await quadros(40)
	await bate.call(B.call("recarrega"))
	ok(P.acao == "Recarregar", "botão da recarga")
	ok(await ate(func(): return P.acao == "", 8) and P.cofre[P.arma.id] == int(P.arma.tiros), "a recarga enche o pente")
	ok(P.cam.current and P.cam.position.distance_to(P.p + Vector3(0, P.alto * 0.925, 0)) < 0.1, "a câmera está nos olhos")
	ok(J.op.corpo.all(func(m): return not m.layers & P.cam.cull_mask), "o corpo não aparece na câmera")
	var arma: String = P.arma.id
	await bate.call(T._vaga[1].get_center())
	ok(await chega(func(): return P.arma.id != arma), "toque na segunda arma troca")
	await bate.call(T._vaga[1].get_center())
	ok(await chega(func(): return P.arma.id == arma), "outro toque volta para a primeira")
	await bate.call(T._vaga[0].get_center(), 12)
	ok(J.folha.aberta == "armas", "toque na arma da mão abre as dez")
	J.folha.fecha()
	await quadros(6)
	await bate.call(B.call("ajustes"), 12)
	ok(J.folha.aberta == "ajustes", "botão dos ajustes")
	J.folha.fecha()
	await quadros(6)
	P.p = Partida.NASCE
	P.yaw = PI
	await quadros(4)

## o ritmo: quanto anda, corre, mira e recarrega em segundos do jogo; agachar parado agacha, agachar correndo escorrega
func _ritmo() -> void:
	var P: Partida = J.partida
	var T: Tela = J.tela
	var livre := [0.0, PI] # a reta mais comprida a partir da base
	for i in 48:
		var g := i * TAU / 48
		var l := 60.0
		for y in [0.3, 0.8, 1.6]:
			for x in [-0.35, 0.35]:
				var h := P._bate(Partida.NASCE + Vector3(-cos(g) * x, y, sin(g) * x), Vector3(sin(g), 0, cos(g)), 60)
				l = minf(l, h.t if h else 60.0)
		if l > livre[0]:
			livre = [l, g]
	var volta := func() -> void:
		T.eixo = Vector2.ZERO
		T.corre = false
		P.p = Partida.NASCE
		P.yaw = livre[1]
		P.v = Vector3.ZERO
		await quadros(16)
	await volta.call()
	T.eixo = Vector2(0, 1)
	await quadros(8)
	var t := P.tempo
	var de := P.p
	await quadros(30)
	var anda := P.p.distance_to(de) / (P.tempo - t)
	ok(anda > 4.2 and anda < 4.8, "anda a %.1f m/s" % anda)
	await volta.call()
	T.eixo = Vector2(0, 1)
	T.corre = true
	await quadros(8)
	t = P.tempo
	de = P.p
	await quadros(20)
	var corre := P.p.distance_to(de) / (P.tempo - t)
	ok(corre > 6.4 and corre < 7.1 and T._bt.agacha.figura == "escorrega", "corre a %.1f m/s" % corre)
	# escorregão
	de = P.p
	t = P.tempo
	P.agacha()
	await quadros(4)
	ok(P.escorregando and P.veloz > 7.5 and P.alto < 1.5, "correndo e agachando, escorrega a %.1f m/s" % P.veloz)
	T.corre = false
	T.eixo = Vector2.ZERO
	ok(await ate(func(): return not P.escorregando, 3), "o escorregão acaba")
	ok(P.agachado and P.p.distance_to(de) > 4 and P.p.distance_to(de) < 7, "escorregou %.1f m em %.2f s e ficou agachado" % [P.p.distance_to(de), P.tempo - t])
	P.agacha()
	ok(not P.agachado, "outro toque levanta")
	await volta.call()
	P.agacha()
	ok(P.agachado and not P.escorregando, "parado, só agacha")
	P.agacha()
	T.eixo = Vector2(0, 1)
	await quadros(10)
	P.agacha()
	ok(P.agachado and not P.escorregando, "andando, só agacha")
	P.agacha()
	T.corre = true
	await quadros(12)
	P.agacha()
	await quadros(5)
	P.gatilho(true)
	var balas: int = P.cofre[P.arma.id]
	await quadros(6)
	ok(P.escorregando and P.cofre[P.arma.id] < balas, "atira durante o escorregão")
	P.gatilho(false)
	P.pula()
	await quadros(3)
	ok(not P.escorregando and not P.agachado and not P.no_chao and P.veloz > 5, "o pulo corta o escorregão e leva o embalo (%.1f m/s)" % P.veloz)
	P.agacha()
	ok(await ate(func(): return P.escorregando, 1.5), "agachar no ar escorrega ao cair")
	ok(await ate(func(): return P.correndo, 2.0) and not P.agachado, "com o dedo na corrida, levanta e segue correndo")
	await volta.call()
	# mãos
	t = P.tempo
	P.quer_mira(true)
	ok(await ate(func(): return P.mira > 0.99, 1) and P.tempo - t < 0.32, "a mira chega em %.2f s" % (P.tempo - t))
	P.quer_mira(false)
	await quadros(10)
	P.cofre[P.arma.id] = 5
	t = P.tempo
	P.recarrega()
	ok(await ate(func(): return P.acao == "", 4) and P.tempo - t < 2.0, "recarrega em %.2f s" % (P.tempo - t))
	t = P.tempo
	P.troca(P.outra())
	ok(await ate(func(): return P.arma.get("pistola", false) and P.acao == "", 4) and P.tempo - t < 0.85, "troca de arma em %.2f s" % (P.tempo - t))
	P.troca(P.outra())
	await ate(func(): return P.acao == "", 4)
	P.cofre[P.arma.id] = 5
	P.recarrega()
	await quadros(12)
	P.troca(P.outra())
	ok(await ate(func(): return P.arma.get("pistola", false) and P.acao == "", 4) and P.op.esconde == "", "trocar no meio da recarga funciona")
	P.troca(P.outra())
	await ate(func(): return P.acao == "", 4)
	# cadência em rajada: a da arma, sem perder tiro no arredondamento dos quadros
	P.cofre[P.arma.id] = int(P.arma.tiros)
	t = P.tempo
	P.gatilho(true)
	await quadros(46)
	P.gatilho(false)
	var saiu: int = int(P.arma.tiros) - int(P.cofre[P.arma.id])
	var devia: float = (P.tempo - t) / float(P.arma.cad)
	ok(absf(saiu - devia) <= 1.6, "%d tiros em %.2f s (a arma dá %.1f)" % [saiu, P.tempo - t, devia])
	P.cofre[P.arma.id] = int(P.arma.tiros)
	await volta.call()

func _jogo() -> void:
	var P: Partida = J.partida
	var F: Perfil = J.perfil
	var moedas := F.moedas
	var partidas := F.partidas
	await _joga()
	await _dedos()
	await _ritmo()
	var livre := P.p
	J.tela.eixo = Vector2(0, 1)
	await quadros(40)
	ok(P.p.distance_to(livre) > 1.5, "anda (%.1f m)" % P.p.distance_to(livre))
	J.tela.corre = true
	P.yaw += PI
	livre = P.p
	await quadros(30)
	ok(P.p.distance_to(livre) > 3, "corre (%.1f m)" % P.p.distance_to(livre))
	J.tela.corre = false
	J.tela.eixo = Vector2.ZERO
	await quadros(10)
	var y := P.p.y
	P.pula()
	var alto := y
	for i in 20:
		await process_frame
		alto = maxf(alto, P.p.y)
	ok(alto > y + 0.3, "pula (%.2f m)" % (alto - y))
	await ate(func(): return absf(P.p.y - y) < 0.05, 3)
	P.agacha()
	await quadros(14)
	P.agacha()
	for k in Tela.LUGARES:
		P.vai_para(k)
		await quadros(4)
		ok(P.p.is_finite() and P.p.y > -1 and P.p.y < 12, "vai para %s: %s" % [k, P.p])
	# derruba um alvo de frente
	var tentou := 0
	while P.ganho.alvos == 0 and tentou < 8:
		var a: Alvos.Alvo = P.alvos.lista[tentou]
		tentou += 1
		for r in [2.5, 4.0, 6.0]:
			for g in 8:
				var d := Vector3(sin(g * PI / 4), 0, cos(g * PI / 4))
				var de: Vector3 = a.o.global_position + d * r
				P.p = Vector3(de.x, a.o.global_position.y, de.z)
				P.yaw = atan2(-d.x, -d.z)
				P.pitch = 0
				await quadros(4)
				P.gatilho(true)
				await quadros(12)
				P.gatilho(false)
				if P.cofre[P.arma.id] < 8:
					P.cofre[P.arma.id] = int(P.arma.tiros)
				if P.ganho.alvos:
					break
			if P.ganho.alvos:
				break
	ok(P.ganho.alvos > 0 and P.ganho.moedas >= 25, "derruba alvo e ganha moeda (%s)" % [P.ganho])
	ok(F.moedas == moedas + int(P.ganho.moedas), "as moedas entram no perfil")
	J._notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST)
	await quadros(8)
	ok(J.folha.aberta != "" and J.tela.travada, "voltar abre os ajustes na partida")
	J._notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST)
	await quadros(8)
	ok(J.folha.aberta == "" and not J.tela.travada, "voltar de novo continua a partida")
	J._notification(Node.NOTIFICATION_APPLICATION_PAUSED)
	await quadros(8)
	var G := Perfil.new()
	ok(J.folha.aberta != "" and G.moedas == F.moedas, "sair do aplicativo pausa e guarda")
	J.folha.fecha()
	await quadros(6)
	J._abre_folha("armas")
	await quadros(8)
	ok(J.folha.aberta == "armas", "abre as armas na partida")
	J.folha.fecha()
	await quadros(6)
	J.volta()
	ok(await ate(func(): return J.na_doca and not J._ocupado, 20), "sai da partida")
	ok(J.op.corpo.all(func(m): return m.layers & 1), "na tela inicial o operador aparece inteiro")
	ok(J.lobby.pagina == "resultado" and F.partidas == partidas + 1, "mostra o resultado (%s)" % J.lobby.pagina)
	ok(J.lista.all(func(a): return P.cofre[a.id] == int(a.tiros)), "armas de pente cheio")
	await quadros(20)
	await _joga()
	J.volta()
	ok(await ate(func(): return J.na_doca and not J._ocupado, 20) and J.lobby.pagina == "inicio", "sair sem atirar volta para o começo")
