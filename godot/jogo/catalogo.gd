class_name Catalogo
# O que cada arma aceita em cada encaixe, onde a peça entra e o que ela muda. Medidas em milímetros, no espaço da arma (cano em y=0, z=0).
# Item: p = peças [nome, lugar, opções]; tira = peças da arma que saem; o resto são os efeitos. O item "" é sempre o que vem de fábrica.
const ENCAIXES := [["mira", "Mira"], ["boca", "Boca"], ["cano", "Cano"], ["baixo", "Inferior"], ["pente", "Carregador"], ["coronha", "Coronha"], ["lado", "Lateral"], ["extra", "Extra"]]

const LUNETA_M4 := ["Luneta", "Gravação da luneta", "Pivô da luneta", "Base da luneta", "Alavancas da luneta", "Miras da luneta", "Lentes da luneta"]
const LASER_M4 := ["Laser PEQ-15", "Botões do laser", "Lentes do laser", "Garra do laser"]
const LANTERNA_M4 := ["Lanterna", "Recartilho da lanterna", "Botão da lanterna", "Lente da lanterna"]
const PUNHO_M4 := ["Punho vertical", "Travas do punho"]
const RIS_M4 := ["Trilho RIS II", "Trilho de baixo", "Base do trilho", "Parafusos do trilho", "Porca do cano", "Base da massa", "Massa de mira", "Cano", "Bloco de gases", "Arruela"]
const LUNETA_AWM := ["Luneta", "Borracha da ocular", "Torre lateral", "Foco lateral", "Lentes", "Torre de elevação", "Anel de zoom"]

## o que não depende da arma. coice, abre (espalhamento sem mirar), mirar (tempo para mirar), anda e recarga são multiplicadores
const PECAS := {
	# miras
	m_ponto = {nome = "Ponto vermelho", mirar = 0.92},
	m_russa = {nome = "Ponto vermelho largo", mirar = 0.94},
	m_holo = {nome = "Holográfica", mirar = 0.96},
	m_hibrida = {nome = "Híbrida 1x / 3x", mirar = 1.12},
	m_4x = {nome = "Óptica 4x", mirar = 1.1},
	m_2x = {nome = "Óptica 2x", mirar = 1.04},
	m_pso = {nome = "PSO-1 4x", mirar = 1.12},
	m_lpvo = {nome = "Variável 1-6x", mirar = 1.16},
	m_6x = {nome = "Luneta 6x", mirar = 1.2},
	m_p6x = {nome = "Luneta 6x", mirar = 0.88},
	m_p8x = {nome = "Luneta 8x", mirar = 1.04},
	m_p12x = {nome = "Luneta 12x", mirar = 1.16},
	m_p416 = {nome = "Variável 4-16x", mirar = 1.14},
	m_termica = {nome = "Térmica 6x", mirar = 1.18},
	m_alca = {nome = "Alça de transporte", mirar = 0.9},
	m_anel = {nome = "Alça em anel", mirar = 0.92},
	m_mini = {nome = "Ponto vermelho micro", mirar = 0.95},
	# bocas
	c_comp = {nome = "Compensador", coice = 0.86},
	c_freio = {nome = "Freio de boca", coice = 0.76, mirar = 1.05, alto = 1.15},
	c_sup = {nome = "Supressor tático", calado = 0.42, coice = 0.93, mirar = 1.08},
	c_pbs = {nome = "Supressor PBS-1", calado = 0.4, coice = 0.92, mirar = 1.1},
	c_sup762 = {nome = "Supressor 7,62", calado = 0.46, coice = 0.9, mirar = 1.12},
	c_sup9 = {nome = "Supressor 9 mm", calado = 0.32, coice = 0.94, mirar = 1.06},
	c_sup45 = {nome = "Supressor .45", calado = 0.32, coice = 0.93, mirar = 1.07},
	c_sup338 = {nome = "Supressor tático", calado = 0.5, coice = 0.92, mirar = 1.08},
	c_supesc = {nome = "Supressor de escopeta", calado = 0.48, coice = 0.92, mirar = 1.12},
	c_suppis = {nome = "Supressor 9 mm", calado = 0.32, coice = 0.93, mirar = 1.06},
	c_compsmg = {nome = "Compensador", coice = 0.84},
	c_comppis = {nome = "Compensador", coice = 0.78},
	c_choke = {nome = "Choke apertado", chumbo = 0.6},
	c_breacher = {nome = "Boca de arrombamento", chumbo = 1.12, coice = 0.88},
	# de baixo
	i_vert = {nome = "Empunhadura vertical", coice = 0.86, mao = "punho"},
	i_ang = {nome = "Empunhadura angular", mirar = 0.88, coice = 0.94, mao = "angular"},
	i_stop = {nome = "Apoio de mão", mirar = 0.93, abre = 0.92, mao = "stop"},
	i_bipe = {nome = "Bipé", bipe = true, mirar = 1.06},
	i_gp = {nome = "Lança-granadas GP-25", granada = true, mirar = 1.16, anda = 0.97, mao = "lanca"},
	i_m203 = {nome = "Lança-granadas M203", granada = true, mirar = 1.16, anda = 0.97, mao = "lanca"},
	i_eglm = {nome = "Lança-granadas 40 mm", granada = true, mirar = 1.16, anda = 0.97, mao = "lanca"},
	# do lado
	l_laser = {nome = "Laser", abre = 0.62, laser = true},
	l_lanterna = {nome = "Lanterna tática", lanterna = true},
	l_ambos = {nome = "Laser e lanterna", abre = 0.62, laser = true, lanterna = true, mirar = 1.03},
}

const ARMAS := {
	akm = {
		trilho = [-125, 46], base = ["b_ak", [0, 0, 0]], onde_baixo = [78, -45], calco = "b_baixo", onde_lado = [84, -10, 34], calco_lado = "b_lado", ponta = 357, tira_boca = ["Freio de boca"], mao = [85, -22],
		mira = {"" = {nome = "Mira de ferro"}, m_russa = {}, m_holo = {}, m_4x = {}, m_pso = {p = [["m_pso", [-120, 34, 0]]], alt = [-120, 80]}},
		boca = {"" = {nome = "Quebra-chamas"}, c_comp = {}, c_freio = {}, c_pbs = {}},
		cano = {"" = {nome = "Padrão 415 mm"},
			curto = {nome = "Curto", p = [["k_ak_curto", [0, 0, 0]]], tira = ["Cano", "Vareta", "Bloco da massa", "Massa de mira", "Bloco de gases"], boca = 262, mirar = 0.84, abre = 1.15, coice = 1.12},
			longo = {nome = "Longo e pesado", p = [["k_ak_longo", [0, 0, 0]]], boca = 450, coice = 0.84, mirar = 1.12, abre = 1.05}},
		baixo = {"" = {nome = "Só o guarda-mão"}, i_vert = {}, i_ang = {}, i_bipe = {}, i_gp = {}},
		pente = {"" = {nome = "30 tiros"}, p_ak_45 = {nome = "Estendido 45", tiros = 45, recarga = 0.92, mirar = 1.04}, p_ak_tambor = {nome = "Tambor 75", tiros = 75, recarga = 0.76, mirar = 1.12, anda = 0.96}, p_ak_tat = {nome = "Rápido 30", tiros = 30, recarga = 1.22}},
		coronha = {"" = {nome = "Madeira fixa"}, s_ak_dobra = {nome = "Dobrável de aço", mirar = 0.88, coice = 1.1}, s_ak_tat = {nome = "Tática retrátil", mirar = 0.94, coice = 0.92}},
		tira_coronha = ["Coronha", "Chapa da soleira", "Portinhola da soleira", "Espiga da coronha", "Argola da coronha"],
		lado = {"" = {nome = "Nada"}, l_laser = {}, l_lanterna = {}, l_ambos = {}},
	},
	m4a1mk2 = {
		trilho = [-62, 31], onde_baixo = [209, -26], onde_lado = [252, 0, 28], ponta = 333, tira_boca = ["Quebra-chama"], tira_mira = LUNETA_M4, tira_baixo = PUNHO_M4, mao = [208, -75],
		mira = {"" = {nome = "Luneta 4x"}, m_alca = {p = [["m_alca", [-62, 31, 0]], ["m_massa_alta", [299, 31, 0]]], tira = ["Massa de mira", "Base da massa", "Alça de mira", "Base da alça"], alt = [-120, 80]}, m_ponto = {}, m_holo = {}, m_4x = {}, m_lpvo = {}, m_hibrida = {}},
		boca = {"" = {nome = "Quebra-chamas A2"}, c_comp = {}, c_freio = {}, c_sup = {}},
		cano = {"" = {nome = "Padrão 14,5 pol"},
			curto = {nome = "Curto 10,3 pol", p = [["k_m4_curto", [0, 0, 0]]], tira = RIS_M4, boca = 226, onde_baixo = [148, -26], lado = [140, 0, 28], massa = 192, mirar = 0.84, abre = 1.15, coice = 1.1, solta = true},
			longo = {nome = "Longo 20 pol", p = [["k_m4_longo", [0, 0, 0]]], tira = ["Arruela"], boca = 472, coice = 0.86, mirar = 1.12, abre = 1.06}},
		baixo = {"" = {nome = "Empunhadura vertical", coice = 1.0}, i_ang = {em = [150, -26]}, i_stop = {em = [190, -26]}, i_m203 = {em = [106, -26]}, nada = {nome = "Nada", mirar = 0.95, coice = 1.12, mao = "guarda"}},
		pente = {"" = {nome = "STANAG 30"}, p_556_jan = {nome = "Polímero 30, com janela", tiros = 30, recarga = 1.14}, p_556_60 = {nome = "Estendido 60", tiros = 60, recarga = 0.86, mirar = 1.06}, p_556_tambor = {nome = "Tambor duplo 100", tiros = 100, recarga = 0.7, mirar = 1.16, anda = 0.95}},
		coronha = {"" = {nome = "Retrátil"}, s_m4_fixa = {nome = "Fixa longa", mirar = 1.08, coice = 0.86}, s_m4_leve = {nome = "Ultraleve", mirar = 0.88, coice = 1.08}},
		tira_coronha = ["Coronha", "Tampas da coronha", "Soleira", "Alavanca da coronha"],
		lado = {"" = {nome = "Laser e lanterna", abre = 0.62, laser = true, lanterna = true}, l_laser = {fabrica = true, tira = LANTERNA_M4}, l_lanterna = {fabrica = true, tira = LASER_M4}, nada = {nome = "Nada", mirar = 0.97, tira = LASER_M4 + LANTERNA_M4}},
	},
	scarl = {
		trilho = [-62, 43], pente_dx = 17.4, onde_baixo = [125, -35], onde_lado = [140, 3, 26], ponta = 345, tira_boca = ["Quebra-chama"], tira_mira = ["Massa de mira", "Alça de mira"], mao = [125, -30],
		mira = {"" = {nome = "Ferro rebatível"}, m_ponto = {}, m_holo = {}, m_4x = {}, m_hibrida = {}},
		boca = {"" = {nome = "Quebra-chamas"}, c_comp = {}, c_freio = {}, c_sup = {}},
		cano = {"" = {nome = "Padrão 14 pol"},
			curto = {nome = "Curto 10 pol", p = [["k_scar_curto", [0, 0, 0]]], tira = ["Cano"], boca = 244, mirar = 0.84, abre = 1.15, coice = 1.1},
			longo = {nome = "Longo 18 pol", p = [["k_scar_longo", [0, 0, 0]]], boca = 447, coice = 0.86, mirar = 1.12, abre = 1.05}},
		baixo = {"" = {nome = "Trilho livre"}, i_vert = {}, i_ang = {}, i_eglm = {em = [118, -35]}},
		pente = {"" = {nome = "STANAG 30"}, p_556_60 = {nome = "Estendido 60", tiros = 60, recarga = 0.86, mirar = 1.06}},
		coronha = {"" = {nome = "Dobrável com apoio"}, s_scar_m4 = {nome = "Adaptador retrátil", mirar = 0.9, coice = 1.05}},
		tira_coronha = ["Coronha", "Botões da coronha", "Apoio de rosto", "Bota da coronha", "Soleira", "Placa da dobradiça", "Eixo da dobradiça"],
		lado = {"" = {nome = "Nada"}, l_laser = {}, l_lanterna = {}, l_ambos = {}},
	},
	parafal = {
		trilho = [-132, 41], base = ["b_fal", [0, 0, 0]], onde_baixo = [132, -37], calco = "b_baixo", onde_lado = [130, 5, 33], calco_lado = "b_lado", ponta = 428, tira_boca = ["Quebra-chama", "Mola do quebra-chama"], mao = [120, -28],
		mira = {"" = {nome = "Mira de ferro"}, m_ponto = {}, m_4x = {}, m_6x = {}},
		boca = {"" = {nome = "Quebra-chamas longo"}, c_freio = {}, c_sup762 = {}},
		cano = {"" = {nome = "Padrão 533 mm"},
			curto = {nome = "Curto 436 mm", p = [["k_fal_curto", [0, 0, 0]]], tira = ["Cano"], boca = 335, mirar = 0.86, abre = 1.14, coice = 1.1},
			pesado = {nome = "Pesado", p = [["k_fal_pesado", [0, 0, 0]]], coice = 0.8, mirar = 1.12, abre = 1.05}},
		baixo = {"" = {nome = "Só o guarda-mão"}, i_vert = {}, i_ang = {}, i_bipe = {}},
		pente = {"" = {nome = "20 tiros"}, p_fal_30 = {nome = "Estendido 30", tiros = 30, recarga = 0.92, mirar = 1.04}, p_fal_tambor = {nome = "Tambor 50", tiros = 50, recarga = 0.76, mirar = 1.12, anda = 0.96}},
		coronha = {"" = {nome = "Dobrável"}, s_fal_fixa = {nome = "Fixa de polímero", coice = 0.84, mirar = 1.08}, s_fal_tat = {nome = "Tática ajustável", coice = 0.92, mirar = 0.96}},
		tira_coronha = ["Suporte da coronha", "Tubos da coronha", "Capa da coronha", "Soleira", "Argola traseira", "Dobradiça", "Botão da dobradiça", "Pino da coronha"],
		lado = {"" = {nome = "Nada"}, l_laser = {}, l_lanterna = {}, l_ambos = {}},
	},
	mp5a3 = {
		trilho = [-304, 54], base = ["b_mp5", [0, 0, 0]], onde_baixo = [-138, -44], calco = "b_baixo", onde_lado = [-134, -8, 35], calco_lado = "b_lado", ponta = -16, tira_boca = [], mao = [-140, -34],
		mira = {"" = {nome = "Mira de ferro"}, m_ponto = {}, m_holo = {}, m_2x = {}},
		boca = {"" = {nome = "Boca padrão"}, c_compsmg = {}, c_sup9 = {}},
		cano = {"" = {nome = "Padrão"},
			sd = {nome = "Silenciado integral", p = [["k_mp5_sd", [0, 0, 0]]], tira = ["Cano", "Guarda-mão", "Pino do guarda-mão"], boca = 68, fecha = "boca", calado = 0.28, coice = 0.9, mirar = 1.04},
			curto = {nome = "Curto", p = [["k_mp5_curto", [0, 0, 0]]], tira = ["Cano"], boca = -44, mirar = 0.84, abre = 1.12, coice = 1.08}},
		baixo = {"" = {nome = "Guarda-mão padrão"}, i_vert = {}, i_ang = {}, i_mp5_lan = {nome = "Guarda-mão com lanterna", p = [["i_mp5_lan", [0, 0, 0]]], tira = ["Guarda-mão", "Pino do guarda-mão"], lanterna = true, foco = "i_mp5_lan", nao_com = ["cano", "sd"]}},
		pente = {"" = {nome = "30 tiros"}, p_mp5_45 = {nome = "Estendido 45", tiros = 45, recarga = 0.9, mirar = 1.05}, p_mp5_tambor = {nome = "Tambor 50", tiros = 50, recarga = 0.78, mirar = 1.1}, p_mp5_15 = {nome = "Curto 15", tiros = 15, recarga = 1.24, mirar = 0.92}},
		coronha = {"" = {nome = "Retrátil"}, s_mp5_fixa = {nome = "Fixa", coice = 0.84, mirar = 1.06, tira = ["Tampa traseira", "Argola traseira"]}, s_mp5_tampa = {nome = "Sem coronha", mirar = 0.8, coice = 1.25, tira = ["Tampa traseira", "Argola traseira"]}},
		tira_coronha = ["Hastes da coronha", "Suporte da soleira", "Soleira", "Trava da coronha", "Guias da coronha"],
		lado = {"" = {nome = "Nada"}, l_laser = {}, l_lanterna = {}, l_ambos = {}},
	},
	ump45 = {
		trilho = [-256, 44], onde_baixo = [-124, -45], calco = "b_baixo", onde_lado = [-116, -20, 29], calco_lado = "b_lado", ponta = -16, tira_boca = [], mao = [-120, -30],
		mira = {"" = {nome = "Mira de ferro"}, m_ponto = {}, m_holo = {}, m_2x = {}},
		boca = {"" = {nome = "Boca padrão"}, c_compsmg = {}, c_sup45 = {}},
		baixo = {"" = {nome = "Só o guarda-mão"}, i_vert = {}, i_ang = {}, i_stop = {}},
		pente = {"" = {nome = "25 tiros"}, p_ump_35 = {nome = "Estendido 35", tiros = 35, recarga = 0.9, mirar = 1.05}, p_ump_9 = {nome = "Conversão 9 mm, 30", tiros = 30, coice = 0.8, cad = 0.9, calibre = "9 mm"}},
		lado = {"" = {nome = "Nada"}, l_laser = {}, l_lanterna = {}, l_ambos = {}},
	},
	awm = {
		trilho = [0, 63], ponta = 632, tira_boca = ["Freio de boca"], tira_mira = LUNETA_AWM, mao = [60, -48],
		mira = {"" = {nome = "Luneta 7x"}, m_p6x = {}, m_p8x = {}, m_p12x = {}, m_p416 = {}, m_termica = {}},
		boca = {"" = {nome = "Freio de boca"}, c_sup338 = {}},
		cano = {"" = {nome = "Padrão 660 mm"},
			fluted = {nome = "Ranhurado", p = [["k_awm_fluted", [0, 0, 0]]], tira = ["Cano"], mirar = 0.88, coice = 1.05},
			pesado = {nome = "Pesado", p = [["k_awm_pesado", [0, 0, 0]]], tira = ["Cano"], coice = 0.8, mirar = 1.1, anda = 0.97}},
		pente = {"" = {nome = "5 tiros"}, p_awm_10 = {nome = "Estendido 10", tiros = 10, recarga = 0.88, mirar = 1.04}},
		coronha = {"" = {nome = "Polegar fixo"}, s_awm_dobra = {nome = "Dobrável, apoio regulável", mirar = 0.9, coice = 0.96}},
		tira_coronha = ["Coronha<-262", "Parafusos da coronha<-262", "Calços da soleira", "Soleira de borracha", "Botão do apoio", "Apoio de rosto", "Hastes do apoio", "Monopé", "Argolas da bandoleira<-262"],
	},
	rem870 = {
		trilho = [-112, 29], base = ["b_esc", [0, 0, 0]], onde_baixo = [170, -59], calco = "b_baixo", pai_baixo = "eixo_telha", onde_lado = [264, -27.6, 23.4], calco_lado = "b_tubo", ponta = 448, tira_boca = [], mao = [168, -50],
		mira = {"" = {nome = "Massa simples"}, m_anel = {p = [["m_anel", [-150, 19, 0]]], alt = [-150, 32], massa_esc = true}, m_ponto = {}, m_holo = {}},
		boca = {"" = {nome = "Boca lisa"}, c_choke = {}, c_breacher = {}, c_supesc = {}},
		cano = {"" = {nome = "Padrão 18,5 pol"},
			curto = {nome = "Curto 14 pol", p = [["k_esc_curto", [0, 0, 0]]], tira = ["Cano", "Base da massa", "Massa de mira"], boca = 334, mirar = 0.84, chumbo = 1.2, coice = 1.1},
			longo = {nome = "Longo 26 pol", p = [["k_esc_longo", [0, 0, 0]]], tira = ["Cano", "Base da massa", "Massa de mira"], boca = 640, mirar = 1.14, chumbo = 0.8, coice = 0.9}},
		baixo = {"" = {nome = "Telha padrão"}, i_esc_mad = {nome = "Telha de madeira", p = [["i_esc_mad", [0, 0, 0], {pai = "eixo_telha"}]], telha = true, coice = 0.95}, i_esc_tat = {nome = "Telha com lanterna", p = [["i_esc_tat", [0, 0, 0], {pai = "eixo_telha"}]], telha = true, lanterna = true, foco = "i_esc_tat"}, i_vert = {}},
		pente = {"" = {nome = "Tubo de 7"}, p_esc_4 = {nome = "Tubo de 4", tiros = 4, mirar = 0.88, p = [["p_esc_4", [0, 0, 0]]], tira = ["Tampa do tubo", "Argola dianteira"]}, p_esc_8 = {nome = "Estendido de 8", tiros = 8, mirar = 1.05, p = [["p_esc_8", [0, 0, 0]]], tira = ["Tampa do tubo", "Argola dianteira"], nao_com = ["cano", "curto"]}},
		coronha = {"" = {nome = "Fixa de polímero"}, s_esc_mad = {nome = "Madeira clássica", coice = 0.94}, s_esc_tat = {nome = "Tática retrátil", mirar = 0.92}, s_esc_punho = {nome = "Só o punho", mirar = 0.78, coice = 1.4}},
		tira_coronha = ["Coronha", "Soleira de borracha", "Argola traseira"],
		lado = {"" = {nome = "Nada"}, l_cartuchos = {nome = "Porta-cartuchos", p = [["l_cartuchos", [0, 0, 0]]], recarga = 1.3}, l_laser = {}},
	},
	glock17 = {
		trilho = [-146, 13], onde_baixo = [-28, -27], base = ["b_pis", [0, 0, 0], {pai = "eixo_ferrolho"}], pai_mira = "eixo_ferrolho", ponta = 0, tira_boca = [], pai_boca = "eixo_cano", mao = [-140, -75],
		mira = {"" = {nome = "Ferro com trítio"}, m_mini = {}},
		boca = {"" = {nome = "Boca padrão"}, c_comppis = {pai = ""}, c_suppis = {}},
		baixo = {"" = {nome = "Trilho livre"}, l_lanpis = {nome = "Lanterna de pistola", p = [["l_lanpis", [-28, -27, 0]]], lanterna = true, foco = "l_lanpis"}, l_laspis = {nome = "Laser", p = [["l_laspis", [-28, -27, 0]]], laser = true, foco = "l_laspis", abre = 0.62}},
		pente = {"" = {nome = "17 tiros"}, p_gl_33 = {nome = "Estendido 33", tiros = 33, recarga = 0.92, mirar = 1.04}, p_gl_tambor = {nome = "Tambor 50", tiros = 50, recarga = 0.76, mirar = 1.12}},
		coronha = {"" = {nome = "Sem coronha"}, s_pis_ronin = {nome = "Coronha adaptadora", coice = 0.7, mirar = 1.12, abre = 0.85}},
		tira_coronha = [],
		extra = {"" = {nome = "Punho padrão"}, x_funil = {nome = "Funil do punho", p = [["x_funil", [0, 0, 0]]], recarga = 1.2}},
	},
}

## os encaixes que a arma tem, na ordem da tela
static func encaixes(id: String) -> Array:
	return ENCAIXES.filter(func(e): return ARMAS.has(id) and ARMAS[id].has(e[0]) and ARMAS[id][e[0]] is Dictionary)

## um item já com o que é comum a todas as armas
static func item(id: String, onde: String, qual: String) -> Dictionary:
	var L: Dictionary = ARMAS[id][onde]
	var d: Dictionary = (PECAS.get(qual, {}) as Dictionary).duplicate()
	d.merge(L.get(qual, L[""]), true)
	d.id = qual if L.has(qual) else ""
	return d

## deixa só o que existe e pode andar junto. novo: o encaixe que a pessoa acabou de mexer, que tem a preferência
static func arruma(id: String, q: Dictionary, novo := "") -> Dictionary:
	var r := {}
	if not ARMAS.has(id):
		return r
	for e in encaixes(id):
		var x: String = q.get(e[0], "")
		if x and ARMAS[id][e[0]].has(x):
			r[e[0]] = x
	for k in r.keys():
		if not r.has(k):
			continue
		var d := item(id, k, r[k])
		if d.has("nao_com") and r.get(d.nao_com[0], "") == d.nao_com[1]:
			r.erase(k if novo == d.nao_com[0] else d.nao_com[0])
		if d.has("fecha"):
			r.erase(d.fecha if novo != d.fecha else k)
	return r

const MULT := ["coice", "abre", "mirar", "anda", "recarga", "chumbo", "cad", "alto"]
## soma dos efeitos: multiplicadores se multiplicam, o resto é do último que mexer
static func efeitos(id: String, q: Dictionary) -> Dictionary:
	var e := {calado = 0.0, tiros = 0}
	for k in MULT:
		e[k] = 1.0
	for s in encaixes(id):
		var d := item(id, s[0], q.get(s[0], ""))
		for k in MULT:
			e[k] *= d.get(k, 1.0)
		for k in ["calado", "tiros", "laser", "lanterna", "bipe", "granada", "calibre"]:
			if d.get(k):
				e[k] = d[k]
	return e

## o que muda, em poucas palavras: [texto, é bom]
static func diz(d: Dictionary) -> Array:
	var L := []
	if d.get("tiros"):
		L.append(["%d tiros" % d.tiros, true])
	if d.get("calado"):
		L.append(["Tiro abafado, sem clarão", true])
	if d.get("granada"):
		L.append(["Lança granada de 40 mm", true])
	if d.get("laser"):
		L.append(["Mostra onde vai pegar", true])
	if d.get("lanterna"):
		L.append(["Ilumina o caminho", true])
	if d.get("bipe"):
		L.append(["Agachado, coice −50%", true])
	for k in [["coice", "Coice"], ["abre", "Dispersão"], ["chumbo", "Abertura do chumbo"], ["mirar", "Tempo de mirar"]]:
		var v := roundi((float(d.get(k[0], 1.0)) - 1) * 100)
		if v:
			L.append(["%s %s%d%%" % [k[1], "+" if v > 0 else "−", absi(v)], v < 0])
	for k in [["recarga", "Recarga"], ["anda", "Passo"]]:
		var v := roundi((float(d.get(k[0], 1.0)) - 1) * 100)
		if v:
			L.append(["%s %s%d%%" % [k[1], "+" if v > 0 else "−", absi(v)], v > 0])
	if d.get("cad"):
		L.append(["Cadência +%d%%" % roundi((1.0 / d.cad - 1) * 100), true])
	return L
