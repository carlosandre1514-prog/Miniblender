class_name Dados
# Leitura dos arquivos do jogo: texturas comprimidas, reflexos e luz. O que é pesado roda fora do laço principal.
const D := "res://dados/"
static var tex := {} # nome -> ImageTexture
static var _im := {}
static var _trava := Mutex.new()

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

## abre várias texturas ao mesmo tempo. lista: [nome, corta]; avisa(feitas) a cada quadro
static func texturas(lista: Array, avisa := Callable()) -> void:
	var falta := lista.filter(func(x): return not tex.has(x[0]))
	if falta.is_empty():
		return
	var g := WorkerThreadPool.add_group_task(func(i: int):
		var im := imagem(falta[i][0], falta[i][1])
		_trava.lock()
		_im[falta[i][0]] = im
		_trava.unlock(), falta.size(), -1, false, "texturas")
	var arv: SceneTree = Engine.get_main_loop()
	while true:
		var fim := WorkerThreadPool.is_group_task_completed(g)
		_trava.lock()
		var prontas := _im
		_im = {}
		_trava.unlock()
		for n in prontas:
			if prontas[n]:
				tex[n] = ImageTexture.create_from_image(prontas[n])
		if avisa.is_valid():
			avisa.call(prontas.size())
		if fim and prontas.is_empty():
			break
		await arv.process_frame
	WorkerThreadPool.wait_for_group_task_completion(g)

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
