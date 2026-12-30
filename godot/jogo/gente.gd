class_name Gente
extends RefCounted
# Quem está na partida contra os bots: quem joga e cada bot. O que se sabe de fora: onde está, para onde olha, quanta vida tem.
var nome := ""
var time := 0
var eu := false
var vida := 100.0
var vivo := true
var p := Vector3.ZERO # os pés
var v := Vector3.ZERO
var yaw := 0.0
var pitch := 0.0
var alto := 1.78
var arma := {}
var mata := 0
var morre := 0
var ajuda := 0
var levou := -99.0 # quando levou o último tiro
var atirou := -99.0
var nasceu := 0.0
var volta := 0.0 # quando volta para a partida
var danos := {} # quem acertou e quanto, para a assistência
var matador: Gente

func olho() -> Vector3:
	return p + Vector3(0, alto * 0.925, 0)

func peito() -> Vector3:
	return p + Vector3(0, alto * 0.7, 0)

func frente() -> Vector3:
	return Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))

## o corpo como bastões: [de, até, raio, parte]; parte 0 é a cabeça, 1 o tronco, 2 braços e pernas
func partes() -> Array:
	var f := Vector3(sin(yaw), 0, cos(yaw))
	var d := Vector3(-cos(yaw), 0, sin(yaw)) * 0.12
	var h := alto
	var q := p + Vector3(0, h * 0.53, 0)
	return [[p + f * 0.06 + Vector3(0, h * 0.95, 0), p + f * 0.06 + Vector3(0, h * 0.9, 0), 0.125, 0], [q, p + Vector3(0, h * 0.77, 0), 0.2, 1], [q + d, p + d, 0.085, 2], [q - d, p - d, 0.085, 2]]

## onde a linha encontra um bastão: distância, ou -1
static func bastao(o: Vector3, d: Vector3, a: Vector3, b: Vector3, r: float) -> float:
	var ab := b - a
	var ao := o - a
	var l := ab.length_squared()
	var m := ab.dot(d) / l
	var n := ab.dot(ao) / l
	var Q := d - ab * m
	var R := ao - ab * n
	var x := Q.length_squared()
	var y := 2 * Q.dot(R)
	var z := R.length_squared() - r * r
	if x > 1e-9:
		var g := y * y - 4 * x * z
		if g >= 0:
			var t := (-y - sqrt(g)) / (2 * x)
			var k := t * m + n
			if k >= 0 and k <= 1 and t > 0:
				return t
	var s := -1.0
	for c in [a, b]: # as pontas redondas
		var oc: Vector3 = o - c
		var h := oc.dot(d)
		var e := h * h - oc.length_squared() + r * r
		if e > 0:
			var t := -h - sqrt(e)
			if t > 0 and (s < 0 or t < s):
				s = t
	return s

## o tiro pega aqui? { t, parte } ou vazio
func no_caminho(o: Vector3, d: Vector3, longe: float) -> Dictionary:
	var c := p + Vector3(0, alto * 0.5, 0) - o
	var k := c.dot(d)
	if k < -1 or k > longe + 1 or (c - d * k).length_squared() > 1.7:
		return {}
	var m := {}
	for b in partes():
		var t := bastao(o, d, b[0], b[1], b[2])
		if t > 0 and t < longe and (m.is_empty() or t < m.t or (b[3] == 0 and t < m.t + 0.12)):
			m = {t = t, parte = b[3]}
	return m
