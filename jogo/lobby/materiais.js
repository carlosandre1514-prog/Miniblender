// Materiais do dique da tela inicial. A luz já vem assada em camadas: mudar a hora é só mudar o peso de cada uma.
import * as T from '../lib/tres.js';

const COMUM = /* glsl */ `
vec3 abre(vec3 c) { vec3 q = c * c; return q / (1.004 - q); }
vec3 fecha(vec3 c) { return sqrt(1.004 * c / (1. + c)); }
uniform vec3 uCeu, uSolD, uSolT, uLam, uDirD, uDirT, uHorA, uHorB, uZen; uniform float uNev, uTempo;
/** cor do ar na direção d: perto do sol o horizonte acende */
vec3 ar(vec3 d) { vec2 h = normalize(d.xz + 1e-5), s = normalize(uDirT.xz); float w = .5 + .5 * dot(h, s); return mix(uHorB, uHorA, w * w * w * w * w); }`;

/* o céu inteiro é desenhado uma vez por hora do dia num quadro pequeno; depois é só uma leitura */
const CEU = /* glsl */ `
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * r(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
vec3 ceuTodo(vec3 d) {
  float y = max(d.y, 0.); vec3 a = ar(d), c = mix(uZen, a, pow(1. - y, 4.5));
  vec2 p = d.xz / (y + .11); float n = fb(p * vec2(.75, 1.25) + 2.3), m = smoothstep(.46, .80, n) * smoothstep(.0, .16, y);
  float s = max(0., dot(d, uDirT)); vec3 nu = mix(uZen * .9 + a * .35, a * 1.35 + uSolT * .10 + uSolD * .10, smoothstep(.80, .42, n) * (.55 + .45 * s)); c = mix(c, nu, m * .8);
  c += (uSolT * .30 + uSolD * .02) * pow(s, 26.) + uSolT * .10 * pow(s, 5.);
  if (d.y < 0.) c = mix(a * .55, a, exp(d.y * 14.)); return c; }`;

export function uniformesDoCais() {
  const v = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) }),
    n = (x = 0) => ({ value: x });
  return {
    uCeu: v(),
    uSolD: v(),
    uSolT: v(),
    uLam: v(),
    uDirD: v(0, 1, 0),
    uDirT: v(0, 1, 0),
    uHorA: v(),
    uHorB: v(),
    uZen: v(),
    uNev: n(0.012),
    uTempo: n(),
    tCeu: n(null),
    tLuz: n(null),
    tEsp: n(null),
    uEsp: { value: new T.Matrix4() },
    uTemEsp: n(0),
    tAco: n(null),
    tAcoN: n(null),
    tPiso: n(null),
    tPisoN: n(null),
    tChao: n(null),
    tCasco: n(null),
    // o corpo do personagem em cápsulas: ponta, raio; ponta, força da sombra
    uCorpo: { value: Array.from({ length: 12 }, () => new T.Vector4()) },
    uSombraD: v(0, 1, 0),
    uSombraK: n(0),
    uToque: { value: new T.Vector4(0, 0, 0, -1) },
    uSolda: n(0),
    uSoldaP: v(),
    uBruma: n(0),
    uRaioK: n(0),
    uChuva: n(0),
  };
}

const VERT = /* glsl */ `
${COMUM}
attribute vec4 cor, l0, l1, l2, l3; attribute vec2 ul;
varying vec3 vP, vN, vE; varying vec2 vUv, vUl; varying vec4 vC; varying vec2 vS;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vUl = ul; vC = vec4(cor.rgb * cor.rgb, cor.a);
  #ifdef MAPA
  vE = vec3(0.); vS = vec2(0.);
  #else
  vE = abre(l0.rgb) * uCeu + abre(vec3(l0.a, l1.rg)) * uSolD + abre(vec3(l1.ba, l2.r)) * uSolT + abre(l2.gba) * uLam; vS = l3.rg;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w; }`;

const FRAG = /* glsl */ `
${COMUM}
uniform sampler2D tCeu, tLuz, tEsp, tAco, tAcoN, tPiso, tPisoN, tChao, tCasco; uniform mat4 uEsp; uniform float uTemEsp, uSombraK, uSolda, uBruma, uChuva; uniform vec3 uSombraD, uSoldaP; uniform vec4 uCorpo[12]; uniform vec4 uToque;
varying vec3 vP, vN, vE; varying vec2 vUv, vUl; varying vec4 vC; varying vec2 vS;
vec2 uvCeu(vec3 d) { return vec2(atan(d.z, d.x) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5); }
/** relevo sem tangente guardada: sai das derivadas da tela */
vec3 relevo(vec3 N, vec2 t, sampler2D m, float k) { vec3 n = texture2D(m, t).xyz * 2. - 1.; n.xy *= k; vec3 a = dFdx(vP), b = dFdy(vP); vec2 u = dFdx(t), v = dFdy(t); vec3 x = cross(b, N), y = cross(N, a), Tg = x * u.x + y * v.x, B = x * u.y + y * v.y; float e = inversesqrt(max(dot(Tg, Tg), dot(B, B)) + 1e-20); return normalize(Tg * (n.x * e) + B * (n.y * e) + N * n.z); }
float ggx(vec3 N, vec3 V, vec3 L, float a) { vec3 H = normalize(V + L); float h = max(0., dot(N, H)), a2 = a * a, d = h * h * (a2 - 1.) + 1., l = max(0., dot(N, L)), v = max(.05, dot(N, V)); return l * a2 / (3.1416 * d * d) * .25 / (mix(l, 1., a * .5) * mix(v, 1., a * .5) + .02); }
#ifdef CHAO
/** sombra macia de seis cápsulas (pernas, tronco, cabeça, arma): de cada ponto sai um raio para a luz */
float sombraCorpo(vec3 p) { if (dot(p.xz, p.xz) > 30.) return 1.; float s = 1.; for (int i = 0; i < 6; i++) { vec4 A = uCorpo[2 * i], B = uCorpo[2 * i + 1]; vec3 u = B.xyz - A.xyz, w = p - A.xyz; float a = dot(u, u), b = dot(u, uSombraD), d = dot(u, w), e = dot(uSombraD, w), D = max(1e-4, a - b * b), t = clamp((d - b * e) / D, 0., 1.), k = max(0., dot(A.xyz + u * t - p, uSombraD)); float r = length(A.xyz + u * t - p - uSombraD * k), f = .025 + k * .055; s *= smoothstep(A.w - f, A.w + f * 1.6, r); } return s; }
/** o corpo também tapa o céu perto dos pés */
float contato(vec3 p) { float o = 1.; for (int i = 0; i < 2; i++) { vec3 q = uCorpo[2 * i + 1].xyz; float d = length((p - q).xz * vec2(1., .8)); o *= 1. - .78 * exp(-d * d * 42.); } float d = length(p.xz - uCorpo[4].xz); return o * (1. - .30 * exp(-d * d * 3.2)); }
/** anéis da garoa nas poças: uma gota por quadrado, cada uma no seu tempo */
vec2 anel(vec2 p, float v) { vec2 i = floor(p); float h = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453), t = fract(uTempo * v + h); vec2 d = fract(p) - .5 - (vec2(h, fract(h * 57.31)) - .5) * .5; float r = length(d), w = sin((r - t * .42) * 52.) * smoothstep(.10, 0., abs(r - t * .42)) * (1. - t); return d / (r + .01) * w; }
#endif
void main() {
  vec3 N = normalize(gl_FrontFacing ? vN : -vN), Ng = N, V = cameraPosition - vP; float dist = length(V); V /= dist;
  vec3 E = vE, alb = vec3(.5); vec2 S = vS; float asp = .6, F0 = .04, molha = 0., ao = 1.;
  #ifdef MAPA
  vec4 L = texture2D(tLuz, vUl); E = abre(L.rgb); S = L.aa;
  #endif
  #if defined(CASCO)
  vec3 q = texture2D(tCasco, vUv).rgb; float h = vUv.y * 23.4, a = fract(vUv.x * 2.), d = 58. * pow(max(a, 1e-4), 1.9);
  float larga = q.b * 2. - 1.; vec3 fundo = mix(vec3(.33, .021, .014), vec3(.47, .052, .030), .5 + .5 * larga), topo = mix(vec3(.012, .040, .047), vec3(.026, .066, .074), .5 + .5 * larga);
  float agua = smoothstep(10.97, 11.03, h), faixa = agua * smoothstep(11.42, 11.36, h); alb = mix(fundo, topo, agua); alb = mix(alb, vec3(.70, .67, .60), faixa * (.9 - q.g * .5));
  alb = mix(alb, mix(vec3(.055, .043, .028), vec3(.10, .092, .070), .5 + .5 * larga), q.g * .62); float fer = clamp(q.r * 1.15, 0., 1.); alb = mix(alb, mix(vec3(.20, .070, .022), vec3(.10, .032, .012), fer), fer * .85);
  asp = .36 + q.g * .25 + fer * .35 - larga * .06; // chapa um pouco empenada entre as cavernas
  vec3 tu = normalize(cross(vec3(0., 1., 0.), N)), tv = cross(N, tu); vec2 on = cos(6.2832 * vec2(d / .74, h / 2.35)) * vec2(.016, .012) + (q.rg - .2) * .01; vec2 e = min(fract(vec2(d / 9.2 + .5 * mod(floor(h / 2.35), 2.), h / 2.35)), 1. - fract(vec2(d / 9.2 + .5 * mod(floor(h / 2.35), 2.), h / 2.35))) * vec2(9.2, 2.35); alb *= 1. - .30 * smoothstep(.05, .0, min(e.x, e.y)) * smoothstep(70., 20., dist); N = normalize(N + tu * on.x + tv * on.y);
  #elif defined(CHAO)
  vec2 t = vP.xz * .25; vec3 q = texture2D(tPiso, t).rgb, k = texture2D(tChao, vec2((vP.x + 17.) / 34., (9. - vP.z) / 45.)).rgb, q2 = texture2D(tPiso, t * .27 + .31).rgb;
  alb = vec3(.205, .196, .180) * (.45 + .72 * q.r + .42 * (q2.r - .5)); alb = mix(alb, vec3(.030, .026, .022), k.g * .72); float junta = smoothstep(.30, .02, k.b), tinta = smoothstep(.56, .92, k.b); alb *= 1. - .72 * junta; alb = mix(alb, vec3(.62, .40, .035) * (.55 + .6 * q.r), tinta * .82);
  float nivel = k.r + (q.g - .5) * .16 - .10; molha = smoothstep(.50, .60, nivel); float umida = smoothstep(.22, .50, nivel); alb *= mix(1., .46, umida); asp = mix(.72, .34, umida) + (q.b - .5) * .3; asp = mix(asp, .045, molha);
  N = relevo(N, t, tPisoN, mix(1.1, .55, umida)); vec2 on = vec2(sin(vP.x * 9. + uTempo * 1.1 + sin(vP.z * 5.3)), cos(vP.z * 8. - uTempo * .9 + sin(vP.x * 6.1))) * .0035; if (uToque.w >= 0.) { vec2 z = vP.xz - uToque.xz; float r = length(z), w = r * 11. - uToque.w * 9.; on += z / (r + .01) * sin(w) * .05 * exp(-r * 1.3 - uToque.w * 1.6) * step(w, .5); } if (uChuva > .01 && dist < 16.) on += (anel(vP.xz * 3.1, 1.1) + anel(vP.xz * 4.3 + 7.7, .87)) * .085 * uChuva; N = normalize(mix(N, vec3(on.x, 1., on.y), molha));
  ao = contato(vP); float so = mix(1., sombraCorpo(vP), uSombraK);
  #elif defined(CONCRETO)
  vec2 t = vUv * .25; vec3 q = texture2D(tPiso, t).rgb, q2 = texture2D(tPiso, t * vec2(.21, .13) + .17).rgb; alb = vC.rgb * (.42 + .60 * q.r + .55 * (q2.r - .5)); float y = vP.y + (q2.g - .5) * 7., limo = smoothstep(7.5, .3, y) * step(abs(Ng.y), .5); alb = mix(alb, vec3(.075, .080, .058) * (.6 + .8 * q.r), limo * .66);
  float esc = smoothstep(.56, .78, q2.g) * step(abs(Ng.y), .5); alb = mix(alb, vec3(.17, .075, .032), esc * .30); asp = .62 + (q.b - .5) * .4; if (Ng.y > .5 && vP.y < .1) { alb = vec3(.115, .110, .102) * (.5 + .8 * q.r); asp = .36; } N = relevo(N, t, tPisoN, 1.2);
  #elif defined(ACO)
  vec2 t = vUv * .5; vec3 q = texture2D(tAco, t).rgb; float fer = smoothstep(.0, .09, q.g - (1. - vC.a * .72)), borda = smoothstep(-.06, .0, q.g - (1. - vC.a * .72)) * (1. - fer); alb = vC.rgb * (.62 + .76 * q.r); alb = mix(alb, alb * .45, borda); alb = mix(alb, mix(vec3(.050, .018, .008), vec3(.215, .078, .024), q.r), fer); asp = mix(.24 + q.b * .52, .86, fer); N = relevo(N, t, tAcoN, .8);
  #endif
  #ifdef BRILHO
  vec3 c = vec3(.30, .31, .30) * (E + .15) + vec3(1., .93, .82) * uLam * 9.;
  #else
  // luz: o que rebateu já vem pronto; o sol entra direto com a sombra assada
  float rel = clamp(1. + .9 * dot(N - Ng, vec3(-.25, .8, .5)), .35, 1.7); vec3 dif = E * rel * ao, sd = uSolD * S.x, st = uSolT * S.y;
  #ifdef CHAO
  sd *= so; st *= so; dif *= mix(1., .55 + .45 * so, uLam.g * .9);
  #endif
  float a2 = max(.03, asp * asp); dif += (sd * max(0., dot(N, uDirD)) + st * max(0., dot(N, uDirT))); vec3 c = alb * dif;
  // reflexo: o céu guardado, mais borrado quanto mais áspera a superfície; onde o céu não chega, ele some
  float nv = clamp(dot(N, V), 0., 1.), F = F0 + (max(1. - asp, F0) - F0) * pow(1. - nv, 5.); vec3 R = reflect(-V, N), refl = textureLod(tCeu, uvCeu(R), 1. + asp * 5.5).rgb * clamp(dot(E, vec3(.33)) / (dot(uCeu, vec3(.33)) + .04 + uLam.g * .35), 0., 1.) ; refl = mix(refl, E * .30, smoothstep(.12, -.12, R.y));
  #ifdef CHAO
  if (uTemEsp > .5) { vec4 p = uEsp * vec4(vP, 1.); vec2 z = p.xy / p.w + (N.xz - Ng.xz) * vec2(.32, .55) * mix(.8, 1.4, molha); vec3 m = textureLod(tEsp, z, mix(4.4, .0, molha) * smoothstep(.0, .5, asp + .04)).rgb; m = m * m; m = m * .80 / (1.08 - m * .62); refl = mix(m, refl, smoothstep(.62, .95, asp)); }
  F = mix(F, .028 + .972 * pow(1. - nv, 4.2), molha); c *= 1. - F;
  #endif
  c += refl * F + (sd * ggx(N, V, uDirD, a2) + st * ggx(N, V, uDirT, a2)) * F0 * 3.6;
  if (uSolda > 0.) { vec3 l = uSoldaP - vP; float d2 = dot(l, l); c += vec3(.62, .80, 1.) * uSolda * alb * max(0., dot(N, l) / sqrt(d2) * .7 + .3) * 26. / (d2 + 1.5); }
  #endif
  // neblina baixa que anda devagar pelo chão do dique
  if (uBruma > .01) { vec2 b = vP.xz * .013 + vec2(uTempo * .0042, uTempo * .0016); float nb = textureLod(tPiso, b, 4.).r + textureLod(tPiso, b * 2.3 - uTempo * .0051, 4.).g; nb = smoothstep(.72, 1.25, nb); float br = uBruma * exp(-max(vP.y, 0.) * .34) * smoothstep(5., 34., dist) * (.35 + .9 * nb); c = mix(c, ar(-V) * 1.05 + uLam * vec3(.052, .047, .042), clamp(br, 0., .82)); }
  float n = 1. - exp(-pow(dist * uNev, 1.35)); c = mix(c, ar(-V) * (.86 + .14 * smoothstep(-.02, .3, -V.y)) + uLam * vec3(.012, .011, .010), n);
  gl_FragColor = vec4(clamp(c, 0., 40.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** classe: casco, chao, concreto, aco ou brilho */
export function material(classe, U) {
  const defines = { [classe.toUpperCase()]: 1 };
  if (classe === 'casco' || classe === 'chao') defines.MAPA = 1;
  const m = new T.ShaderMaterial({
    name: 'cais_' + classe,
    uniforms: U,
    defines,
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: classe === 'aco' ? T.DoubleSide : T.FrontSide,
  });
  return m;
}

/** quadro que cobre a tela, para as contas feitas uma vez só */
const TELA = 'varying vec2 vT; void main() { vT = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }';
export const passaCeu = (U) =>
  new T.ShaderMaterial({
    uniforms: U,
    vertexShader: TELA,
    fragmentShader: `${COMUM}\n${CEU}\nvarying vec2 vT; void main() { float a = (vT.x - .5) * 6.2831853, e = (vT.y - .5) * 3.14159265; gl_FragColor = vec4(min(ceuTodo(vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e))), vec3(40.)), 1.); }`,
    depthTest: false,
    depthWrite: false,
  });
/** junta as camadas do mapa de luz com o peso da hora; a = sol que chega */
export const passaLuz = (U, camadas) =>
  new T.ShaderMaterial({
    uniforms: { ...U, tCam: { value: camadas } },
    vertexShader: TELA,
    fragmentShader: `${COMUM}\nuniform sampler2D tCam; varying vec2 vT; vec3 c(vec2 o) { return abre(texture2D(tCam, vec2(clamp(vT.x, .002, .998) * .5 + o.x, .5 + clamp(vT.y, .002, .998) * .25 + o.y)).rgb); }
void main() { vec3 E = c(vec2(0.)) * uCeu + c(vec2(.5, 0.)) * uSolD + c(vec2(0., .25)) * uSolT + c(vec2(.5, .25)) * uLam; vec2 s = texture2D(tCam, vec2(vT.x, clamp(vT.y, .001, .999) * .5)).rg; float k = dot(uSolT, vec3(1.)) / (dot(uSolT + uSolD, vec3(1.)) + 1e-5); gl_FragColor = vec4(fecha(E), mix(s.x, s.y, k)); }`,
    depthTest: false,
    depthWrite: false,
  });
export const materialDomo = (U) =>
  new T.ShaderMaterial({
    uniforms: U,
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `${COMUM}\nuniform sampler2D tCeu; varying vec3 vD; void main() { vec3 d = normalize(vD); vec3 c = textureLod(tCeu, vec2(atan(d.z, d.x) * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5), 0.).rgb; c = mix(ar(d), c, smoothstep(.0, .24, d.y)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
/** facho de holofote no ar úmido: um cone oco que clareia onde se olha de atravessado */
export const materialFacho = (U) =>
  new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader:
      'varying vec3 vP, vN; varying float vT; void main() { vT = uv.y; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${COMUM}\nvarying vec3 vP, vN; varying float vT; void main() { vec3 V = normalize(cameraPosition - vP); float f = abs(dot(normalize(vN), V)); f = f * f * f; float g = pow(clamp(1. - vT, 0., 1.), 2.6) * smoothstep(0., .02, vT); gl_FragColor = vec4(vec3(1., .94, .84) * uLam * f * g * .34, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
/** raio de sol no ar: faixa comprida virada para a câmera, com poeira passando */
export const materialRaio = (U) =>
  new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `${COMUM}\nattribute vec4 q; varying vec4 vQ; void main() { vec3 L = normalize(uSolT.r > uSolD.r ? uDirT : uDirD), p = position - L * q.y * 40., s = normalize(cross(L, normalize(cameraPosition - p))); vQ = q; gl_Position = projectionMatrix * viewMatrix * vec4(p + s * q.x * q.w * (1. + q.y * .7), 1.); }`,
    fragmentShader: `${COMUM}\nuniform float uRaioK; varying vec4 vQ; void main() { float u = 1. - vQ.x * vQ.x, k = u * u * smoothstep(0., .16, vQ.y) * smoothstep(1., .45, vQ.y), t = .62 + .38 * sin(uTempo * .23 * (1. + fract(vQ.z)) + vQ.z * 9.) * sin(vQ.y * 5. + vQ.z * 4. - uTempo * .11); gl_FragColor = vec4((uSolT * .030 + uSolD * .018) * k * t * uRaioK, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
/** garoa: cada risco cai sozinho e volta para cima */
export const materialGaroa = (U) =>
  new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader:
      'attribute float ponta; uniform float uTempo; varying float v; void main() { float h = fract(position.x * 7.31 + position.z * 3.17); vec3 p = position; p.y = mod(p.y - uTempo * (7.5 + 2.5 * h), 6.); p += vec3(.035, .20 + .10 * h, 0.) * ponta; vec4 q = viewMatrix * vec4(p, 1.); v = (1. - ponta * .8) * (.5 + .5 * h) * smoothstep(.6, 1.6, -q.z); gl_Position = projectionMatrix * q; }',
    fragmentShader:
      'uniform float uChuva; varying float v; void main() { gl_FragColor = vec4(vec3(.50, .60, .74) * v * .34 * uChuva, 1.); }',
  });
