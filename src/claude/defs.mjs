/** Lista de ferramentas com os trechos repetidos dos esquemas já no lugar. Usada na página e no conector (Node). */
const SHARED = {
  '#vistas': {
    type: 'array',
    minItems: 1,
    maxItems: 6,
    description:
      "Nomes prontos ('camera', 'frente', 'tras', 'direita', 'esquerda', 'topo', 'baixo', '3/4', '3/4 tras', 'atual') ou ângulos {az, el, fov}",
    items: {
      anyOf: [
        { type: 'string', enum: ['camera', 'frente', 'tras', 'direita', 'esquerda', 'topo', 'baixo', '3/4', '3/4 tras', 'atual'] },
        {
          type: 'object',
          properties: {
            az: { type: 'number', description: '0 = frente, 90 = direita' },
            el: { type: 'number', description: 'Altura em graus' },
            fov: {
              type: 'number',
              minimum: 1,
              maximum: 100,
              description: 'Padrão: 26. Perto de 1 quase não há perspectiva: serve para medir e comparar com um desenho técnico',
            },
            dist: { type: 'number', description: 'Distância da câmera ao alvo, em metros. Padrão: a que enquadra tudo' },
            alvo: {
              type: 'array',
              items: { type: 'number' },
              minItems: 3,
              maxItems: 3,
              description: 'Ponto para onde a câmera olha [x, y, z]',
            },
            recorte: {
              type: 'array',
              items: { type: 'number' },
              minItems: 4,
              maxItems: 4,
              description:
                'Janela do quadro no plano do alvo, em metros a partir dele: [esquerda, baixo, direita, alto]. Com dist e alvo, repete a câmera de uma foto de referência e permite sobrepor as duas',
            },
          },
          required: ['az', 'el'],
          additionalProperties: false,
        },
      ],
    },
  },
  '#modo': {
    type: 'string',
    enum: ['final', 'argila', 'malha', 'normais', 'cor', 'rugosidade', 'metal', 'oclusao', 'uv', 'grupos'],
    description: 'Padrão: final',
  },
  '#tamanho': { type: 'string', enum: ['pequeno', 'medio', 'grande'], description: 'Padrão: medio' },
};
const fill = (x) =>
  Array.isArray(x)
    ? x.map(fill)
    : x && typeof x === 'object'
      ? x.$ref in SHARED
        ? SHARED[x.$ref]
        : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v)]))
      : x;

/** @param {any[]} raw conteúdo de tools.json  @param {'app' | 'mcp'} where */
export const toolDefs = (raw, where = 'app') => raw.filter((t) => !t.only || t.only === where).map(({ only, ...t }) => fill(t));

/** Confere os argumentos contra o esquema. Devolve a lista de problemas, em português. */
export function check(schema, v, at = '') {
  const w = at || 'os argumentos',
    bad = [];
  if (schema.anyOf)
    return schema.anyOf.some((s) => !check(s, v, at).length) ? [] : [`${w}: valor não aceito (${JSON.stringify(v)?.slice(0, 80)})`];
  const is = {
    string: typeof v === 'string',
    number: typeof v === 'number' && Number.isFinite(v),
    integer: Number.isInteger(v),
    boolean: typeof v === 'boolean',
    array: Array.isArray(v),
    object: !!v && typeof v === 'object' && !Array.isArray(v),
  };
  const name = { string: 'texto', number: 'número', integer: 'número inteiro', boolean: 'true ou false', array: 'lista', object: 'objeto' };
  if (schema.type && !is[schema.type]) return [`${w} deve ser ${name[schema.type]}`];
  if (schema.enum && !schema.enum.includes(v)) return [`${w} deve ser um destes: ${schema.enum.join(', ')}`];
  if (typeof v === 'number') {
    if (v < schema.minimum) bad.push(`${w}: mínimo ${schema.minimum}`);
    if (v > schema.maximum) bad.push(`${w}: máximo ${schema.maximum}`);
  }
  if (is.array) {
    if (v.length < (schema.minItems ?? 0)) bad.push(`${w} precisa de ao menos ${schema.minItems}`);
    if (v.length > (schema.maxItems ?? Infinity)) bad.push(`${w} aceita até ${schema.maxItems}`);
    if (schema.items) v.forEach((x, i) => bad.push(...check(schema.items, x, `${at}[${i + 1}]`)));
  }
  if (is.object && schema.properties) {
    for (const k of schema.required ?? []) if (v[k] === undefined) bad.push(`falta "${at ? at + '.' : ''}${k}"`);
    for (const k of Object.keys(v)) {
      const s = schema.properties[k];
      if (s) {
        if (v[k] !== undefined) bad.push(...check(s, v[k], at ? `${at}.${k}` : k));
      } else if (schema.additionalProperties === false)
        bad.push(`"${k}" não existe aqui; aceitos: ${Object.keys(schema.properties).join(', ') || '(nenhum)'}`);
    }
  }
  return bad;
}

export const NAME = 'forja';
/** Instruções que acompanham o conector e o painel. */
export const INSTRUCTIONS = `Forja Game 3D é um estúdio de modelagem 3D que você comanda por inteiro: escreve receitas em JavaScript que constroem malhas, texturas, luz e câmera, vê os renders e corrige.

Como trabalhar:
1. Leia guia (tema geral) antes da primeira receita da conversa, e o tema específico quando for usar algo novo (sdf, materiais, pessoas, criaturas, tecido, glsl, espalhar).
2. Pense no objeto real: medidas, partes, como é fabricado, que materiais tem, onde desgasta. Se a pessoa mandou imagem, extraia proporções dela.
3. Escreva a receita com receita_escrever. Volumes primeiro, depois detalhe médio, depois material.
4. Olhe as imagens com rigor, usando ver nas áreas suspeitas. Corrija com receita_trocar. Repita até não achar defeito que um especialista apontaria; normalmente três ou mais rodadas.
5. Dê nomes claros em português às peças e crie de 3 a 8 controles com param().
Responda à pessoa em português simples, curto, contando o que fez e o que ela pode ajustar. Não cole código na conversa: o código vive na receita.`;
