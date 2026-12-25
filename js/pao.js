// Modo Balcão do pão: vender sem deixar faltar. Tudo é feito tocando nos objetos da loja:
// escolhe o saquinho (P, M ou G) > ela enche sozinha no carrinho > toque para parar > cliente. Com a loja vazia, a porta do forno.
// Perde quem deixa o pão acabar ou quem vê 3 clientes desistirem.
const ESTEIRA=30,CARGA=ESTEIRA*5;
// k é a leva de clientes, de 1 em diante: é aqui que se ajusta a dificuldade
const PAO={
  clientes:k=>Math.min(14,3+k),            // quantos entram em cada leva
  espaco:k=>Math.max(1.9,4.4-k*.3),       // segundos entre um e outro
  pedido:k=>2+(Math.random()*Math.min(11,6+k)|0), // pães por cliente
  pedidao:k=>k<2?0:.1,                     // chance de vir um pedido absurdo (no máximo um por leva)
  folga:k=>Math.max(1.5,7-k*.5),           // loja vazia antes da próxima leva
  calma:k=>k===1?25:Math.max(7.5,17-k*.8), // quanto o cliente aguenta esperar; a primeira leva é para aprender
  forno:k=>Math.min(9,5+k*.35)             // tempo do carrinho no forno
};
// saquinhos: só servem para pedidos entre min e max; x é o lugar no balcão e l a largura em metros
const SACOS={P:{min:1,max:4,x:3.74,l:.8},M:{min:5,max:8,x:4.62,l:.86},G:{min:9,max:60,x:5.58,l:.96}};
const sacoCerto=n=>Object.keys(SACOS).find(k=>n<=SACOS[k].max);
const ENCHE=k=>Math.max(.15,.25-k*.01),CORRE=.05; // segundos por pão em cada leva; corre quando ainda faltam muitos
// onde a Rachel para, atrás do balcão
const PX={P:SACOS.P.x,M:SACOS.M.x,G:SACOS.G.x,carro:2.75,cliente:6.3,volta:SACOS.M.x};
// ---------- elementos por cima da loja ----------
const novoEl=(id,cl,h)=>{const e=document.createElement('div');if(id)e.id=id;e.className=cl;e.innerHTML=h;$('baloes').append(e);return e};
const elSaco=novoEl('saco','','<svg viewBox="0 0 58 64"><path d="M6 62V12l6-6h34l6 6v50Z" fill="#edc083" stroke="#2b1408" stroke-width="3"/><path d="M9 24h40v24H9Z" fill="#fff6dc"/><path d="M6 12l6 6 6-6 6 6 6-6 6 6 6-6 5 6 5-6" fill="none" stroke="#a86a2c" stroke-width="3"/></svg><b></b>');
const elSeta=novoEl('seta','','<svg viewBox="0 0 44 44"><path d="M15 4h14v18h10L22 41 5 22h10Z" fill="#e8112d" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>');
const elPao=novoEl('','etq',''),elForno=novoEl('','etq','Forno');
// enchendo: anel que completa, mãozinha tocando e o aviso em cima
const elAnel=novoEl('anel','','<div></div><svg viewBox="0 0 60 70"><path d="M22 34V10a6 6 0 0 1 12 0v20l3-1a5 5 0 0 1 7 3 5 5 0 0 1 7 4 5 5 0 0 1 5 5v10c0 11-7 17-18 17h-4c-7 0-11-3-15-9L8 44c-3-5 3-10 8-6Z" fill="#fff" stroke="#2b1408" stroke-width="4" stroke-linejoin="round"/></svg>');
const elSegure=novoEl('segure','','');
function paoVoa(){
  if(calmo.matches)return;
  const a=pr(carX,r(.7,1.6),carZ),b=pr(raq.x,raq.y+1.2,raq.z),e=novoEl('','paozinho',IC.pad);
  e.animate([{transform:`translate(${a[0]+r(-14,14)}px,${a[1]}px) scale(1)`},{transform:`translate(${(a[0]+b[0])/2+r(-30,30)}px,${b[1]-34}px) scale(1.15)`,offset:.6},{transform:`translate(${b[0]}px,${b[1]}px) scale(.5)`}],{duration:300,easing:'ease-out'}).onfinish=()=>e.remove();
}
const poeEl=(e,X,Y,Z,centro)=>{const q=pr(X,Y,Z);e.style.transform=`translate(${q[0]}px,${q[1]}px)`+(centro?' translate(-50%,-50%)':'')};

// pilhas de saquinhos deitadas no tampo do balcão, com a quantidade escrita no de cima
function desenhaSacos(){
  let h='';
  for(const k in SACOS){
    const s=SACOS[k],a=s.x-s.l/2,b=s.x+s.l/2,z0=14.24,z1=14.86,n=4,P=(X,Y,Z)=>pr(X,Y,Z).map(v=>v.toFixed(1)).join();
    for(let i=0;i<n;i++){
      const Y=1.23+i*.035,o=i===n-1?0:[.03,-.025,.02][i],q=[];
      for(let j=0;j<=6;j++)q.push(P(a+o+(j%2?.07:0),Y,z0+(z1-z0)*j/6)); // boca recortada
      q.push(P(b+o,Y,z1),P(b+o,Y,z0));
      h+=`<polygon points="${q.join(' ')}" fill="${i===n-1?'#f0c78c':i%2?'#dba463':'#c98a4a'}" stroke="#8a5524" stroke-width="1" stroke-linejoin="round"/>`;
    }
    const Y=1.23+(n-1)*.035,zc=(z0+z1)/2,xc=s.x+.02,c=pr(xc,Y,zc),u=pr(xc+.5,Y,zc),w=pr(xc,Y,zc-.31),d=(p,m)=>[(p[0]-c[0])/m,(p[1]-c[1])/m].map(v=>v.toFixed(4)).join(' ');
    h+=`<polyline points="${P(b-.1,Y,z0)} ${P(b-.1,Y,z1)}" fill="none" stroke="#c98a4a" stroke-width="1.5"/>`;
    h+=`<text transform="matrix(${d(u,50)} ${d(w,27)} ${c[0].toFixed(1)} ${c[1].toFixed(1)})" text-anchor="middle" y="16" font-size="46" font-weight="800" fill="#a80a1f">${crianca?s.min+' '+s.max:k}</text>`;
  }
  const e=$('sacos');e.style.zIndex=ZF(14.5)+1;e.firstChild.innerHTML=h;
}
function comecaPao(){
  ajustaSacos();
  J_={n:1,t:0,vendidos:0,atendidos:0,perdidos:0,fornadas:0,combo:0,melhor:0,paes:CARGA,vidas:3,carro:'aqui',k:0,faltam:0,prox:0,folga:0,calma:25,men:[],lad:[],estoque:{},pede:[],t0:0,mao:null,fazer:[],enche:0,enchendo:false,parou:-9};
  arruma();
  for(const k of PK)POSTOS[k].aberto=k==='pad';
  tati.oculto=vit.oculto=kat.oculto=false;
  Object.assign(GUS,{x:1.15,z:15.6,modo:'livre',oculto:true});
  document.body.classList.toggle('calmo',calmo.matches);
  fecha();rodando=true;novaLeva();aviso('Loja aberta!',1.4);
}
function novaLeva(){
  const j=J_;j.k++;j.teveGrande=false;j.faltam=cfgPao().clientes(j.k);j.prox=.3;j.calma=cfgPao().calma(j.k);j.avisou=false;
  if(j.k>1)aviso('Vem gente aí!',1.6);
  if(j.k%(crianca?2:4)===0){j.men=[0];LIV.usou=null}
}
// de vez em quando alguém pede um absurdo, mas só se o pão que resta der para ele e para todos os outros
function pedidoGrande(){
  const j=J_;if(j.teveGrande||Math.random()>cfgPao().pedidao(j.k))return 0;
  const sobra=j.paes+(j.mao?j.mao.n:0)-contam().reduce((s,c)=>s+c.quer_n,0)-(j.faltam-1)*12-5,max=Math.min(SACOS.G.max,sobra);
  if(max<20)return 0;
  j.teveGrande=true;return 20+(Math.random()*(max-19)|0);
}
function entraPao(){
  const c=CLI.filter(c=>c.estado==='fora');if(!c.length)return false;
  const p=c[Math.random()*c.length|0],g=pedidoGrande();
  Object.assign(p,{x:7.5,z:-1.7,vel:r(3,3.4),lista:['pad'],i:0,pac:1,conta:0,gor:0,temp:false,temq:false,bravo:false,quer_n:g||cfgPao().pedido(J_.k),pedidao:!!g});p.bl.classList.toggle('pedidao',!!g);
  if(g){SOM.alerta();aviso(`Pedidão! Alguém quer ${g} pães!`,2.6)}
  proximo(p);return true;
}
function perdeVida(c){
  J_.perdidos++;J_.vidas--;J_.combo=0;J_.falhou=true;SOM.bravo();voa('Desisti!',c.x,2.6,c.z,'mau');
  if(J_.vidas<=0)fimPao('Três clientes desistiram!');
}
// ---------- toques ----------
const frente=()=>{const c=POSTOS.pad.fila[0];return c&&c.fase!=='anda'?c:null};
function manda(t){const f=J_.fazer;if(f[f.length-1]!==t&&f.length<4)f.push(t)}
const vaiTerSaco=()=>J_.mao||J_.fazer.some(t=>SACOS[t]);
const alegriaPerto=e=>alegriaPronta()&&[LIV,CEC].some(p=>{const q=pr(p.x,.9,p.z);return Math.hypot(q[0]-e.clientX,q[1]-e.clientY)<50});
function toquePao(e){
  // enchendo, qualquer toque para; se for no cliente, já entrega
  if(J_.enchendo){
    const c=frente(),no=c&&[1.1,2.4].some(Y=>{const q=pr(c.x,Y,c.z);return Math.hypot(q[0]-e.clientX,q[1]-e.clientY)<44});
    para();if(no)manda('cliente');return;
  }
  const A=[],pt=(X,Y,Z,f,R)=>{const q=pr(X,Y,Z),D=Math.hypot(q[0]-e.clientX,q[1]-e.clientY);if(D<R)A.push([D,f])};
  for(const k in SACOS)pt(SACOS[k].x,1.35,14.55,()=>tocaSaco(k),50);
  if(J_.carro==='aqui'){pt(carX,.6,carZ,tocaCarro,58);pt(carX,1.6,carZ,tocaCarro,58)}
  pt(1.15,.7,16,levaCarro,58);pt(1.15,1.8,16,levaCarro,58);
  for(const c of POSTOS.pad.fila){pt(c.x,1.1,c.z,tocaCliente,48);pt(c.x,2.4,c.z,tocaCliente,44)}
  A.sort((a,b)=>a[0]-b[0]);if(A[0])A[0][1]();
}
function para(){J_.enchendo=false;J_.parou=J_.t;J_.fazer=J_.fazer.filter(t=>t!=='carro');SOM.toca()}
// escolher o saquinho já manda encher
function tocaSaco(k){SOM.toca();J_.enchendo=false;J_.fazer=[k,'carro']}
// parou antes da hora: tocar no carrinho continua (com folga para não religar num toque duplo)
// devolve o pão e enche outra vez, com o mesmo saquinho
function recomeca(){J_.mao.zera=true;J_.fazer=['carro']}
function tocaCarro(){
  const m=J_.mao,c=frente();
  if(!vaiTerSaco()){if(podeLevar())return levaCarro();aviso('Escolha um saquinho primeiro');SOM.erra();return}
  if(!m||m.ruim||J_.fazer.length||J_.t-J_.parou<.4||c&&m.n===c.quer_n)return;
  if(c&&m.n>c.quer_n||m.cheio){SOM.toca();recomeca();return}
  SOM.toca();manda('carro');
}
function tocaCliente(){
  if(!vaiTerSaco()){aviso('Escolha um saquinho primeiro');SOM.erra();return}
  SOM.toca();manda('cliente');
}
// ---------- Rachel: vai até o objeto e faz ----------
function rachel(d){
  const j=J_,p=raq,t=j.fazer[0];
  p.cl=j.mao?'leva':'';p.fase='';p.pulo=0;p.dir=0;
  if(!t){p.passo+=d*5;p.pulo=Math.abs(Math.sin(p.passo))*.06;return}
  const X=PX[t],dx=X-p.x,v=6*d;
  if(Math.abs(dx)>v){p.x+=Math.sign(dx)*v;p.fase='anda';p.dir=Math.sign(dx)*.6;p.passo+=d*9;return}
  p.x=X;
  if(SACOS[t]){
    if(j.mao&&j.mao.n){
      if(j.carro!=='aqui'){j.fazer.shift();aviso('Espere o carrinho para devolver o pão');return}
      mudaPaes(j.mao.n);voa('Devolveu '+j.mao.n,p.x,2.7,14.6);
    }
    j.mao={n:0,t};
    j.enche=.3;j.fazer.shift();SOM.pronto();
  }else if(t==='volta'){
    j.fazer.shift();if(j.mao&&j.mao.n)mudaPaes(j.mao.n);j.mao=null;
  }else if(t==='carro'){
    if(!j.mao){j.fazer.shift();return}
    const c=frente(),m=j.mao;if(j.carro!=='aqui'||!c)return; // espera o carrinho ou o cliente
    if(m.zera){m.zera=m.cheio=false;mudaPaes(m.n);m.n=0;j.enche=.6;SOM.pronto();voa('Contando de novo',p.x+.6,3.4,14.6)}
    // saquinho errado: nem começa a encher, ela volta ao balcão para pegar outro
    if(!j.enchendo&&sacoCerto(c.quer_n)!==m.t){
      SOM.erra();j.combo=0;m.ruim=true;j.fazer=['volta'];
      const pq=c.quer_n>SACOS[m.t].max;fala(pq?'Esse é pequeno. Pegue outro!':'Esse é grande. Pegue outro!');voa(pq?'Pequeno demais!':'Grande demais!',p.x+.6,3.4,14.6,'mau');aviso('Escolha outro saquinho para '+c.quer_n+' pães',2.2);return;
    }
    p.cl='pegaC';j.enchendo=true;
    if((j.enche-=d)<=0){
      // criança: conta devagar e para sozinha no número certo
      if(crianca&&m.n>=c.quer_n){para();return}
      j.enche=crianca?(m.n+1>=c.quer_n?1.8:.95):c.quer_n-m.n>7?CORRE:ENCHE(j.k);
      if(m.n>=SACOS[m.t].max){m.cheio=true;para();SOM.erra();return}
      if(j.paes>0){m.n++;fala(m.n);mudaPaes(-1);if(j.enche!==CORRE||m.n%4===0)paoVoa();if(navigator.vibrate)try{navigator.vibrate(8)}catch(e){}nota(420+Math.min(m.n,40)*22,0,.07)}
    }
  }else{
    j.fazer.shift();const c=frente();if(!c||!j.mao)return;
    const n=c.quer_n,m=j.mao.n;
    if(!m){SOM.erra();voa('Cadê o pão?',c.x,2.8,c.z,'mau');return}
    if(crianca&&m<n){voa('Quero mais!',c.x,2.8,c.z);fala('Quero mais!');j.fazer=['carro'];return}
    // passou da conta: não aceita, ela volta ao carrinho e recomeça a contagem no mesmo saquinho
    if(m>n){SOM.erra();j.combo=0;voa('Pedi só '+n+'!',c.x,3.5,c.z,'mau');aviso('Passou! Ela vai contar de novo',1.8);recomeca();return}
    j.mao=null;vende(c,m);
  }
  if(j.carro==='aqui'&&j.paes<=0){const c=frente();if(!j.mao||j.mao.n<(c?c.quer_n:1))fimPao('Acabou o pão!')}
}
function mudaPaes(n){
  J_.paes=Math.max(0,Math.min(CARGA,J_.paes+n));
  const e=Math.ceil(J_.paes/ESTEIRA);if(e!==esteiras){if(e===1&&n<0)aviso('Última esteira de pão!',2);esteiras=e;desenhaCarro()}
}
// cada pão vale um ponto; pão que faltou no pedido tira um
function vende(c,n){
  const j=J_,s=POSTOS.pad,falta=c.quer_n-n;
  j.vendidos=crianca?j.vendidos+1:Math.max(0,j.vendidos+n-falta);if(crianca)festinha(c);j.atendidos++;c.temp=true;G.vistos.pao=(G.vistos.pao||0)+1;
  if(falta){j.combo=0;SOM.erra();voa('Faltou '+falta+'! +'+n+' -'+falta,c.x,2.4,c.z,'mau')}
  else{j.combo++;j.melhor=Math.max(j.melhor,j.combo);voa(crianca?'Muito bem!':c.pedidao?'Pedidão entregue! +'+n:j.combo>1?'Certinho x'+j.combo+'! +'+n:'Certinho! +'+n,c.x,2.4,c.z,'bom');brilho(c,1.3,12);SOM.perfeito(j.combo);}
  if(c.pedidao&&!falta){SOM.festa();brilho(c,1.6,24);}c.bl.classList.remove('pedidao');
  s.fila.shift();c.estado='sai';c.costas=false;c.vel=3;reorganiza(s);vaiPagar(c);
}
// ---------- caixa: ninguém sai sem pagar. É só cena, o jogador não mexe ----------
// quem está pagando não conta como cliente na loja, para o forno não ficar preso
function vaiPagar(c){
  const carga=k=>CLI.filter(o=>o!==c&&o.estado==='paga'&&o.quer===k).length;
  c.estado='paga';c.nafila=false;c.quer=carga('cx1')<=carga('cx2')?'cx1':'cx2';
  const s=POSTOS[c.quer];rota(c,...lugar(s,s.fila.length));
}
function paga(c,d,chegou){
  if(!chegou)return;
  const s=POSTOS[c.quer];
  if(!c.nafila){c.nafila=true;c.t=modo==='furto'?r(2.2,3.6):c.pedidao?2.2:1.4;s.fila.push(c);reorganiza(s);return}
  if(s.fila[0]===c&&(c.t-=d)<=0){SOM.caixa();brilho(c,1.2,6);if(modo==='furto')c.temp=true;embora(c,false)}
}
function caixas(){
  for(const k of['cx1','cx2']){const s=POSTOS[k],c=s.fila[0],on=!!c&&c.fase!=='anda';s.q.cl=(on?'passa':'')+(k==='cx2'&&vemNoCaixa(k)?' atende':'');$('i_'+k).className='compras'+(on?' on':'')}
}
// ---------- carrinho: aqui > pega > leva > forno > traz > aqui ----------
const podeLevar=()=>J_.carro==='aqui'&&J_.paes<CARGA&&!contam().length;
function levaCarro(){
  if(!rodando||J_.carro!=='aqui')return;
  if(contam().length){aviso('Só dá para ir ao forno com a loja vazia');SOM.erra();return}
  if(J_.paes===CARGA){aviso('O carrinho já está cheio');return}
  SOM.toca();J_.carro='pega';J_.falhou=false;J_.enchendo=false;J_.fazer=J_.fazer.filter(t=>t!=='carro');GUS.vel=4;GUS.fase='anda';GUS.rota=[[1.15,13.9],[2.7,13.62]];voa('Deixa comigo!',1.4,2.7,15);
}
function carrinho(d){
  const j=J_,p=GUS;
  // o Gustavo fica lá dentro e só aparece quando chamam o forno
  if(j.carro==='aqui'){if(p.fase==='anda'){if(anda(p,d))p.fase='';p.oculto=p.z>15.2}return}
  if(j.carro==='forno'){
    j.assa-=d;
    if(j.assa<=0){j.carro='traz';j.paes=CARGA;esteiras=5;desenhaCarro();p.cl='empurra';p.fase='anda';p.vel=2.4;p.rota=[[1.15,13.9],[2.7,13.62]];SOM.pronto()}
    return;
  }
  const fim=anda(p,d);
  p.oculto=p.z>15.2;if(j.carro!=='pega')carro(p.x,p.z+.63);
  if(!fim)return;
  if(j.carro==='pega'){j.carro='leva';p.cl='empurra';p.vel=2.4;p.rota=[[1.15,13.9],[1.15,15.6]]}
  else if(j.carro==='leva'){j.carro='forno';j.assa=j.assaT=cfgPao().forno(j.k);p.fase='';p.oculto=true}
  else{
    carro(2.7,14.25);j.carro='aqui';j.fornadas++;p.cl='';p.vel=3;p.fase='anda';p.rota=[[1.15,13.9],[1.15,15.6]];brilho({x:2.7,z:14.2},1.2,16);SOM.festa();
    if(!j.falhou&&j.vidas<3){j.vidas++;voa('Fornada perfeita! +1 vida',2.9,2.6,14,'bom')}else voa('Pão quentinho!',2.9,2.6,14,'bom');
  }
}
function simulaPao(d){
  const j=J_;j.t+=d;j.dur=1;
  if(crianca&&j.atendidos>=KID.paes&&(j.fim=(j.fim||0)+d)>2.5)return fimKid();
  if(crianca&&!j.faltam&&j.atendidos+contam().length>=KID.paes)j.folga=9;
  if(j.faltam>0){if((j.prox-=d)<=0&&entraPao()){j.faltam--;j.prox=cfgPao().espaco(j.k)*r(.7,1.3);if(!j.faltam)j.folga=cfgPao().folga(j.k)}}
  else if(!contam().length){
    if(!j.avisou){j.avisou=true;if(j.paes<CARGA&&j.carro==='aqui')aviso('Loja vazia: hora de ir ao forno!',2)}
    if((j.folga-=d)<=0)novaLeva();
  }
  for(const c of CLI){cliente(c,d);if(!rodando)return}
  rachel(d);if(!rodando)return;
  tati.passo+=d*4;tati.pulo=Math.abs(Math.sin(tati.passo))*.05;
  carrinho(d);meninas(d);caixas();
}
// ---------- topo, etiquetas e seta do próximo passo ----------
let painelAntes='';
function painelPao(){
  const j=J_;painel();
  const c=frente(),m=j.mao,pode=podeLevar(),fora=j.carro!=='aqui';
  elSaco.className=m?'v'+(m.ruim||m.cheio&&c&&m.n<c.quer_n||c&&m.n>c.quer_n?' passou':c&&m.n===c.quer_n?' certo':''):'';
  if(m){const t=c?m.n+'/'+c.quer_n:String(m.n);if(elSaco.t!==t){elSaco.t=t;elSaco.lastChild.textContent=t;elSaco.lastChild.style.fontSize=t.length>4?'15px':''}poeEl(elSaco,raq.x,raq.y+1.05,raq.z)}
  // seta: mostra onde tocar agora
  let a=null;
  if(pode)a=[1.15,2.75,16];
  else if(c&&m&&!j.fazer.length&&!m.ruim&&m.n===c.quer_n)a=[c.x,3.1,c.z];
  if(crianca){painelPedido();const p=j.fazer.length||j.enchendo?null:c;a=pode&&j.fornadas<1?[1.15,2.75,16]:p&&!m?[SACOS[sacoCerto(p.quer_n)].x,1.1,14.2]:p&&m&&m.n===p.quer_n?[p.x,1.5,p.z]:a}
  // anel em volta do carrinho: enchendo (toque para parar) ou parado antes da hora (toque para continuar)
  const enche=j.enchendo,falta=c&&m&&!enche&&!j.fazer.length&&!fora&&!m.ruim&&m.n!==c.quer_n;
  if(c&&m&&(enche||falta)){
    const f=Math.min(1,m.n/c.quer_n),ok=m.n===c.quer_n,mais=m.n>c.quer_n,cl='v'+(enche&&((G.vistos.pao||0)>=4||f<.5)?' ap':'')+(mais?' passou':ok?' ok':'');
    if(elAnel.className!==cl)elAnel.className=cl;
    elAnel.style.setProperty('--g',f*360+'deg');poeEl(elAnel,carX,1.05,carZ);
    const t=mais?(enche?'Passou!':'Toque para recomeçar'):ok?'Pare!':enche?'Toque para parar':'Toque para continuar';if(elSegure.textContent!==t)elSegure.textContent=t;
    elSegure.className='v'+(mais?' passou':ok?' ok':'');
    const q=pr(carX,2.95,carZ),l=elSegure.offsetWidth/2+8;elSegure.style.transform=`translate(${Math.max(l,q[0])}px,${q[1]}px) translate(-50%,-100%)`;
  }else elAnel.className=elSegure.className='';
  const enc=enche||falta;
  elForno.style.visibility=enc?'hidden':'';
  elSeta.className=a?'v':'';if(a)poeEl(elSeta,...a);
  poeEl(elPao,carX,-.2,carZ,1);poeEl(elForno,1.15,2.3,16,1);
  const forno=j.carro==='forno'?'Assando '+Math.ceil(j.assa)+' s':'Forno';
  const chave=[forno,j.paes,pode,fora,j.vidas,j.vendidos].join();
  if(chave===painelAntes)return;painelAntes=chave;
  elPao.textContent=j.paes+' pães';elPao.hidden=j.carro==='forno';elPao.className='etq'+(j.paes<=15?' vazio':j.paes<=45?' pouco':'');
  elForno.textContent=forno;elForno.className='etq'+(j.carro==='forno'?' fogo':pode?' pode':'');
  $('vidas').innerHTML=[1,2,3].map(i=>IC.cor.replace('<svg',`<svg class="${i>j.vidas?'foi':''}"`)).join('');$('vidas').setAttribute('aria-label',j.vidas+' vidas');
  if(crianca){estrelaKid(Math.min(j.vendidos,KID.paes),KID.paes);return}
  $('metaTexto').textContent=j.vendidos+(j.vendidos===1?' ponto':' pontos');
  $('metaBarra').style.transform=`scaleX(${G.recPao?Math.min(1,j.vendidos/G.recPao):0})`;
}
// dicas só nas primeiras vendas
function dicaPao(){
  if(crianca)return;
  if((G.vistos.pao||0)>=3||avisoT>.3)return;
  const c=frente(),m=J_.mao;if(!c)return;
  aviso(!m||m.ruim?`1. São ${c.quer_n} pães: qual saquinho serve?`:m.n<c.quer_n?`2. Toque na tela quando chegar em ${c.quer_n}`:m.n>c.quer_n?'Passou! Toque no carrinho para recomeçar':'3. Toque no cliente para entregar',.6);
}
// ---------- telas ----------
// o que a câmera precisa mostrar neste modo
const pontosPao=()=>crianca?[[.6,2.4,16],[7.4,2.4,16],[7.4,0,15],[.9,0,11.5],[7.2,0,11.5],[4,0,H>W?11:9.5]]:[[0,2.4,16],[9,2.4,16],[9,0,15],[0,0,8],[9,0,8],[4,0,7]];
function telaPao(){
  mudaModo('pao');$('topo').hidden=$('barra').hidden=false;$('dia').textContent='Pão';J_=null;arruma();
  Object.assign(GUS,{x:1.15,z:15.6,oculto:true});elSaco.className=elSeta.className=elAnel.className=elSegure.className='';painelAntes='';
  elPao.hidden=false;elPao.className=elForno.className='etq';elPao.textContent=CARGA+' pães';elForno.textContent='Forno';poeEl(elPao,carX,-.2,carZ,1);poeEl(elForno,1.15,2.3,16,1);
  $('metaTexto').textContent=G.recPao?'Recorde: '+G.recPao+' pontos':'0 pontos';$('metaBarra').style.transform='scaleX(0)';
  abre(`<h2>Balcão do pão</h2><div class="novo">${IC.pad}<div>Escolha o <b>saquinho</b> que serve: P, M ou G. Ele enche sozinho: <b>toque para parar</b> na quantidade certa e depois toque no <b>cliente</b>. Cada pão vale 1 ponto, e pão que faltar tira 1. Se passar, ela conta de novo. E às vezes vem um <b>pedidão</b>!</div></div>
<div class="novo">${IC.carro}<div>São <b>5 esteiras de 30 pães</b>. Quando a loja ficar vazia, toque no <b>forno</b> para buscar mais.</div></div>
<div class="novo">${IC.bravo}<div>Se o pão <b>acabar</b> ou se <b>3 clientes</b> desistirem, o jogo termina.</div></div>
<button type="button" class="grande" data-a="comecaPao">Abrir a padaria</button><button type="button" class="leve" data-a="menu">Menu</button>`);
}
function pausaPao(){if(crianca)return pausaKid();abre(`<h2>Pausa</h2><p>${J_.vendidos} pontos</p><button type="button" class="grande" data-a="volta">Voltar ao jogo</button><button type="button" class="leve" data-a="comecaPao">Recomeçar</button><button type="button" class="leve" data-a="menu">Menu</button><br>${som()}`)}
function fimPao(motivo){
  const j=J_,novo=j.vendidos>G.recPao;if(novo){G.recPao=j.vendidos;salva()}
  if(novo){SOM.festa();for(let i=0;i<4;i++)setTimeout(()=>fogo(r(.2,.8)*W,r(.12,.4)*H),i*350)}else SOM.fim();
  painelPao();
  abre(`<h2>${motivo}</h2><div class="placar"><b>${j.vendidos}</b>pontos</div>
<p>${novo?'<b>Novo recorde!</b>':'Seu recorde é '+G.recPao+' pontos.'}</p>
<div class="conta"><div><b>${j.atendidos}</b>clientes</div><div><b>${j.fornadas}</b>${j.fornadas===1?'fornada':'fornadas'}</div><div><b>x${j.melhor}</b>melhor sequência</div></div>
<button type="button" class="grande" data-a="comecaPao">Jogar de novo</button><button type="button" class="leve" data-a="menu">Menu</button>`);
}
