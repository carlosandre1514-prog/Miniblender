class_name Alvos
extends Node3D
# Alvos de aço em pé pelo mapa: caem quando a bala pega, levantam depois e viram para quem joga.
const POSTOS := [[4.4, -6.0], [-1.5, -12.5], [22.0, -20.0], [31.0, -11.0], [-22.0, -24.0], [-33.0, -13.0], [33.5, 9.0], [-16.5, 9.0], [19.5, 3.0], [1.5, -24.0], [-33.0, 14.0], [29.0, 24.0]]
class Alvo:
	var o: Node3D
	var q: Node3D
	var mats: Array[ShaderMaterial] = []
	var caido := 0.0
	var a := 0.0
	var va := 0.0
var lista: Array[Alvo] = []

## piso: chamada (x, z, limite) que devolve a altura do chão
var _quente: ShaderMaterial

func prepara(piso: Callable, mundo: Mundo) -> void:
	var placa := _placa()
	var base := BoxMesh.new()
	base.size = Vector3(0.62, 0.05, 0.4)
	for w in POSTOS:
		var y: float = piso.call(w[0], w[1], 1.1)
		if y < -50:
			continue
		var t := Alvo.new()
		t.o = Node3D.new()
		t.q = Node3D.new()
		t.q.position.y = 0.05
		t.o.add_child(t.q)
		for k in [[placa, Color("#d8622a"), 0.55, 0.2, t.q, 0.0], [base, Color("#23282a"), 0.6, 0.7, t.o, 0.025]]:
			var m := MeshInstance3D.new()
			m.mesh = k[0]
			var s := ShaderMaterial.new()
			s.shader = load("res://luz/simples.gdshader")
			var c: Vector3 = Operador.cor(k[1].to_html(false))
			s.set_shader_parameter("tinta", Vector4(c.x, c.y, c.z, 1))
			s.set_shader_parameter("tem", Vector4(0, 0, 0, k[2]))
			s.set_shader_parameter("metal_liso", k[3])
			s.set_shader_parameter("t_sombra", Dados.tex.get("sombra"))
			s.set_shader_parameter("t_viva", Dados.tex.get("viva"))
			m.material_override = s
			m.position.y = k[5]
			m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			k[4].add_child(m)
			t.mats.append(s)
			if k[0] == placa: # a cópia que só a luneta térmica vê
				if not _quente:
					_quente = ShaderMaterial.new()
					_quente.shader = load("res://luz/quente.gdshader")
				var h := MeshInstance3D.new()
				h.mesh = placa
				h.material_override = _quente
				h.layers = 16
				h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				t.q.add_child(h)
		t.o.position = Vector3(w[0], y, w[1])
		add_child(t.o)
		lista.append(t)
	hora(mundo)

## a luz de cada lugar, quando a hora muda
func hora(mundo: Mundo) -> void:
	for t in lista:
		var S := mundo.sonda(t.o.position + Vector3(0, 1, 0))
		var c := mundo.cubo_de(t.o.position + Vector3(0, 1, 0))
		for m in t.mats:
			if S.size():
				m.set_shader_parameter("sonda", S)
			m.set_shader_parameter("t_reflexo", c)
			m.set_shader_parameter("reflete", Vector3(0, mundo.nivel_do_reflexo(), 1))

func quadro(dt: float, p: Vector3) -> void:
	for t in lista:
		if t.caido > 0:
			t.caido -= dt
			t.va += dt * 16
			t.a = minf(1.5, t.a + t.va * dt)
		else:
			t.a = maxf(0, t.a - dt * 2.4)
			t.va = 0.0
			var d := angle_difference(t.o.rotation.y, atan2(p.x - t.o.position.x, p.z - t.o.position.z))
			if absf(d) > 0.004:
				t.o.rotation.y += d * minf(1, dt * 1.5)
		t.q.rotation.x = -t.a

## o alvo em pé no caminho da linha: { t, alvo, cabeca } ou vazio. folga alarga o alvo, para a mira que ajuda
func no_caminho(o: Vector3, d: Vector3, longe: float, folga := 0.0) -> Dictionary:
	var m := {}
	for a in lista:
		if a.caido > 0:
			continue
		var w := a.o.position
		var n := Vector2(sin(a.o.rotation.y), cos(a.o.rotation.y))
		var k := d.x * n.x + d.z * n.y
		if absf(k) < 1e-3:
			continue
		var t := ((w.x - o.x) * n.x + (w.z - o.z) * n.y) / k
		if t < 0.3 or t > longe or (not m.is_empty() and t > m.t):
			continue
		var x := o + d * t - w
		x.y -= 0.05
		var l := x.x * n.y - x.z * n.x
		if (absf(l) < 0.25 + folga and x.y > -folga and x.y < 1.5) or Vector2(l, x.y - 1.65).length() < 0.14 + folga:
			m = {t = t, alvo = a, cabeca = x.y > 1.52}
	return m

func derruba(a: Alvo) -> void:
	a.caido = 4.5
	a.va = 3.0

## a silhueta recortada em chapa, com 12 milímetros de grossura
static func _placa() -> ArrayMesh:
	var P := PackedVector2Array([Vector2(-0.23, 0), Vector2(0.23, 0), Vector2(0.25, 1.28)])
	for i in range(1, 9):
		P.append(Vector2(0.25, 1.28).bezier_interpolate(Vector2(0.243, 1.393), Vector2(0.19, 1.467), Vector2(0.09, 1.5), i / 8.0))
	P.append(Vector2(0.08, 1.54))
	for i in 22:
		var g := lerpf(-0.95, PI + 0.95, i / 21.0)
		P.append(Vector2(cos(g) * 0.13, 1.65 + sin(g) * 0.13))
	P.append(Vector2(-0.08, 1.54))
	for i in range(8, 0, -1):
		P.append(Vector2(-0.25, 1.28).bezier_interpolate(Vector2(-0.243, 1.393), Vector2(-0.19, 1.467), Vector2(-0.09, 1.5), i / 8.0))
	P.append(Vector2(-0.25, 1.28))
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var ix := Geometry2D.triangulate_polygon(P)
	for z in [0.012, 0.0]:
		st.set_normal(Vector3(0, 0, 1 if z > 0 else -1))
		for i in range(0, ix.size(), 3):
			var T := [ix[i], ix[i + 1], ix[i + 2]]
			var horario := (P[T[1]] - P[T[0]]).cross(P[T[2]] - P[T[0]]) < 0
			if horario != (z > 0):
				T = [T[0], T[2], T[1]]
			for k in T:
				st.add_vertex(Vector3(P[k].x, P[k].y, z))
	for i in P.size():
		var a := P[i]
		var b := P[(i + 1) % P.size()]
		var e := (b - a).normalized()
		st.set_normal(Vector3(e.y, -e.x, 0))
		for k in [[a, 0.012], [a, 0.0], [b, 0.0], [a, 0.012], [b, 0.0], [b, 0.012]]:
			st.add_vertex(Vector3(k[0].x, k[0].y, k[1]))
	return st.commit()
