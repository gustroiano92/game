// Modo Olho Vivo: achar quem está furtando no meio dos clientes.
// Cliente põe o produto na cestinha; ladrão esconde na roupa ou na bolsa. Um toque na pessoa dá o flagrante.
// n é o dia: é aqui que se ajusta a dificuldade
// cada distração estreia num dia: o jogo começa limpo e o furto, bem evidente
const OLHO={
  gente:n=>Math.min(20,5+(n*1.4|0)),      // pessoas no dia
  juntas:n=>Math.min(9,3+(n/2|0)),        // quantas ao mesmo tempo na loja
  ladroes:n=>Math.min(6,2+(n/3|0)),       // para passar de dia, é preciso pegar metade
  espaco:n=>Math.max(1.8,4-n*.25),        // segundos entre uma entrada e outra
  gesto:n=>Math.max(1.1,2.5-n*.14),       // tempo do gesto de pegar ou esconder
  furtos:n=>n<3?1:1+(Math.random()*Math.min(3,1+n*.2)|0),
  disfarce:n=>n<2?0:Math.min(.85,.4+n*.05), // chance de o ladrão também pôr algo na cestinha
  pista:n=>Math.max(.7,1.32-n*.08),      // tamanho do produto preso na cintura de quem furtou
  fuga:n=>Math.min(5.4,2.3+n*.3),         // velocidade máxima do ladrão indo embora
  aperta:n=>Math.min(1.6,.2+n*.12),       // quanto ele acelera por segundo a caminho da porta
  pelocaixa:n=>n<2?0:.25,                 // ladrão que disfarça e paga o resto antes de sair
  passeia:n=>n<3?0:.2,                    // cliente que só olha e sai sem comprar
  pao:n=>n<3?0:.3,                        // quem passa na fila da padaria
  compara:n=>n>=4,                        // quem pega, olha o preço e devolve
  entrega:n=>n<5?Infinity:Math.max(9,16-n*.6), // segundos entre uma entrega de mercadoria e outra
  meninas:n=>n<6?Infinity:20,             // de quanto em quanto tempo a Lívia e a Cecilia passam correndo
  celular:n=>n<7?0:.3,                    // cliente que mexe no celular: parece, mas não é
  bolsa:n=>n<2?0:.35,
  erros:3
};
const TAM=1.3; // neste modo as pessoas são desenhadas maiores
// jeitos de fazer compras: vel é o passo, para é o tempo parado antes de pegar, compara é quantos produtos olha e devolve, mao é a chance de levar um item só, sem cestinha
const JEITO={
  direto:{chance:.3,vel:[3.6,4.3],para:[.15,.4],leva:[1,2],compara:[0,0],mao:.55},
  comum:{chance:.4,vel:[2.4,3],para:[.5,1.2],leva:[2,3],compara:[0,1],mao:.2},
  pesquisa:{chance:.3,vel:[1.5,2],para:[1,2],leva:[1,2],compara:[1,2],mao:.25}
};
const inteiro=([a,b])=>a+(Math.random()*(b-a+1)|0);
function sorteiaJeito(){let s=Math.random();for(const j in JEITO)if((s-=JEITO[j].chance)<=0)return j;return'comum'}
// as pernas acompanham a velocidade
function passoDe(c){c.el.dataset.ritmo='';c.el.style.setProperty('--passo',Math.min(.85,1.4/c.vel).toFixed(2)+'s')}
const NOVO_FU={
  1:['lad','Olho vivo!','Cliente de verdade põe o produto na <b>cestinha</b>. O ladrão prende <b>na cintura</b> e vai embora. Achou um produto na cintura de alguém? Toque antes que saia!'],
  2:['cx','Ladrão disfarçado','Agora alguns enchem a cestinha e até passam no <b>caixa</b>. Olhe sempre a <b>cintura</b>!'],
  3:['pad','Fila na padaria','Tem gente na fila do pão e gente que só olha e vai embora. Sair sem comprar não é crime!'],
  4:['doc','Comparando preço','Tem cliente que pega, olha o preço e <b>devolve na prateleira</b>. Isso não é furto.'],
  5:['caixa','Dia de entrega','O entregador de boné azul vai passar com as caixas. Não perca o ladrão de vista!'],
  6:['cor','As meninas chegaram','A Lívia e a Cecilia vão correr pela loja. O ladrão adora uma confusão!'],
  8:['lad','Ladrão ligeiro','Cada dia eles saem <b>mais rápido</b>. Fique de olho na porta!'],
  7:['cel','Era só o celular','Tem cliente que guarda o <b>celular</b> no bolso. Olhe bem o que é antes de acusar.']
};
const PRECO={beb:8,mer:6,doc:3,caf:14,pad:5};
// cestinha e bolsa ficam no próprio desenho de cada cliente
for(const c of CLI)c.el.firstChild.insertAdjacentHTML('beforeend','<g class="bone"><path d="M66 84C62 40 92 22 120 22s58 18 54 62Z" fill="#1f7bff"/><path d="M60 80h120q8 12-4 14H64q-12-2-4-14Z" fill="#0f55c0"/><path d="M104 44h32v22h-32Z" fill="#fff"/></g><g class="nacintura"></g><g class="bolsa"><path d="M92 164 60 214" stroke="#5a3418" stroke-width="6"/><path d="M36 208h48l6 46H30Z" fill="#8a5226" stroke="#5a3418" stroke-width="4"/><path d="M36 208h48l-4 20H40Z" fill="#a8682f"/><circle cx="60" cy="228" r="5" fill="#ffc928"/></g><g class="cesta"><g class="it"><circle cx="160" cy="232" r="13" fill="#ffc400"/><rect x="172" y="212" width="17" height="30" rx="3" fill="#1f7bff"/><circle cx="198" cy="231" r="12" fill="#ff4fa8"/></g><path d="M156 236q22-40 44 0" stroke="#2b1408" stroke-width="5"/><path d="M142 236h72l-9 36h-54Z" fill="#e8112d" stroke="#8a0a18" stroke-width="4"/><path d="M152 248h52M155 260h46" stroke="#fff" stroke-width="4"/></g>');
for(const c of CLI)c.el.querySelector('.bracod').insertAdjacentHTML('beforeend','<g class="umitem"></g>');
function planoDe(ladrao,n,jeito){
  const J=JEITO[jeito],mao=Math.random()<J.mao,a=(t)=>({t,k:RK[Math.random()*RK.length|0]}),L=[];
  if(ladrao){
    for(let i=OLHO.furtos(n);i--;)L.push(a('furta'));
    if(Math.random()<OLHO.disfarce(n))for(let i=mao?1:1+(Math.random()*2|0);i--;)L.push(a('cesta'));
    if(L.length<2)L.push(a('olha'));
  }else if(Math.random()<OLHO.passeia(n))L.push(a('olha'),a('olha'));
  else if(mao)L.push(Math.random()<OLHO.pao(n)?{t:'pao',k:'pad'}:a('cesta'));
  else for(let i=inteiro(J.leva);i--;)L.push(a('cesta'));
  if(!mao&&Math.random()<OLHO.pao(n))L.push({t:'pao',k:'pad'});
  if(!ladrao&&Math.random()<OLHO.celular(n))L.push(a('cel'));
  // quem pesquisa pega, olha o preço e devolve, e só depois decide naquela mesma prateleira
  let resta=3;L.sort(()=>Math.random()-.5);
  if(ladrao)L.sort((a,b)=>(a.t==='furta')-(b.t==='furta'));
  return L.flatMap(x=>{
    if(x.t==='pao'||x.t==='cel')return[x];
    const q=Math.min(resta,OLHO.compara(n)?inteiro(J.compara):0);resta-=q;
    return[...Array.from({length:q},()=>({t:'compara',k:x.k})),x].map((y,i)=>i?{...y,perto:true}:y);
  });
}
function comecaFu(){
  const n=G.diaFu,T=OLHO.gente(n),q=OLHO.ladroes(n),L=Array.from({length:T},()=>false);
  // espalha os ladrões pelo dia e deixa sempre um para o final
  for(let i=0;i<q;i++){const a=Math.floor(i*T/q),b=Math.floor((i+1)*T/q);L[a+(Math.random()*(b-a)|0)]=true}
  const fila=L.map(l=>{const jeito=sorteiaJeito();return{ladrao:l,jeito,plano:planoDe(l,n,jeito)}});
  const roubo=fila.reduce((s,p)=>s+p.plano.reduce((s,a)=>s+(a.t==='furta'?PRECO[a.k]:0),0),0);
  J_={n,t:0,gente:fila,prox:.2,prejuizo:0,limite:5*Math.round((20+roubo*.5)/5),erros:0,pegos:0,fugas:0,salvo:0,ladroes:q,fim:0,gus:{e:'dentro',fila:[],alvo:null},caixas:0,ent:null,entT:n<5?Infinity:5,menT:n<6?Infinity:9,padT:2,dur:1,men:[],lad:[],estoque:{},pede:[],t0:0};
  arrumaFu();document.body.classList.toggle('calmo',calmo.matches);fecha();rodando=true;aviso('Fique de olho!',1.6);
}
function arrumaFu(){
  arruma();pilha(0);painelFuAntes='';Object.assign(GUS,{x:DENTRO[0],z:DENTRO[1],oculto:true});for(const p of EQUIPE)p.oculto=false;
  for(const c of CLI)Object.assign(c,{cl:'',balao:'',ladrao:false,furto:[],cesta:[],acao:null,preso:0,acusado:false});
}
function chegaFu(){
  const L=CLI.filter(c=>c.estado==='fora');if(!L.length)return false;
  const c=L[Math.random()*L.length|0],g=J_.gente.shift();
  Object.assign(c,{x:7.7,z:-1.7,vel:r(...JEITO[g.jeito].vel)*(c.n%5===3?.85:1),jeito:g.jeito,estado:'passeia',quer:'',foge:false,ox:0,oz:0,tx:0,tz:0,trava:0,folga:0,vagaX:0,ladrao:g.ladrao,plano:g.plano,furto:[],cesta:[],acao:null,preso:0,acusado:false,balao:'',cl:'',pac:1,bravo:false,pedidao:false,temp:false,temq:false,costas:false,nafila:false,bolsa:Math.random()<OLHO.bolsa(J_.n)});
  // com um item só vai na mão; quem não compra nada às vezes nem pega cestinha
  const itens=g.plano.filter(a=>a.t==='cesta'||a.t==='pao').length;c.mao=itens===1?Math.random()<.75:!itens&&Math.random()<.6;
  c.ritmo=c.vel;passoDe(c);proximaFu(c);return true;
}
function proximaFu(c){
  const a=c.plano[0];c.cl='';c.quer='';c.napad=false;c.costas=false;if(!a||!a.perto)c.vagaX=0;
  if(a&&a.t==='pao'){c.estado='passeia';rota(c,...lugar(POSTOS.pad,POSTOS.pad.fila.length));return}
  if(a&&a.perto){c.estado='passeia';c.rota=[[c.x,vaga(c,c.x,Math.max(6.9,c.z-.7),Math.min(10.6,c.z+.7))]];c.fase='anda';return}
  if(a){
    // corredor com duas pessoas já está cheio: vai para o mais vazio
    const q=k=>CLI.filter(o=>o!==c&&o.estado!=='fora'&&o.vagaX===PRAT[k].x).length;
    if(q(a.k)>1){const k=RK.slice().sort((m,n)=>q(m)-q(n))[0];for(let i=0;i<c.plano.length&&(!i||c.plano[i].perto);i++)c.plano[i].k=k}
  }
  if(a){c.estado='passeia';rota(c,PRAT[a.k].x,vaga(c,PRAT[a.k].x,6.9,10.6));return}
  // começa a fuga devagar, disfarçando
  c.foge=c.ladrao&&c.furto.length>0;if(c.foge){c.vel=Math.min(c.vel,1.6+J_.n*.12);passoDe(c)}
  // terminou: paga o que está na cestinha; ladrão às vezes paga, às vezes sai direto
  if(c.cesta.length&&(!c.foge||Math.random()<OLHO.pelocaixa(J_.n))){vaiPagar(c);return}
  c.estado='sai';rota(c,SAI,.4);c.rota.push([SAI,-1.8]);
}
// o produto sai da prateleira, passa pela mão e vai para a cestinha ou para o esconderijo
function gestoFu(c,t,k,T){
  const e=document.createElement('div');e.className='item';e.innerHTML=IC[t==='cel'?'cel':k]+(t==='compara'?`<b>R$ ${PRECO[k]}</b>`:'');bal.append(e);
  const P=(X,Y)=>pr(c.x+c.ox+X*TAM,Y*TAM,c.z+c.oz),de=t==='cel'?P(.1,1):P(-.75,1.25),mao=P(-.28,1.2),fim=t==='cesta'?P(.33,.72):t==='cel'?P(.05,.85):P(-.09,.62),k0=Math.max(.8,ppm(c.x,1,c.z)/34);
  const q=(p,s,o)=>({transform:`translate(${p[0]}px,${p[1]}px) scale(${s*k0})`,opacity:o});
  if(t==='compara'){e.animate([{...q(de,.7,0),offset:0},{...q(de,1,1),offset:.1},{...q(mao,1.1,1),offset:.3},{...q(mao,1.1,1),offset:.72},{...q(de,1,1),offset:.92},{...q(de,.7,0),offset:1}],{duration:T*1000,easing:'linear'}).onfinish=()=>e.remove();return}
  e.animate([{...q(de,.7,0),offset:0},{...q(de,1,1),offset:.12},{...q(mao,1.1,1),offset:.4},{...q(mao,1.1,1),offset:.6},{...q(fim,t==='cesta'?.8:.75,1),offset:.88},{...q(fim,t==='cesta'?.6:.2,t==='cesta'?1:0),offset:1}],{duration:T*1000,easing:'linear'}).onfinish=()=>e.remove();
}
function clienteFu(c,d,chegou){
  if(c.estado==='entrega')return entregador(c,d,chegou);
  if(c.estado==='preso'){if(c.levado&&c.z>15.2){c.estado='fora';c.fase='fora';c.cl=''}return}
  if(c.preso>0){if((c.preso-=d)<=0){c.cl='';embora(c,true)}return}
  const a=c.acao;
  if(a){
    a.r-=d;
    if(a.fase==='espera'){if(a.r>0)return;a.fase='gesto';a.r=a.T=a.t==='olha'?.8:a.t==='compara'?r(1.5,2.1):OLHO.gesto(J_.n)*r(.9,1.1);if(a.t!=='olha')gestoFu(c,a.t,a.k,a.T);return}
    const u=1-a.r/a.T;c.cl=a.t==='olha'?'':a.t==='compara'||u<.6?'pegaC':a.t==='cesta'?'':'enfia';
    if(a.r>0)return;
    if(a.t==='cesta')c.cesta.push(a.k);
    if(a.t==='furta'){c.furto.push(a.k);pistaDe(c,a.k)}
    c.acao=null;c.plano.shift();proximaFu(c);return;
  }
  if(c.napad||!chegou)return;
  if(c.plano[0].t==='pao'){c.napad=true;c.quer='pad';c.costas=true;POSTOS.pad.fila.push(c);reorganiza(POSTOS.pad);return}
  c.acao={...c.plano[0],fase:'espera',r:r(...JEITO[c.jeito].para)};
}
// a pista: o último produto furtado fica preso na cintura, de frente e de costas
function pistaDe(c,k){
  const w=46*OLHO.pista(J_.n);
  c.el.querySelector('.nacintura').innerHTML=IC[k].replace('<svg',`<svg x="${104-w/2}" y="${240-w*.45}" width="${w}" height="${w*.9}"`);
}
// sai disfarçando e vai apertando o passo até a porta
function apressa(c,d){
  const antes=c.vel;c.vel=Math.max(c.vel,Math.min(OLHO.fuga(J_.n),c.vel+d*OLHO.aperta(J_.n)));
  if((antes*3|0)!==(c.vel*3|0))passoDe(c);
}
const soma$=L=>L.reduce((s,k)=>s+PRECO[k],0);
// ---------- flagrante ----------
function flagra(c){
  const j=J_;if(c.acusado||c.preso>0)return;
  const a=c.acao,agora=a&&a.t==='furta'&&a.fase==='gesto'&&a.r/a.T<.5;
  c.acusado=true;c.preso=1.2;c.rota=[];c.fase='';c.costas=false;c.acao=null;
  if(c.furto.length||agora){
    const v=soma$(c.furto)+(agora?PRECO[a.k]:0);
    c.balao='lad';c.cl='festa';j.pegos++;j.salvo+=v;c.furto=[];SOM.festa();brilho(c,1.4,22);
    voa('Flagrante! '+rs(v)+' de volta',c.x,2.9,c.z,'bom');// fica de mãos para cima esperando o Gustavo
    const s=POSTOS[c.quer];if(s&&s.fila.includes(c)){s.fila.splice(s.fila.indexOf(c),1);reorganiza(s)}
    c.estado='preso';c.levado=false;j.gus.fila.push(c);return;
  }
  // cliente honesto (ou ladrão que ainda não pegou nada): fica bravo e larga as compras
  const v=soma$(c.cesta);c.balao='bravo';j.erros++;SOM.bravo();
  voa(v?'Sou cliente! -'+rs(v):'Não peguei nada!',c.x,2.9,c.z,'mau');c.cesta=[];c.temp=false;perdeFu(v);
  if(rodando&&j.erros>=OLHO.erros)fimFu('Muita gente acusada à toa!');
}
function perdeFu(v){J_.prejuizo+=v;if(J_.prejuizo>J_.limite)fimFu('Prejuízo demais!')}
function saiuFu(c){
  if(!c.furto.length)return;
  const v=soma$(c.furto),n=c.furto.length;J_.fugas++;c.furto=[];SOM.alerta();
  voa('Ladrão fugiu! -'+rs(v),6.6,2.2,.6,'mau');aviso(`Levou ${n} ${n===1?'produto escondido':'produtos escondidos'}`,2);perdeFu(v);
}
function toqueFu(e){
  let m=52,quem=null;
  for(const c of CLI){
    if(c.estado==='fora'||c.acusado||c.estado==='entrega'||c.estado==='preso')continue;
    const u=ppm(c.x,0,c.z);
    for(const Y of[.5,1.1,1.7]){const q=pr(c.x+c.ox,Y*TAM,c.z+c.oz),D=Math.hypot(q[0]-e.clientX,q[1]-e.clientY);if(D<m&&D<Math.max(34,u*1.1)){m=D;quem=c}}
  }
  if(quem)flagra(quem);
}
// ---------- distrações: entrega de mercadoria, fila da padaria e as meninas correndo ----------
const elCaixas=novoEl('','item caixote',IC.caixa);
function entregador(c,d,chegou){
  const j=J_,e=j.ent;if(!e)return;
  c.cl=e.leva?'enfia':'';if(!chegou||(e.t-=d)>0)return;
  const pilhaAli=()=>{e.f='pega';rota(c,7.7,2.2);e.t=.4};
  if(e.f==='traz'){
    e.leva=false;j.caixas++;pilha(j.caixas);SOM.toca();
    if(--e.n>0){e.f='volta';rota(c,7.5,.3);c.rota.push([7.4,-1.8])}else pilhaAli();
  }else if(e.f==='volta'){e.f='traz';e.leva=true;e.t=.4;rota(c,7.85,2.2)}
  else if(e.f==='pega'){
    if(j.caixas){j.caixas--;pilha(j.caixas);e.leva=true;e.f='guarda';e.t=.9;rota(c,PRAT[RK[Math.random()*4|0]].x,r(7,10.4))}
    else{e.f='fim';rota(c,7.4,.4);c.rota.push([7.4,-1.8])}
  }else if(e.f==='guarda'){e.leva=false;pilhaAli()}
  else{c.estado='fora';c.fase='fora';c.cl='';j.ent=null;j.entT=OLHO.entrega(j.n)*r(.6,.9)}
}
// ---------- Gustavo: fica lá dentro e só sai quando o flagrante é certo ----------
const DENTRO=[1.15,15.6],PORTA=[1.15,13.9];
function pegaLadrao(d){
  const j=J_,g=j.gus,p=GUS;
  if(p.fase==='anda'&&anda(p,d))p.fase='';
  p.oculto=p.z>15.2;p.cl=g.e==='corre'?'corre':'';
  if(g.e!=='corre'&&g.fila.length){
    // sai pela porta dos fundos, ou muda de caminho se já estiver na loja
    const c=g.alvo=g.fila.shift(),de=p.z>13.9;g.e='corre';p.vel=9;
    const x=p.x,z=p.z;if(de)[p.x,p.z]=PORTA;rota(p,c.x+.5,c.z);if(de){p.rota.unshift(PORTA);p.x=x;p.z=z}
    return;
  }
  if(p.fase==='anda')return;
  if(g.e==='corre'){
    const c=g.alvo;g.e='volta';p.vel=3.6;SOM.pronto();voa('Te peguei!',c.x,2.7,c.z,'bom');brilho(c,1.4,14);
    for(const o of[c,p]){rota(o,...PORTA);o.rota.push(DENTRO)}
    c.vel=3.9;passoDe(c);c.levado=true;
  }else if(g.e==='volta')g.e='dentro';
}
function distrai(d){
  const j=J_;
  if(!j.ent&&j.gente.length&&(j.entT-=d)<=0){
    const c=CLI.find(c=>c.estado==='fora');
    if(c){
      Object.assign(c,{x:7.4,z:-1.8,vel:3.4,estado:'entrega',ladrao:false,furto:[],cesta:[],acao:null,preso:0,acusado:false,balao:'',cl:'',bolsa:false,temp:false,temq:false,costas:false,plano:[]});
      j.ent={c,n:2+(Math.random()*2|0),leva:true,t:.4,f:'traz'};rota(c,7.85,2.2);aviso('Chegou mercadoria!',1.5);nota(330,0,.18,'square',.07);nota(330,.25,.3,'square',.07);
    }
  }
  const e=j.ent;elCaixas.style.display=e&&e.leva?'block':'none';if(e&&e.leva){const q=pr(e.c.x+e.c.ox,1.05,e.c.z+e.c.oz),k=ppm(e.c.x,1,e.c.z)/34;elCaixas.style.transform=`translate(${q[0]}px,${q[1]}px) scale(${1.25*k})`}
  // a Rachel atende a fila da padaria
  const s=POSTOS.pad,c=s.fila[0],serve=c&&c.fase!=='anda'&&!(c.preso>0);raq.cl=serve?'leva':'';
  if(serve&&(j.padT-=d)<=0){j.padT=r(2,3.2);s.fila.shift();c.cesta.push('pad');c.plano.shift();SOM.pronto();reorganiza(s);proximaFu(c)}
  pegaLadrao(d);
  if((j.menT-=d)<=0&&LIV.fase==='fora'){j.menT=OLHO.meninas(j.n);j.men=[0]}
  meninas(d);
}
function simulaFu(d){
  const j=J_;j.t+=d;
  const dentro=CLI.filter(c=>!['fora','sai','paga','entrega','preso'].includes(c.estado)).length;
  if(j.gente.length&&(j.prox-=d)<=0&&dentro<OLHO.juntas(j.n)&&chegaFu())j.prox=OLHO.espaco(j.n)*r(.7,1.3);
  for(const c of CLI){if(c.foge&&c.estado==='sai')apressa(c,d);cliente(c,d);if(!rodando)return}
  raq.passo+=d*5;raq.pulo=Math.abs(Math.sin(raq.passo))*.06;tati.passo+=d*4;tati.pulo=Math.abs(Math.sin(tati.passo))*.05;
  caixas();
  // sem mais ladrões para entrar nem lá dentro: a loja está segura
  distrai(d);
  if(!j.gente.length&&!CLI.some(c=>c.estado!=='fora'&&c.ladrao)){if((j.fim+=d)>1.5)fimFu(j.pegos<Math.ceil(j.ladroes/2)?'Os ladrões escaparam!':'')}
}
// ---------- topo ----------
let painelFuAntes='';
// ninguém sai da loja com a cestinha: quem não pagou deixa na frente dos caixas, e quem se irritou larga na hora
const semCesta=c=>c.estado==='preso'||(c.preso>0&&!c.cesta.length)||(c.estado==='sai'&&(c.bravo||c.z<4.6));
function painelFu(){
  const j=J_,k=[j.prejuizo,j.limite,j.erros].join();
  for(const c of CLI){
    if(c.estado==='fora')continue;
    // depois do caixa, a cestinha vira sacola
    const x=c.estado==='entrega'?'entregador':(c.temp?'':semCesta(c)?'vazio':c.mao?(c.cesta.length?'umitem':'vazio'):'comcesta c'+Math.min(3,c.cesta.length))+(c.bolsa?' combolsa':'')+(c.furto.length?' pista':'');if(c.fu!==x){c.fu=x;c.el.dataset.fu=x;if(c.mao&&c.cesta.length)c.el.querySelector('.umitem').innerHTML=IC[c.cesta[0]].replace('<svg','<svg x="146" y="206" width="60" height="54"')}
  }
  if(k===painelFuAntes)return;painelFuAntes=k;
  $('metaTexto').textContent=`Prejuízo ${rs(j.prejuizo)} de ${j.limite}`;$('metaBarra').style.transform=`scaleX(${Math.min(1,j.prejuizo/j.limite)})`;
  const v=OLHO.erros-j.erros;$('vidas').innerHTML=[1,2,3].map(i=>IC.cor.replace('<svg',`<svg class="${i>v?'foi':''}"`)).join('');$('vidas').setAttribute('aria-label',v+' chances de errar');
}
// ---------- telas ----------
function telaFu(){
  if(G.olho!==2){G.olho=2;G.diaFu=1;salva()}
  mudaModo('furto');elCaixas.style.display='none';$('topo').hidden=$('barra').hidden=false;$('tarefas').innerHTML='';J_=null;arrumaFu();const n=G.diaFu,v=NOVO_FU[n];
  $('dia').textContent='Dia '+n;$('metaTexto').textContent='Prejuízo R$ 0';$('metaBarra').style.transform='scaleX(0)';$('vidas').innerHTML=IC.cor.repeat(3);
  abre(`<h2>Olho Vivo: dia ${n}</h2>${v?`<div class="novo">${IC[v[0]]}<div><b>${v[1]}</b><br>${v[2]}</div></div>`:`<p>Hoje entram ${OLHO.gente(n)} pessoas.</p>`}
<p>Pegue pelo menos <b>${Math.ceil(OLHO.ladroes(n)/2)} de ${OLHO.ladroes(n)} ladrões</b>. Acusou cliente honesto? Ele larga as compras e vira prejuízo. Com 3 erros, acabou.</p>
<button type="button" class="grande" data-a="comecaFu">Abrir a loja</button><button type="button" class="leve" data-a="menu">Menu</button>`);
}
function pausaFu(){abre(`<h2>Pausa</h2><p>Dia ${J_.n}: prejuízo de ${rs(J_.prejuizo)}, limite ${rs(J_.limite)}</p><button type="button" class="grande" data-a="volta">Voltar ao jogo</button><button type="button" class="leve" data-a="furto">Recomeçar o dia</button>${G.diaFu>1?'<button type="button" class="leve" data-a="zeraFu">Voltar ao dia 1</button>':''}<button type="button" class="leve" data-a="menu">Menu</button><br>${som()}`)}
function fimFu(motivo){
  const j=J_,ok=!motivo,e=ok?(j.prejuizo===0?3:j.prejuizo<=j.limite/2?2:1):0;
  if(ok){G.diaFu=j.n+1;salva();SOM.festa();for(let i=0;i<4;i++)setTimeout(()=>fogo(r(.2,.8)*W,r(.12,.4)*H),i*350)}else SOM.bravo();
  painelFu();
  abre(`<h2>${motivo||['','Loja segura','Bom trabalho!','Olho de águia!'][e]}</h2><div class="estrelas">${[1,2,3].map(i=>IC.est(i<=e?'#ffc928':'#e4d8bd')).join('')}</div>
<p>Prejuízo de <b>${rs(j.prejuizo)}</b>. O limite era ${rs(j.limite)}.</p>
<div class="conta"><div><b>${j.pegos} de ${j.ladroes}</b>flagrantes</div><div><b>${rs(j.salvo)}</b>recuperado</div><div><b>${j.erros}</b>${j.erros===1?'erro':'erros'}</div></div>
<button type="button" class="grande" data-a="furto">${ok?'Ir para o dia '+G.diaFu:'Tentar o dia '+j.n+' de novo'}</button><button type="button" class="leve" data-a="menu">Menu</button>`);
}
