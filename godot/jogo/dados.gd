class_name Dados
# Leitura dos arquivos do jogo: texturas comprimidas, reflexos e luz. O que é pesado roda fora do laço principal.
const D := "res://dados/"
static var tex := {} # nome -> ImageTexture
static var _aberto := false

## textura comprimida que o motor abre no formato da placa; nome com barra traz a pasta junto; corta: quantos tamanhos maiores ficam de fora
static func imagem(nome: String, corta := 0) -> Image:
	var im := Image.new()
	if im.load_ktx_from_buffer(FileAccess.get_file_as_bytes(D + ("" if "/" in nome else "tex/") + nome + ".tx")):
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
	await _abre(lista.filter(func(x): return not tex.has(x[0])), func(n: String, im: Image) -> void: tex[n] = ImageTexture.create_from_image(im), avisa)

## abre as imagens em linhas próprias e entrega cada uma, já no laço principal, para `usa`
static func _abre(falta: Array, usa: Callable, avisa: Callable) -> void:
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
				usa.call(n, prontas[n])
		feitas += prontas.size()
		if avisa.is_valid() and prontas.size():
			avisa.call(float(feitas) / falta.size())
		if not vivas and prontas.is_empty():
			break
		await arv.process_frame
	for t in linhas:
		t.wait_to_finish()

## várias texturas do mesmo tamanho empilhadas numa só
static func camadas(lista: Array, corta := 0, avisa := Callable()) -> Texture2DArray:
	var caixa := {}
	await _abre(lista.map(func(n): return [n, corta]), func(n: String, im: Image) -> void: caixa[n] = im, avisa)
	var L: Array[Image] = []
	for n in lista:
		L.append(caixa[n])
	var t := Texture2DArray.new()
	if t.create_from_images(L) != OK:
		push_error("camadas: " + str(lista))
	return t

## um arquivo comprimido por ferramentas/ilha.gd, já aberto
static func aberto(nome: String) -> PackedByteArray:
	var f := FileAccess.open_compressed(D + nome, FileAccess.READ, FileAccess.COMPRESSION_ZSTD)
	return f.get_buffer(f.get_length())

## as malhas de uma cena, cada uma uma vez, sempre na mesma ordem
static func malhas(c: Node) -> Array:
	var foi := {}
	for o: Node in [c] + c.find_children("*", "MeshInstance3D", true, false):
		if o is MeshInstance3D and o.mesh is ArrayMesh:
			foi[o.mesh] = true
	return foi.keys()

## cena guardada em duas partes: os nós com os materiais (.scn) e as malhas comprimidas juntas (.mal, feito por ferramentas/aperta.gd)
static func cena(nome: String) -> Node:
	var p: PackedScene = load(D + nome + ".scn")
	var c := p.instantiate()
	var M := malhas(c)
	if M.is_empty() or M[0].get_surface_count() or not M[0].has_meta("mats"):
		return c
	c.free()
	var f := FileAccess.open(D + nome + ".mal", FileAccess.READ)
	var t := [f.get_32(), f.get_32(), f.get_32(), f.get_32()]
	var L: Array = bytes_to_var(f.get_buffer(t[1]).decompress(t[0], FileAccess.COMPRESSION_ZSTD))
	var im := Image.create_from_data(t[2] / 2, 2, false, Image.FORMAT_L8, f.get_buffer(t[3]).decompress(t[2], FileAccess.COMPRESSION_ZSTD))
	im.rotate_90(COUNTERCLOCKWISE)
	var I := im.get_data()
	for i in M.size():
		var mats: Array = M[i].get_meta("mats")
		for k in L[i].size():
			var s: Dictionary = L[i][k]
			if mats[k]:
				s.material = mats[k]
			if s.has("index_data"):
				s.index_data = I.slice(s.index_data[0], s.index_data[0] + s.index_data[1])
			var q: Array = s.get("lods", [])
			for j in q.size():
				if q[j] is Array:
					q[j] = I.slice(q[j][0], q[j][0] + q[j][1])
		M[i].set("_surfaces", L[i])
	return p.instantiate()

## reflexo de um lugar, já com os tamanhos borrados
static func cubo(nome: String) -> Cubemap:
	var b := FileAccess.get_file_as_bytes(D + ("" if "/" in nome else "luz/") + nome + ".bin")
	var lado := b.decode_u32(0)
	var s := b.slice(8).decompress(b.decode_u32(4), FileAccess.COMPRESSION_ZSTD)
	var um := s.size() / 6
	var L: Array[Image] = []
	for i in 6:
		L.append(Image.create_from_data(lado, lado, true, Image.FORMAT_RGBE9995, s.slice(i * um, (i + 1) * um)))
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
