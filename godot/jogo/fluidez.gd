class_name Fluidez
extends Node
# Mantém o jogo liso: mede o tempo dos quadros e, se o aparelho não acompanha, baixa a nitidez aos poucos; sobrando folga, sobe de novo.
# Se nem assim os quadros cheios se sustentam, fica na metade deles, firme, e o aparelho lembra disso na próxima vez.
# O ritmo é sempre o da tela ou a metade dele (60 e 30, 90 e 45, 120 e 60): fora disso a imagem anda aos trancos.
var perfil: Perfil
var nv: Dictionary
var ligada := false
var escala := 1.0
var _de := 0.4
var _ate := 1.0
var _teto := 1.0
var _s := 0.0
var _n := 0
var _ruins := 0
var _boas := 0
var _espera := 1.5
var _subiu := false
var _volta := 0.0
var _antes := 0
var _alvo := 1.0 / 60

func acerta() -> void:
	var z: float = perfil.aj.nitidez
	_ate = clampf(nv.maior * z, 0.4, 1.3)
	_de = clampf(nv.escala * z * 0.66, 0.36, _ate)
	escala = clampf(nv.escala * z, _de, _ate)
	_teto = _ate
	_poe()
	quadros()
	_zera(1.5)

static func tela() -> int:
	var r := roundi(DisplayServer.screen_get_refresh_rate())
	return r if r >= 48 else 60

func cheio() -> bool:
	return not perfil.lento and (perfil.aj.quadros == 2 or (perfil.aj.quadros == 0 and tela() <= 100))

func quadros() -> void:
	var r := tela()
	Engine.max_fps = 0 if cheio() else roundi(r / 2.0) # cheio: quem dá o ritmo é a própria tela
	_alvo = (1.0 if cheio() else 2.0) / r

func _zera(espera: float) -> void:
	_s = 0.0
	_n = 0
	_ruins = 0
	_boas = 0
	_espera = espera

func _poe() -> void:
	get_viewport().scaling_3d_scale = snappedf(escala, 0.01)

func _process(_d: float) -> void:
	var t := Time.get_ticks_usec()
	var dt := (t - _antes) / 1e6
	_antes = t
	if not ligada:
		return
	if _espera > 0:
		_espera -= dt
		return
	if dt > 0.25: # o aparelho parou para outra coisa
		return
	_volta = maxf(0, _volta - dt)
	if _volta <= 0:
		_teto = _ate
	_s += dt
	_n += 1
	if _s < 0.5:
		return
	var media := _s / _n
	_s = 0.0
	_n = 0
	if media > _alvo * 1.14:
		_boas = 0
		_ruins += 1
		if _subiu: # a última subida foi demais: não tenta de novo por um minuto e meio
			_teto = maxf(_de, escala - 0.05)
			_volta = 90.0
			_subiu = false
			_ruins = 2
		if _ruins >= 2:
			if escala > _de + 0.005:
				escala = maxf(_de, escala * clampf(sqrt(_alvo / media), 0.8, 0.96))
				_poe()
				_ruins = 0
				_espera = 0.3
			elif _ruins >= 6 and cheio() and perfil.aj.quadros == 0: # quem pediu os quadros cheios nos ajustes fica com eles
				perfil.lento = true
				perfil.guarda()
				acerta()
	elif media < _alvo * 1.05:
		_ruins = 0
		_boas += 1
		if _boas > 4:
			_subiu = false
		if _boas >= 10 and escala < _teto - 0.01:
			escala = minf(_teto, escala + 0.05)
			_poe()
			_boas = 0
			_subiu = true
			_espera = 0.2
