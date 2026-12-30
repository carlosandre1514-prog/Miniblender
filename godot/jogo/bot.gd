class_name Bot
extends Gente
# Um jogador que não é gente: vê, ouve, lembra, decide e erra como uma pessoa. Só sabe o que viu ou ouviu, ou o que um parceiro avisou.
# Quatro vezes por segundo, ou menos, ele pensa (plano); a cada quadro anda, vira e atira. As mesmas velocidades, armas e regras de quem joga.
const NIVEIS := {
	facil = {reage = 0.62, gira = 4.6, erro = 0.05, firme = 0.55, cabeca = 0.04, pausa = 1.5, ouve = 0.6, tino = 0.35},
	normal = {reage = 0.36, gira = 7.0, erro = 0.028, firme = 0.36, cabeca = 0.14, pausa = 1.0, ouve = 0.85, tino = 0.7},
	dificil = {reage = 0.22, gira = 10.5, erro = 0.015, firme = 0.24, cabeca = 0.3, pausa = 0.7, ouve = 1.0, tino = 1.0},
}
## a distância em que cada tipo de arma briga melhor
const IDEAL := {Escopeta = 5.0, Submetralhadora = 9.0, Pistola = 10.0, Fuzil = 17.0, Carabina = 20.0, "Precisão" = 32.0}
var C: Combate
var R: Rota
var op: Boneco
var nv: Dictionary
var bravo := 0.5 # quanto prefere avançar
var calma := 0.5 # quanto espera parado
var pente := 30
var no_chao := true
var agachado := false
var correndo := false
var mirando := false
var escorregando := false
var veloz := 0.0
var mira := 0.0
var foi := {} # lugares do mapa em que já esteve, e quando
var rumo_polo := -1
# o que sabe dos outros: Gente -> { p, v, t, visto, nota, desde }
var mem := {}
var alvo: Gente
var plano := ""
var _ate := 0.0 # até quando o plano vale
var _ids := PackedInt64Array()
var _ri := 0
var _foco: Variant = null # para onde olha quando não tem alvo
var _espia := 0.0
var _espia_d := Vector2.ZERO
var _abriu := [0.0, 0.0]
var _sente_t := 0.0
var _pensa_t := 0.0
var _rumo := Vector2.ZERO
var _lado := 1.0
var _lado_ate := 0.0
var _baixo_ate := 0.0
var _wy := 0.0
var _wp := 0.0
var _erro := 0.1
var _f := [0.0, 0.0, 0.0]
var _prox := 0.0
var _tiros := 0
var _pausa := 0.0
var _na_cabeca := false
var _recarga := 0.0
var _troca := 0.0
var _esc := 0.0
var _esc_d := Vector2.ZERO
var _esc_livre := 0.0
var _preso := 0.0
var _passos := 0.0
var _tipo := "concreto"
var _corpo: CharacterBody3D
var _forma: CapsuleShape3D
var _lugar: CollisionShape3D
var _atalho := 0.0
var _pulo := -9.0
var _vem_de := {} # quem acertou por último e de onde
var _luz := 0.0
var _anima := 0.0
var _visto_t := -9.0
var _raio_t := 0.0
var _curva := 0.0
var _quieto := 0.0 # há quanto tempo está no mesmo lugar
var _luta_t := 0.0
var _muda := 0.0 # até quando troca de posição no meio da briga

func _init(c: Combate, n: String, t: int) -> void:
	C = c
	R = c.rota
	nome = n
	time = t
	bravo = randf_range(0.2, 1.0)
	calma = randf_range(0.0, 1.0)
	_f = [randf() * 50, randf() * 50, randf_range(0.8, 1.25)]
	_corpo = CharacterBody3D.new()
	_corpo.collision_layer = 0
	_corpo.collision_mask = 1
	_forma = CapsuleShape3D.new()
	_forma.radius = 0.28
	_lugar = CollisionShape3D.new()
	_lugar.shape = _forma
	_corpo.add_child(_lugar)
	C.add_child(_corpo)
	_acerta_corpo()

func some() -> void:
	_corpo.queue_free()
	op.queue_free()

func nasce(onde: Vector3, giro: float) -> void:
	p = onde
	v = Vector3.ZERO
	yaw = giro
	pitch = 0.0
	vida = 100.0
	vivo = true
	danos = {}
	mem = {}
	alvo = null
	plano = ""
	_ate = 0.0
	_ids = PackedInt64Array()
	_ri = 0
	_foco = null
	agachado = false
	escorregando = false
	mirando = false
	mira = 0.0
	alto = 1.78
	_acerta_corpo()
	_recarga = 0.0
	_troca = 0.0
	_erro = 0.15
	_wy = 0.0
	_wp = 0.0
	_preso = 0.0
	nasceu = C.agora
	levou = -99.0
	_pensa_t = C.agora + randf_range(0.0, 0.5)
	_sente_t = C.agora + randf() * 0.1
	op.levanta()
	op.arma_dele(arma)
	op.vazia = false
	pente = int(arma.tiros)
	op.visible = true
	op.segura.visible = true
	op.pesos = {doca = 0.0, pronta = 1.0, corre = 0.0, mira = 0.0}

# ---------- sentidos ----------
func inimigos() -> Array:
	return C.gente.filter(func(g): return g.vivo and C.contra(self, g))

func sente(dt: float) -> void:
	var o := olho()
	var f := Vector2(sin(yaw), cos(yaw))
	var luta := C.agora - levou < 4 or alvo != null
	for g: Gente in C.gente:
		if g == self or not C.contra(self, g):
			continue
		var m: Dictionary = mem.get(g, {})
		if not g.vivo:
			if m:
				mem.erase(g)
			continue
		var d := g.olho() - o
		var l := d.length()
		var a := absf(f.angle_to(Vector2(d.x, d.z)))
		var ve := l < 80 and a < (1.75 if l < 3.5 else 1.25 if luta else 1.0) and (C.limpo(o, g.olho()) or C.limpo(o, g.peito()))
		if ve:
			if m.is_empty():
				m = {p = g.p, v = g.v, t = -99.0, visto = false, nota = 0.0, desde = 0.0}
				mem[g] = m
			# quem está longe, de lado, agachado ou parado demora mais para ser notado; quem atira salta aos olhos
			var dif := (1 + l / 50.0) * (1 + a * 0.7) * (1.35 if g.alto < 1.4 else 1.0) * (0.75 if g.v.length() > 5 else 1.0) * (0.55 if C.agora - g.atirou < 0.4 else 1.0) * (0.6 if luta or C.agora - m.t < 3 else 1.0)
			m.nota = minf(1.2, m.nota + dt / (nv.reage * dif))
			if m.nota >= 1:
				if not m.visto:
					m.visto = true
					m.desde = C.agora
					C.avisa_time(self, g)
				m.p = g.p
				m.v = g.v
				m.t = C.agora
		elif m:
			m.nota = maxf(0, m.nota - dt * 1.8)
			if m.visto and m.nota < 0.75: # atrás da parede: ainda acompanha por um instante para onde ele ia
				m.visto = false
				m.p = m.p + Vector3(m.v.x, 0, m.v.z) * 0.35
			if C.agora - m.t > 14 and m.nota <= 0:
				mem.erase(g)

## barulho de alguém: sabe mais ou menos de onde veio
func ouve(g: Gente, raio: float) -> void:
	if not vivo or not C.contra(self, g):
		return
	var l := p.distance_to(g.p)
	if l > raio * nv.ouve or mem.get(g, {}).get("visto", false):
		return
	_lembra(g, g.p + Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * l * 0.1, 0.0)

func _lembra(g: Gente, onde: Vector3, atraso: float) -> void:
	var m: Dictionary = mem.get(g, {})
	if m.is_empty():
		mem[g] = {p = onde, v = Vector3.ZERO, t = C.agora - atraso, visto = false, nota = 0.0, desde = 0.0}
	elif not m.visto and C.agora - atraso > m.t + 0.5:
		m.p = onde
		m.v = Vector3.ZERO
		m.t = C.agora - atraso

## um parceiro viu
func radio(g: Gente, onde: Vector3) -> void:
	if vivo:
		_lembra(g, onde, 0.6)

func apanha(g: Gente) -> void:
	_lembra(g, g.p + Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * p.distance_to(g.p) * 0.06, 0.0)
	_erro = minf(0.09, _erro + 0.016) # o susto tira a mira do lugar
	_vem_de = {g = g, t = C.agora}
	if alvo == null:
		_pensa_t = minf(_pensa_t, C.agora + nv.reage * 0.5)
	if plano in ["segura", "anda"]:
		_ate = 0.0

# ---------- cabeça ----------
func _escolhe_alvo() -> void:
	var melhor: Gente = null
	var nota := 1e9
	for g: Gente in mem:
		var m: Dictionary = mem[g]
		if not m.visto:
			continue
		var n := p.distance_to(g.p) + (0.0 if g == alvo else 5.0) - (12.0 if _vem_de.get("g") == g and C.agora - _vem_de.t < 2 else 0.0) + g.vida * 0.06
		if n < nota:
			nota = n
			melhor = g
	if melhor != alvo:
		alvo = melhor
		_tiros = 0
		if alvo:
			_na_cabeca = randf() < nv.cabeca
			_erro = maxf(_erro, 0.075 * (0.5 + 0.5 * nv.erro / 0.028)) # a mira ainda vai chegar nele
			_pausa = 0.0

## a lembrança mais fresca de alguém que não está à vista
func _suspeito() -> Dictionary:
	var s := {}
	for g in mem:
		if s.is_empty() or mem[g].t > s.t:
			s = mem[g]
	return s

func _ideal() -> float:
	return IDEAL.get(arma.classe, 15.0)

func pensa() -> void:
	_escolhe_alvo()
	var ruim := vida < 40 or (_recarga > C.agora) or (pente <= 0)
	var s := _suspeito()
	var fresco: float = C.agora - s.t if s else 99.0
	var cansou := _quieto > 2.6 + 1.6 * calma
	if alvo:
		var quantos := mem.values().filter(func(m): return m.visto).size()
		var d := p.distance_to(alvo.p)
		if plano != "cobre" and (ruim or (quantos > 1 and vida < 75)) and randf() < 0.35 + 0.65 * nv.tino and d > 4:
			if _busca_abrigo(alvo.olho(), 11.0):
				_plano("cobre", 4.0)
				return
		if plano == "cobre" and _ri < _ids.size():
			return
		if plano != "luta":
			_plano("luta", 9.0)
			_luta_t = C.agora
			_lado = 1.0 if randf() < 0.5 else -1.0
			_lado_ate = C.agora + randf_range(0.3, 0.8)
			if correndo and d < 16 and randf() < 0.45 * nv.tino: # chega escorregando
				_escorrega()
		# parado há muito tempo, ou mirando sem conseguir atirar: troca de posição, que gente não vira poste
		if C.agora > _muda + 1.5 and (cansou or C.agora - maxf(atirou, _recarga) > 2.2 and mem[alvo].visto and C.agora - _luta_t > 2.2):
			_muda = C.agora + randf_range(0.9, 1.6)
			_quieto = 0.0
			_baixo_ate = 0.0
			_lado = 1.0 if randf() < 0.5 else -1.0
			_lado_ate = _muda
			_vai(R.perto(alvo.p))
		# longe demais para a arma: vai chegando, por onde der
		if d > _ideal() * 1.9 and C.agora > _curva:
			_curva = C.agora + 1.2
			_vai(R.perto(alvo.p))
		return
	if plano == "luta": # sumiu da vista
		_ate = 0.0
	if plano == "cobre":
		var chegou := _ri >= _ids.size()
		if pente < arma.tiros * 0.7 and chegou:
			recarrega()
		if (vida > 80 or C.agora > _ate) and _recarga < C.agora and chegou:
			_ate = 0.0
		else:
			return
	if fresco > 1.2 and pente < arma.tiros * 0.45 or pente <= 0:
		recarrega()
	if cansou and _recarga < C.agora:
		_quieto = 0.0
		_plano("anda", 25.0)
		_foco = null
		_vai(C.lugar_quente(self))
		return
	if C.agora < _ate and not (plano == "anda" and fresco < 5):
		return
	if fresco < 8:
		if vida < 60 and s and _busca_abrigo(s.p + Vector3(0, 1.6, 0), 12.0): # machucado: some, respira e volta
			_plano("cobre", 5.0)
			return
		var x := randf()
		var d := p.distance_to(s.p)
		if plano != "segura" and x < 0.18 + 0.4 * calma * (1.4 if arma.classe == "Precisão" else 1.0) and fresco < 4: # espera ele aparecer
			_plano("segura", randf_range(1.0, 1.6 + 2.4 * calma))
			_foco = s.p + Vector3(0, 1.35, 0)
			_ids = PackedInt64Array()
			_baixo_ate = _ate if randf() < 0.45 else 0.0
			return
		_plano("caca", 9.0)
		_foco = s.p + Vector3(0, 1.35, 0)
		var para := R.perto(s.p)
		if d > 9 and randf() < 0.25 + 0.35 * nv.tino and _flanqueia(para): # dá a volta e chega por outro lado
			return
		_vai(para)
		return
	# ninguém por perto: vai atrás de jogo
	if pente < arma.tiros * 0.75:
		recarrega()
	if plano == "caca": # chegou e não achou: olha em volta
		if randf() < 0.4:
			_plano("segura", randf_range(0.5, 1.3))
			_foco = null
			_ids = PackedInt64Array()
			_baixo_ate = 0.0
			return
	_plano("anda", 25.0)
	_foco = null
	_vai(C.lugar_quente(self))

func _plano(n: String, dura: float) -> void:
	plano = n
	_ate = C.agora + dura

func _vai(i: int) -> void:
	_ids = R.caminho(p, i)
	_ri = 0

## entra por um lugar que não é o caminho mais curto
func _flanqueia(para: int) -> bool:
	var de := R.perto(p)
	var c := R.A.get_id_path(de, para)
	if c.size() < 8:
		return false
	var L := R.comprido(c)
	var fim := (R.P[c[-1]] - R.P[c[c.size() - 7]]).normalized()
	for k in 3:
		var h := R.polos[randi() % R.polos.size()]
		if R.P[h].distance_to(p) + R.P[h].distance_to(R.P[para]) > L * 1.9 + 8 or R.P[h].distance_to(R.P[para]) < 4:
			continue
		var a := R.A.get_id_path(h, para)
		if a.size() < 8 or (R.P[a[-1]] - R.P[a[a.size() - 7]]).normalized().dot(fim) > 0.6:
			continue
		_ids = R.A.get_id_path(de, h) + a.slice(1)
		_ri = 0
		return true
	return false

## um canto perto que tapa quem está em q; prefere o que está perto e do lado de cá
func _busca_abrigo(q: Vector3, raio: float) -> bool:
	var L := []
	for i in R.abrigos(p, raio):
		var d := R.P[i].distance_to(p)
		if d > raio or absf(R.P[i].y - p.y) > 1.2 or not R.protege(i, q):
			continue
		var ameaca := R.P[i].distance_to(q)
		if ameaca < 4 or C.ocupado(i, self):
			continue
		L.append([d + maxf(0, p.distance_to(q) - ameaca) * 0.9 + randf() * 1.5, i])
	L.sort_custom(func(a, b): return a[0] < b[0])
	for k in mini(6, L.size()):
		var i: int = L[k][1]
		if C.limpo(R.P[i] + Vector3(0, 1.05, 0), q):
			continue
		var c := R.caminho(p, i)
		if c.is_empty() or R.comprido(c) > raio * 1.5:
			continue
		_ids = c
		_ri = 0
		return true
	return false

# ---------- pernas ----------
func _dirige(dt: float) -> void:
	_rumo = Vector2.ZERO
	correndo = false
	mirando = false
	var quer_baixo := false
	var anda := _segue()
	var recarrega_ := _recarga > C.agora
	match plano:
		"anda":
			_rumo = anda
			correndo = not recarrega_ and _espia < C.agora
			if anda == Vector2.ZERO:
				_ate = 0.0
		"caca":
			_rumo = anda
			var d := p.distance_to(_foco) if _foco != null else 99.0
			correndo = d > 15 - 6 * bravo and not recarrega_
			mirando = d < 9 and not recarrega_ and arma.classe != "Escopeta"
			if anda == Vector2.ZERO:
				_ate = 0.0
				_pensa_t = minf(_pensa_t, C.agora + 0.1)
		"cobre":
			_rumo = anda
			correndo = anda != Vector2.ZERO
			if anda == Vector2.ZERO:
				quer_baixo = _ids.size() > 0 and not (R.ca[_ids[-1]] >> Rota.lado(((_suspeito().get("p", p) as Vector3) - p)) & 1)
			elif _falta() < 3.2 and veloz > 5.6 and _ids.size() > 4 and randf() < dt * 4 * nv.tino:
				_escorrega()
		"segura":
			quer_baixo = C.agora < _baixo_ate
			mirando = _foco != null and not recarrega_
		"luta":
			_na_luta(anda)
			quer_baixo = C.agora < _baixo_ate
	if _ri < _ids.size() and R.baixo[_ids[_ri]] and _rumo != Vector2.ZERO:
		quer_baixo = true
		correndo = false
	if not escorregando:
		agachado = quer_baixo
	# não anda por dentro do parceiro
	for g: Gente in C.gente:
		if g != self and g.vivo:
			var d := Vector2(p.x - g.p.x, p.z - g.p.z)
			var l := d.length()
			if l < 0.95 and l > 0.01 and absf(g.p.y - p.y) < 1.4:
				_rumo += d / l * (0.95 - l) * 1.6
	_rumo = _rumo.limit_length(1)

func _na_luta(anda: Vector2) -> void:
	if not alvo:
		return
	var d := alvo.p - p
	var l := maxf(0.1, Vector2(d.x, d.z).length())
	var f := Vector2(d.x, d.z) / l
	var ideal := _ideal() * lerpf(1.25, 0.75, bravo)
	mirando = _recarga < C.agora and (l > 7 or arma.classe in ["Fuzil", "Carabina", "Precisão"]) and l > 3
	if C.agora > _lado_ate: # muda de lado sem ritmo certo
		_lado = -_lado if randf() < 0.75 else 0.0 if randf() < 0.3 + 0.3 * calma else _lado
		_lado_ate = C.agora + randf_range(0.28, 1.0) * (1.4 if l > 20 else 1.0)
		if l > 11 and randf() < 0.22 + 0.2 * calma: # abaixa para firmar a rajada
			_baixo_ate = C.agora + randf_range(0.6, 1.5)
		elif l < 9 and no_chao and randf() < 0.1 * nv.tino:
			pula()
	var frente_ := clampf((l - ideal) / 6.0, -0.8, 1.0)
	if absf(l - ideal) < 2.5:
		frente_ = 0.0
	if _recarga > C.agora: # sem arma pronta: recua
		frente_ = -0.8
	if C.agora < _muda:
		_rumo = (anda + Vector2(-f.y, f.x) * _lado * 0.6).normalized() if anda != Vector2.ZERO else Vector2(-f.y, f.x) * _lado
	elif frente_ > 0.4 and anda != Vector2.ZERO and l > ideal * 1.6:
		_rumo = (anda + Vector2(-f.y, f.x) * _lado * 0.45).normalized()
	else:
		_rumo = (Vector2(-f.y, f.x) * _lado + f * frente_).limit_length(1)
	if _rumo.length() > 0.2:
		var q := p + Vector3(_rumo.x, 0, _rumo.y) * 0.9
		if R.canto(q, 0.6) < 0: # ia dar na parede ou cair
			_lado = -_lado
			_rumo = Vector2(-f.y, f.x) * _lado * 0.8
			q = p + Vector3(_rumo.x, 0, _rumo.y) * 0.9
			if R.canto(q, 0.6) < 0:
				_rumo = anda * 0.7

func _falta() -> float:
	return p.distance_to(R.P[_ids[-1]]) if _ids.size() else 0.0

## direção do próximo ponto do caminho; corta caminho reto quando dá
func _segue() -> Vector2:
	var n := _ids.size()
	while _ri < n:
		var q := R.P[_ids[_ri]]
		var d := Vector2(q.x - p.x, q.z - p.z)
		var salta: int = R.salto.get(_ids[_ri] * 65536 + _ids[_ri + 1], 0) if _ri + 1 < n else 0
		if d.length() < (0.22 if salta else 0.45) and absf(q.y - p.y) < 1.0:
			_ri += 1
			_preso = 0.0
			continue
		break
	if _ri >= n:
		return Vector2.ZERO
	if C.agora > _atalho and no_chao:
		_atalho = C.agora + 0.13
		var j := _ri
		while j + 1 < n and j - _ri < 12 and not R.salto.has(_ids[j] * 65536 + _ids[j + 1]) and not R.baixo[_ids[j + 1]]:
			j += 1
		while j > _ri:
			if R.reto(p, R.P[_ids[j]]):
				_ri = j
				break
			j -= 3
	var q := R.P[_ids[_ri]]
	var d := Vector2(q.x - p.x, q.z - p.z)
	if _ri > 0 and R.salto.get(_ids[_ri - 1] * 65536 + _ids[_ri], 0) == 1 and q.y > p.y + 0.3 and d.length() < 1.15 and no_chao:
		pula()
	return d.normalized()

func pula() -> void:
	if no_chao and not agachado and not escorregando:
		v.y = Partida.PULO
		no_chao = false
		_pulo = C.agora

func _escorrega() -> void:
	if escorregando or C.agora < _esc_livre or not no_chao or veloz < 4.5:
		return
	escorregando = true
	_esc = 0.0
	_esc_d = Vector2(v.x, v.z).normalized()
	C.som_em(self, "escorrega", 0.5, 16)

func _anda(dt: float) -> void:
	var leve: float = Partida.LEVE.get(arma.classe, 1.0)
	if escorregando:
		_esc += dt
		var k: float = _esc / Partida.ESCORREGAO.dura
		if k >= 1 or not no_chao:
			escorregando = false
			_esc_livre = C.agora + 1.5
		else:
			var q := lerpf(Partida.ESCORREGAO.sai * leve, Partida.ESCORREGAO.chega, pow(k, 1.5))
			v.x = _esc_d.x * q
			v.z = _esc_d.y * q
	if not escorregando:
		var f := Vector2(sin(yaw), cos(yaw))
		var corre := correndo and _rumo.dot(f) > 0.35 and _rumo.length() > 0.5 # de lado e de costas ninguém dispara
		correndo = corre
		var P := Partida.PASSO
		var vm: float = (P.agacha if agachado else P.corre if corre else P.mira if mirando else P.anda) * leve * (1 - 0.14 * maxf(0, -_rumo.dot(f)))
		var a := 1 - exp(-dt * (13.0 if no_chao else 2.6))
		v.x += (_rumo.x * vm - v.x) * a
		v.z += (_rumo.y * vm - v.z) * a
	var h0 := alto
	alto += ((Partida.ESCORREGAO.alto if escorregando else 1.25 if agachado else 1.78) - alto) * minf(1, dt * 12)
	if absf(alto - h0) > 0.003:
		_acerta_corpo()
	veloz = Vector2(v.x, v.z).length()
	var de := p
	if veloz > 0.05:
		_desliza(Vector3(v.x, 0, v.z) * dt)
	var foi := Vector2(p.x - de.x, p.z - de.z).length()
	if _rumo.length() > 0.4 and veloz > 1 and foi < veloz * dt * 0.3:
		_preso += dt
		if _preso > 0.45 and fmod(_preso, 0.5) < dt:
			pula()
		if _preso > 1.3: # não sai do lugar: outro caminho
			_preso = 0.0
			_ate = 0.0
			_ids = PackedInt64Array()
			_lado = -_lado
			if plano == "luta":
				plano = ""
	else:
		_preso = maxf(0, _preso - dt * 2)
	v.y -= Partida.GRAVIDADE * dt
	var y0 := p.y
	var y := y0 + v.y * dt
	if v.y > 0:
		var t := C.P._bate(Vector3(p.x, y0 + 1, p.z), Vector3.UP, 2)
		if t and y + alto > y0 + 1 + t.t:
			y = y0 + 1 + t.t - alto
			v.y = 0
	var h := C.P._bate(Vector3(p.x, y0 + 0.44, p.z), Vector3.DOWN, 8)
	var piso: float = y0 + 0.44 - h.t if h and h.n.y > 0.35 else -100.0
	if piso < y0 - 0.1: # na beirada: vale o chão de qualquer lado do pé
		for d in [Vector2(0.16, 0), Vector2(-0.16, 0), Vector2(0, 0.16), Vector2(0, -0.16)]:
			var g := C.P._bate(Vector3(p.x + d.x, y0 + 0.44, p.z + d.y), Vector3.DOWN, 8)
			if g and g.n.y > 0.35:
				piso = maxf(piso, y0 + 0.44 - g.t)
	if h:
		_tipo = h.tipo
	if v.y <= 0 and (y <= piso or (no_chao and y0 - piso < 0.36)):
		if not no_chao and v.y < -4:
			C.som_em(self, "queda", 0.6, 15)
		p.y = minf(piso, y0 + dt * 3.2 + (piso - y0) * minf(1, dt * 14)) if piso > y0 else maxf(piso, y0 - dt * 4 - (y0 - piso) * minf(1, dt * 14))
		v.y = 0
		no_chao = true
	else:
		p.y = y
		no_chao = false
	if p.y < -4:
		p = R.P[R.perto(p)]
		v = Vector3.ZERO
	if no_chao and veloz > 0.5 and not escorregando:
		_passos += veloz * dt
		if _passos > _passada():
			_passos = 0
			C.passo(self, _tipo, (1.2 if correndo else 0.75) * (0.3 if agachado else 1.0), 15.0 if correndo else 0.0 if agachado else 8.0)

func _passada() -> float:
	return 1.9 if correndo else 1.0 if agachado else 1.15 if mirando else 1.45

func _acerta_corpo() -> void:
	_forma.height = maxf(0.6, alto - 0.42)
	_lugar.position.y = 0.42 + _forma.height / 2

func _desliza(m: Vector3) -> void:
	_corpo.global_position = p
	for i in 3:
		var c := _corpo.move_and_collide(m, false, 0.004, true)
		if not c:
			break
		var n := c.get_normal()
		n.y = 0
		if n.length_squared() < 1e-6:
			break
		n = n.normalized()
		m = c.get_remainder()
		m.y = 0
		m -= n * minf(0, m.dot(n))
		if m.length_squared() < 1e-9:
			break
	p.x = _corpo.global_position.x
	p.z = _corpo.global_position.z

# ---------- olhos e mãos ----------
func _olha(dt: float) -> void:
	var o := olho()
	var q := Vector2(yaw, 0.0) # para onde quer olhar
	var k := 7.0
	var gira: float = nv.gira
	_erro += (nv.erro * (1 + veloz * 0.1 + (0.8 if not no_chao else 0.0)) * (0.8 if agachado else 1.0) - _erro) * (1 - exp(-dt / nv.firme))
	if alvo and mem.has(alvo):
		var m: Dictionary = mem[alvo]
		var d: Vector3 = (alvo.olho() + Vector3(0, 0.02, 0) if _na_cabeca else alvo.p + Vector3(0, alvo.alto * 0.7, 0)) - o
		d -= alvo.v * 0.045 / (0.4 + nv.tino) # acompanha com um pouco de atraso
		var t: float = C.agora * _f[2]
		var e: float = _erro * (1.0 if C.mirando_em(alvo) < 2 else 1.7) # muita gente em cima de um só: os outros erram mais
		q = Vector2(atan2(d.x, d.z), atan2(d.y, Vector2(d.x, d.z).length()))
		q.x += e * (sin(t * 2.3 + _f[0]) + 0.6 * sin(t * 5.1 + _f[1]))
		q.y += e * 0.7 * (sin(t * 2.9 + _f[1]) + 0.5 * sin(t * 4.3 + _f[0]))
		k = 13.0
	else:
		gira *= 0.75
		var s := _suspeito()
		var d := Vector3.ZERO
		if plano in ["segura", "caca", "cobre"] and s and C.agora - s.t < 9 and (plano != "caca" or not correndo):
			d = s.p + Vector3(0, 1.3, 0) - o
			d.y = clampf(d.y, -2.5, 2.5)
		elif C.agora < _espia:
			d = Vector3(_espia_d.x, 0, _espia_d.y)
		elif Vector2(v.x, v.z).length() > 0.8:
			d = Vector3(v.x, 0, v.z).normalized()
			if _ri < _ids.size(): # olha para onde vai, um pouco mais adiante
				var a := R.P[_ids[mini(_ri + 5, _ids.size() - 1)]] - p
				if a.length() > 1.5:
					d = d * 0.4 + a.normalized()
					d.y = clampf(a.normalized().y, -0.4, 0.4)
			_ve_cantos(d)
		elif plano == "segura": # parado sem saber de nada: varre em volta
			d = Vector3(sin(C.agora * 1.1 + _f[0]), 0, cos(C.agora * 1.1 + _f[0]))
		if d.length_squared() > 0.01:
			q = Vector2(atan2(d.x, d.z), atan2(d.y, Vector2(d.x, d.z).length()))
	var w := clampf(angle_difference(yaw, q.x) * k, -gira, gira)
	_wy += (w - _wy) * minf(1, dt * 22)
	yaw = wrapf(yaw + _wy * dt, -PI, PI)
	w = clampf((q.y - pitch) * k, -gira, gira)
	_wp += (w - _wp) * minf(1, dt * 22)
	pitch = clampf(pitch + _wp * dt, -1.2, 1.2)

## passando por uma abertura, dá uma olhada para dentro dela
func _ve_cantos(d: Vector3) -> void:
	if C.agora < _raio_t:
		return
	_raio_t = C.agora + 0.16
	var f := Vector2(d.x, d.z).normalized()
	for i in 2:
		var l := f.rotated(1.3 if i else -1.3)
		var h := C.P._bate(olho(), Vector3(l.x, 0, l.y), 16)
		var m: float = h.t if h else 16.0
		if m > _abriu[i] + 5 and C.agora > _espia + 0.8 and randf() < 0.35 + 0.4 * nv.tino:
			_espia = C.agora + randf_range(0.28, 0.5)
			_espia_d = f.rotated(0.95 if i else -0.95)
		_abriu[i] = m

func recarrega() -> void:
	if _recarga > C.agora or pente >= int(arma.tiros) or op.arma == null:
		return
	var c := "recarga_vazia" if pente <= 0 else "recarga"
	var vel: float = Partida.GESTO.cartucho if arma.get("cartucho", false) else Partida.GESTO.recarga
	op.faz("Recarregar", c, Callable(), 0.0, vel)
	_recarga = C.agora + op.acao.dur / vel
	_cheio = true
var _cheio := false

func _atira(_dt: float) -> void:
	if _cheio and C.agora >= _recarga:
		_cheio = false
		pente = int(arma.tiros)
		op.vazia = false
	if not alvo or not mem.has(alvo) or not mem[alvo].visto or correndo or C.agora < _prox or C.agora < _pausa or _recarga > C.agora:
		return
	if pente <= 0:
		recarrega()
		_pensa_t = 0.0
		return
	var o := olho()
	var d := (alvo.olho() if _na_cabeca else alvo.peito()) - o
	var l := d.length()
	if d.normalized().angle_to(frente()) > atan(0.26 / l) + 0.02 + 0.02 * (1 - nv.tino):
		return
	for g: Gente in C.gente: # parceiro na frente: segura o dedo
		if g != self and g.vivo and not C.contra(self, g) and g.no_caminho(o, frente(), l):
			_lado_ate = minf(_lado_ate, C.agora + 0.05)
			return
	var ritmo: float = arma.cad / (Partida.GESTO.ciclo if arma.has("cicla") or arma.has("direita") else 1.0)
	if not arma.get("auto", false):
		ritmo = maxf(ritmo, 0.17 + 0.1 * randf() * nv.pausa)
	_prox = C.agora + ritmo
	_tiros += 1
	pente -= 1
	op.vazia = pente <= 0
	atirou = C.agora
	op.dispara(Partida.GESTO.ciclo if arma.has("cicla") or arma.has("direita") else 1.0)
	C.tiro_de_bot(self, 0.004 if mirando and mira > 0.7 else 0.016 + veloz * 0.002)
	var forte := 2.4 if arma.som < 0.7 else 1.0
	pitch += randf_range(0.003, 0.007) * forte
	yaw += randf_range(-0.003, 0.003) * forte
	_erro += 0.0022 * forte
	if arma.get("auto", false): # rajada curta de longe, comprida de perto
		var lim := 4 if l > 26 else 7 if l > 14 else 14
		if _tiros >= lim + randi() % 4:
			_tiros = 0
			_pausa = C.agora + randf_range(0.12, 0.34) * nv.pausa * (1.4 if l > 20 else 0.7)
			_na_cabeca = randf() < nv.cabeca

# ---------- corpo ----------
## cam: de onde se olha; decide se vale a pena mexer o corpo neste quadro
func _mostra(dt: float) -> void:
	op.position = p
	op.rotation.y = yaw
	var cam := C.P.cam
	var c := p + Vector3(0, 0.95, 0)
	var e := cam.global_position.distance_to(c)
	if C.agora > _luz:
		_luz = C.agora + 0.12
		var na_tela := e < 2.5 or cam.is_position_in_frustum(c) or cam.is_position_in_frustum(p) or cam.is_position_in_frustum(olho())
		if na_tela:
			var o := cam.global_position
			var l := Vector3(-cos(yaw), 0, sin(yaw)) * 0.4
			if e < 6 or C.limpo(o, olho()) or C.limpo(o, c) or C.limpo(o, p + Vector3(0, 0.3, 0)) or C.limpo(o, c + l) or C.limpo(o, c - l) or (caindo() and C.limpo(o, op._x[2] + Vector3(0, 0.2, 0))):
				if C.agora - _visto_t > 0.5:
					C.ilumina(self)
				elif C.vez % 2 == 0:
					C.ilumina(self)
				_visto_t = C.agora
	var ve := C.agora - _visto_t < 0.4
	op.visible = ve
	op.segura.visible = ve
	if caindo():
		op.tomba(dt)
		return
	_anima += dt
	if not ve:
		_anima = minf(_anima, 0.1)
		if not op.acao.is_empty() and _recarga < C.agora:
			op.para()
		return
	op.detalhe(0 if e < 9 else 1 if e < 24 else 2)
	if _anima < (0.0 if e < 14 else 0.03 if e < 28 else 0.05) * (1.6 if C.P.nv.id == "baixo" else 1.0):
		return
	var h := _anima
	_anima = 0.0
	var andando := veloz > 0.35
	var giro := angle_difference(yaw, atan2(v.x, v.z)) if andando else 0.0
	var re := 1.0
	if absf(giro) > 1.75:
		giro = wrapf(giro + PI, -PI, PI)
		re = -1.0
	giro = clampf(giro, -1.45, 1.45)
	var b := "Mirar pistola" if arma.get("pistola", false) else "Mirar"
	var vb := 1.0
	if not no_chao and C.agora - _pulo < 1.2:
		b = "Pular"
		re = 1.0
	elif escorregando:
		b = "Agachado mirando"
		giro = 0.0
		re = 1.0
	elif andando:
		var q: Array = [0.4, "Agachado andando"] if agachado else [0.58, "Andar mirando"] if mirando or not correndo and veloz < 3.4 else [0.34, "Correr com arma"]
		b = q[1]
		vb = veloz / _passada() * q[0]
	elif agachado:
		b = "Agachado mirando"
	op.anda_com(b, vb * re)
	op.giro_pernas += (giro - op.giro_pernas) * minf(1, h * 14)
	op.passo += ((minf(1, veloz / Partida.PASSO.anda) if andando and no_chao and not agachado and not escorregando else 0.0) - op.passo) * minf(1, h * 12)
	op.estado = "mira" if mirando or alvo or C.agora - atirou < 0.6 else "corre" if correndo else "pronta"
	op.alto = rad_to_deg(pitch)
	op.segura.global_transform = op.global_transform
	op.quadro(minf(h, 0.1))

func caindo() -> bool:
	return op.caido

func partes() -> Array:
	return op.partes() if op.visible and not op.caido else super()

func abatido(d: Vector3, forca: float, parte: int) -> void:
	alvo = null
	op.position = p
	op.rotation.y = yaw
	op.segura.global_transform = op.global_transform
	op.quadro(0.016)
	op.cai(d, forca, v, parte, C.P._bate)

func quadro(dt: float) -> void:
	if vivo:
		if C.agora >= _sente_t:
			sente(C.agora - _sente_t + 0.1)
			_sente_t = C.agora + 0.1
			if alvo and (not alvo.vivo or not mem.has(alvo) or not mem[alvo].visto):
				alvo = null
				_pensa_t = C.agora + randf_range(0.1, 0.3)
			elif not alvo and mem.values().any(func(m): return m.visto):
				_pensa_t = 0.0
		if C.agora >= _pensa_t:
			_pensa_t = C.agora + randf_range(0.18, 0.32)
			pensa()
		_dirige(dt)
		_olha(dt)
		_anda(dt)
		_quieto = _quieto + dt if veloz < 0.35 else maxf(0, _quieto - dt * 3)
		mira = move_toward(mira, 1.0 if mirando else 0.0, dt / 0.22)
		_atira(dt)
	_mostra(dt)
