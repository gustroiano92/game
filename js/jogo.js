// Correria no Mix: regras do jogo. O desenho da loja está em loja.js e os sons em som.js.

// ---------- ícones ----------
const ic=(d,v='0 0 40 36')=>`<svg viewBox="${v}" aria-hidden="true">${d}</svg>`;
const IC={
  pad:ic('<path d="M4 22C4 11 12 6 20 6s16 5 16 16c0 6-4 8-16 8S4 28 4 22Z" fill="#c9741f"/><path d="M6 20C7 12 13 8 20 8s13 4 14 12c0 4-4 5-14 5S6 24 6 20Z" fill="#f0a94c"/><path d="M13 12l5 8M20 11l5 8M27 13l4 6" stroke="#ffe0a3" stroke-width="3" stroke-linecap="round"/>'),
  fri:ic('<path d="M3 26 30 6l7 9v14H3Z" fill="#ffc400"/><path d="M3 26h34v5H3Z" fill="#e09a00"/><circle cx="26" cy="16" r="3" fill="#e09a00"/><circle cx="11" cy="21" r="8" fill="#d9405e"/><circle cx="11" cy="21" r="5.500" fill="#ff9db0"/><path d="M8 20h2M12 23h2M12 18h2" stroke="#fff" stroke-width="2"/>'),
  cx:ic('<path d="M8 4h24v10H8Z" fill="#17171d"/><path d="M11 6h18v6H11Z" fill="#7dff9a"/><path d="M5 15h30l3 16H2Z" fill="#e8112d"/><path d="M2 27h36v5H2Z" fill="#a80a1f"/><path d="M11 19h4M18 19h4M25 19h4M11 23h4M18 23h4M25 23h4" stroke="#fff" stroke-width="3"/>'),
  beb:ic('<path d="M17 3h6v6c5 3 6 6 6 10v14H11V19c0-4 1-7 6-10Z" fill="#c4142c"/><path d="M11 19h18v8H11Z" fill="#fff"/><path d="M16 2h8v4h-8Z" fill="#ffc400"/>'),
  mer:ic('<path d="M8 7h24l2 26H6Z" fill="#1f7bff"/><path d="M8 7l3-4h18l3 4Z" fill="#5aa0ff"/><circle cx="20" cy="20" r="8" fill="#fff"/><path d="M15 20q5 6 10 0" stroke="#ffb000" stroke-width="3" fill="none"/>'),
  doc:ic('<path d="M10 18 2 10v16ZM30 18l8-8v16Z" fill="#ff4fa8"/><circle cx="20" cy="18" r="12" fill="#ff4fa8"/><path d="M12 11q8 3 8 7t8 8M20 6q8 5 11 8" stroke="#fff" stroke-width="4" fill="none"/>'),
  caf:ic('<path d="M9 8h22v25H9Z" fill="#c4142c"/><path d="M12 3h16v6H12Z" fill="#8f0716"/><path d="M12 15h16v12H12Z" fill="#fff"/><ellipse cx="20" cy="21" rx="4" ry="5" fill="#6b2411"/><path d="M21 17q-3 4-1 8" stroke="#fff" stroke-width="1.500" fill="none"/>'),
  caixa:ic('<path d="M4 12h32v20H4Z" fill="#d8954a"/><path d="m4 12 6-7h20l6 7Z" fill="#eeb069"/><path d="M16 5h8v14h-8Z" fill="#fff0c2"/>'),
  lad:ic('<circle cx="20" cy="20" r="14" fill="#fbc79f"/><path d="M5 14C6 5 13 2 20 2s14 3 15 12Z" fill="#1f2937"/><path d="M5 15h30v9q-8 3-15-2-7 5-15 2Z" fill="#17171d" stroke="#fff" stroke-width="1"/><circle cx="13" cy="20" r="3" fill="#fff"/><circle cx="27" cy="20" r="3" fill="#fff"/>'),
  cor:ic('<path d="M20 33C-4 17 8 2 20 11c12-9 24 6 0 22Z" fill="#ff2e93"/>'),
  bravo:ic('<circle cx="20" cy="18" r="15" fill="#e8112d"/><path d="m9 11 8 4M31 11l-8 4M12 27q8-8 16 0" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none"/>'),
  carro:ic('<path d="M7 3v26M33 3v26" stroke="#8b99a5" stroke-width="3"/><path d="M6 11h28M6 20h28M6 29h28" stroke="#8b99a5" stroke-width="3"/><path d="M10 9q3-5 6 0M17 9q3-5 6 0M24 9q3-5 6 0M10 18q3-5 6 0M17 18q3-5 6 0M24 18q3-5 6 0M10 27q3-5 6 0M17 27q3-5 6 0M24 27q3-5 6 0" fill="#f0a94c" stroke="#c9741f" stroke-width="2"/><circle cx="9" cy="33" r="3" fill="#17171d"/><circle cx="31" cy="33" r="3" fill="#17171d"/>'),
  lei:ic('<path d="M9 12h22v22H9Z" fill="#fff" stroke="#1f7bff" stroke-width="2"/><path d="m9 12 5-8h12l5 8Z" fill="#1f7bff"/><path d="M9 20h22v8H9Z" fill="#1f7bff"/>'),
  ovo:ic('<path d="M3 20h34l-3 13H6Z" fill="#b98a5a"/><ellipse cx="11" cy="17" rx="6" ry="8" fill="#ffe6c9"/><ellipse cx="20" cy="17" rx="6" ry="8" fill="#fff3e2"/><ellipse cx="29" cy="17" rx="6" ry="8" fill="#ffe6c9"/><path d="M3 21h34v4H3Z" fill="#d6a877"/>'),
  car:ic('<rect x="3" y="6" width="34" height="24" rx="4" fill="#1f7bff"/><path d="M3 12h34v6H3Z" fill="#17171d"/><path d="M8 24h10" stroke="#fff" stroke-width="3"/>'),
  cel:ic('<rect x="11" y="2" width="18" height="32" rx="4" fill="#17171d"/><rect x="13" y="6" width="14" height="22" fill="#7ad7ff"/><circle cx="20" cy="31" r="1.500" fill="#fff"/>'),
  est:c=>ic(`<path d="m20 2 5.500 11.500L38 15l-9 8.500L31.500 35 20 29 8.500 35 11 23.500 2 15l12.500-1.500Z" fill="${c}" stroke="#2b1408" stroke-width="2" stroke-linejoin="round"/>`)
};

// ---------- progresso salvo no aparelho ----------
const CHAVE='correria-no-mix';
const NOVO=()=>({dia:1,caixa:0,up:{},estrelas:{},som:true,vistos:{},recPao:0,diaCx:1,recCx:0,diaFu:1,olho:0});
// um modo por vez: A loja inteira volta ao menu quando isto for true
const LOJA_INTEIRA=false;
let G=NOVO();
try{const s=JSON.parse(localStorage.getItem(CHAVE));if(s&&s.dia>0)G={...NOVO(),...s}}catch(e){}
// aberto pela vila (vila/): só o modo criança, com o som de lá, mais baixo, sem voz sintética e com menos movimento
const NA_VILA=new URLSearchParams(location.search).has('vila');
comSom=NA_VILA?Vila.e.som:G.som;if(NA_VILA)volume=.5*Vila.volume();
const salva=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(G))}catch(e){}};
const nv=k=>G.up[k]||0;
const MELHORIAS=[
  {k:'caixa2',n:'Abrir o caixa 2',t:'A Kethelyn começa a atender',c:60,max:1},
  {k:'forno',n:'Forno mais rápido',t:'A Rachel serve o pão mais depressa',c:70,max:3},
  {k:'fatiador',n:'Fatiador novo',t:'A Tatiane corta os frios mais depressa',c:80,max:3,dia:2},
  {k:'leitor',n:'Leitor de código',t:'Os caixas passam as compras mais depressa',c:80,max:3},
  {k:'treino',n:'Treino da equipe',t:'A faixa verde fica maior',c:90,max:3},
  {k:'ar',n:'Ar-condicionado',t:'Os clientes esperam com mais calma',c:100,max:3},
  {k:'tenis',n:'Tênis do Gustavo',t:'Ele corre mais para repor e perseguir',c:80,max:3,dia:3}
];
const preco=m=>Math.round(m.c*[1,2.2,4][nv(m.k)]/5)*5;
const NOVIDADES={
  1:['pad','Bem-vindo ao Mix!','Quando um cliente chegar, toque nele para atender. Toque de novo quando a barrinha estiver no verde: sai na hora e rende gorjeta.'],
  2:['fri','Abriram os frios','Agora tem queijo e presunto com a Tatiane. Quem espera demais vai embora sem pagar.'],
  3:['caixa','Prateleiras no jogo','Os produtos acabam. Toque na prateleira ou no aviso para o Gustavo ir repor.'],
  4:['lad','Tem ladrão de café!','Ele entra de máscara e sai de fininho. Toque nele para o Gustavo correr atrás.'],
  5:['cor','Lívia e Cecilia chegaram','Quando as meninas passarem correndo, toque nelas: a loja inteira fica mais feliz.']
};

// ---------- personagens ----------
const calmo=NA_VILA?{matches:true}:matchMedia('(prefers-reduced-motion: reduce)');
const GUS=gente('pai',406,240,{lado:.1}),LIV=gente('livi',296,240,{vel:1.9,lado:-.12}),CEC=gente('ceci',236,200,{vel:1.9,lado:0});
const raq=gente('raq',341,240,{}),tati=gente('tati',341,240,{}),vit=gente('vit',341,240,{}),kat=gente('kat',341,240,{}),LAD=gente('lad1',341,240,{lado:0});
// clientes: os cinco originais e mais nove com outras roupas
const ROUPA=['#8b3dff','#00a0c4','#ff4fa8','#ff7a1a','#2d62ff','#00a85c','#e8112d','#7a5230','#14808a','#c2185b','#5b6b1f','#3a3f4a','#d08a00'];
const BLUSA=['#ff7a1a','#ff2e4d','#ffd21f','#2d62ff','#00c26e'],SOMBRA=['#ec5f00','#d9142f','#f0b800','#1b48d9','#00a35c'];
const CLI=[];
for(let i=0;i<18;i++){
  const b=i%5;
  if(i>4){const e=$('c'+b).cloneNode(true),cor=ROUPA[i-5];e.id='c'+i;e.innerHTML=e.innerHTML.replaceAll(BLUSA[b],cor).replaceAll(SOMBRA[b],cor);loja.append(e)}
  CLI.push(gente('c'+i,341,240,{fase:'fora',n:i,lado:(i%5-2)*.11}));
}
const EQUIPE=[raq,tati,vit,kat],TODOS=[GUS,LIV,CEC,...EQUIPE,LAD,...CLI];

// ---------- postos e prateleiras ----------
const POSTOS={
  pad:{n:'Padaria',q:raq,x:6.55,z:[13.75,-.62],T:2.9,up:'forno',v:6,dia:1,mira:[5.2,1.3,14.4]},
  fri:{n:'Frios',q:tati,x:7.95,z:[13.7,-.62],T:3.9,up:'fatiador',v:12,dia:2,mira:[8.1,1.2,14.4]},
  cx1:{n:'Caixa 1',q:vit,x:4.02,z:[1.05,.92],T:3.2,up:'leitor',dia:1,mira:[3.2,1.1,2]},
  cx2:{n:'Caixa 2',q:kat,x:1.98,z:[1.05,.92],T:3.2,up:'leitor',dia:1,mira:[1.2,1.1,2]}
};
const PK=Object.keys(POSTOS);
const PRAT={
  beb:{n:'bebidas',x:1.34,badge:[.4,2.5,8.4],v:9},
  mer:{n:'mercearia',x:3.68,badge:[2.5,1.95,8.4],v:8},
  doc:{n:'doces',x:5.88,badge:[4.8,1.95,8.4],v:7},
  caf:{n:'café',x:7.92,badge:[6.9,2.1,8.4],v:10}
};
const RK=Object.keys(PRAT),CHEIO=5;
// no modo do pão a fila é comprida e dobra na frente dos congelados
// no caixa a fila cresce para dentro da loja: quem pagou sai pela frente sem atravessar ninguém
const lugar=(s,i)=>modo==='furto'&&s===POSTOS.pad?(i<3?[s.x,13.75-.92*i]:[s.x-.9*(Math.min(i,6)-2),11.91]):modo==='pao'&&s===POSTOS.pad?(i<3?[s.x+(i%2?.2:0),13.75-.88*i]:[s.x-.68*(Math.min(i,7)-2),11.95]):[s.x+(i%2?.14:0),s.z[0]+s.z[1]*Math.min(i,4)];

// ---------- brilhos e fogos ----------
const cv=document.querySelector('canvas.fx'),x=cv.getContext('2d');
let W=0,H=0,dpr_=1,brilhos=[],fai=[],sujo=false;
function brilho(p,Y,n){const q=pr(p.x,Y,p.z),s=ppm(p.x,Y,p.z);for(let i=0;i<n;i++)brilhos.push({x:q[0]+r(-.35,.35)*s,y:q[1]+r(-.2,.2)*s,vx:r(-30,30),vy:r(-50,10),t:0,T:r(.5,.9),s:r(.07,.14)*s})}
function fogo(X,Y){if(calmo.matches)return;const c=['#ff4fa8','#ffffff','#ff3b3b','#7a2bff','#00b36b','#1f7bff'][Math.random()*6|0],v=Math.min(W,H)*r(.4,.65);for(let i=0;i<46;i++){const a=i/46*6.283;fai.push({x:X,y:Y,vx:Math.cos(a)*v*(i%2?1:.6),vy:Math.sin(a)*v*(i%2?1:.6),t:0,T:r(.9,1.5),c})}}
function pinta(d){
  if(!brilhos.length&&!fai.length){if(sujo){x.clearRect(0,0,W,H);sujo=false}return}
  sujo=true;x.clearRect(0,0,W,H);
  brilhos=brilhos.filter(b=>{b.t+=d;b.x+=b.vx*d;b.y+=b.vy*d;return b.t<b.T});
  for(const b of brilhos){const s=b.s*1.3;x.globalAlpha=Math.max(0,1-b.t/b.T);x.fillStyle='#fff27a';x.beginPath();x.moveTo(b.x,b.y-s);x.quadraticCurveTo(b.x,b.y,b.x+s,b.y);x.quadraticCurveTo(b.x,b.y,b.x,b.y+s);x.quadraticCurveTo(b.x,b.y,b.x-s,b.y);x.quadraticCurveTo(b.x,b.y,b.x,b.y-s);x.fill()}
  fai=fai.filter(p=>{p.t+=d;const k=Math.exp(-2.3*d);p.vx*=k;p.vy=p.vy*k+70*d;p.x+=p.vx*d;p.y+=p.vy*d;return p.t<p.T});
  x.lineCap='round';x.lineWidth=4;
  for(const p of fai){x.globalAlpha=Math.max(0,Math.min(1,(1-p.t/p.T)*1.8));x.strokeStyle=p.c;x.beginPath();x.moveTo(p.x-p.vx*.07,p.y-p.vy*.07);x.lineTo(p.x+.1,p.y);x.stroke()}
  x.globalAlpha=1;
}
// ---------- textos que sobem, balões e etiquetas ----------
const bal=$('baloes');
function voa(txt,X,Y,Z,cl=''){
  const q=pr(X,Y,Z),e=document.createElement('div');e.className='voa '+cl;e.textContent=txt;bal.append(e);
  const px=Math.max(8,Math.min(W-e.offsetWidth-8,q[0]-e.offsetWidth/2));
  e.animate([{transform:`translate(${px}px,${q[1]-20}px)`,opacity:1},{transform:`translate(${px}px,${q[1]-50}px)`,opacity:1,offset:.7},{transform:`translate(${px}px,${q[1]-70}px)`,opacity:0}],{duration:1300}).onfinish=()=>e.remove();
}
function balao(p){const e=document.createElement('div');e.className='bl';e.innerHTML='<div></div>';bal.append(e);p.bl=e;p.blk='';p.blg=-1}
CLI.forEach(balao);balao(LAD);balao(LIV);
for(const k of RK){const e=document.createElement('div');e.className='est';e.hidden=true;e.innerHTML=IC[k]+'<span></span>';bal.append(e);PRAT[k].el=e}
function mostraBalao(p,icone,pac){
  const e=p.bl,on=!!icone;
  if(p.blon!==on){p.blon=on;e.classList.toggle('v',on)}
  if(!on)return;
  if(p.blk!==icone){p.blk=icone;e.firstChild.innerHTML=IC[icone]||`<b>${icone}</b>`}
  const g=Math.ceil(pac*20);
  if(g!==p.blg){p.blg=g;e.style.setProperty('--g',g*18+'deg');e.style.setProperty('--c',pac>.55?'#00a85c':pac>.28?'#ff9a00':'#e8112d');e.classList.toggle('r',pac<=.28)}
  const q=pr(p.x+(p.ox||0),(p.y||0)+(p===LIV?1.75:modo==='furto'?2.5*TAM:2.1),p.z+(p.oz||0));e.style.transform=`translate(${q[0]}px,${Math.max(q[1],100)}px) scale(var(--e,1))`;
}
let avisoT=0;
function aviso(t,s=2.2){const e=$('aviso');e.textContent=t;e.classList.add('on');avisoT=s}

// ---------- barrinha do atendimento, em cima do cliente ----------
for(const k of PK){
  const s=POSTOS[k],e=document.createElement('div');e.className='tri';e.innerHTML='<u></u><s></s>';
  bal.append(e);s.el=e;s.alvo=e.firstChild;s.pino=e.lastChild;
}


// ---------- partida ----------
let J_=null,rodando=false,modo='loja';
const duracao=n=>Math.min(100,62+n*4),intervalo=n=>Math.max(1.75,5.6-n*.36);
// meta: clientes esperados x gasto médio x quanto da loja é preciso dar conta
function meta(n){const gasto=n<2?9:n<3?15:n<6?17:19;return Math.round(duracao(n)/intervalo(n)*gasto*Math.min(.84,.62+n*.025)/5)*5}
function comeca(){
  const n=G.dia;
  J_={n,t:0,dur:duracao(n),din:0,meta:meta(n),atendidos:0,perdidos:0,combo:0,melhor:0,prox:1,estoque:{},pede:[],lad:n>=4?[.3,...(n>=7?[.7]:[])]:[],men:n>=5?[.4,.8]:[],fechou:false};
  RK.forEach(k=>J_.estoque[k]=CHEIO);
  arruma();
  document.body.classList.toggle('calmo',calmo.matches);
  fecha();rodando=true;
}
function arruma(){
  esteiras=5;carX=2.7;carZ=14.25;if(CAR)desenhaCarro();
  for(const k of PK){const s=POSTOS[k];s.fila=[];s.serv=null;s.aberto=G.dia>=s.dia&&(k!=='cx2'||nv('caixa2')>0);s.q.cl='';s.q.pulo=0;s.q.oculto=!s.aberto}
  Object.assign(raq,{x:5.6,z:15.35,y:.3});Object.assign(tati,{x:8,z:15.2,y:.25});Object.assign(vit,{x:2.62,z:2.05,y:.12});Object.assign(kat,{x:.63,z:2.05,y:.12});
  Object.assign(GUS,{x:5.88,z:4.9,y:0,oculto:false,rota:[],fase:'',modo:'livre',leva:false,cl:''});
  Object.assign(LAD,{fase:'fora',modo:'fora',rota:[],cl:''});
  for(const p of[LIV,CEC])Object.assign(p,{fase:'fora',rota:[],cl:'',pulo:0,modo:'fora'});
  for(const c of CLI)Object.assign(c,{fase:'fora',rota:[],estado:'fora',temp:false,temq:false,costas:false,pedidao:false}),c.bl&&c.bl.classList.remove('pedidao');
  elSeta.className='';
}
const presentes=()=>CLI.filter(c=>c.estado!=='fora');
const contam=()=>CLI.filter(c=>c.estado!=='fora'&&c.estado!=='sai'&&c.estado!=='paga');

// ---------- clientes ----------
function entra(){
  const livres=CLI.filter(c=>c.estado==='fora');if(!livres.length||contam().length>=13)return;
  const c=livres[Math.random()*livres.length|0],n=J_.n,op=['pad','pad'];
  if(n>=2)op.push('fri','fri');if(n>=3)op.push(...RK);
  const q=Math.random()<Math.min(.65,.2+n*.06)?(n>=4&&Math.random()<.3?3:2):1,L=[];
  while(L.length<Math.min(q,new Set(op).size)){const k=op[Math.random()*op.length|0];if(!L.includes(k))L.push(k)}
  Object.assign(c,{x:7.5,z:-1.7,vel:r(2.8,3.2),lista:L,i:0,pac:1,conta:0,gor:0,temp:false,temq:false});
  proximo(c);
}
function proximo(c){
  c.costas=false;
  const k=c.lista[c.i];
  if(!k){
    const a=['cx1','cx2'].filter(k=>POSTOS[k].aberto),carga=k=>POSTOS[k].fila.length+CLI.filter(o=>o.estado==='vai'&&o.quer===k).length;
    c.quer=a.sort((p,q)=>carga(p)-carga(q))[0];
  }else c.quer=k;
  c.estado='vai';
  if(PRAT[c.quer])rota(c,PRAT[c.quer].x+r(-.18,.18),r(7,10.4));
  else rota(c,...lugar(POSTOS[c.quer],POSTOS[c.quer].fila.length));
}
function reorganiza(s){s.fila.forEach((c,i)=>{const[X,Z]=lugar(s,i);if(c.x!==X||c.z!==Z){c.rota=[[X,Z]];c.fase='anda'}})}
const SAI=6.6; // sai por um lado da porta e entra pelo outro
function embora(c,bravo){
  const s=POSTOS[c.quer];if(s&&s.fila.includes(c)){s.fila.splice(s.fila.indexOf(c),1);reorganiza(s)}
  c.estado='sai';c.bravo=bravo;c.costas=false;c.vel=bravo?3:modo==='furto'?c.ritmo:2.4;if(modo==='furto')passoDe(c);
  if((modo==='caixa'||modo==='furto')&&bravo){rota(c,SAI,.4);c.rota.push([SAI,-1.8]);return}
  if(modo==='pao'&&bravo){perdeVida(c);rota(c,SAI,.4);c.rota.push([SAI,-1.8]);return}
  if(bravo){J_.perdidos++;J_.combo=0;SOM.bravo();voa('Desisti!',c.x,2.6,c.z,'mau');rota(c,7.4,.4);c.rota.push([7.4,-1.8])}
  else{c.rota=[[c.x,-.15],[SAI,-.2],[SAI,-1.8]];c.fase='anda'}
}
// ---------- ninguém atravessa ninguém: desvia para o lado e, se não couber, recua e dá passagem ----------
// o caminho (x, z) não muda; ox e oz são o quanto a pessoa está para o lado
let EVITA=true;
const larg=()=>modo==='furto'?.4:.34;
const naVez=c=>c.nafila||c.napad||c.estado==='fila'||c.estado==='preso';
function custo(c,X,Z,dx,dz){
  const R=larg()*1.9;let k=0;
  for(const o of[...CLI,GUS,LIV,CEC]){
    if(o===c||o.fase==='fora'||o.estado==='fora'||o.oculto)continue;
    const ex=o.x+(o.ox||0)-X,ez=o.z+(o.oz||0)-Z,frente=ex*dx+ez*dz;
    if(frente<-.25||frente>1.5)continue;
    const lado=Math.abs(ex*dz-ez*dx);if(lado<R)k+=(1-lado/R)*(1.7-frente);
  }
  return k;
}
function andaSem(c,d){
  if(!EVITA||c.estado==='preso'||naVez(c)||!c.rota.length)return anda(c,d);
  const[X,Z]=c.rota[0],q=Math.hypot(X-c.x,Z-c.z);if(q<.02)return anda(c,d);
  const dx=(X-c.x)/q,dz=(Z-c.z)/q,L=larg();
  // mão direita primeiro; fica no lado em que já está se der no mesmo
  let m=null,mk=1e9;
  for(const s of[0,1,-1]){const k=custo(c,c.x+dz*L*s,c.z-dx*L*s,dx,dz)+(s===(c.mao_||0)?0:.12)+(s<0?.05:0);if(k<mk){mk=k;m=s}}
  c.mao_=m;c.tx=dz*L*m;c.tz=-dx*L*m;
  c.folga=Math.max(0,(c.folga||0)-d);
  if(mk>.75&&!c.folga&&q>.3){
    c.trava=(c.trava||0)+d;
    if(c.trava>1.6){c.folga=2.5;c.trava=0}
    else if(outroPassa(c,dx,dz)){
      // volta um passo, sem sair do trecho em que está
      const v=c.trava<.6?c.vel*.35*d:0;c.x-=dx*v;c.z-=dz*v;return false;
    }
  }else c.trava=0;
  return anda(c,d);
}
// só um dos dois cede: quem encontra alguém parado, ou o de número maior
function outroPassa(c,dx,dz){
  return CLI.some(o=>{
    if(o===c||o.estado==='fora'||o.fase==='fora')return false;
    const ex=o.x-c.x,ez=o.z-c.z,f=ex*dx+ez*dz;if(f<-.1||f>1.5||Math.abs(ex*dz-ez*dx)>.9)return false;
    return o.fase!=='anda'||o.n<c.n;
  });
}
function ajeita(c,d){
  let X=c.tx||0,Z=c.tz||0;
  if(!EVITA||naVez(c))X=Z=0;
  else if(c.fase!=='anda'){Z=0;X=modo==='furto'&&c.estado==='passeia'?-larg():0} // parado escolhendo: encosta na prateleira
  const v=2.4*d,a=X-(c.ox||0),b=Z-(c.oz||0),q=Math.hypot(a,b),u=q<=v?1:v/q;
  c.ox=(c.ox||0)+a*u;c.oz=(c.oz||0)+b*u;
}
// escolhe na prateleira o ponto mais longe de quem já está lá
function vaga(c,X,a,b){
  let m=a,mk=-1;
  for(let i=0;i<8;i++){const z=r(a,b);let k=9;for(const o of CLI)if(o!==c&&o.estado!=='fora'&&o.vagaX===X)k=Math.min(k,Math.abs(o.vagaZ-z));if(k>mk){mk=k;m=z}if(k>=9)break}
  c.vagaX=X;c.vagaZ=m;return m;
}
function cliente(c,d){
  if(c.estado==='fora')return;
  const chegou=c.fase!=='anda'||andaSem(c,d);ajeita(c,d);
  if(chegou)c.fase='';
  if(modo==='furto'&&(c.preso>0||c.estado==='passeia'||c.estado==='entrega'||c.estado==='preso'))return clienteFu(c,d,chegou);
  if(c.estado==='sai'){if(chegou){if(modo==='furto')saiuFu(c);c.estado='fora';c.fase='fora'}return}
  if(modo==='caixa')return clienteCx(c,d,chegou);
  if(c.estado==='paga')return paga(c,d,chegou);
  if(c.estado==='vai'){
    if(!chegou)return;
    if(PRAT[c.quer]){c.estado='prat';c.t=1.3}
    else{const s=POSTOS[c.quer];s.fila.push(c);c.estado='fila';c.costas=c.quer==='pad'||c.quer==='fri';reorganiza(s)}
    return;
  }
  if(c.estado==='prat'){
    if(J_.estoque[c.quer]>0||c.pegou){
      if(!c.pegou){c.pegou=true;J_.estoque[c.quer]--}
      if((c.t-=d)<=0){c.pegou=false;c.conta+=PRAT[c.quer].v;c.pac=Math.min(1,c.pac+.3);c.i++;brilho(c,1.2,5);proximo(c)}
      return;
    }
  }
  if(c.estado==='serve')return;
  if(modo==='pao'){c.pac-=d/(J_.calma*(c.pedidao?1.35:1));if(c.pac<=0)embora(c,true);return}
  c.pac-=d/(21*(1+.14*nv('ar'))*Math.max(.55,1-J_.n*.035));
  if(c.pac<=0)embora(c,true);
}

// ---------- atendimento: um toque começa, outro no verde termina na hora ----------
// quem é o próximo de cada fila fica com o balão maior
function marcaFrente(){for(const c of CLI){const f=c.estado==='fila'&&POSTOS[c.quer].fila[0]===c;if(c.frente!==f){c.frente=f;c.bl.classList.toggle('frente',f)}}}
function atende(k){
  if(!rodando)return;
  const s=POSTOS[k];
  if(!s.aberto){aviso(k==='cx2'?'Abra o caixa 2 nas melhorias, no fim do dia':'Abre no dia '+s.dia);return}
  const v=s.serv;
  if(v){
    if(v.errou)return;
    const u=v.t/v.T;
    if(u>=v.a&&u<=v.b){
      J_.combo++;J_.melhor=Math.max(J_.melhor,J_.combo);v.c.gor+=1+Math.min(4,J_.combo);G.vistos.verde=(G.vistos.verde||0)+1;
      SOM.perfeito(J_.combo);voa(J_.combo>1?'Perfeito x'+J_.combo:'Perfeito!',v.c.x,2.7,v.c.z,'bom');brilho(v.c,1.3,14);termina(k);
    }else if(u>.12){v.errou=true;v.T+=.7;v.t=v.t*(v.T/(v.T-.7));J_.combo=0;SOM.erra()}
    return;
  }
  const c=s.fila[0];
  if(!c||c.fase==='anda')return;
  c.estado='serve';G.vistos.toque=(G.vistos.toque||0)+1;SOM.toca();
  const larg=.15*(1+.28*nv('treino')),a=r(.42,.9-larg);
  s.serv={c,t:0,T:s.T*(1-.16*nv(s.up)),a,b:a+larg,errou:false};
  s.alvo.style.left=a*100+'%';s.alvo.style.width=larg*100+'%';
}
function termina(k){
  const s=POSTOS[k],c=s.serv.c;s.serv=null;
  c.pac=Math.min(1,c.pac+.4);
  if(k==='cx1'||k==='cx2'){
    const g=c.gor+(c.pac>.85?2:0),t=c.conta+g;J_.din+=t;J_.atendidos++;SOM.caixa();
    voa('+R$ '+t,c.x,2.1,c.z);embora(c,false);
  }else{
    c.conta+=s.v;c.i++;if(k==='pad')c.temp=true;else c.temq=true;SOM.pronto();
    s.fila.shift();proximo(c);reorganiza(s);
  }
}
function postos(d){
  for(const k of PK){const s=POSTOS[k],v=s.serv;if(v&&(v.t+=d)>=v.T)termina(k)}
  // poses da equipe
  const a=POSTOS.pad.serv,b=POSTOS.fri.serv;
  raq.passo+=d*(a?9:5);raq.pulo=Math.abs(Math.sin(raq.passo))*(a?.3:.1);raq.cl=a?(a.t/a.T>.4?'leva':'festa'):'';
  raq.x+=((a?6.3:5.6)-raq.x)*Math.min(1,d*5);
  const u=b?b.t/b.T:-1;
  tati.passo+=d*(b?7:4);tati.pulo=Math.abs(Math.sin(tati.passo))*.06;tati.cl=u<0?'':u<.55?'fatia':u<.85?'pesa':'leva';
  $('fat').className='obj'+(u>=0&&u<.55?' corta':'');$('bal').className='obj'+(u>=.55?' pesando':'');
  const g=(u>=.55?Math.min(200,Math.round((u-.55)*50)*10):0)+' g';if($('peso').textContent!==g)$('peso').textContent=g;
  for(const k of['cx1','cx2']){const s=POSTOS[k];s.q.cl=s.serv?'passa':'';$('i_'+k).className='compras'+(s.serv?' on':'')}
}

// ---------- Gustavo: repõe prateleira e corre atrás do ladrão ----------
function repor(k){
  if(!rodando||J_.n<3||J_.pede.includes(k)||GUS.alvo===k)return;
  if(J_.estoque[k]>=CHEIO){aviso('Essa prateleira está cheia');return}
  SOM.toca();J_.pede.push(k);
}
const velG=()=>3.5*(1+.2*nv('tenis'));
function gustavo(d){
  const p=GUS;p.vel=velG();
  if(p.modo==='persegue')return persegue(p,d);
  if(p.modo==='livre'){
    if(J_.pede.length){p.alvo=J_.pede.shift();p.modo='busca';rota(p,1.1,15.4)}
    else{if(p.fase==='anda'&&anda(p,d))p.fase='';if(p.fase!=='anda'){p.fase='';if(Math.hypot(p.x-5.88,p.z-4.9)>1)rota(p,5.88,4.9)}}
    return;
  }
  if(p.fase==='anda'){if(!anda(p,d))return;if(p.modo==='busca'){p.fase='pega';p.t=.4}else{p.fase='poe';p.t=.8}return}
  if((p.t-=d)>0)return;
  if(p.modo==='busca'){p.leva=true;p.modo='leva';rota(p,PRAT[p.alvo].x,8.4)}
  else{J_.estoque[p.alvo]=CHEIO;brilho(p,1.5,14);SOM.pronto();voa('Cheinha!',p.x,2.6,p.z,'bom');p.leva=false;p.alvo=null;p.modo='livre';p.fase=''}
}
function chamaGustavo(){
  if(!rodando||LAD.modo==='fora'||LAD.modo==='solto'||GUS.modo==='persegue')return;
  if(GUS.alvo){J_.pede.unshift(GUS.alvo);GUS.alvo=null}
  GUS.leva=false;GUS.modo='persegue';GUS.rc=0;GUS.rota=[];SOM.alerta();voa('Ei, volta aqui!',GUS.x,2.8,GUS.z);
  if(LAD.modo!=='foge')foge();
}
function foge(){const p=LAD;p.vel=2.5;p.cl='corre'+(p.pegou?' tem2':'');p.modo='foge';rota(p,7.4,.4);p.rota.push([7.4,-1.8])}
function persegue(p,d){
  const l=LAD;p.vel=velG()*1.18;p.fase='anda';
  if(l.modo!=='foge'){p.modo='livre';p.fase='';return}
  if(Math.hypot(p.x-l.x,p.z-l.z)<.75){
    const v=l.pegou?20:10;J_.din+=v;voa((l.pegou?'Pegou o café! ':'Flagrante! ')+'+R$ '+v,l.x,2.6,l.z,'bom');brilho(l,1.3,22);SOM.festa();
    l.pegou=false;l.cl='corre';l.vel=3.6;l.modo='solto';p.modo='livre';p.fase='';return;
  }
  if((p.rc-=d)<=0||!p.rota.length){
    p.rc=.3;
    if((p.z<5.4&&l.z<5.4&&p.x>5.7)||(zona(p.z)==='m'&&zona(l.z)==='m'&&perto(p.x)===perto(l.x)))p.rota=[[l.x,l.z]];
    else rota(p,l.x,l.z);
  }
  anda(p,d);
}
function ladrao(d){
  const p=LAD,u=J_.t/J_.dur;
  if(p.modo==='fora'){if(J_.lad.length&&u>J_.lad[0]){J_.lad.shift();Object.assign(p,{x:7.5,z:-1.7,vel:1.7,cl:'espia',modo:'entra',pegou:false});rota(p,7.85,10.2)}return}
  if(p.fase==='anda'){
    if(!anda(p,d))return;p.fase='';
    if(p.modo==='entra'){p.modo='rouba';p.t=3}
    else{if(p.pegou){J_.din=Math.max(0,J_.din-20);voa('Levou o café! -R$ 20',7,1.5,1,'mau');SOM.bravo()}p.modo='fora';p.fase='fora';p.cl=''}
    return;
  }
  if(p.modo==='rouba'){
    p.t-=d;p.cl=p.t>2?'pegaC':p.t>1?'enfia tem1':'pegaC tem1';
    if(p.t<=0){p.pegou=true;p.modo='sai';p.vel=1.05;p.cl='espia fininho tem2';rota(p,7.4,.4);p.rota.push([7.4,-1.8]);aviso('Ladrão de café! Toque nele!');SOM.alerta()}
  }
}
// ---------- Lívia e Cecilia ----------
function meninas(d){
  const u=J_.t/J_.dur;
  if(LIV.modo==='fora'){if(J_.men.length&&u>J_.men[0]){J_.men.shift();[LIV,CEC].forEach((p,i)=>{Object.assign(p,{x:1.2,z:15.3+i*.3,vel:1.9,cl:'corre',modo:'corre',pulo:0});p.rota=[[1.6,TR],[5.88,TR],[5.88,FR],[3.68,FR],[3.68,TR],[1.6,TR],[1.2,15.4]];p.fase='anda';p.espera=i*.5})}return}
  for(const p of[LIV,CEC]){
    if(p.modo==='festa'){p.t-=d;p.pulo=Math.abs(Math.sin(p.t*8+(p===CEC?1.2:0)))*.25;if(p.t<=0){p.modo='corre';p.cl='corre';p.pulo=0;p.fase='anda'}}
    else if(p.modo==='corre'){if((p.espera-=d)>0)continue;if(anda(p,d)){p.modo='fora';p.fase='fora'}}
  }
}
function alegria(){
  if(!rodando||LIV.modo!=='corre'||LIV.usou===J_.men.length+'/'+J_.n+'/'+J_.t0)return;
  LIV.usou=J_.men.length+'/'+J_.n+'/'+J_.t0;
  for(const p of[LIV,CEC]){p.modo='festa';p.cl='festa';p.fase='';p.t=1.6}
  for(const c of contam()){c.pac=1;brilho(c,1.6,4)}
  SOM.festa();voa('Todo mundo feliz!',LIV.x,2.5,LIV.z,'bom');fogo(W/2,H*.35);
}
const alegriaPronta=()=>modo!=='furto'&&LIV.modo==='corre'&&LIV.usou!==J_.men.length+'/'+J_.n+'/'+J_.t0;

// ---------- toque direto na loja ----------
loja.addEventListener('pointerdown',e=>{
  if(!rodando)return;acordaSom();if(modo==='caixa')return toqueCx(e);if(modo==='furto')return toqueFu(e);if(modo==='pao'&&!alegriaPerto(e))return toquePao(e);
  const A=[],pt=(X,Y,Z,f,R=44)=>{const q=pr(X,Y,Z),D=Math.hypot(q[0]-e.clientX,q[1]-e.clientY);if(D<R)A.push([D,f])};
  if(LAD.modo!=='fora'&&LAD.modo!=='solto')pt(LAD.x,1,LAD.z,chamaGustavo,56);
  if(alegriaPronta()){pt(LIV.x,.9,LIV.z,alegria,56);pt(CEC.x,.8,CEC.z,alegria,50)}
  if(!A.length){
    for(const k of PK){const s=POSTOS[k],c=s.serv?s.serv.c:s.fila[0];pt(...s.mira,()=>atende(k),50);if(c){pt(c.x,1.2,c.z,()=>atende(k),48);pt(c.x,2.4,c.z,()=>atende(k),48)}}
    if(J_.n>=3)for(const k of RK){pt(...PRAT[k].badge,()=>repor(k),40);for(const c of CLI)if(c.estado==='prat'&&c.quer===k)pt(c.x,1.7,c.z,()=>repor(k),34)}
  }
  A.sort((a,b)=>a[0]-b[0]);if(A[0])A[0][1]();
});
addEventListener('keydown',e=>{
  if(e.repeat)return;
  const k=PK['1234'.indexOf(e.key)];if(k&&e.key!==''){acordaSom();if(modo==='loja')atende(k)}
  if(e.key==='Escape'&&rodando)pausar();
});

// ---------- avisos de tarefa, topo e postos ----------
let tarefaAntes='';
function painel(){
  const T=[];
  if(LAD.modo!=='fora'&&LAD.modo!=='solto')T.push(['lad',GUS.modo==='persegue'?'Gustavo na cola!':'Pega ladrão!',GUS.modo==='persegue']);
  if(alegriaPronta())T.push(['cor','Lívia e Cecilia!',false]);
  if(J_.n>=3)for(const k of RK)if(J_.estoque[k]<=1||GUS.alvo===k||J_.pede.includes(k)){const vai=GUS.alvo===k||J_.pede.includes(k);T.push([k,(vai?'Repondo ':'Repor ')+PRAT[k].n,vai])}
  const s=JSON.stringify(T);
  if(s!==tarefaAntes){
    tarefaAntes=s;
    $('tarefas').innerHTML=T.slice(0,4).map(([k,t,f])=>`<button type="button" class="tarefa${f?' feita':''}${k==='lad'?' ladrao':''}" data-k="${k}">${IC[k]}${t}</button>`).join('');
  }
  for(const k of PK){
    const s=POSTOS[k],v=s.serv,u=v?v.t/v.T:0,ja=v&&!v.errou&&u>=v.a&&u<=v.b;
    const cl='tri'+(v?' v':'')+(ja?' ja':'')+(v&&v.errou?' errou':'');
    if(s.el.className!==cl)s.el.className=cl;
    if(v){s.pino.style.left=u*100+'%';const q=pr(v.c.x,2.1,v.c.z);s.el.style.transform=`translate(${Math.max(46,Math.min(W-46,q[0]))}px,${Math.max(q[1],100)}px)`}
  }
  marcaFrente();
  if(modo==='pao')return;
  const din=`R$ ${J_.din} de ${J_.meta}`;if($('metaTexto').textContent!==din){$('metaTexto').textContent=din;$('metaBarra').style.transform=`scaleX(${Math.min(1,J_.din/J_.meta)})`}
  const g=Math.round(Math.min(1,J_.t/J_.dur)*72)*5+'deg';if(J_.g!==g){J_.g=g;$('relogio').style.setProperty('--g',g)}
  for(const k of RK){
    const e=PRAT[k].el,on=J_.n>=3;if(e.hidden===on)e.hidden=!on;if(!on)continue;
    const n=J_.estoque[k];if(PRAT[k].n_!==n){PRAT[k].n_=n;e.lastChild.textContent=n;e.className='est'+(n===0?' vazio':n<=2?' pouco':'')}
  }
}
$('tarefas').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();acordaSom();tarefa(b.dataset.k)}});
$('tarefas').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail===0)tarefa(b.dataset.k)});
const tarefa=k=>k==='lad'?chamaGustavo():k==='cor'?alegria():repor(k);
// dicas só nos primeiros atendimentos
function dica(){
  if(J_.n!==1||avisoT>.3)return;
  const v=PK.map(k=>POSTOS[k]).find(s=>s.serv&&!s.serv.errou);
  if(v&&(G.vistos.verde||0)<3)return aviso('Toque de novo quando estiver no verde!',.6);
  const s=PK.map(k=>POSTOS[k]).find(s=>!s.serv&&s.fila[0]&&s.fila[0].fase!=='anda');
  if(s&&(G.vistos.toque||0)<5)aviso(s===POSTOS.pad?'Toque no cliente para atender':'Agora toque no cliente do caixa',.6);
}

// ---------- quadro a quadro ----------
function simula(d){
  if(modo==='pao')return simulaPao(d);if(modo==='caixa')return simulaCx(d);if(modo==='furto')return simulaFu(d);
  J_.t+=d;
  if(J_.t<J_.dur){if((J_.prox-=d)<=0){entra();const u=J_.t/J_.dur,pico=J_.n>=4&&u>.45&&u<.65?.65:1;J_.prox=intervalo(J_.n)*pico*r(.75,1.25)}}
  else if(!J_.fechou){J_.fechou=true;aviso('Portas fechadas: atenda quem ficou!',3);SOM.fim()}
  for(const c of CLI)cliente(c,d);
  postos(d);gustavo(d);ladrao(d);meninas(d);
  if(J_.fechou&&!contam().length&&(LAD.modo==='fora'||LAD.modo==='solto'))acabou();
}
// ---------- as caixas: Kethelyn mexe no celular, fica séria, dança ou espana, e larga tudo quando chega cliente; Vitoria muda de humor, mas nunca fica feliz ----------
{
  const m=kat.el.querySelector('.fone').parentNode;m.classList.add('maos');
  const br=(lado,c,s,h='')=>`<g class="${lado}"><path d="${c}" stroke="#fbc79f" stroke-width="12"/>${h}<path d="${s}" stroke="${lado==='ke'?'#a04dff':'#8330f0'}" stroke-width="18"/></g>`;
  const E=br('ke','M96 168Q80 190 76 220','M97 167Q87 177 82 191','<circle cx="76" cy="222" r="8" fill="#fbc79f"/>'),mao='<circle cx="166" cy="222" r="8" fill="#fbc79f"/>';
  m.insertAdjacentHTML('afterend',`<g class="soltos">${E}${br('kd','M145 168Q162 190 166 220','M144 167Q154 177 159 191',mao)}</g><g class="limpa"><g transform="translate(241 0) scale(-1 1)">${E}${br('kd','M145 168Q172 172 190 158','M144 167Q156 173 168 171','<path d="M190 158L204 128" stroke="#8a5226" stroke-width="6"/><g transform="rotate(25 204 128)"><path d="M198 128C176 112 178 84 186 74Q190 82 194 76Q198 62 204 60Q210 62 214 76Q218 82 222 74C230 84 232 112 210 128Z" fill="#1f9bff" stroke="#0f5fc0" stroke-width="3"/><path d="M204 122V76M198 120Q188 104 189 90M210 120Q220 104 219 90" stroke="#bfe3ff" stroke-width="3"/><path d="M196 128H212" stroke="#ffc928" stroke-width="7"/></g><circle cx="190" cy="158" r="8" fill="#fbc79f"/>')}</g></g><g class="notas" fill="#ff2e93" stroke="#ff2e93" stroke-width="4"><g><circle cx="44" cy="70" r="7"/><path d="M50 70V44l12 6" fill="none"/></g><g><circle cx="204" cy="62" r="7"/><path d="M210 62V36l12 6" fill="none"/></g></g>`);
  const bc=[...kat.el.querySelectorAll('.rosto>path')].find(e=>e.getAttribute('d').startsWith('M112 117'));bc.classList.add('normal');
  bc.insertAdjacentHTML('afterend','<path class="seria" d="M110 119H130" stroke="#a3143f" stroke-width="4"/><g class="alegre"><path d="M106 113Q120 118 134 113Q131 128 120 128Q109 128 106 113Z" fill="#a3143f"/><path d="M108 114.500Q120 119 132 114.500L130 118Q120 121 110 118Z" fill="#fff"/></g>');
  Object.assign(kat.el.dataset,{faz:'celular',cara:'normal'});
  const R=vit.el.querySelector('.rosto'),f=[...R.children].slice(1).filter(e=>!e.getAttribute('d').startsWith('M117 104'));f.forEach(e=>e.remove());
  const pal=y=>`<path d="M91 ${y}A11 ${y-80} 0 0 1 113 ${y}ZM127 ${y}A11 ${y-80} 0 0 1 149 ${y}Z" fill="#a96c42"/><path d="M91 ${y}H113M127 ${y}H149" stroke="#1c0b14" stroke-width="3.500"/>`,sob=d=>`<path d="${d}" stroke="#24150e" stroke-width="6"/>`,boca=d=>`<path d="${d}" stroke="#6e1a2c" stroke-width="5"/>`;
  const H={
    emburrada:pal(92)+sob('M88 75L113 84M152 75L127 84')+boca('M106 124Q120 111 134 124'),
    entediada:pal(97)+sob('M90 79H112M128 79H150')+boca('M108 120H132'),
    impaciente:pal(89)+sob('M89 80L112 82M128 74Q140 64 152 72')+boca('M108 122Q120 121 132 114'),
    irritada:sob('M86 72L115 88M154 72L125 88')+'<path d="M104 114H136V127H104Z" fill="#fff" stroke="#6e1a2c" stroke-width="4"/><path d="M112 114V127M120 114V127M128 114V127M104 120.500H136" stroke="#6e1a2c" stroke-width="2"/><g fill="#ff3b30" fill-opacity=".45"><circle cx="89" cy="112" r="9"/><circle cx="151" cy="112" r="9"/></g><path d="M150 50q6 6 0 12M164 50q-6 6 0 12M151 49q6 5 12 0M151 63q6-5 12 0" stroke="#ff3b30" stroke-width="4"/>',
    cansada:pal(94)+sob('M89 82L112 76M151 82L128 76')+'<ellipse cx="120" cy="120" rx="6" ry="5" fill="#6e1a2c"/>'
  };
  R.insertAdjacentHTML('beforeend',Object.entries(H).map(([k,v])=>`<g class="humor ${k}">${v}</g>`).join(''));
  vit.humores=Object.keys(H);vit.el.dataset.humor='emburrada';
}
let humorT=6;
function humorVit(d){
  if((humorT-=d)>0)return;humorT=r(5,9);
  const h=vit.el.dataset.humor,cheio=POSTOS.cx1.fila.length>2,L=cheio?['irritada','impaciente']:vit.humores,q=L.filter(k=>k!==h);
  vit.el.dataset.humor=q[Math.random()*q.length|0];
}
let katT=5,katAtende=false;
function vidaKat(d){
  const D=kat.el.dataset,at=/atende/.test(kat.cl||'');
  // chegou cliente: para o que estiver fazendo; foi embora: arruma outra coisa para fazer
  if(at){if(!katAtende){D.faz='atende';D.cara=Math.random()<.5?'seria':'normal'}katAtende=true;katT=.6;return}
  katAtende=false;if((katT-=d)>0)return;katT=r(4,7);
  const L=['celular','seria','danca','limpa'].filter(k=>k!==D.faz);
  D.faz=L[Math.random()*L.length|0];D.cara=D.faz==='seria'?'seria':D.faz==='danca'?'alegre':'normal';
}
const vemNoCaixa=k=>POSTOS[k].fila.length>0||CLI.some(c=>c.estado==='paga'&&c.quer===k&&c.z<4.6&&c.x<5);
function desenha(){
  for(const p of TODOS){
    const some=p.fase==='fora'||p.oculto,a=p.fase==='anda';
    if(p.some_!==some){p.some_=some;p.el.style.display=some?'none':''}
    if(some){if(p.bl)mostraBalao(p,'');continue}
    const ox=p.ox||0,oz=p.oz||0;p.x+=ox;p.z+=oz;
    let cl='p'+(a?' anda':'')+(p.cl?' '+p.cl:'');
    if(p.n!==undefined)cl+=(p.temp?' temp':'')+(p.temq?' temq':'')+(p.costas||(a&&p.sobe)?' costas':'');
    if(p===GUS)cl+=(p.leva&&p.fase!=='poe'?' leva':'')+(p.fase==='poe'||p.fase==='pega'?' '+p.fase:'')+(p.modo==='persegue'?' corre persegue':'');
    if(p.el.className!==cl)p.el.className=cl;
    const u=ppm(p.x,0,p.z),s=u*2.4/406*(p===CEC?1.1:1)*(modo==='furto'&&(p.n!==undefined||p===GUS)?TAM:1),pulo=p.pulo||(a?Math.abs(Math.sin(p.passo))*.045:0),q=pr(p.x,p.y||0,p.z);
    p.el.style.zIndex=camada(p);
    p.el.style.transform=`translate(${q[0]}px,${q[1]-pulo*u}px) scale(${s}) rotate(${(p.dir||0)*(a?4:0)}deg) translate(${-p.cx}px,${-p.p}px)`;
    p.x-=ox;p.z-=oz;
  }
  if(!J_)return;
  for(const c of CLI)if(c.fase!=='fora')mostraBalao(c,modo==='furto'?c.balao||'':c.estado==='sai'?(c.bravo?'bravo':''):c.estado==='fila'||(c.estado==='prat'&&!c.pegou)?(modo==='pao'?String(c.quer_n):c.quer.startsWith('cx')?'cx':c.quer):'',c.bravo&&c.estado==='sai'?1:c.pac);
  if(LAD.fase!=='fora')mostraBalao(LAD,LAD.modo==='solto'?'':'lad',1);
  if(LIV.fase!=='fora')mostraBalao(LIV,alegriaPronta()?'cor':'',1);
}
let antes=0;
function quadro(t){
  requestAnimationFrame(quadro);
  const d=Math.max(0,Math.min((t-antes)/1000,.05));antes=t;
  if(rodando){simula(d);if(rodando&&crianca)dicaKid(d);if(rodando)modo==='pao'?dicaPao():modo==='loja'&&dica()}
  humorVit(d);vidaKat(d);desenha();if(J_)modo==='pao'?painelPao():modo==='caixa'?painelCx():modo==='furto'?painelFu():painel();pinta(d);
  if(avisoT>0&&(avisoT-=d)<=0)$('aviso').classList.remove('on');
}

// ---------- telas ----------
const tela=$('tela'),cartao=$('cartao');
function abre(html,capa){rodando=false;document.body.classList.toggle('pausado',!capa);tela.className='on'+(capa?' capa':'');cartao.innerHTML=html;tela.scrollTop=0}
function fecha(){tela.className='';document.body.classList.remove('pausado')}
const som=()=>`<button type="button" class="leve" data-a="som">Som: ${comSom?'ligado':'desligado'}</button>`;
function capa(){
  ligaKid(false);
  mudaModo('loja');arruma();J_=null;$('topo').hidden=$('barra').hidden=true;
  const nome='<h1 class="letreiro">Correria<br>no Mix</h1>';
  if(NA_VILA){ligaKid(true);return abre(nome+capaKid()+voltaVila,true)}
  if(G.kid){ligaKid(true);return abre(nome+capaKid()+chaveKid()+som(),true)}
  abre(`${nome}<button type="button" class="grande" data-a="pao">Balcão do pão<small>${G.recPao?'Recorde: '+G.recPao+' pontos':'Não deixe faltar pão'}</small></button><button type="button" class="grande outro" data-a="caixa">Caixa<small>Dia ${G.diaCx}: troco certo e meta batida</small></button><button type="button" class="grande preto" data-a="furto">Olho Vivo<small>Dia ${G.diaFu}: descubra quem é o ladrão</small></button>${LOJA_INTEIRA?`<button type="button" class="grande outro" data-a="jogar">A loja inteira<small>Dia ${G.dia}</small></button>`:''}${chaveKid()}${som()}`,true);
}
function jogar(){
  mudaModo('loja');
  $('topo').hidden=$('barra').hidden=false;$('dia').textContent='Dia '+G.dia;
  J_=null;arruma();
  const n=NOVIDADES[G.dia];
  abre(`<h2>Dia ${G.dia}</h2>${n?`<div class="novo">${IC[n[0]]}<div><b>${n[1]}</b><br>${n[2]}</div></div>`:''}<p>Meta de hoje: <b>R$ ${meta(G.dia)}</b></p><button type="button" class="grande" data-a="comeca">Abrir a loja</button>`);
}
function pausar(){if(!rodando)return;if(modo==='pao')return pausaPao();if(modo==='caixa')return pausaCx();if(modo==='furto')return pausaFu();abre(`<h2>Pausa</h2><p>Dia ${G.dia}, R$ ${J_.din} de ${J_.meta}</p><button type="button" class="grande" data-a="volta">Voltar ao jogo</button><button type="button" class="leve" data-a="jogar">Recomeçar o dia</button><br>${som()}<button type="button" class="leve" data-a="menu">Menu</button><br><button type="button" class="leve" data-a="zera">Apagar tudo e voltar ao dia 1</button>`)}
let fimR=null;
function acabou(){
  const j=J_,q=j.din/j.meta,e=q>=1.4?3:q>=1.18?2:q>=1?1:0;
  G.caixa+=j.din;
  fimR={e,j,dia:G.dia};
  if(e){G.estrelas[G.dia]=Math.max(e,G.estrelas[G.dia]||0);G.dia++;SOM.festa();for(let i=0;i<4;i++)setTimeout(()=>fogo(r(.2,.8)*W,r(.12,.4)*H),i*350)}else SOM.bravo();
  salva();resultado();
}
function resultado(){
  const{e,j,dia}=fimR;
  const L=MELHORIAS.filter(m=>nv(m.k)<m.max&&G.dia>=(m.dia||1));
  abre(`<h2>${e?['','Meta batida!','Que dia!','Dia perfeito!'][e]:'Faltou pouco'}</h2>
<div class="estrelas">${[1,2,3].map(i=>IC.est(i<=e?'#ffc928':'#e4d8bd')).join('')}</div>
${e?'':`<p>Faltaram R$ ${j.meta-j.din} para a meta. O dinheiro de hoje já vale para as melhorias.</p>`}
<div class="conta"><div><b>R$ ${j.din}</b>vendido</div><div><b>${j.atendidos}</b>atendidos</div><div><b>${j.perdidos}</b>desistiram</div></div>
<button type="button" class="grande" data-a="jogar">${e?'Ir para o dia '+G.dia:'Tentar o dia '+dia+' de novo'}</button>
<div id="saldo">Melhorias: você tem R$ ${G.caixa}</div>
${L.map(m=>`<button type="button" class="compra" data-a="compra" data-m="${m.k}"${preco(m)>G.caixa?' disabled':''}><span>${m.n}${m.max>1&&nv(m.k)?' '+(nv(m.k)+1):''}<small>${m.t}</small></span><em>R$ ${preco(m)}</em></button>`).join('')}<button type="button" class="leve" data-a="menu">Menu</button>`);
}
cartao.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;acordaSom();const a=b.dataset.a;
  if(a==='jogar')jogar();
  else if(a==='comeca'){comeca();J_.t0=Date.now();aviso('Loja aberta!',1.4)}
  else if(a==='menu'){capa();confereVersao()}
  else if(a==='pao')telaPao();
  else if(a==='comecaPao')comecaPao();
  else if(a==='caixa')telaCx();
  else if(a==='kid'){G.kid=!G.kid;salva();capa();if(G.kid)fala('Oi! Vamos brincar de mercadinho?')}
  else if(a==='furto')telaFu();
  else if(a==='comecaFu')comecaFu();
  else if(a==='zeraFu'){if(b.dataset.certeza){G.diaFu=1;salva();telaFu()}else{b.dataset.certeza=1;b.textContent='Toque de novo para confirmar'}}
  else if(a==='kidPao')jogaKid('pao');
  else if(a==='kidCx')jogaKid('caixa');
  else if(a==='comecaCx')comecaCx();
  else if(a==='zeraCx'){if(b.dataset.certeza){G.diaCx=1;salva();telaCx()}else{b.dataset.certeza=1;b.textContent='Toque de novo para confirmar'}}
  else if(a==='volta'){fecha();rodando=true}
  else if(a==='vila')location.href='vila/?vila';
  else if(a==='som'){comSom=!comSom;if(NA_VILA){Vila.e.som=comSom;Vila.salva()}else{G.som=comSom;salva()}b.textContent='Som: '+(comSom?'ligado':'desligado')}
  else if(a==='zera'){if(b.dataset.certeza){G={...NOVO(),som:comSom};salva();J_=null;jogar()}else{b.dataset.certeza=1;b.textContent='Toque de novo para apagar mesmo'}}
  else if(a==='compra'){const m=MELHORIAS.find(m=>m.k===b.dataset.m),p=preco(m);if(p<=G.caixa){G.caixa-=p;G.up[m.k]=nv(m.k)+1;salva();SOM.caixa();const y=tela.scrollTop;resultado();tela.scrollTop=y}}
});
$('pausa').addEventListener('click',pausar);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausar()});

// ---------- encaixe na tela ----------
function encaixa(){
  W=innerWidth;H=innerHeight;if(W<40||H<40)return setTimeout(encaixa,200);
  dpr=Math.min(devicePixelRatio||1,2,3200/W);cv.width=W*dpr;cv.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0);
  const emPe=H>W;giraCamera(emPe?.2:.3,emPe?.98:.66);
  const h=[$('topo'),$('barra')].map(e=>{const o=e.hidden;e.hidden=false;const a=e.offsetHeight;e.hidden=o;return a}),cx=modo==='caixa'?$('pdv'):null,WL=W-(cx&&!emPe?cx.offsetWidth:0),t=h[0]+(emPe?34:6),b=H-h[1]-(cx?(emPe?cx.offsetHeight+6:0):emPe?30:0);
  const P=(modo==='pao'?pontosPao():modo==='furto'?[[0,2.3,.4],[0,2.6,16],[9,2.2,16],[0,0,-.4],[9,0,-1],[9.1,1.3,5.7]]:modo==='caixa'?[[0,2.3,.4],[0,3,16],[9,2.2,16],[0,0,.4],[9,0,.2],[9.1,1.3,5.7]]:[[0,2.3,0],[0,2.2,16],[9,2.2,16],[9,0,16],[0,0,-1],[9,0,-1.6],[9.1,1.3,5.7]]).map(p=>cam(...p)),X=P.map(p=>p[0]),Y=P.map(p=>p[1]);
  const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
  F=Math.min(WL*.985/(x1-x0),(b-t)/(y1-y0));OX=WL/2-F*(x0+x1)/2;OY=modo==='pao'?t+(emPe?H*.13:0)-F*y0:(t+b)/2-F*(y0+y1)/2;
  cenario();pilha(0);
  desenhaSacos();em('fat',8.55,.98,14.45,.85,.75,ZF(14.5)+1);em('bal',7.48,.98,14.45,.5,.846,ZF(14.5)+1);em('i_cx1',3.28,.88,1.35,.6,.42,461);em('i_cx2',1.28,.88,1.35,.6,.42,421);
  for(const k of RK){const q=pr(...PRAT[k].badge);PRAT[k].el.style.transform=`translate(${Math.max(34,Math.min(W-34,q[0]))}px,${q[1]}px) scale(var(--e,1))`}
}
function mudaModo(m){
  document.body.classList.toggle('so-pao',m==='pao');document.body.classList.toggle('so-caixa',m==='caixa');document.body.classList.toggle('so-furto',m==='furto');
  if(m===modo)return;modo=m;encaixa();
}
// o iPhone às vezes dá zoom em toques rápidos mesmo com touch-action
let ultimo=0;
document.addEventListener('touchend',e=>{const t=Date.now(),rapido=t-ultimo<400;ultimo=t;if(rapido&&e.cancelable&&!e.target.closest('#tela,#pausa'))e.preventDefault()},{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
for(const n of['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
let LW=0,LH=0,espera=0;
addEventListener('resize',()=>{clearTimeout(espera);espera=setTimeout(()=>{if(Math.abs(innerWidth-LW)>4||Math.abs(innerHeight-LH)>4){LW=innerWidth;LH=innerHeight;encaixa()}},180)});
// ---------- versão nova: versao.txt tem o mesmo número do ?v= do index.html ----------
// só recarrega na tela inicial, nunca no meio de uma partida, e uma vez por versão
const VERSAO=new URL(document.currentScript.src).searchParams.get('v');
let nova='',conferiu=-1e9;
function atualiza(){
  if(!nova||nova===VERSAO||!tela.classList.contains('capa'))return;
  try{if(sessionStorage.getItem('foi')===nova)return;sessionStorage.setItem('foi',nova)}catch(e){return}
  location.replace(location.pathname+'?'+(NA_VILA?'vila&':'')+'n='+nova);
}
async function confereVersao(){
  if(!location.protocol.startsWith('http')||performance.now()-conferiu<3e4)return atualiza();
  conferiu=performance.now();
  try{const q=await fetch('versao.txt?'+Date.now(),{cache:'no-store'}),v=(await q.text()).trim();if(q.ok&&/^\d+$/.test(v)){nova=v;atualiza()}}catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)confereVersao()});
LW=innerWidth;LH=innerHeight;encaixa();capa();requestAnimationFrame(quadro);
confereVersao();
