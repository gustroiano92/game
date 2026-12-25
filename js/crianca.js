// Modo criança (até uns 4 anos): os mesmos dois modos, sem pressa e sem perder.
// O jogo fala o que fazer, conta em voz alta e a seta mostra sempre o próximo passo.
let crianca=false;
const KID={paes:8,caixa:6}; // clientes por partida
const PAOK={
  clientes:k=>k<3?2:3,espaco:()=>7,pedido:k=>1+(Math.random()*Math.min(6,2+k)|0),pedidao:()=>0,
  folga:()=>6,calma:()=>1e9,forno:()=>3
};
const cfgPao=()=>crianca?PAOK:PAO;
// P, M e G de verdade para quem está aprendendo: 1 e 2, 3 e 4, 5 e 6
const FAIXA={normal:{P:[1,4],M:[5,8],G:[9,60]},crianca:{P:[1,2],M:[3,4],G:[5,6]}};
function ajustaSacos(){const f=FAIXA[crianca?'crianca':'normal'];for(const k in SACOS)[SACOS[k].min,SACOS[k].max]=f[k]}
// ---------- voz do próprio aparelho ----------
let falouT=0;
function fala(t,corta=true){
  if(NA_VILA||!crianca||!comSom||!('speechSynthesis' in window))return;
  try{
    if(corta)speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(String(t));u.lang='pt-BR';u.rate=.95;u.pitch=1.15;
    const v=speechSynthesis.getVoices().find(v=>/^pt[-_]BR/i.test(v.lang));if(v)u.voice=v;
    speechSynthesis.speak(u);falouT=0;
  }catch(e){}
}
const calaVoz=()=>{try{speechSynthesis.cancel()}catch(e){}};
const elogio=()=>['Muito bem!','Isso aí!','Que legal!','Você conseguiu!','Arrasou!'][Math.random()*5|0];
const paes$=n=>n===1?'1 pão':n+' pães';
// ---------- o que fazer agora: fala quando muda e repete se a criança parar ----------
let passoAntes='';
function passoPao(){
  const j=J_,c=frente(),m=j.mao,f=j.fazer;
  if(j.atendidos>=KID.paes)return null;
  if(podeLevar()&&j.fornadas<1)return['forno','Toque na porta do forno'];
  if(!c||f.length||j.enchendo)return null;
  if(!m)return['saco'+c.quer_n,`${paes$(c.quer_n)}! Pegue o saquinho ${c.quer_n<=2?'pequeno':c.quer_n<=4?'médio':'grande'}`];
  if(m.n<c.quer_n)return['mais','Toque no carrinho'];
  return['cliente','Agora toque no cliente'];
}
function passoCx(){
  const j=J_;if(!j.at)return null;
  if(j.etapa==='itens')return['itens','Toque nos produtos'];
  if(j.etapa==='cartao')return['cartao','Toque na maquininha'];
  if(j.etapa==='troco'&&!j.fecha)return['troco','Ache o dinheiro igual'];
  return null;
}
function dicaKid(d){
  falouT+=d;J_.parado=(J_.parado||0)+d;const p=modo==='pao'?passoPao():passoCx(),k=p?p[0]:'';
  if(p)aviso(p[1],.4);
  if(k===passoAntes&&!(p&&falouT>9))return;
  const repete=k===passoAntes;passoAntes=k;if(p)fala(p[1],repete);
}
// ---------- cartão com o pedido: o número e os pãezinhos ----------
const elPedido=document.createElement('div');elPedido.id='pedido';document.body.append(elPedido);
let pedidoAntes='';
function painelPedido(){
  const c=frente(),k=c?c.quer_n+'/'+(J_.mao?J_.mao.n:0):'';if(k===pedidoAntes)return;pedidoAntes=k;
  elPedido.className=c?'v':'';if(!c)return;
  const n=J_.mao?J_.mao.n:0;
  elPedido.innerHTML=`<b>${c.quer_n}</b><div>${Array.from({length:c.quer_n},(_,i)=>`<i class="${i<n?'tem':''}">${IC.pad}</i>`).join('')}</div>`;
}
// ---------- caixa ----------
const DINK=[2,5,10,20,50,1];
function compraKid(){const ks=Object.keys(PROD),L=[],n=1+(Math.random()*3|0);while(L.length<n){const k=Math.random()<.25?'pad':ks[Math.random()*ks.length|0];if(!L.some(i=>i.k===k))L.push({k,v:1,qt:1})}return L}
function cobraKid(){
  const j=J_,n=Math.min(3,1+(j.atendidos/2|0));
  if(j.atendidos&&Math.random()<.25){j.etapa='cartao';return}
  j.etapa='troco';j.alvo=Array.from({length:n},()=>({v:DINK[Math.random()*DINK.length|0],ok:false}));
}
function poeKid(v){
  const j=J_;if(j.etapa!=='troco'||j.fecha)return;
  const a=j.alvo.find(a=>a.v===v&&!a.ok);
  if(!a){nota(300,0,.12);fala('Essa não. Ache a igual!');pdv.animate([{translate:'0'},{translate:'-6px'},{translate:'6px'},{translate:'0'}],{duration:220});return}
  a.ok=true;j.parado=0;SOM.pronto();
  if(j.alvo.every(a=>a.ok))j.fecha=.7;else fala(v===1?'Moeda de 1 real':v+' reais');
}
function painelKidCx(){
  const j=J_,at=j.at;
  const ajuda=j.parado>5,chave=JSON.stringify([j.etapa,at&&at.compra,j.alvo,ajuda]);if(chave===pdvAntes)return;pdvAntes=chave;
  let h;
  if(!at)h='<div class="esteira"></div>';
  else if(j.etapa==='itens')h=`<div class="esteira">${at.compra.map((i,n)=>`<button type="button" class="prod so${i.ok?' ok':''}" data-x="item" data-v="${n}" aria-label="${i.k==='pad'?'Pão':PROD[i.k][0]}">${IC[i.k]}</button>`).join('')}</div>`;
  else if(j.etapa==='cartao')h=`<button type="button" class="maquina" data-x="cartao" aria-label="Cobrar no cartão">${IC.car}</button>`;
  else h=`<div class="mao alvo">${j.alvo.map(a=>`<div class="${a.ok?'tem':''}">${nota$(a.v)}</div>`).join('')}</div><div class="gaveta kid">${DINK.map(v=>`<button type="button"${ajuda&&j.etapa==='troco'&&j.alvo.some(a=>a.v===v&&!a.ok)?' class="ajuda"':''} data-x="nota" data-v="${v}" aria-label="${rs(v)}">${nota$(v)}</button>`).join('')}</div>`;
  pdv.innerHTML=h;
}
// ---------- telas ----------
function ligaKid(v){if(crianca!==v){crianca=v;document.body.classList.toggle('crianca',v);ajustaSacos();if(modo!=='loja')encaixa()}ajustaSacos();passoAntes=pedidoAntes='';elPedido.className='';if(!v)calaVoz()}
// tela inicial com a chave ligada: só desenhos grandes
const capaKid=()=>`<div class="meninas">${$('livi').innerHTML}${$('ceci').innerHTML}</div><div class="dois"><button type="button" data-a="kidPao">${IC.pad}<b>Pão</b></button><button type="button" data-a="kidCx">${IC.cx}<b>Caixa</b></button></div>`;
const chaveKid=()=>`<button type="button" class="interruptor${G.kid?' on':''}" role="switch" aria-checked="${!!G.kid}" data-a="kid"><span>Modo criança<small>${G.kid?'Ligado: sem pressa e com voz':'Mais fácil, sem pressa e com voz'}</small></span><i></i></button>`;
const voltaVila='<button type="button" class="grande" data-a="vila">Voltar para a vila</button>';
function jogaKid(qual){ligaKid(true);if(qual==='pao'){telaPao();comecaPao()}else{telaCx();comecaCx()}fala('Vamos jogar!')}
function fimKid(){
  SOM.festa();for(let i=0;i<6;i++)setTimeout(()=>fogo(r(.2,.8)*W,r(.1,.4)*H),i*350);
  const g=NA_VILA?Vila.concluiu('mercado'):null;
  const m=modo;abre(`<h2>Parabéns!</h2><div class="meninas">${$('livi').innerHTML}${$('ceci').innerHTML}</div><div class="estrelas">${IC.est('#ffc928').repeat(3)}</div>
${g?`<p><b>+${g.moedas+g.presente} moedas</b></p>${voltaVila}`:''}${g&&Vila.resta()<=0?'':`<button type="button" class="grande" data-a="${m==='pao'?'kidPao':'kidCx'}">Jogar de novo</button><div class="dois um"><button type="button" data-a="${m==='pao'?'kidCx':'kidPao'}">${m==='pao'?IC.cx:IC.pad}<b>${m==='pao'?'Caixa':'Pão'}</b></button></div>${g?'':'<button type="button" class="leve" data-a="menu">Menu</button>'}`}`);
  fala('Parabéns! Você conseguiu!');
}
function pausaKid(){calaVoz();abre(`<h2>Pausa</h2><button type="button" class="grande" data-a="volta">Voltar ao jogo</button><button type="button" class="leve" data-a="menu">Menu</button><br>${som()}`)}
// festa a cada cliente feliz
function festinha(c){fala(elogio());brilho(c,1.6,30);const q=pr(c.x,2.2,c.z);fogo(q[0],Math.max(140,q[1]-60));for(let i=0;i<4;i++)setTimeout(()=>voa(['♥','★'][i%2],c.x+r(-.8,.8),r(1.8,3),c.z,i%2?'ouro':'amor'),i*130)}
const estrelaKid=(n,t)=>{const e=$('metaTexto'),x=n+' de '+t;if(e.t!==x){e.t=x;e.innerHTML=IC.est('#ffc928')+x}else if(!e.firstElementChild)e.t='';$('metaBarra').style.transform=`scaleX(${n/t})`};
