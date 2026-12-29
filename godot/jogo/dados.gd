class_name Dados
# Leitura dos arquivos do jogo: texturas comprimidas, reflexos e luz. O que é pesado roda fora do laço principal.
const D := "res://dados/"
static var tex := {} # nome -> ImageTexture
static var _aberto := false

## textura comprimida que o motor abre no formato da placa; corta: quantos tamanhos maiores ficam de fora
static func imagem(nome: String, corta := 0) -> Image:
	var im := Image.new()
	if im.load_ktx_from_buffer(FileAccess.get_file_as_bytes(D + "tex/" + nome + ".tx")):
		return null
	if im.get_format() == Image.FORMAT_ASTC_4x4_HDR: # os blocos são os comuns: só o nome do formato veio errado
		im = Image.create_from_data(im.get_width(), im.get_height(), im.has_mipmaps(), Image.FORMAT_ASTC_4x4, im.get_data())
	return menor(im, corta)

static func menor(im: Image, corta: int) -> Image:
	corta = mini(corta, im.get_mipmap_count() - 2)
	if corta <= 0:
		return im
	return Image.create_from_data(im.get_width() >> corta, im.get_height() >> corta, true, im.get_format(), im.get_data().slice(im.get_mipmap_offset(corta)))

## abre várias texturas ao mesmo tempo, em linhas próprias. lista: [nome, corta]; avisa(parte feita, de 0 a 1) a cada quadro
static func texturas(lista: Array, avisa := Callable()) -> void:
	var falta := lista.filter(func(x): return not tex.has(x[0]))
	if falta.is_empty():
		return
	var trava := Mutex.new()
	var caixa := {} # prontas, esperando o laço principal
	var vez := [0]
	if not _aberto: # o leitor de texturas prepara as tabelas dele na primeira vez: isso não pode acontecer em duas linhas juntas
		_aberto = true
		caixa[falta[0][0]] = imagem(falta[0][0], falta[0][1])
		vez[0] = 1
	var abre := func() -> void:
		while true:
			trava.lock()
			var i: int = vez[0]
			vez[0] += 1
			trava.unlock()
			if i >= falta.size():
				return
			var im := imagem(falta[i][0], falta[i][1])
			trava.lock()
			caixa[falta[i][0]] = im
			trava.unlock()
	var linhas: Array[Thread] = []
	for k in mini(falta.size(), clampi(OS.get_processor_count() - 1, 1, 4)):
		var t := Thread.new()
		if t.start(abre) == OK:
			linhas.append(t)
	if linhas.is_empty(): # sem linhas livres: abre aqui mesmo
		abre.call()
	var arv: SceneTree = Engine.get_main_loop()
	var feitas := 0
	while true:
		var vivas := linhas.any(func(t): return t.is_alive())
		trava.lock()
		var prontas := caixa.duplicate()
		caixa.clear()
		trava.unlock()
		for n in prontas:
			if prontas[n]:
				tex[n] = ImageTexture.create_from_image(prontas[n])
		feitas += prontas.size()
		if avisa.is_valid() and prontas.size():
			avisa.call(float(feitas) / falta.size())
		if not vivas and prontas.is_empty():
			break
		await arv.process_frame
	for t in linhas:
		t.wait_to_finish()

## reflexo de um lugar, já com os tamanhos borrados
static func cubo(nome: String) -> Cubemap:
	var f := FileAccess.open_compressed(D + "luz/" + nome + ".bin", FileAccess.READ, FileAccess.COMPRESSION_ZSTD)
	var lado := f.get_32()
	var um := (f.get_length() - 4) / 6
	var L: Array[Image] = []
	for i in 6:
		L.append(Image.create_from_data(lado, lado, true, Image.FORMAT_RGBE9995, f.get_buffer(um)))
	var c := Cubemap.new()
	c.create_from_images(L)
	return c

static func ruido() -> ImageTexture3D:
	var b := FileAccess.get_file_as_bytes(D + "luz/ruido.bin")
	var L: Array[Image] = []
	for z in 32:
		L.append(Image.create_from_data(32, 32, false, Image.FORMAT_RGBA8, b.slice(z * 4096, (z + 1) * 4096)))
	var r := ImageTexture3D.new()
	r.create(Image.FORMAT_RGBA8, 32, 32, 32, false, L)
	return r

static func json(f: String) -> Variant:
	return JSON.parse_string(FileAccess.get_file_as_string(D + f))
