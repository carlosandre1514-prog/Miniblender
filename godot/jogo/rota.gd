class_name Rota
extends RefCounted
# Por onde os bots andam: os cantos do mapa a cada meio metro, as ligações entre eles e a proteção em volta. Feito por ferramentas/rota.gd.
const PASSO := 0.5
const X0 := -39.0
const Z0 := -32.0
const NX := 157
const NZ := 129
const LADOS := [Vector2(1, 0), Vector2(1, 1), Vector2(0, 1), Vector2(-1, 1), Vector2(-1, 0), Vector2(-1, -1), Vector2(0, -1), Vector2(1, -1)]
var P: PackedVector3Array
var baixo: PackedByteArray # 1: só passa agachado
var cb: PackedByteArray # proteção baixa, um bit por lado
var ca: PackedByteArray # proteção alta
var livre: PackedByteArray # quanto se enxerga dali
var A := AStar3D.new()
var salto := {} # de * 65536 + para -> 1 pula, 2 desce
var _em := {} # cela -> cantos
var _abrigo := {} # quadra de 4 m -> cantos com proteção
var polos := PackedInt32Array() # os lugares do mapa por onde se passa

func _init(nos: Dictionary) -> void:
	var f := FileAccess.open(Dados.D + "rota.bin", FileAccess.READ)
	var n := f.get_32()
	var J: Dictionary = bytes_to_var(f.get_buffer(f.get_length() - 4).decompress(n, FileAccess.COMPRESSION_ZSTD))
	P = J.p
	baixo = J.baixo
	cb = J.cb
	ca = J.ca
	livre = J.livre
	A.reserve_space(P.size())
	for i in P.size():
		A.add_point(i, P[i], 1.8 if baixo[i] else 1.25 if ca[i] else 1.0) # longe da parede é melhor
		var c := _cela(P[i])
		if _em.has(c):
			_em[c].append(i)
		else:
			_em[c] = PackedInt32Array([i])
		if cb[i]:
			var q := _quadra(P[i])
			if not _abrigo.has(q):
				_abrigo[q] = PackedInt32Array()
			_abrigo[q].append(i)
	var L: PackedInt32Array = J.pares
	for i in range(0, L.size(), 2):
		A.connect_points(L[i], L[i + 1])
	L = J.saltos
	for i in range(0, L.size(), 3):
		if not A.are_points_connected(L[i], L[i + 1], false):
			A.connect_points(L[i], L[i + 1], false)
		salto[L[i] * 65536 + L[i + 1]] = L[i + 2]
	for k: String in nos:
		if k.begins_with("LUGAR_") or k.begins_with("BOMBA_"):
			polos.append(perto(Vector3(nos[k].at[0], nos[k].at[1], nos[k].at[2])))

func _cela(p: Vector3) -> int:
	return roundi((p.z - Z0) / PASSO) * NX + roundi((p.x - X0) / PASSO)

func _quadra(p: Vector3) -> int:
	return floori((p.z - Z0) / 4) * 64 + floori((p.x - X0) / 4) + (4096 if p.y > 2.4 else 0)

## o canto da mesma cela, na mesma altura; -1 se ali não se anda
func canto(p: Vector3, folga := 0.6) -> int:
	for i: int in _em.get(_cela(p), []):
		if absf(P[i].y - p.y) < folga:
			return i
	return -1

func perto(p: Vector3) -> int:
	var i := canto(p)
	return i if i >= 0 else A.get_closest_point(p)

func caminho(de: Vector3, para: int) -> PackedInt32Array:
	return A.get_id_path(perto(de), para)

func comprido(C: PackedInt32Array) -> float:
	var s := 0.0
	for i in range(1, C.size()):
		s += P[C[i - 1]].distance_to(P[C[i]])
	return s

## dá para ir reto, sem parede, buraco nem degrau alto no meio
func reto(a: Vector3, b: Vector3) -> bool:
	var d := Vector2(b.x - a.x, b.z - a.z).length()
	var n := maxi(1, ceili(d / 0.3))
	var y := a.y
	for k in range(1, n + 1):
		var q := a.lerp(b, float(k) / n)
		q.y = y
		var i := canto(q, 0.42)
		if i < 0 or baixo[i]:
			return false
		y = P[i].y
	return absf(y - b.y) < 0.45

## cantos com proteção baixa em volta de um ponto
func abrigos(p: Vector3, raio: float) -> PackedInt32Array:
	var s := PackedInt32Array()
	var k := ceili(raio / 4)
	for z in range(-k, k + 1):
		for x in range(-k, k + 1):
			s.append_array(_abrigo.get(_quadra(p + Vector3(x * 4, 0, z * 4)), PackedInt32Array()))
	return s

static func lado(d: Vector3) -> int:
	return posmod(roundi(atan2(d.z, d.x) / (PI / 4)), 8)

## o canto protege de quem está em q?
func protege(i: int, q: Vector3) -> bool:
	var k := lado(q - P[i])
	return cb[i] >> k & 1 or (cb[i] >> posmod(k + 1, 8) & 1 and cb[i] >> posmod(k - 1, 8) & 1)
