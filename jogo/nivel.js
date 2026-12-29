// Níveis de aparelho. Na primeira vez que o jogo abre ele olha memória, placa de vídeo e versão do Android e escolhe um;
// a pessoa troca em Ajustes quando quiser. Todo limite de memória e de desenho mora aqui.
const MB = 1048576;
export const NIVEIS = {
  baixo: {
    id: 'baixo',
    nome: 'Baixo',
    fps: 30,
    nitidez: 1.15, // pontos por pixel da página
    nitidezMax: 1.6, // até onde ela sobe sozinha enquanto os quadros não atrasam
    msaa: true, // as placas de celular alisam as bordas quase de graça
    pacote: 'baixo', // qual lista de arquivos baixa
    normalMeia: false, // os arquivos leves já vêm com o relevo reduzido
    solMapa: 1024, // sombra do sol sobre o mapa: desenhada uma vez só
    sombraViva: 0, // sombra de quem se mexe: aqui é uma mancha pronta no chão
    ceuPronto: 1024, // céu desenhado uma vez numa imagem deste comprimento
    lod: [9, 20], // metros em que a malha do mapa passa para a média e para a simples
    longe: 90,
    reflexoMapa: 128,
    furos: 40,
    poeiras: 6,
    rastros: 6,
    armas: 2, // armas abertas ao mesmo tempo
    lobbyLeve: true,
    soltaLobby: true,
    luneta: 512,
    anis: 2,
    teto: { total: 1200 * MB, texturas: 150 * MB, malhas: 100 * MB, audio: 80 * MB, tela: 30 * MB },
  },
  medio: {
    id: 'medio',
    nome: 'Médio',
    fps: 60,
    nitidez: 1.5,
    nitidezMax: 2,
    msaa: true,
    pacote: 'medio',
    normalMeia: true,
    solMapa: 2048,
    sombraViva: 512,
    ceuPronto: 2048,
    lod: [16, 34],
    longe: 140,
    reflexoMapa: 256,
    furos: 90,
    poeiras: 14,
    rastros: 14,
    armas: 4,
    lobbyLeve: false,
    soltaLobby: true,
    luneta: 900,
    anis: 4,
    teto: { total: 1600 * MB, texturas: 260 * MB, malhas: 130 * MB, audio: 80 * MB, tela: 40 * MB },
  },
  alto: {
    id: 'alto',
    nome: 'Alto',
    fps: 60,
    nitidez: 2,
    nitidezMax: 2,
    msaa: true,
    pacote: 'alto',
    normalMeia: false,
    solMapa: 4096,
    sombraViva: 1024,
    ceuPronto: 0,
    lod: [34, 70],
    longe: 420,
    reflexoMapa: 256,
    furos: 160,
    poeiras: 20,
    rastros: 20,
    armas: 11,
    lobbyLeve: false,
    soltaLobby: false,
    luneta: 1280,
    anis: 8,
    teto: { total: 2600 * MB, texturas: 520 * MB, malhas: 200 * MB, audio: 80 * MB, tela: 60 * MB },
  },
};
export const ORDEM = ['baixo', 'medio', 'alto'];

/** a placa de vídeo pelo nome que o navegador dá: 0 fraca, 1 média, 2 forte, null desconhecida */
export function forcaDaPlaca(nome = '') {
  const n = nome.toLowerCase();
  let m;
  if (/swiftshader|llvmpipe|software|basic render/.test(n)) return 0;
  if (/immortalis|xclipse|apple (gpu|m\d|a1[4-9])/.test(n)) return 2;
  if ((m = /mali-g(\d+)(?:\s*m[cp](\d+))?/.exec(n))) {
    const g = +m[1],
      nucleos = +(m[2] ?? 2);
    if (g < 70 || (g < 100 && g % 10 < 3 && g < 60)) return g >= 57 && nucleos >= 4 ? 1 : 0; // G31, G51, G52, G57 e G68 pequenas: a família do Galaxy A14
    if (g < 100) return g >= 77 ? 1 : 0;
    return g >= 700 ? 2 : g >= 610 ? 1 : 0;
  }
  if (/mali/.test(n)) return 0;
  if ((m = /adreno[^\d]*(\d+)/.exec(n))) return +m[1] >= 730 ? 2 : +m[1] >= 620 ? 1 : 0;
  if (/powervr|sgx|videocore|vivante/.test(n)) return 0;
  if (/geforce|radeon|rtx|gtx|quadro|arc\b/.test(n)) return 2;
  if (/intel|iris|uhd/.test(n)) return 1;
  return null;
}
/**
 * qual nível combina com o aparelho. mem em GB como o navegador informa (só diz 0,25 a 8, e null quando esconde)
 * regra do projeto: até 3 GB Baixo, 4 a 6 Médio, acima disso Alto; a placa e o Android antigo só podem baixar
 */
export function escolhe({ mem = null, placa = null, nucleos = 8, toque = false, android = null } = {}) {
  let n = mem == null ? (toque ? 1 : 2) : mem <= 3 ? 0 : mem <= 6 ? 1 : 2;
  if (placa != null) n = Math.min(n, placa);
  if (toque && nucleos <= 4) n = Math.min(n, 0);
  if (android != null && android < 11) n = Math.min(n, 0);
  return ORDEM[n];
}
/** lê o aparelho; gl é o contexto da tela */
export async function detecta(gl) {
  let placa = '';
  try {
    const e = gl.getExtension('WEBGL_debug_renderer_info');
    placa = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '';
  } catch {}
  let android = +(/Android (\d+)/.exec(navigator.userAgent)?.[1] ?? NaN),
    modelo = /; (SM-[A-Z0-9]+)/.exec(navigator.userAgent)?.[1] ?? '';
  try {
    const u = navigator.userAgentData;
    if (u?.platform === 'Android') {
      const h = await Promise.race([u.getHighEntropyValues(['platformVersion', 'model']), new Promise((f) => setTimeout(f, 300, {}))]);
      if (h.platformVersion) android = parseInt(h.platformVersion);
      if (h.model) modelo = h.model;
    }
  } catch {}
  const toque = matchMedia('(pointer:coarse)').matches,
    dados = {
      mem: navigator.deviceMemory ?? null,
      placa: forcaDaPlaca(placa),
      nucleos: navigator.hardwareConcurrency ?? 8,
      toque,
      android: toque && android ? android : null,
    };
  // o aparelho de referência do projeto cai sempre no Baixo
  return { ...dados, nomePlaca: placa, modelo, nivel: /^SM-A(0|1[0-5])/.test(modelo) ? 'baixo' : escolhe(dados) };
}

/**
 * nitidez que sobe e desce sozinha: cai quando o quadro atrasa e volta quando sobra folga. Passa de 1 até `maior` enquanto o
 * aparelho aguentar; se atrasar logo depois de subir, aquele passa a ser o teto do lugar e ela não tenta de novo
 */
export class Resolucao {
  constructor({ fps = 60, menor = 0.6, maior = 1, lugares = {} } = {}) {
    this.menor = menor;
    this.muda({ fps, maior });
    this.lugares = lugares; // o que este aparelho aguentou da última vez
  }
  /** o que vale a pena lembrar para a próxima vez */
  memoria() {
    const { k, topo, espera } = this;
    return { ...this.lugares, [this.onde]: { k, topo, espera } };
  }
  /** novo ritmo ou nível: começa a medir do zero */
  muda({ fps, maior = this.maior }) {
    this.alvo = 1 / fps;
    this.maior = maior;
    this.lugares = {};
    this.zera();
  }
  zera() {
    this.k = 1;
    this.topo = this.maior;
    this.media = this.alvo;
    this.ruim = 0;
    this.bom = 0;
    this.espera = 5; // segundos de folga antes de tentar subir
    this.subiu = 99; // há quanto tempo subiu
  }
  /** a tela inicial e a partida pesam diferente: cada uma lembra a nitidez que aguentou */
  lugar(nome) {
    if (nome === this.onde) return;
    if (this.onde) this.lugares = this.memoria();
    this.onde = nome;
    this.zera();
    Object.assign(this, this.lugares[nome]);
  }
  /** dt real do quadro; devolve true quando a nitidez mudou */
  anda(dt) {
    if (dt > 0.25) return false; // voltou de outra janela
    this.media += (dt - this.media) * 0.06;
    this.subiu += dt;
    const atraso = this.media / this.alvo,
      recente = this.subiu < 4;
    this.ruim = atraso > 1.18 ? this.ruim + dt : 0;
    this.bom = atraso < 1.06 ? this.bom + dt : 0;
    if (this.ruim > (recente ? 0.35 : 0.9) && this.k > this.menor) {
      if (recente && this.k > 1) this.topo = Math.max(1, this.antes);
      else if (recente) this.espera = Math.min(60, this.espera * 2); // caiu logo depois de subir: demora mais para tentar de novo
      this.k = Math.max(this.menor, this.k * (atraso > 1.6 ? 0.8 : 0.9));
      this.ruim = this.bom = 0;
      this.media = this.alvo;
      this.subiu = 99;
      return true;
    }
    if (this.bom > this.espera && this.k < this.topo - 1e-3) {
      this.antes = this.k;
      // acima da nitidez do nível sobe em degraus maiores: cada troca de tamanho custa um tranquinho
      this.k = Math.min(this.topo, this.k * (this.k < 0.99 ? 1.08 : 1.18));
      this.bom = this.subiu = 0;
      return true;
    }
    return false;
  }
}
