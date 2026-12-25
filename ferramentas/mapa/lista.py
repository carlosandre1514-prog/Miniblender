"""Junta as texturas do mapa em pacotes e escreve a lista dos arquivos do jogo, com tamanhos para a barra de progresso.
python3 -I lista.py pasta-das-ktx2 pasta-do-jogo"""
import json, os, re, sys
K, R = sys.argv[1:3]; D = R + '/dados'; J = json.load(open(D + '/mapa.json')); A = {}
for b in J['blocos']: A[b['m']] = A.get(b['m'], 0) + b['i'] + 4000
# primeiro a cor, depois o relevo e por fim a aspereza; em cada grupo, as superfícies maiores antes
T = sorted(([int(m[1]), m[2]] for f in os.listdir(K) if (m := re.match(r'(\d+)_(\w+)\.ktx2$', f))), key=lambda t: (['cor', 'normal', 'orm'].index(t[1]), -A.get(t[0], 0)))
L = {'texturas': [], 'nomes': {}}; pac = [bytearray()]
for i, s in T:
    b = open(f'{K}/{i:02d}_{s}.ktx2', 'rb').read()
    if len(pac[-1]) + len(b) > 5_000_000: pac.append(bytearray())
    L['texturas'].append([i, s, len(pac) - 1, len(pac[-1]), len(b)]); pac[-1] += b; pac[-1] += bytes(-len(pac[-1]) % 8)
for f in os.listdir(D):
    if re.match(r'texturas\d+\.bin$', f): os.remove(f'{D}/{f}')
for k, b in enumerate(pac): open(f'{D}/texturas{k}.bin', 'wb').write(b)
tot = 0
for f in ['mapa.json', 'mapa.bin', 'luz.webp', 'operador.glb', 'bracos.glb', 'm4a1mk2.glb'] + [f'texturas{k}.bin' for k in range(len(pac))]:
    if os.path.exists(f'{D}/{f}'): L['dados/' + f] = os.path.getsize(f'{D}/{f}'); tot += L['dados/' + f]
L['total'] = tot; json.dump(L, open(D + '/lista.json', 'w')); print(len(T), 'texturas em', len(pac), 'pacotes;', round(tot / 1e6, 1), 'MB para entrar')
