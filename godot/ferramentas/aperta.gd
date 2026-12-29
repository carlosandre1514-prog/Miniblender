extends SceneTree
# Deixa os arquivos de malha menores: a cena fica só com os nós e os materiais, e as malhas vão juntas num arquivo .mal, comprimidas de uma
# vez. Quem abre é Dados.cena. monta.gd já chama isto; para apertar cenas prontas: godot --headless --path godot --script res://ferramentas/aperta.gd
const D := "res://dados/"

func _initialize() -> void:
	for f in DirAccess.get_files_at(D):
		if f.ends_with(".scn") and f != "chao.scn" and not FileAccess.file_exists(D + f.replace(".scn", ".mal")):
			var c: Node = (load(D + f) as PackedScene).instantiate()
			cena(c, f)
			c.free()
	quit()

static func cena(c: Node, f: String) -> void:
	var L := []
	var I := PackedByteArray() # todos os índices, lado a lado
	for m: ArrayMesh in Dados.malhas(c):
		var S: Array = m.get("_surfaces")
		var mats := []
		for s: Dictionary in S:
			mats.append(s.get("material"))
			s.erase("material")
			if s.has("index_data"):
				var x: PackedByteArray = s.index_data
				s.index_data = [I.size(), x.size()]
				I.append_array(x)
			if s.has("lods"):
				var q: Array = s.lods
				for i in q.size():
					if q[i] is PackedByteArray:
						var x: PackedByteArray = q[i]
						q[i] = [I.size(), x.size()]
						I.append_array(x)
				s.lods = q
		L.append(S)
		m.clear_surfaces()
		m.set_meta("mats", mats)
	var a := var_to_bytes(L)
	# os bytes baixos de um lado e os altos do outro: assim comprimem muito mais
	var im := Image.create_from_data(2, I.size() / 2, false, Image.FORMAT_L8, I)
	im.rotate_90(CLOCKWISE)
	var b := im.get_data()
	var g := FileAccess.open(D + f.replace(".scn", ".mal"), FileAccess.WRITE)
	var za := a.compress(FileAccess.COMPRESSION_ZSTD)
	var zb := b.compress(FileAccess.COMPRESSION_ZSTD)
	for x in [a.size(), za.size(), b.size(), zb.size()]:
		g.store_32(x)
	g.store_buffer(za)
	g.store_buffer(zb)
	g.close()
	var p := PackedScene.new()
	p.pack(c)
	var e := ResourceSaver.save(p, D + f, ResourceSaver.FLAG_COMPRESS)
	print("%s: %d malhas, %d KB%s" % [f, L.size(), (za.size() + zb.size()) / 1024, "" if e == OK else "  ERRO %d" % e])
