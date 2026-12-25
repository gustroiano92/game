// Única fábrica de materiais do jogo (ARQUITETURA 10.2, ARTE 12, 15 e 16). Ninguém cria material fora daqui.
//
//   material(familia, opcoes)
//     cor: '#rrggbb' (padrão branco) | mapa: Texture | porVertice: usa COLOR_0 | rug, metal: 0..1 | brilho: força de luz própria (aceso)
//     dupla: desenha os dois lados | opaco: false liga transparência | opacidade
//     furo: {value: 0..1}   retícula: 1 inteiro, 0,35 furado. Dado de fora: o material não é repartido com outras chamadas
//
//   'produto', 'solido'   coisa que se move ou vive em primeiro plano: a luz vem das sondas, na placa de vídeo, pelo lugar do objeto. Nada a ligar.
//   'gente'               opcoes.pele: true (pele macia) | false (roupa) | 'alfa' (COLOR_0.a: 1 pele, 0 roupa, no mesmo material)
//                         opcoes.pessoa: criaLuzDePessoa(), um por pessoa. pessoa.poe(luzEm(x, z, v)) a cada 0,1 s; pessoa.furo.value para a retícula.
//                         Sem `pessoa`, a luz vem das sondas, vértice a vértice: serve para começar.
//   'multidao'            igual a 'gente'; use opcoes.extra para o vértice próprio
//   'vidro' 'aceso' 'efeito' 'rua'
//   opcoes.extra = {chave:'nome', uniforms:{...}, muda:(shader)=>void}   gancho de quem precisa de vértice próprio; muda() roda antes das nossas trocas
//
// A direção e a cor da luz principal, a hora, o embalo e o apagão chegam por LUZ, que a cena atualiza uma vez por quadro.
/** @import {FabricaMaterial} from '../contratos/tipos.js' */
import * as THREE from 'three';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const MAX_FURO = 40, MAX_ACESO = 48;
const texturaVazia = () => { const t = new THREE.Data3DTexture(new Uint8Array(4).fill(120), 1, 1, 1); t.needsUpdate = true; return t; };

/** Uniforms repartidos por todos os materiais. Só src/cena escreve aqui. */
export const LUZ = {
  uTrilhos: { value: v3(.85, .82, .78) }, uRua: { value: v3(1.6, 1.6, 1.6) }, uRuaFora: { value: v3(1.6, 1.6, 1.6) }, uCeu: { value: v3(.75, .88, 1) },
  uFaixa: { value: new THREE.Vector4(4, 4, 4, 4) },                                  // estrutura e móveis: x = A, y = B; rua: z = A, w = B
  uEmbalo: { value: [v3(), v3(), v3(), v3()] }, uEmbaloEm: { value: [v3(), v3(), v3(), v3()] },
  uAceso: { value: Array.from({ length: MAX_ACESO }, () => v3(1, 1, 1)) },
  uFuro: { value: new Float32Array(MAX_FURO).fill(1) },
  uLed: { value: Array.from({ length: 7 }, () => new THREE.Vector4()) }, uLedCor: { value: Array.from({ length: 7 }, () => v3()) },
  uPortaY: { value: 2.75 },
  uSondas: { value: /** @type {THREE.Texture} */ (texturaVazia()) },
  uKd: { value: v3(-.45, .55, .7).normalize() }, uKc: { value: v3(.85, .83, .8) }, uPiso: { value: .45 },
};

/** Luz de uma pessoa: seis cores (+x -x +y -y +z -z do Three) e a retícula dela. */
export function criaLuzDePessoa() {
  const cubo = { value: Array.from({ length: 6 }, () => v3(.6, .6, .6)) }, furo = { value: 1 };
  return { cubo, furo, /** @param {ArrayLike<number>} v 18 números de cena.luzEm */ poe(v) { for (let i = 0; i < 6; i++) cubo.value[i].set(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); } };
}

const VERTICE_PARS = /* glsl */`
varying vec3 vMundo;
#ifdef PINTADO
attribute vec4 _cor, _fx; varying vec4 vCor; varying vec4 vFx;
#endif
#ifdef L_ASSADA
attribute vec2 uv1; varying vec2 vL;
#endif
#ifdef L_VERTICE
attribute vec3 _la, _lb; uniform vec3 uTrilhos, uRua; varying vec3 vLuz;
#endif
#ifdef L_SONDA
uniform mediump sampler3D uSondas; uniform vec3 uTrilhos, uRua; varying vec3 vLuz;
// 9 x 18 x 3 pontos; em Z, 3 alturas x 6 faces x 2 camadas
vec3 sondaDe(vec3 g, float face, float camada){ vec3 c=texture(uSondas,vec3(g.xy,(camada*18.+face*3.+g.z)/36.)).rgb; return c*c*4.; }
vec3 sonda(vec3 p, vec3 n){
  float h=p.y<1.1?(p.y-.35)/.75:1.+(p.y-1.1)/.65;
  vec3 g=vec3(clamp(p.x,.5,8.5)/9.,(clamp(-p.z,-1.5,15.5)+2.)/18.,clamp(h,0.,2.)+.5),n2=n*n;
  float fx=n.x>0.?0.:1.,fy=n.y>0.?2.:3.,fz=n.z>0.?4.:5.;
  vec3 a=n2.x*sondaDe(g,fx,0.)+n2.y*sondaDe(g,fy,0.)+n2.z*sondaDe(g,fz,0.);
  vec3 b=n2.x*sondaDe(g,fx,1.)+n2.y*sondaDe(g,fy,1.)+n2.z*sondaDe(g,fz,1.);
  return a*uTrilhos+b*uRua; }
#endif
`;
const VERTICE = /* glsl */`
vec4 mundo_=vec4(transformed,1.); vec3 nm_=objectNormal;
#ifdef USE_INSTANCING
mundo_=instanceMatrix*mundo_; nm_=mat3(instanceMatrix)*nm_;
#endif
mundo_=modelMatrix*mundo_; vMundo=mundo_.xyz; nm_=normalize(mat3(modelMatrix)*nm_);
#ifdef PINTADO
vCor=_cor; vFx=_fx;
#endif
#ifdef L_ASSADA
vL=uv1;
#endif
#ifdef L_VERTICE
vLuz=_la*_la*4.*uTrilhos+_lb*_lb*4.*uRua;
#endif
#ifdef L_SONDA
vLuz=sonda(vMundo,nm_);
#endif
`;
const FRAGMENTO_PARS = /* glsl */`
varying vec3 vMundo;
uniform vec3 uTrilhos,uRua,uRuaFora,uCeu,uKd,uKc; uniform vec4 uFaixa; uniform float uPiso,uPortaY;
uniform vec4 uLed[7]; uniform vec3 uLedCor[7];
#ifdef PINTADO
varying vec4 vCor,vFx; uniform vec3 uAceso[${MAX_ACESO}]; uniform float uFuro[${MAX_FURO}];
#endif
#ifdef FURO
uniform float furo;
#endif
#ifdef L_ASSADA
varying vec2 vL; uniform sampler2D uLuzA,uLuzB;
#endif
#if defined(L_VERTICE)||defined(L_SONDA)
varying vec3 vLuz;
#endif
#ifdef L_CUBO
uniform vec3 cubo[6];
vec3 doCubo(vec3 n){ vec3 q=n*n; return q.x*(n.x>0.?cubo[0]:cubo[1])+q.y*(n.y>0.?cubo[2]:cubo[3])+q.z*(n.z>0.?cubo[4]:cubo[5]); }
#endif
#ifdef EMBALO
uniform vec3 uEmbalo[4],uEmbaloEm[4];
#endif
float peneira(vec2 p){ ivec2 q=ivec2(p)&3; int i=q.x+q.y*4;
  const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(B[i])+.5)/16.; }
float claro(vec3 c){ return dot(c,vec3(.3,.5,.2)); }
// reflexo sem mapa de ambiente: os trilhos e o vão da porta são achados por conta, então andam certo com a câmera
vec3 reflexo(vec3 p,vec3 r,float rug,vec3 perto){
  vec3 c=perto*(.42+.18*r.y); float oc=clamp(claro(perto)*1.5,0.,1.);
  #ifdef FORA
  float alto=smoothstep(-.1,.5,r.y); return mix(perto*.4,uCeu*1.1,alto*oc);
  #else
  if(r.y>.03){ float t=(3.22-p.y)/r.y; vec2 h=p.xz+r.xz*t; float l=.035+rug*rug*t*.85; vec3 s=vec3(0.);
    for(int i=0;i<7;i++){ vec4 a=uLed[i]; vec2 u=h-a.xy,w=a.zw-a.xy; float k=clamp(dot(u,w)/max(dot(w,w),1e-4),0.,1.),d=length(u-w*k); s+=uLedCor[i]*exp(-d*d/(l*l)); }
    c+=s*(.10/l)*oc; }
  if(r.z>.03&&p.z<-.05){ float t=-p.z/r.z; vec3 h=p+r*t; float m=.05+rug*rug*t*.6;
    float d=smoothstep(-m,m,h.x)*smoothstep(-m,m,9.-h.x)*smoothstep(-m,m,uPortaY-h.y)*smoothstep(-.6,.5,h.y); c+=uRua*.62*d*oc; }
  return c;
  #endif
}
`;
const FURA = /* glsl */`
#ifdef PINTADO
{ float f_=uFuro[int(vFx.z*255.+.5)]; if(f_<.999&&peneira(gl_FragCoord.xy)>=f_) discard; }
#endif
#ifdef FURO
if(furo<.999&&peneira(gl_FragCoord.xy)>=furo) discard;
#endif
`;
const COR = /* glsl */`
#ifdef PINTADO
diffuseColor.rgb*=pow(vCor.rgb,vec3(2.2));
#endif
`;
const RUG = /* glsl */`
float roughnessFactor=roughness;
#ifdef PINTADO
roughnessFactor=vCor.a;
#endif
#ifdef RUG_DA_COR
roughnessFactor=clamp(roughnessFactor+(.5-claro(sampledDiffuseColor.rgb))*1.1,.22,.95);
#endif
#ifdef PELE_ALFA
roughnessFactor=mix(roughness,.48,vColor.a);
#endif
`;
const METAL = /* glsl */`
float metalnessFactor=metalness;
#ifdef PINTADO
metalnessFactor=vFx.x;
#endif
`;
const ACENDE = /* glsl */`
#include <emissivemap_fragment>
#ifdef PINTADO
{ int a_=int(vFx.y*255.+.5); if(a_>0) totalEmissiveRadiance+=diffuseColor.rgb*uAceso[a_]; }
#endif
`;
const LUZES = /* glsl */`
vec3 nm_=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz), vm_=normalize(cameraPosition-vMundo);
vec3 luz_=vec3(0.);
#ifdef L_ASSADA
{ vec3 a_=texture2D(uLuzA,vL).rgb,b_=texture2D(uLuzB,vL).rgb;
  #ifdef FORA
  luz_=a_*a_*uFaixa.z*uTrilhos+b_*b_*uFaixa.w*uRuaFora;
  #else
  luz_=a_*a_*uFaixa.x*uTrilhos+b_*b_*uFaixa.y*uRua;
  #endif
}
#endif
#if defined(L_VERTICE)||defined(L_SONDA)
luz_=vLuz;
#endif
#ifdef L_CUBO
luz_=doCubo(nm_);
#endif
#ifdef EMBALO
for(int i=0;i<4;i++){ vec3 d_=vMundo-uEmbaloEm[i]; luz_+=uEmbalo[i]*exp(-dot(d_.xz,d_.xz)*.42)*(.45+.55*max(nm_.y,0.))*(.35+.65*clamp(luz_.g*2.,0.,1.)); }
#endif
#ifdef GENTE
{ float forca_=clamp(claro(luz_)*1.75,uPiso,1.35), l_=dot(nm_,uKd);
  #if defined(PELE)
  vec3 w_=smoothstep(vec3(-.42,-.20,-.12),vec3(1.),vec3(l_)); float p_=1.;
  #elif defined(PELE_ALFA)
  float p_=vColor.a; vec3 w_=mix(vec3(smoothstep(-.15,1.,l_)),smoothstep(vec3(-.42,-.20,-.12),vec3(1.),vec3(l_)),p_);
  #else
  vec3 w_=vec3(smoothstep(-.15,1.,l_)); float p_=0.;
  #endif
  vec3 kc_=uKc*forca_; float fr_=pow(1.-clamp(dot(nm_,vm_),0.,1.),3.);
  irradiance+=(luz_*1.05+kc_*w_)*PI*.72+luz_*fr_*mix(.7,1.1,p_)*PI*clamp(nm_.y*.6+.6,0.,1.);
  vec3 kv_=normalize((viewMatrix*vec4(uKd,0.)).xyz);
  reflectedLight.directSpecular+=kc_*2.2*saturate(dot(geometryNormal,kv_))*BRDF_GGX(kv_,geometryViewDir,geometryNormal,material);
}
#else
irradiance+=luz_*PI;
#endif
#if defined(RE_IndirectSpecular)
radiance+=reflexo(vMundo,reflect(-vm_,nm_),material.roughness,luz_);
#endif
#ifdef USE_CLEARCOAT
clearcoatRadiance+=reflexo(vMundo,reflect(-vm_,nm_),.12,luz_);
#endif
`;

/** @param {THREE.MeshStandardMaterial} m @param {Record<string,any>} defs @param {string} chave @param {Record<string,any>} [mais] @param {any} [extra] */
function ilumina(m, defs, chave, mais = {}, extra) {
  Object.assign(m.defines ||= {}, defs);
  m.onBeforeCompile = s => {
    if (extra && extra.muda) extra.muda(s);
    Object.assign(s.uniforms, LUZ, mais, extra && extra.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERTICE_PARS).replace('#include <project_vertex>', '#include <project_vertex>\n' + VERTICE);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAGMENTO_PARS)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FURA)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + COR)
      .replace('#include <roughnessmap_fragment>', RUG).replace('#include <metalnessmap_fragment>', METAL)
      .replace('#include <emissivemap_fragment>', ACENDE)
      .replace('#include <lights_fragment_maps>', LUZES);
  };
  m.customProgramCacheKey = () => chave;
  return m;
}

const CEU_V = /* glsl */`varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;
const CEU_F = /* glsl */`varying vec3 vD; uniform vec3 alto,baixo,sol,papelA,papelB; uniform float papel,estrelas,nuvens; uniform vec2 tela;
float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 d=normalize(vD); float y=clamp(d.y,0.,1.); vec3 c=mix(baixo,alto,pow(y,.55));
  vec2 q=d.xz/(d.y+.18)*1.4; float n=ruido(q*1.3)*.55+ruido(q*2.9)*.3+ruido(q*6.1)*.15; c=mix(c,mix(baixo,vec3(1.),.55)*max(max(alto.r,alto.g),alto.b)*1.15,smoothstep(.52,.78,n)*nuvens*smoothstep(.02,.2,d.y));
  float e=step(.9965,h21(floor(d.xz/(d.y+.3)*70.)))*estrelas*step(.12,d.y); c+=e*.8;
  c+=sol*pow(max(dot(d,normalize(vec3(.3,.22,.92))),0.),24.)*.5;
  vec2 u=gl_FragCoord.xy/tela-.5; float r=length(u*vec2(1.,.8)); vec3 pp=mix(papelA,papelB,smoothstep(.12,.72,r)); c=mix(c,pp,papel);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Céu de um degradê só, que na visão geral vira o papel dourado da maquete. */
export function materialDoCeu() {
  return new THREE.ShaderMaterial({ vertexShader: CEU_V, fragmentShader: CEU_F, side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: {
    alto: { value: v3() }, baixo: { value: v3() }, sol: { value: v3() }, papelA: { value: v3() }, papelB: { value: v3() }, papel: { value: 0 }, estrelas: { value: 0 }, nuvens: { value: 1 }, tela: { value: new THREE.Vector2(1, 1) } } });
}

/** Uso interno da cena: malha das nossas oficinas, com _COR (sRGB + rugosidade), _FX (metal, aceso, móvel, livre) e a luz assada.
 * @param {{mapa:THREE.Texture, a?:THREE.Texture, b?:THREE.Texture, fora?:boolean, luz:'assada'|'vertice'|'sonda', rugDaCor?:boolean, embalo?:boolean, dupla?:boolean}} o */
export function materialPintado(o) {
  const defs = { PINTADO: 1 };
  if (o.luz === 'assada') defs.L_ASSADA = 1; else if (o.luz === 'vertice') defs.L_VERTICE = 1; else defs.L_SONDA = 1;
  if (o.fora) defs.FORA = 1; else if (o.embalo !== false) defs.EMBALO = 1;
  if (o.rugDaCor) defs.RUG_DA_COR = 1;
  const m = new THREE.MeshStandardMaterial({ map: o.mapa, roughness: 1, metalness: 1, side: o.dupla ? THREE.DoubleSide : THREE.FrontSide });
  return ilumina(m, defs, 'pintado' + Object.keys(defs).join(), { uLuzA: { value: o.a || null }, uLuzB: { value: o.b || null } });
}

const guarda = new Map();
const RUGS = { solido: .6, produto: .5, gente: .82, multidao: .82, rua: .85 };

/** @type {FabricaMaterial} */
export function material(familia, opcoes = {}) {
  const proprio = opcoes.pessoa || opcoes.furo || opcoes.extra;
  const chave = proprio ? '' : familia + JSON.stringify({ ...opcoes, mapa: opcoes.mapa ? opcoes.mapa.uuid : 0 });
  if (!proprio && guarda.has(chave)) return guarda.get(chave);
  const m = faz(familia, opcoes);
  m.name = familia;
  if (!proprio) guarda.set(chave, m);
  return m;
}

/** @param {string} familia @param {Record<string,any>} o @returns {THREE.Material} */
function faz(familia, o) {
  const cor = new THREE.Color(o.cor ?? '#ffffff'), lado = o.dupla ? THREE.DoubleSide : THREE.FrontSide;
  const comum = { color: cor, map: o.mapa || null, vertexColors: !!o.porVertice, side: lado };
  if (familia === 'aceso') { const m = new THREE.MeshBasicMaterial(comum); m.color.multiplyScalar(o.brilho ?? 1.25); return m; }
  if (familia === 'efeito') return new THREE.MeshBasicMaterial({ ...comum, transparent: true, depthWrite: false, opacity: o.opacidade ?? 1, blending: o.soma ? THREE.AdditiveBlending : THREE.NormalBlending });
  const gente = familia === 'gente' || familia === 'multidao', vidro = familia === 'vidro';
  const defs = /** @type {Record<string,any>} */ (gente ? { GENTE: 1 } : {}), mais = {};
  if (familia === 'rua') defs.FORA = 1; else if (!vidro) defs.EMBALO = 1;
  if (o.pessoa) { defs.L_CUBO = 1; mais.cubo = o.pessoa.cubo; defs.FURO = 1; mais.furo = o.furo || o.pessoa.furo; } else defs.L_SONDA = 1;
  if (o.furo) { defs.FURO = 1; mais.furo = o.furo; }
  if (gente && o.pele === 'alfa') defs.PELE_ALFA = 1; else if (gente && o.pele) defs.PELE = 1;
  const dados = { ...comum, roughness: o.rug ?? (vidro ? .05 : gente && o.pele === true ? .48 : RUGS[familia] ?? .6), metalness: o.metal ?? 0 };
  const m = o.verniz ? new THREE.MeshPhysicalMaterial({ ...dados, clearcoat: o.verniz, clearcoatRoughness: .05 }) : new THREE.MeshStandardMaterial(dados);
  if (vidro || o.opaco === false) { m.transparent = true; m.opacity = o.opacidade ?? .14; m.depthWrite = false; }
  return ilumina(m, defs, [o.verniz ? 'v' : 'm', ...Object.keys(defs), o.extra ? o.extra.chave : ''].join(), mais, o.extra);
}
