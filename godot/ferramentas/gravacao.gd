extends SceneTree
# Escreve, para cada arma, os triângulos dela: lugar no modelo (mm) e lugar na textura, 15 números por triângulo.
# Usado por ferramentas/godot/gravacao.mjs:  godot --headless --path godot --script res://ferramentas/gravacao.gd -- <pasta> <ids…>
func _process(_d: float) -> bool:
	var a := OS.get_cmdline_user_args()
	for id in a.slice(1):
		var c: Node3D = Dados.cena("arma_" + id)
		root.add_child(c)
		c.transform = Transform3D.IDENTITY
		var f := FileAccess.open(a[0].path_join(id + ".tri"), FileAccess.WRITE)
		for o in [c] + c.find_children("*", "MeshInstance3D", true, false):
			if not o is MeshInstance3D:
				continue
			for i in o.mesh.get_surface_count():
				var A: Array = o.mesh.surface_get_arrays(i)
				var d := PackedFloat32Array()
				for k in A[Mesh.ARRAY_INDEX]:
					var p: Vector3 = o.global_transform * A[Mesh.ARRAY_VERTEX][k] * 1000.0
					var u: Vector2 = A[Mesh.ARRAY_TEX_UV][k]
					d.append_array([p.x, p.y, p.z, u.x, u.y])
				f.store_buffer(d.to_byte_array())
		f.close()
	quit()
	return true
