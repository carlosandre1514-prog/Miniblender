extends SceneTree
# Escreve os vértices e triângulos de cada arma do jogo, para ferramentas/acessorios/cortes.py dizer a que peça cada triângulo pertence.
# godot --headless --path godot --script res://ferramentas/malhas_armas.gd -- <pasta de saída>
func _initialize() -> void:
	await process_frame
	var fora := OS.get_cmdline_user_args()[0]
	for id in ["akm", "m4a1mk2", "scarl", "parafal", "mp5a3", "ump45", "awm", "rem870", "glock17"]:
		var c: Node3D = Dados.cena("arma_%s" % id)
		get_root().add_child(c)
		var J := []
		var b := FileAccess.open("%s/%s.bin" % [fora, id], FileAccess.WRITE)
		for o: Node in [c] + c.find_children("*", "", true, false):
			if not o is Node3D:
				continue
			var q := {nome = String(o.name), pai = String(o.get_parent().name), at = [o.global_position.x, o.global_position.y, o.global_position.z], base = o.global_basis.is_equal_approx(Basis.IDENTITY), faixas = []}
			if o is MeshInstance3D:
				for i in o.mesh.get_surface_count():
					var a: Array = o.mesh.surface_get_arrays(i)
					var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
					var I: PackedInt32Array = a[Mesh.ARRAY_INDEX]
					q.faixas.append([v.size(), I.size(), o.mesh.surface_get_material(i).resource_name, o.mesh.surface_get_material(i).shader.resource_path.get_file(), o.mesh.surface_get_format(i)])
					for x in v:
						x = o.global_transform * x
						b.store_float(x.x)
						b.store_float(x.y)
						b.store_float(x.z)
					b.store_buffer(I.to_byte_array())
			J.append(q)
		FileAccess.open("%s/%s.json" % [fora, id], FileAccess.WRITE).store_string(JSON.stringify(J))
	quit()
