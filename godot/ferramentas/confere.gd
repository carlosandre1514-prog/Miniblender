extends SceneTree
# Joga e mexe na tela inicial sozinho, sem desenhar, e confere as contas: compra, venda, uso, ajustes, tiro, recarga, alvos, folhas, botão
# voltar e o que fica guardado. Uso: godot --headless --path godot --fixed-fps 30 --script res://ferramentas/confere.gd -- [lobby] [armas] [jogo] [acess [arma…]]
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
	var a := OS.get_cmdline_user_args()
	if a.is_empty() or "lobby" in a:
		await _lobby()
	if a.is_empty() or "armas" in a:
		await _armas()
	if a.is_empty() or "jogo" in a:
		await _jogo()
	if a.is_empty() or "acess" in a:
		await _acessorios()
	if _antigo.is_empty():
		DirAccess.remove_absolute(Perfil.ARQUIVO)
	else:
		var f := FileAccess.open(Perfil.ARQUIVO, FileAccess.WRITE)
		f.store_buffer(_antigo)
		f.close()
	print("%d certos, %d errados, %d s" % [certo, errado, Time.get_ticks_msec() / 1000])
	quit(1 if errado else 0)

func _lobby() -> void:
	var L: Lobby = J.lobby
	var P: Perfil = J.perfil
	ok(P.moedas == Perfil.INICIO and P.farda_id == "urbano" and P.arma_id == "m4a1mk2", "começa com o perfil novo")
	for p in ["personagem", "loja", "arsenal", "mercado", "perfil", "ajustes", "inicio"]:
		L.vai(p)
		await quadros(12)
		ok(L.pagina == p, "abre a página " + p)
	# a loja: as quatro prateleiras, os preços do dia e a compra com toque de verdade
	var botoes := func(f: Callable) -> Array: return L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree() and not c.is_queued_for_deletion() and f.call(c))
	var acao := func(t: String) -> Array: return botoes.call(func(c): return c.dado is Dictionary and c.dado.get("t", "") == t)
	for x in [["destaque", 7], ["pacote", 4], ["farda", 4], ["pintura", 5]]:
		L._aba = x[0]
		L.vai("inicio")
		await quadros(8)
		L.vai("loja")
		await quadros(12)
		var n: int = botoes.call(func(c): return c.dado is Dictionary and c.dado.has("tipo")).size()
		ok(n == x[1], "a loja mostra os cartazes de %s (%d)" % [x[0], n])
	for i in Perfil.a_venda(): # comprar e vender nunca dá lucro
		ok(Perfil.custa(i).por > Perfil.usado(i), "%s custa %d e volta %d" % [i.nome, Perfil.custa(i).por, Perfil.usado(i)])
	for p in Perfil.PACOTES:
		var soma := 0
		var volta := 0
		for i in Perfil.do_pacote(p):
			soma += int(Perfil.custa(i).por)
			volta += Perfil.usado(i)
		var c := P.custa_pacote(p)
		ok(c.por < soma and c.por > volta, "pacote %s: %d, separado %d, venda %d" % [p.nome, c.por, soma, volta])
		ok(Ui.figura("foto-cartaz-" + p.id) != null, "cartaz do pacote " + p.nome)
	var cara: Dictionary = Perfil.a_venda().filter(func(i): return i.preco > 1200)[0]
	P.moedas = 100
	L._compra(cara, cara.preco)
	ok(P.moedas == 100 and not P.possui(cara) and not P.compra_pacote(Perfil.PACOTES[0]), "sem moedas não compra")
	L.vai("inicio")
	await quadros(4)
	L.vai("loja", cara)
	await quadros(8)
	ok(acao.call("Comprar").is_empty() and L.aberto == cara, "sem moedas não aparece o botão de comprar")
	J._notification(Node.NOTIFICATION_WM_GO_BACK_REQUEST)
	await quadros(8)
	ok(L.pagina == "loja" and L.aberto.is_empty(), "voltar vai do item para as prateleiras")
	for tipo in ["farda", "pintura"]:
		var i: Dictionary = Perfil.a_venda().filter(func(x): return x.tipo == tipo)[1]
		var custo: int = Perfil.custa(i).por
		P.moedas = 5000
		L._aba = tipo
		L.vai("inicio")
		await quadros(8)
		L.vai("loja")
		await quadros(12)
		var cartaz: Array = botoes.call(func(c): return c.dado is Dictionary and c.dado.get("id", "") == i.id)
		await aperta(cartaz[0])
		await quadros(12)
		ok(L.aberto == i, "tocar no cartaz abre " + i.nome)
		var b: Array = acao.call("Comprar")
		ok(b.size() == 1, "aparece o botão de comprar " + tipo)
		if b.size():
			await aperta(b[0])
			ok(not P.possui(i), "o primeiro toque só pede para confirmar")
			await aperta(b[0])
			await quadros(8)
		ok(P.possui(i) and P.moedas == 5000 - custo, "compra %s: %d moedas" % [i.nome, P.moedas])
		ok((P.farda_id == i.id) if tipo == "farda" else (P.pintura(L._da_vez()).id == i.id), "usa " + i.nome)
		var antes := P.moedas
		L._vende(i)
		await quadros(6)
		ok(not P.possui(i) and P.moedas == antes + Perfil.usado(i) and P.farda_id == "urbano" and P.pinta_id.is_empty(), "vende " + i.nome)
	# pacote: ver em outra arma, comprar inteiro, e completar quando já tem metade
	var p: Dictionary = Perfil.PACOTES[1]
	var I := Perfil.do_pacote(p)
	P.moedas = 5000
	L.vai("inicio")
	await quadros(8)
	L.vai("loja", p)
	await quadros(8)
	(L.corpo.get_child(-1) as Loja)._outra_arma(1)
	ok(await chega(func(): return J.partida.arma.id == J.lista[1].id), "mostra o pacote em outra arma")
	L.vai("inicio")
	ok(await chega(func(): return J.partida.arma.id == P.arma_id) and P.farda_id == "urbano", "sair da loja devolve a arma e a roupa")
	L.vai("loja", p)
	await quadros(8)
	var custo: int = P.custa_pacote(p).por
	var b: Array = acao.call("Comprar pacote")
	ok(b.size() == 1, "aparece o botão de comprar pacote")
	if b.size():
		await aperta(b[0])
		ok(P.moedas == 5000, "o pacote também pede para confirmar")
		await aperta(b[0])
		await quadros(8)
	ok(I.all(P.possui) and P.moedas == 5000 - custo and P.farda_id == I[0].id and P.pintura(P.arma_id).id == I[1].id, "compra o pacote e já usa tudo (%d)" % custo)
	ok(acao.call("Em uso").size() == 1 and not P.compra_pacote(p), "o pacote comprado fica em uso e não se compra de novo")
	P.vende(I[0])
	ok(P.custa_pacote(p).falta == [I[0]] and P.custa_pacote(p).por < I[0].preco, "com metade, só cobra o que falta")
	P.vende(I[1])
	L._veste_tudo()
	L._aba = "destaque"
	# o mercado: vazio convida para a loja; com itens, vende em dois toques
	L.vai("mercado")
	await quadros(8)
	ok(acao.call("Ir para a loja").size() == 1 and acao.call("Vender").is_empty(), "sem nada, o mercado leva para a loja")
	for i in I:
		P.tem.append(Perfil.chave(i))
	P.pinta_id["scarl"] = I[1].id
	L._monta()
	await quadros(8)
	var fila: Array = botoes.call(func(c): return c.dado is Dictionary and c.dado.has("tipo"))
	ok(fila.size() == 2, "o mercado mostra o que é seu (%d)" % fila.size())
	await aperta(fila[1])
	ok(await chega(func(): return J.partida.arma.id == "scarl"), "a pintura aparece na arma em que está")
	var tinha := P.moedas
	b = acao.call("Vender")
	await aperta(b[0])
	ok(P.possui(I[1]), "vender também pede para confirmar")
	await aperta(b[0])
	await quadros(8)
	ok(not P.possui(I[1]) and P.possui(I[0]) and P.moedas == tinha + Perfil.usado(I[1]) and not P.pinta_id.has("scarl"), "vende pelo mercado")
	P.vende(I[0])
	L.vai("inicio")
	ok(await chega(func(): return J.partida.arma.id == P.arma_id), "sair do mercado devolve a arma")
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
	await abre.call("m4a1mk2")
	ok(cartoes.call().size() == 6 and cartoes.call().all(func(c): return not c.dado.item.has("modelo")), "a M4A1 não tem os dragões")
	await abre.call("akm")
	ok(cartoes.call().size() == 8 and J.op.arma.id == "akm", "a AK-47 tem as pinturas e os dois dragões")
	for q in Perfil.pinturas("akm"):
		ok(Ui.figura(Perfil.foto("akm", q)) != null, "foto da AK-47 com " + q.nome)
	await aperta(cartao.call("cristal"))
	ok(await chega(func(): return J.op.arma.id == "akcristal") and P.pintura("akm").id == "fabrica", "um toque só mostra a Dragão de Cristal")
	await abre.call("akm")
	ok(J.op.arma.id == "akm", "sair sem aplicar volta para a AK-47 que estava")
	L._escolhe(cartao.call("cristal").dado.item)
	L._escolhe(cartao.call("supremo").dado.item) # antes de a primeira abrir
	ok(await chega(func(): return J.op.arma.id == "ak47dragao"), "tocando em duas seguidas, fica a última")
	await quadros(30)
	ok(J.op.arma.id == "ak47dragao" and J.partida.arma.id == "akm" and J.partida.arma.nome == "AK-47", "a Dragão Supremo é uma AK-47")
	for x in [["cristal", "akcristal"], ["supremo", "ak47dragao"], ["ouro", "akm"], ["cristal", "akcristal"]]:
		if x[0] == "ouro":
			P.tem.append("pintura:ouro")
		L._escolhe(cartao.call(x[0]).dado.item)
		await quadros(4)
		var b := L.find_children("*", "Control", true, false).filter(func(c): return c is Ui.Botao and c.is_visible_in_tree() and not c.is_queued_for_deletion() and c.dado is Dictionary and c.dado.get("t", "") == "Aplicar")
		if b.size() == 1:
			await aperta(b[0])
		await quadros(6)
		ok(b.size() == 1 and P.pintura("akm").id == x[0] and J.op.arma.id == x[1], "aplica %s: na mão, %s" % [x[0], J.op.arma.id])
	P.tem.erase("pintura:ouro")
	ok(P.arma_id == "akm" and P.pintura("m4a1mk2").id == "fabrica", "a skin não passa para as outras armas")
	ok(Perfil.new().pintura("akm").id == "cristal", "a skin fica guardada")
	# quem vem da versão em que os dragões eram armas à parte
	var guardado := FileAccess.get_file_as_string(Perfil.ARQUIVO)
	for x in [["akcristal", "cristal"], ["ak47dragao", "supremo"]]:
		var V: Dictionary = JSON.parse_string(guardado)
		V.arma = x[0]
		V.pinta = {x[0]: "ouro", "awm": "ouro"}
		var f := FileAccess.open(Perfil.ARQUIVO, FileAccess.WRITE)
		f.store_string(JSON.stringify(V))
		f.close()
		var Q := Perfil.new()
		ok(Q.arma_id == "akm" and Q.pinta_id == {"akm": x[1], "awm": "ouro"}, "perfil antigo com %s: %s %s" % [x[0], Q.arma_id, Q.pinta_id])
	P.pinta_id = {}
	P.arma_id = "m4a1mk2"
	P.guarda()
	await abre.call("m4a1mk2")

## todo acessório de toda arma: monta sozinho, atira, recarrega e mira; depois os que têm botão, a mistura e o que fica guardado
func _acessorios() -> void:
	await _joga()
	var P: Partida = J.partida
	var F: Perfil = J.perfil
	var so := OS.get_cmdline_user_args()
	var peles := Perfil.PINTURAS.filter(func(q): return q.has("modelo"))
	for id: String in Catalogo.ARMAS:
		if so.size() > 1 and not id in so and not "acess" == so[-1]:
			continue
		var a: Dictionary = J.info(id)
		var L := []
		for e in Catalogo.encaixes(id):
			for x in Catalogo.ARMAS[id][e[0]]:
				if x:
					L.append({e[0]: x})
		var todos := {} # um de cada encaixe
		for e in Catalogo.encaixes(id):
			todos[e[0]] = Catalogo.ARMAS[id][e[0]].keys()[-1]
		L.append(todos)
		var vem := {} # arma de fábrica, para conferir se volta igual
		F.acess[id] = {}
		P.pega(a)
		ok(await chega(func(): return P.na_mao(id)), "pega " + a.nome)
		var M: Operador.Arma = J.op.arma
		vem = {corpo = M.no.mesh, boca = M.nos.soquete_boca.position, filhos = M.nos.size()}
		for q: Dictionary in L:
			F.acess[id] = q.duplicate()
			P.pega(a)
			await chega(func(): return P.na_mao(id))
			var t := "%s com %s" % [a.nome, q.values()]
			var r := Catalogo.arruma(id, q)
			var ef := Catalogo.efeitos(id, r)
			ok(P.arma.ac == r and M.nos.keys().any(func(n): return String(n).begins_with("ac_")) or r.values().any(func(v): return v == "nada" or v.begins_with("sem")) or not M.trocadas.is_empty(), t + ": monta")
			var cheio := int(P.arma.tiros)
			ok(cheio == int(ef.tiros if ef.tiros else a.tiros), "%s: %d tiros" % [t, cheio])
			P.cofre[id] = cheio
			P.quer_mira(true)
			await quadros(24)
			ok(P.mira > 0.9, t + ": mira")
			await ate(func(): return P.acao == "" and P.tempo > P._prox, 4) # o ferrolho da arma de precisão
			P.gatilho(true)
			await quadros(8)
			P.gatilho(false)
			ok(P.cofre[id] < cheio, t + ": atira")
			P.quer_mira(false)
			if P.arma.has("zooms"):
				var z: float = P.arma.get("luneta", 1.0)
				P.zoom()
				ok(P.arma.get("luneta", 1.0) != z, t + ": muda o aumento")
			if q.has("pente") or q.has("cano") or q == todos:
				await ate(func(): return P.acao == "", 4)
				P.recarrega()
				ok(await ate(func(): return P.cofre[id] == cheio and P.acao == "", 20), "%s: recarrega (%d de %d)" % [t, P.cofre[id], cheio])
			if M.granada:
				await ate(func(): return P.acao == "", 4)
				var g := P.granadas
				P.lanca()
				await quadros(40)
				ok(P.granadas == g - 1, t + ": lança a granada")
				P.granadas = 4
			if ef.get("laser") or ef.get("lanterna"):
				ok(not (M.raio.is_empty() and M.foco.is_empty()) or not r.get("lado", "") or Catalogo.item(id, "lado", r.get("lado", "")).get("fabrica", false), t + ": tem de onde sair a luz")
				P.acende()
				await quadros(2)
				P.acende()
		for q in peles.filter(func(x): return x.arma == id): # nas skins só vale o que cabe na malha delas
			F.pinta_id[id] = q.id
			for e in Catalogo.encaixes(id):
				for x in Catalogo.ARMAS[id][e[0]]:
					if x and "tudo" in so:
						print("    ", q.id, " ", x)
			F.acess[id] = todos.duplicate()
			P.pega(a)
			ok(await chega(func(): return P.na_mao(id) and J.op.arma.id == q.modelo), "%s com acessórios" % q.nome)
			F.pinta_id.erase(id)
		F.acess[id] = {}
		P.pega(a)
		await chega(func(): return P.na_mao(id) and J.op.arma == M)
		ok(M.no.mesh == vem.corpo and M.nos.soquete_boca.position.is_equal_approx(vem.boca) and M.nos.size() == vem.filhos and P.arma.tiros == a.tiros, a.nome + ": sem acessórios volta a ser a de fábrica")
	F.poe_acessorio("akm", "boca", "c_pbs")
	F.guarda()
	ok(Perfil.new().acessorios("akm") == {"boca": "c_pbs"}, "o acessório fica guardado")
	F.acess = {}

func _joga() -> void:
	J.joga()
	ok(await ate(func(): return J.jogando and not J._ocupado, 20), "entra na partida")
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
	J.perfil.pinta_id.erase("akm")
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
	P.p = P.mundo.nasce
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
				var h := P._bate(P.mundo.nasce + Vector3(-cos(g) * x, y, sin(g) * x), Vector3(sin(g), 0, cos(g)), 60)
				l = minf(l, h.t if h else 60.0)
		if l > livre[0]:
			livre = [l, g]
	var volta := func() -> void:
		T.eixo = Vector2.ZERO
		T.corre = false
		P.p = P.mundo.nasce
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
	for k in P.mundo.lugares:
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
