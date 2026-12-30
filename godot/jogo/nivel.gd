class_name Nivel
# Níveis de imagem. Na primeira vez o jogo olha a placa e a memória e escolhe; a pessoa troca nos ajustes quando quiser.
const BAIXO := {id = "baixo", nome = "Baixo", fps = 60, escala = 0.72, maior = 0.95, msaa = 1, sombra = 2048, viva = 0, corta = 0, relevo = 1, arma = 0, anis = 1, lod = 1.7, furos = 40, faiscas = 14, fumaca = 5, folhas = 2, rebates = 2, longe = 150.0, luneta = 384, corpos = 8}
const MEDIO := {id = "medio", nome = "Médio", fps = 60, escala = 0.85, maior = 1.0, msaa = 1, sombra = 2048, viva = 512, corta = 0, relevo = 0, arma = 0, anis = 2, lod = 1.1, furos = 90, faiscas = 24, fumaca = 8, folhas = 3, rebates = 3, longe = 260.0, luneta = 640, corpos = 16}
const ALTO := {id = "alto", nome = "Alto", fps = 60, escala = 1.0, maior = 1.0, msaa = 2, sombra = 4096, viva = 1024, corta = 0, relevo = 0, arma = 0, anis = 3, lod = 0.7, furos = 160, faiscas = 32, fumaca = 10, folhas = 5, rebates = 3, longe = 420.0, luneta = 960, corpos = 24}
const TODOS := {baixo = BAIXO, medio = MEDIO, alto = ALTO}

## nos aparelhos simples a sombra é lida em quatro pontos, e não em nove; antes de abrir o mapa
static func alivia() -> void:
	for n in ["mapa", "mapa_corta", "mapa_vidro", "arma", "arma_brilho", "corpo", "corpo_vidro", "cristal", "gema", "mira", "simples", "capsula"]:
		var s: Shader = load("res://luz/%s.gdshader" % n)
		if "#include" in s.code and not "SOMBRA_LEVE" in s.code:
			var i := s.code.find("#include")
			s.code = s.code.left(i) + "#define SOMBRA_LEVE\n" + s.code.substr(i)
		_aliviados.append(s)
static var _aliviados: Array[Shader] = []

## quanto de detalhe a distância pode tirar, na medida da tela (os números dos níveis valem para 1280 de largura)
static func folga(nv: Dictionary, largura: float) -> float:
	return nv.lod * maxf(1, largura / 1280)

## força da placa pelo nome: 0 fraca, 1 média, 2 forte
static func placa(nome: String) -> int:
	var n := nome.to_lower()
	if "llvmpipe" in n or "swiftshader" in n or "software" in n:
		return 0
	if "immortalis" in n or "xclipse" in n or "apple" in n:
		return 2
	var r := RegEx.new()
	r.compile("mali-g(\\d+)(?:\\s*m[cp](\\d+))?")
	var m := r.search(n)
	if m:
		var g := m.get_string(1).to_int()
		var nucleos := m.get_string(2).to_int() if m.get_string(2) else 2
		if g < 70:
			return 1 if g >= 57 and nucleos >= 4 else 0
		if g < 100:
			return 1 if g >= 77 else 0
		return 2 if g >= 700 else 1 if g >= 610 else 0
	if "mali" in n:
		return 0
	r.compile("adreno[^\\d]*(\\d+)")
	m = r.search(n)
	if m:
		var a := m.get_string(1).to_int()
		return 2 if a >= 730 else 1 if a >= 620 else 0
	if "powervr" in n or "videocore" in n:
		return 0
	if "geforce" in n or "radeon" in n or "rtx" in n or "gtx" in n:
		return 2
	return 1

static func escolhe() -> String:
	var p := placa(RenderingServer.get_video_adapter_name())
	var mem: int = OS.get_memory_info().physical
	if mem > 0:
		p = mini(p, 0 if mem < 3400000000 else 1 if mem < 6500000000 else 2)
	return ["baixo", "medio", "alto"][p]
