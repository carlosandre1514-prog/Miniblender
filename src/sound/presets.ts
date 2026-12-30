/** Catálogo de sons prontos. Os disparos usam a munição, o cano e a cadência de cada arma de verdade. */
import { type Sound, makeSound } from './engine.ts';

export interface SoundPreset {
  id: string;
  nome: string;
  grupo: string;
  nota: string;
  /** o que muda em relação ao som vazio */ som: Record<string, any>;
}
const L: SoundPreset[] = [],
  put = (grupo: string, l: [string, string, string, Record<string, any>][]) => {
    for (const [id, nome, nota, som] of l) L.push({ id, nome, grupo, nota, som });
  };
/** [calibre mm, bala g, comprimento mm, velocidade m/s, pólvora g, cano mm, ação, tiros por minuto] */
type Round = [number, number, number, number, number, number, string, number?];
const gun = ([calibre, bala, comprimento, velocidade, polvora, cano, acao, cadencia = 600]: Round, o: Record<string, any> = {}) => ({
  fonte: 'disparo',
  calibre,
  bala,
  comprimento,
  velocidade,
  polvora,
  cano,
  acao,
  cadencia,
  lugar: 'campo',
  variacoes: 4,
  ...o,
});
const AK: Round = [7.92, 7.9, 26.8, 715, 1.63, 415, 'ak', 600],
  M4: Round = [5.7, 4, 23, 880, 1.7, 368, 'ar', 800],
  GLOCK: Round = [9.02, 7.45, 15, 375, 0.4, 114, 'pistola', 1100],
  AWM: Round = [8.6, 16.2, 43, 915, 6, 686, 'nenhuma'];
put('Tiros', [
  ['ak47', 'Fuzil 7,62×39', '715 m/s, cano de 415 mm: pancada cheia e o transportador batendo', gun(AK)],
  ['ak47rajada', 'Fuzil 7,62×39, rajada', 'Seis tiros a 600 por minuto', gun(AK, { tiros: 6 })],
  ['ak47longe', 'Fuzil 7,62×39 a 300 m', 'De longe: sem agudos, com o eco do campo', gun(AK, { distancia: 300 })],
  ['ak47alvo', 'Fuzil 7,62×39 vindo na sua direção', 'O estalo da bala chega antes do tiro', gun(AK, { distancia: 220, posicao: 'alvo' })],
  ['ak47sala', 'Fuzil 7,62×39 dentro de uma sala', 'A sala segura o grave e devolve tudo', gun(AK, { lugar: 'sala' })],
  ['m4a1', 'Carabina 5,56×45', '880 m/s: mais seca e aguda que o 7,62×39', gun(M4)],
  ['m4a1sup', 'Carabina 5,56×45 com supressor', 'O estalo da bala e a mecânica ficam; a explosão some', gun(M4, { supressor: 1 })],
  ['scarl', 'Fuzil 5,56×45, cadência baixa', '600 tiros por minuto, pancada mais solta', gun([5.7, 4, 23, 870, 1.7, 355, 'ar', 600])],
  ['parafal', 'Fuzil 7,62×51', '840 m/s: coice pesado', gun([7.82, 9.5, 29, 840, 2.9, 533, 'ar', 700])],
  ['pkm', 'Metralhadora 7,62', 'Quatro tiros com a fita correndo', gun([7.92, 9.6, 32, 825, 3.1, 645, 'metralhadora', 650], { tiros: 4 })],
  ['awm', 'Fuzil de precisão .338', '915 m/s: explosão longa e grave', gun(AWM, { lugar: 'montanha' })],
  ['cinquenta', 'Fuzil .50', '12,7×99 mm: a maior carga da lista', gun([12.98, 42, 58, 887, 15, 737, 'nenhuma'], { lugar: 'montanha' })],
  ['mp5', 'Submetralhadora 9 mm', '800 tiros por minuto', gun([9.02, 7.45, 15, 400, 0.4, 225, 'submetralhadora', 800])],
  [
    'mp5sd',
    'Submetralhadora 9 mm com supressor',
    'Bala subsônica: sopro e mecânica',
    gun([9.02, 9.5, 16, 300, 0.28, 225, 'submetralhadora', 800], { supressor: 1 }),
  ],
  ['ump45', 'Submetralhadora .45', 'Bala pesada e lenta', gun([11.5, 14.9, 17, 260, 0.42, 200, 'submetralhadora', 600])],
  ['glock17', 'Pistola 9 mm', 'Cano de 114 mm: estalo curto', gun(GLOCK)],
  ['deagle', 'Pistola pesada .50', '470 m/s, pancada de fuzil num cano curto', gun([12.7, 19.4, 19, 470, 1.95, 152, 'pistola', 700])],
  [
    'revolver',
    'Revólver .357',
    'Sem ciclo mecânico, com sopro na folga do tambor',
    gun([9.07, 10.2, 17, 440, 1, 102, 'nenhuma'], { gas: 1.25 }),
  ],
  ['calibre12', 'Escopeta calibre 12', '32 g de chumbo e 2,3 g de pólvora', gun([18.5, 32, 30, 400, 2.3, 470, 'nenhuma'])],
  ['puma', 'Carabina de alavanca .357', 'Cano de 508 mm', gun([9.07, 10.2, 17, 540, 1, 508, 'nenhuma'])],
]);
put('Mecânica', [
  [
    'recarga_ak',
    'Recarga de fuzil 7,62×39',
    'Tira, põe, puxa e solta o ferrolho',
    { fonte: 'recarga', arma: 'ak', segundos: 2.4, distancia: 0.7 },
  ],
  [
    'recarga_ar',
    'Recarga de fuzil 5,56×45',
    'Alumínio e retém do ferrolho',
    { fonte: 'recarga', arma: 'ar', segundos: 2.1, distancia: 0.7 },
  ],
  [
    'recarga_smg',
    'Recarga de submetralhadora',
    'Peças menores, mais rápidas',
    { fonte: 'recarga', arma: 'submetralhadora', segundos: 2, distancia: 0.7 },
  ],
  [
    'recarga_pistola',
    'Recarga de pistola',
    'Carregador e ferrolho leves',
    { fonte: 'recarga', arma: 'pistola', segundos: 1.7, distancia: 0.6 },
  ],
  [
    'recarga_escopeta',
    'Recarga de escopeta',
    'Quatro cartuchos e a bomba',
    { fonte: 'recarga', arma: 'escopeta', segundos: 3.2, distancia: 0.7 },
  ],
  [
    'recarga_revolver',
    'Recarga de revólver',
    'Tambor gira, abre, fecha e arma o cão',
    { fonte: 'recarga', arma: 'revolver', segundos: 3, distancia: 0.6 },
  ],
  [
    'ferrolho',
    'Ferrolho de sniper',
    'Puxa e empurra',
    { fonte: 'recarga', arma: 'ferrolho', acao: 'engatilhar', segundos: 0.9, distancia: 0.6 },
  ],
  [
    'bomba',
    'Bomba da escopeta',
    'Para trás e para a frente',
    { fonte: 'recarga', arma: 'escopeta', acao: 'engatilhar', segundos: 0.42, distancia: 0.7 },
  ],
  ['seco', 'Gatilho sem munição', 'O cão bate no vazio', { fonte: 'recarga', acao: 'seco', distancia: 0.6 }],
  ['seletor', 'Seletor de tiro', 'A alavanca do AK raspa e trava', { fonte: 'recarga', acao: 'seletor', distancia: 0.6 }],
  ['capsula', 'Cápsula de fuzil no concreto', 'Latão quicando e rolando', { fonte: 'capsula', comprimento: 39, variacoes: 4 }],
  ['capsula9', 'Cápsula de 9 mm no piso', 'Menor e mais aguda', { fonte: 'capsula', comprimento: 19, piso: 'azulejo', variacoes: 4 }],
  [
    'cartucho12',
    'Cartucho calibre 12 na madeira',
    'Plástico com base de latão',
    { fonte: 'capsula', comprimento: 70, material: 'plastico', piso: 'madeira', variacoes: 4 },
  ],
]);
put('Balas', [
  ['passa', 'Bala passando perto', 'O estalo supersônico a um metro do ouvido', { fonte: 'zunido', variacoes: 4 }],
  ['zune', 'Bala lenta zunindo', 'Mais lenta que o som: só vento', { fonte: 'zunido', velocidade: 290, variacoes: 4 }],
  ['ricochete', 'Ricochete', 'A bala amassada gira e assobia', { fonte: 'zunido', tipo: 'ricochete', segundos: 0.7, variacoes: 4 }],
  [
    'golpe',
    'Golpe de faca no ar',
    'Lâmina cortando o ar',
    { fonte: 'zunido', tipo: 'golpe', velocidade: 14, segundos: 0.22, variacoes: 3 },
  ],
  ['bala_metal', 'Bala no metal', 'Chapa que canta', { fonte: 'impacto', material: 'metal', tipo: 'bala', variacoes: 4 }],
  ['bala_concreto', 'Bala no concreto', 'Estalo seco e lascas', { fonte: 'impacto', material: 'concreto', tipo: 'bala', variacoes: 4 }],
  ['bala_madeira', 'Bala na madeira', 'Pancada surda e farpas', { fonte: 'impacto', material: 'madeira', tipo: 'bala', variacoes: 4 }],
  ['bala_terra', 'Bala na terra', 'Baque e terra caindo', { fonte: 'impacto', material: 'terra', tipo: 'bala', variacoes: 4 }],
  ['bala_agua', 'Bala na água', 'Tapa e respingo', { fonte: 'impacto', material: 'agua', tipo: 'bala', variacoes: 4 }],
  ['bala_corpo', 'Bala no corpo', 'Baque abafado', { fonte: 'impacto', material: 'carne', tipo: 'bala', forca: 0.8, variacoes: 4 }],
  ['bala_colete', 'Bala no colete', 'Placa segurando o tiro', { fonte: 'impacto', material: 'colete', tipo: 'bala', variacoes: 4 }],
  ['vidro', 'Vidro quebrando', 'Estala e cai em cacos', { fonte: 'impacto', material: 'vidro', tipo: 'quebra', tamanho: 80, variacoes: 3 }],
  ['cristal_quebra', 'Cristal quebrando', 'Cacos que cantam', { fonte: 'impacto', material: 'cristal', tipo: 'quebra', variacoes: 3 }],
]);
const step = (piso: string, o: Record<string, any> = {}) => ({ fonte: 'passo', piso, variacoes: 6, ...o });
put('Passos', [
  ['passo_concreto', 'Bota no concreto', 'Calcanhar e ponta', step('concreto')],
  [
    'passo_corre',
    'Correndo no asfalto',
    'Quatro passadas que repetem',
    step('asfalto', { movimento: 'correr', passos: 4, repete: true, variacoes: 1, equipamento: 0.5 }),
  ],
  ['passo_anda', 'Andando no concreto', 'Quatro passos que repetem', step('concreto', { passos: 4, repete: true, variacoes: 1 })],
  ['passo_furtivo', 'Passo em silêncio', 'O pé assenta devagar', step('concreto', { movimento: 'furtivo' })],
  ['passo_madeira', 'Bota no assoalho oco', 'Tábua que range', step('tablado')],
  ['passo_grade', 'Passarela de metal', 'A grade treme no apoio', step('grade')],
  ['passo_cascalho', 'Cascalho', 'Pedrinhas rolando', step('cascalho')],
  ['passo_grama', 'Grama', 'Folhas roçando', step('grama')],
  ['passo_neve', 'Neve', 'Cristais que cedem', step('neve')],
  ['passo_agua', 'Poça de água', 'Respingo e bolhas', step('agua')],
  ['passo_lama', 'Lama', 'O pé afunda e descola', step('lama')],
  ['passo_areia', 'Areia', 'Macio e chiado', step('areia')],
  ['passo_robo', 'Robô ou armadura', 'Metal pesado na chapa', step('metal', { calcado: 'metal', peso: 260 })],
  ['queda', 'Cair em pé', 'Os dois pés e o corpo assentando', step('concreto', { movimento: 'cair' })],
  ['derrapa', 'Derrapar', 'Sola arrastando', step('concreto', { movimento: 'derrapar' })],
]);
put('Explosões', [
  ['granada', 'Granada', '200 g de explosivo, estilhaços e entulho', { fonte: 'explosao', lugar: 'campo', distancia: 12, variacoes: 3 }],
  [
    'demolicao',
    'Carga de demolição',
    'Cinco quilos, paredes caindo',
    { fonte: 'explosao', tipo: 'carga', potencia: 5, destrocos: 2, lugar: 'rua', distancia: 30, variacoes: 3 },
  ],
  [
    'barril',
    'Barril de combustível',
    'Sobe devagar e queima',
    { fonte: 'explosao', tipo: 'combustivel', potencia: 2, lugar: 'patio', distancia: 18, variacoes: 3 },
  ],
  [
    'foguete',
    'Foguete chegando',
    'O sopro antes da pancada',
    { fonte: 'explosao', tipo: 'foguete', potencia: 1, lugar: 'campo', distancia: 15, variacoes: 3 },
  ],
  [
    'explosao_longe',
    'Explosão ao longe',
    'Cinco quilos a 600 m',
    { fonte: 'explosao', tipo: 'carga', potencia: 5, lugar: 'montanha', distancia: 600 },
  ],
  [
    'explosao_magica',
    'Explosão mágica',
    'Carrega, estoura e brilha',
    { fonte: 'explosao', tipo: 'magia', potencia: 0.4, destrocos: 0.2, lugar: 'galpao', variacoes: 3 },
  ],
]);
put('Energia', [
  ['cristal', 'Cristal de energia', 'Zumbido de vidro que respira', { fonte: 'energia', tipo: 'cristal' }],
  ['cristal_pulso', 'Pulso de cristal', 'Uma batida de luz', { fonte: 'energia', tipo: 'cristal', modo: 'pulso', segundos: 1.2 }],
  [
    'tiro_cristal',
    'Tiro de cristal',
    'AK com cristal estourando por cima',
    {
      camadas: [
        { ...gun(AK), lugar: undefined, variacoes: undefined },
        { fonte: 'energia', tipo: 'cristal', modo: 'disparar', segundos: 0.7, volume: 0.34, altura: 1.15 },
        { fonte: 'impacto', material: 'cristal', tipo: 'batida', volume: 0.16, atraso: 0.012 },
      ],
      lugar: 'campo',
      variacoes: 4,
    },
  ],
  [
    'tiro_esmeralda',
    'Tiro de esmeralda',
    'Carabina 5,56×45 com a pedra estalando por cima',
    {
      camadas: [
        { ...gun(M4), lugar: undefined, variacoes: undefined },
        { fonte: 'energia', tipo: 'cristal', modo: 'disparar', segundos: 0.6, volume: 0.24, altura: 1.35 },
        { fonte: 'impacto', material: 'cristal', tipo: 'batida', volume: 0.12, atraso: 0.012 },
      ],
      lugar: 'campo',
      variacoes: 4,
    },
  ],
  [
    'tiro_dragao',
    'Sopro de dragão',
    'Carabina 5,56×45 com um rosnado curto na cauda',
    {
      camadas: [
        { ...gun(M4), lugar: undefined, variacoes: undefined },
        { fonte: 'criatura', tipo: 'dragao', tamanho: 0.8, furia: 1.2, ar: 1.6, segundos: 0.7, volume: 0.12, atraso: 0.02 },
        { fonte: 'energia', tipo: 'cristal', modo: 'disparar', segundos: 0.55, volume: 0.17, altura: 0.8 },
      ],
      lugar: 'campo',
      variacoes: 4,
    },
  ],
  [
    'tiro_plasma',
    'Tiro de plasma',
    'Varredura grossa e úmida',
    { fonte: 'energia', tipo: 'plasma', modo: 'disparar', segundos: 0.8, lugar: 'galpao', eco: 0.6, variacoes: 4 },
  ],
  ['tiro_laser', 'Tiro de laser', 'Curto e brilhante', { fonte: 'energia', tipo: 'laser', modo: 'disparar', segundos: 0.4, variacoes: 4 }],
  ['raio', 'Descarga elétrica', 'Arcos estalando', { fonte: 'energia', tipo: 'eletrico', modo: 'disparar', segundos: 0.7, variacoes: 4 }],
  ['eletrico', 'Energia elétrica', 'Zumbido com arcos', { fonte: 'energia', tipo: 'eletrico' }],
  ['sombrio', 'Aura sombria', 'Grave com sussurros', { fonte: 'energia', tipo: 'sombrio', segundos: 6 }],
  ['gelo', 'Aura de gelo', 'Ar frio e estalos', { fonte: 'energia', tipo: 'gelo', segundos: 6 }],
  ['sagrado', 'Luz sagrada', 'Coro de vidro', { fonte: 'energia', tipo: 'sagrado', segundos: 6 }],
  ['carregar', 'Energia carregando', 'Sobe até o limite', { fonte: 'energia', tipo: 'plasma', modo: 'carregar', segundos: 1.4 }],
]);
put('Criaturas', [
  [
    'dragao',
    'Rugido de dragão',
    'Garganta enorme e sopro',
    { fonte: 'criatura', tipo: 'dragao', tamanho: 1.15, segundos: 2.4, lugar: 'caverna', eco: 0.6, variacoes: 3 },
  ],
  ['fera', 'Fera', 'Leão ou urso', { fonte: 'criatura', tipo: 'fera', variacoes: 3 }],
  [
    'lobo',
    'Lobo uivando',
    'Sobe, segura e cai',
    { fonte: 'criatura', tipo: 'lobo', segundos: 3, lugar: 'floresta', eco: 2, distancia: 20 },
  ],
  ['zumbi', 'Zumbi', 'Gemido rouco', { fonte: 'criatura', tipo: 'zumbi', segundos: 1.6, variacoes: 4 }],
  ['monstrinho', 'Monstro pequeno', 'Agudo e bravo', { fonte: 'criatura', tipo: 'monstro', segundos: 0.7, variacoes: 4 }],
]);
put('Mundo', [
  ['fogueira', 'Fogueira', 'Ronco e estalos de lenha', { fonte: 'fogo', segundos: 8 }],
  ['tocha', 'Tocha', 'Chama tremendo', { fonte: 'fogo', tipo: 'tocha', tamanho: 0.5 }],
  ['lancachamas', 'Lança-chamas', 'Jato contínuo', { fonte: 'fogo', tipo: 'macarico', tamanho: 2 }],
  ['vento', 'Vento', 'Rajadas que sobem e caem', { fonte: 'ambiente', tipo: 'vento', segundos: 12 }],
  ['chuva', 'Chuva', 'Pingos no chão e nas poças', { fonte: 'ambiente', tipo: 'chuva', segundos: 8 }],
  [
    'tempestade',
    'Tempestade',
    'Chuva, vento e um trovão',
    {
      camadas: [
        { fonte: 'ambiente', tipo: 'chuva', intensidade: 1.6, segundos: 14 },
        { fonte: 'ambiente', tipo: 'vento', intensidade: 1.4, segundos: 14, volume: 0.6 },
        { fonte: 'ambiente', tipo: 'trovao', segundos: 7, atraso: 3, volume: 1.4 },
      ],
    },
  ],
  ['trovao', 'Trovão', 'Rasga perto e rola longe', { fonte: 'ambiente', tipo: 'trovao', segundos: 7, variacoes: 3 }],
  ['mar', 'Mar', 'Ondas chegando e voltando', { fonte: 'ambiente', tipo: 'mar', segundos: 15 }],
  ['rio', 'Rio', 'Água correndo entre pedras', { fonte: 'ambiente', tipo: 'rio', segundos: 8 }],
  ['noite', 'Noite com grilos', 'Vários grilos, cada um no próprio ritmo', { fonte: 'ambiente', tipo: 'grilos', segundos: 10 }],
  ['passaros', 'Pássaros', 'Manhã', { fonte: 'ambiente', tipo: 'passaros', segundos: 12 }],
  ['gerador', 'Gerador', 'Zumbido de rede e chapa tremendo', { fonte: 'ambiente', tipo: 'gerador', segundos: 6 }],
  ['goteira', 'Goteira na caverna', 'Pingos com muito eco', { fonte: 'ambiente', tipo: 'goteira', segundos: 10, lugar: 'caverna' }],
  ['sirene', 'Sirene de alarme', 'Sobe e desce', { fonte: 'ambiente', tipo: 'sirene', segundos: 3.2, lugar: 'galpao', eco: 0.5 }],
  ['coracao', 'Coração', 'Vida baixa', { fonte: 'ambiente', tipo: 'coracao', segundos: 1.67 }],
]);
put('Motores', [
  ['carro', 'Carro em marcha lenta', 'Quatro cilindros a 850 rpm', { fonte: 'motor', rotacao: 850, carga: 0.15 }],
  [
    'esportivo',
    'Esportivo acelerando',
    'Oito cilindros até 7000 rpm',
    { fonte: 'motor', tipo: 'esportivo', cilindros: 8, rotacao: 1800, final: 7000, carga: 0.9, segundos: 3.5 },
  ],
  ['caminhao', 'Caminhão a diesel', 'Seis cilindros batendo', { fonte: 'motor', tipo: 'diesel', cilindros: 6, rotacao: 700, carga: 0.3 }],
  ['moto', 'Moto', 'Dois cilindros', { fonte: 'motor', tipo: 'moto', cilindros: 2, rotacao: 2600, carga: 0.5 }],
  ['drone', 'Drone', 'Quatro hélices quase afinadas', { fonte: 'motor', tipo: 'drone', rotacao: 6200, carga: 0.6 }],
  [
    'helicoptero',
    'Helicóptero',
    'Pás e turbina',
    { fonte: 'motor', tipo: 'helicoptero', rotacao: 330, carga: 0.6, lugar: 'campo', distancia: 25 },
  ],
]);
put('Tela do jogo', [
  ['clique', 'Clique', 'Botão', { fonte: 'interface', tipo: 'clique' }],
  ['confirmar', 'Confirmar', 'Duas notas para cima', { fonte: 'interface', tipo: 'confirmar' }],
  ['negar', 'Negado', 'Duas batidas graves', { fonte: 'interface', tipo: 'negar' }],
  ['acerto', 'Acerto', 'Marca de acerto no alvo', { fonte: 'interface', tipo: 'acerto' }],
  ['cabeca', 'Tiro na cabeça', 'Estalo de metal', { fonte: 'interface', tipo: 'cabeca' }],
  ['eliminou', 'Eliminou', 'Batida grave e acorde', { fonte: 'interface', tipo: 'eliminou' }],
  ['pegar', 'Pegar item', 'Rápido e claro', { fonte: 'interface', tipo: 'pegar' }],
  ['raro', 'Item raro', 'Arpejo com brilho', { fonte: 'interface', tipo: 'raro' }],
  ['nivel', 'Subir de nível', 'Fanfarra curta', { fonte: 'interface', tipo: 'nivel' }],
  ['alerta', 'Alerta', 'Três bipes', { fonte: 'interface', tipo: 'alerta' }],
]);
export const SOUND_PRESETS = L;
export const soundPreset = (id: string): SoundPreset | undefined => {
  const f = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[^a-z0-9]/gi, '')
        .toLowerCase(),
    q = f(id);
  return L.find((p) => p.id === id) ?? L.find((p) => f(p.nome) === q || f(p.id) === q);
};
/** aceita o nome de um modelo pronto, um modelo com mudanças por cima, ou a descrição inteira */
export function soundOf(nome: string, o: any, base?: Sound): Sound {
  const spec = typeof o === 'string' ? { modelo: o } : { ...o };
  if (spec.modelo === undefined) return makeSound(nome, spec, base);
  const p = soundPreset(String(spec.modelo));
  if (!p) throw new Error(`som "${nome}": o modelo "${spec.modelo}" não existe. Modelos: ${L.map((q) => q.id).join(', ')}.`);
  delete spec.modelo;
  const start = makeSound(nome, clean(p.som));
  return Object.keys(spec).length ? makeSound(nome, spec, start) : start;
}
/** tira das camadas os controles que são do som inteiro */
function clean(o: Record<string, any>): Record<string, any> {
  if (!o.camadas) return o;
  return { ...o, camadas: o.camadas.map((c: any) => Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined))) };
}
