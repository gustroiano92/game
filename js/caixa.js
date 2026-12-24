// Modo Caixa: passar as compras, dar o troco certo e bater a meta do dia.
// Em cima fica a loja (fila, Rachel, porta do fundo); embaixo, o balcão do caixa visto de perto.
// n é o dia: é aqui que se ajusta a dificuldade
const CXA={
  clientes:n=>Math.min(18,5+n),
  espaco:n=>Math.max(5.2,10-n*.75),          // segundos entre um cliente e outro
  itens:n=>1+(Math.random()*Math.min(4,2+n*.4)|0),
  calma:n=>Math.max(21,42-n*2.6),         // quanto o cliente aguenta esperar
  meta:n=>Math.min(.93,.7+n*.03),        // parte das vendas do dia que vira meta
  semTroco:n=>n<2?0:.2,                   // chance de faltar troco na hora
  etiqueta:n=>n<3?0:.2,                   // chance de o pão vir com a etiqueta errada
  cartao:.2,
  centavos:n=>n>=4
};
const PROD={beb:['Refri',8],mer:['Salgadinho',6],doc:['Bala',3],caf:['Café',14],lei:['Leite',5],ovo:['Ovos',12],fri:['Frios',9]};
const DIN=[50,20,10,5,2,1,.5];
const rs=v=>'R$ '+(v%1?v.toFixed(2).replace('.',','):v);
const NOVO_CX={
  1:['cx','Modo Caixa','Toque nos <b>produtos</b> para passar. Depois monte o <b>troco</b> com as notas e entregue. Troco a mais é quebra de caixa!'],
  2:['caixa','Acabou o troco!','Às vezes a gaveta fica vazia. Toque na <b>porta do fundo</b> para a Vitória ir buscar. E agora a conta do troco é com você.'],
  3:['pad','Etiqueta errada','Às vezes o pão vem com a etiqueta errada. Toque na <b>Rachel</b>, lá no balcão, para trocar antes que o cliente desista.'],
  4:['mer','Preço com centavos','Agora tem produto com 50 centavos. Olho na moeda!']
};
const pdv=$('pdv');
function sorteiaCompra(n){
  const L=[],q=CXA.itens(n),ks=Object.keys(PROD),cent=()=>CXA.centavos(n)&&Math.random()<.35?.5:0;
  for(let i=0;i<q;i++){
    if(i===0&&Math.random()<.6){
      const qt=2+(Math.random()*9|0),it={k:'pad',qt,v:qt,certo:qt};
      if(Math.random()<CXA.etiqueta(n)){it.erro=true;it.qt=it.v=qt+(qt>4&&Math.random()<.5?-1:1)*(1+(Math.random()*3|0))}
      L.push(it);
    }else{const k=ks[Math.random()*ks.length|0];L.push({k,v:PROD[k][1]+cent()})}
  }
  return L;
}
const valor=L=>L.reduce((s,i)=>s+(i.certo||i.v),0);
function comecaCx(){
  const n=crianca?1:G.diaCx,L=[];for(let i=0;i<(crianca?KID.caixa:CXA.clientes(n));i++)L.push(crianca?compraKid():sorteiaCompra(n));
  const tudo=L.reduce((s,c)=>s+valor(c),0);
  J_={n,t:0,compras:L,total:L.length,prox:CXA.espaco(n),din:0,quebra:0,atendidos:0,perdidos:0,vidas:3,meta:Math.max(5,Math.floor(tudo*CXA.meta(n)/5)*5),
    at:null,etapa:'livre',sobra:null,mao:[],pago:0,falta:false,ida:null,combo:0,men:[],lad:[],estoque:{},pede:[],t0:0};
  arrumaCx();document.body.classList.toggle('calmo',calmo.matches);
  fecha();rodando=true;chegaCx(true);aviso('Caixa aberto!',1.4);
}
function arrumaCx(){
  arruma();GUS.oculto=true;for(const p of EQUIPE)p.oculto=false;
  Object.assign(vit,{rota:[],fase:'',vel:6.5,lado:0,costas:false});elSeta.className='';pdvAntes='';
}
function chegaCx(ja){
  const c=CLI.filter(c=>c.estado==='fora');if(!c.length)return;
  const p=c[Math.random()*c.length|0],k=RK[Math.random()*RK.length|0];
  Object.assign(p,{x:7.5,z:-1.7,vel:3.2,estado:'compra',quer:'cx1',et:0,t:r(.6,1.6),pac:1,bravo:false,pedidao:false,temp:false,temq:false,costas:false,compra:J_.compras.shift(),nafila:false});
  if(ja){p.x=PRAT.doc.x;p.z=6.4;p.t=.2;p.rota=[];p.fase=''}else rota(p,PRAT[k].x+r(-.18,.18),r(7,10));
}
// ---------- clientes ----------
function clienteCx(c,d,chegou){
  const s=POSTOS.cx1;
  if(c.estado==='compra'){
    if(!chegou)return;
    if(!c.et){if((c.t-=d)<=0){c.et=1;rota(c,...lugar(s,s.fila.length))}}
    else{s.fila.push(c);c.estado='fila';reorganiza(s)}
    return;
  }
  // quem está na fila perde a paciência mais devagar do que quem está sendo atendido
  if(crianca)return;
  c.pac-=d/CXA.calma(J_.n)*(s.fila[0]===c?1:.55);
  if(c.pac<=0)desisteCx(c);
}
function desisteCx(c){
  const j=J_;
  if(j.at===c){
    // as compras ficam no caixa e precisam voltar para a gôndola
    j.sobra=c.compra;j.at=null;j.mao=[];j.etapa='sobra';
  }
  j.perdidos++;j.vidas--;j.combo=0;SOM.bravo();voa('Desisti!',c.x,2.6,c.z,'mau');embora(c,true);
  if(j.vidas<=0)fimCx('Três clientes desistiram!');
}
// ---------- atendimento ----------
const faltaPassar=()=>J_.at.compra.some(i=>!i.ok),totalAt=()=>J_.at?J_.at.compra.reduce((s,i)=>s+(i.ok?i.v:0),0):0;
const trocoCerto=()=>J_.pago-totalAt(),soma=()=>J_.mao.reduce((a,b)=>a+b,0);
function passaItem(i){
  const j=J_,it=j.at&&j.at.compra[i];if(!it||it.ok||j.ida||j.etapa!=='itens')return;
  if(it.reclama)return vaiVit('raq');
  if(it.erro){it.reclama=true;SOM.erra();voa('Pedi '+it.certo+(it.certo===1?' pão!':' pães!'),j.at.x,2.7,j.at.z,'mau');return}
  it.ok=true;j.parado=0;SOM.bip();fala(it.k==='pad'?'Pão':PROD[it.k][0]);if(!faltaPassar())cobra();
}
function cobra(){
  if(crianca)return cobraKid();
  const j=J_,t=totalAt();j.mao=[];
  if(Math.random()<CXA.cartao){j.etapa='cartao';return}
  j.etapa='troco';
  const notas=[5,10,20,50,100,200].filter(v=>v>=t);
  j.pago=Math.random()<.1?t:notas[Math.random()<.25&&notas[1]&&notas[1]<=100?1:0];
  if(j.pago>t&&Math.random()<CXA.semTroco(j.n)){j.falta=true;SOM.alerta()}
}
function poeNota(v){if(crianca)return poeKid(v);if(J_.etapa!=='troco'||J_.falta||J_.ida||J_.mao.length>=14)return;J_.mao.push(v);SOM.toca()}
function tiraNota(i){if(J_.etapa!=='troco'||J_.ida)return;J_.mao.splice(i,1);SOM.toca()}
function entregaTroco(){
  const j=J_;if(crianca||j.etapa!=='troco'||j.ida||j.falta)return;
  const d=soma()-trocoCerto();
  if(d<0){SOM.erra();j.combo=0;j.at.pac=Math.max(.02,j.at.pac-.12);voa('Faltou troco!',j.at.x,2.7,j.at.z,'mau');return}
  concluiCx(d);
}
function concluiCx(d){
  const j=J_,c=j.at,t=totalAt();
  j.din+=t-d;j.atendidos++;SOM.caixa();if(crianca)festinha(c);
  if(d>0){j.quebra+=d;j.combo=0;SOM.erra();voa('Quebra de caixa: -'+rs(d),c.x,2.7,c.z,'mau')}
  else{j.combo++;SOM.perfeito(j.combo);voa(crianca?'Muito bem!':(j.combo>1?'Certinho x'+j.combo+'! +':'Certinho! +')+rs(t),c.x,2.4,c.z,'bom');brilho(c,1.3,12)}
  c.temp=true;j.at=null;j.mao=[];j.etapa='livre';embora(c,false);
}
// ---------- a Vitória sai do caixa: fundo (troco), Rachel (etiqueta) ou gôndola (devolução) ----------
function vaiVit(t){
  const j=J_;if(j.ida)return;
  j.ida={t,volta:false,espera:t==='raq'?.7:t==='troco'?.8:.5};SOM.toca();vit.y=0;vit.cl=t==='gond'?'leva':'';
  if(t==='troco'){rota(vit,1.15,13.9);vit.rota.push([1.15,15.6])}
  else if(t==='raq')rota(vit,6.2,13.6);
  else rota(vit,PRAT.mer.x,7.6);
}
function vitoria(d){
  const j=J_,i=j.ida;
  if(!i){vit.y=.12;vit.cl=j.etapa==='itens'?'passa':'';vit.passo+=d*4;return}
  if(vit.fase==='anda'){if(anda(vit,d))vit.fase='';vit.oculto=vit.z>15.2;if(vit.fase)return}
  if(!i.volta){
    if((i.espera-=d)>0)return;
    i.volta=true;vit.cl=i.t==='raq'?'leva':'';
    if(i.t==='troco'){vit.rota=[[1.15,13.9]];rotaDepois(vit,1.15,13.9)}else rota(vit,2.62,2.05);
    SOM.pronto();return;
  }
  // voltou ao caixa
  Object.assign(vit,{x:2.62,z:2.05,y:.12,cl:'',oculto:false});j.ida=null;
  if(i.t==='troco'){j.falta=false;voa('Troco no caixa!',2.9,2.6,2,'bom')}
  else if(i.t==='gond'){j.sobra=null;j.etapa='livre'}
  else if(j.at){const it=j.at.compra.find(i=>i.reclama);if(it){Object.assign(it,{erro:false,reclama:false,qt:it.certo,v:it.certo,ok:true});SOM.bip();voa('Agora sim!',j.at.x,2.5,j.at.z,'bom');if(!faltaPassar())cobra()}}
}
// sai de trás da porta e segue o caminho normal até o caixa
function rotaDepois(p,X,Z){const x=p.x,z=p.z;p.x=X;p.z=Z;rota(p,2.62,2.05);p.rota.unshift([X,Z]);p.x=x;p.z=z}
function simulaCx(d){
  const j=J_;j.t+=d;if(j.fecha&&(j.fecha-=d)<=0){j.fecha=0;concluiCx(0)}
  if(j.compras.length&&((j.prox-=d)<=0||!contam().length)){chegaCx();j.prox=CXA.espaco(j.n)*r(.75,1.25)}
  for(const c of CLI){cliente(c,d);if(!rodando)return}
  raq.passo+=d*5;raq.pulo=Math.abs(Math.sin(raq.passo))*.06;tati.passo+=d*4;tati.pulo=Math.abs(Math.sin(tati.passo))*.05;
  vitoria(d);
  if(!j.at&&!j.sobra&&!j.ida){const c=POSTOS.cx1.fila[0];if(c&&c.fase!=='anda'){j.at=c;j.etapa='itens';c.pac=Math.min(1,c.pac+.25)}}
  if(!j.compras.length&&!contam().length&&!j.sobra&&!j.ida)crianca?fimKid():fimCx();
}
// ---------- toques na loja ----------
function toqueCx(e){
  const j=J_,perto=(X,Y,Z,R)=>{const q=pr(X,Y,Z);return Math.hypot(q[0]-e.clientX,q[1]-e.clientY)<R};
  if(j.ida)return;
  const recl=j.at&&j.at.compra.some(i=>i.reclama);
  if(j.falta&&(perto(1.15,1,16,60)||perto(1.15,2.6,16,60)))return vaiVit('troco');
  if(recl&&(perto(raq.x,1.2,raq.z,60)||perto(raq.x,.6,14.2,60)))return vaiVit('raq');
  if(j.sobra&&perto(3.6,1,8.4,95))return vaiVit('gond');
  if(j.at&&j.etapa==='troco'&&perto(j.at.x,1.2,j.at.z,44))return entregaTroco();
}
pdv.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-x]');if(!b||!rodando||modo!=='caixa')return;e.preventDefault();acordaSom();acaoCx(b.dataset.x,b.dataset.v);
});
pdv.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(b&&e.detail===0&&rodando)acaoCx(b.dataset.x,b.dataset.v)});
function acaoCx(x,v){
  if(x==='item')passaItem(+v);else if(x==='nota')poeNota(+v);else if(x==='tira')tiraNota(+v);
  else if(x==='entrega')entregaTroco();else if(x==='cartao'){if(J_.etapa==='cartao'&&!J_.ida)concluiCx(0)}
  else if(x==='ir')vaiVit(v);
}
// ---------- topo, balcão de perto e seta ----------
let pdvAntes='';
const nota$=v=>`<span class="din d${v===.5?'050':v}">${v===.5?'50<i>centavos</i>':v+(v===1?'<i>real</i>':'<i>reais</i>')}</span>`;
function painelCx(){
  const j=J_;marcaFrente();
  const at=j.at,et=j.etapa,it=at&&at.compra,recl=it&&it.some(i=>i.reclama),t=totalAt();
  if(crianca){estrelaKid(j.atendidos,j.total);return painelKidCx()}
  const din=`${rs(j.din)} de ${j.meta}`;if($('metaTexto').textContent!==din)$('metaTexto').textContent=din;
  $('metaBarra').style.transform=`scaleX(${Math.max(0,Math.min(1,j.din/j.meta))})`;
  // seta mostra para onde a Vitória precisa ir
  let a=null;if(!j.ida){if(j.falta)a=[1.15,2.75,16];else if(recl)a=[raq.x,2.7,raq.z];else if(j.sobra)a=[3.6,2.1,8.4]}
  elSeta.className=a?'v':'';if(a)poeEl(elSeta,...a);
  const chave=JSON.stringify([et,it,j.mao,j.pago,j.falta,j.ida&&j.ida.t,j.vidas,j.sobra&&j.sobra.length,j.compras.length]);
  if(chave===pdvAntes)return;pdvAntes=chave;
  $('vidas').innerHTML=[1,2,3].map(i=>IC.cor.replace('<svg',`<svg class="${i>j.vidas?'foi':''}"`)).join('');$('vidas').setAttribute('aria-label',j.vidas+' vidas');
  const tr=et==='troco';
  let msg,corpo='';
  const prods=(L,tag)=>L.map((i,n)=>`<${tag} class="prod${i.ok?' ok':''}${i.reclama?' ruim':''}"${tag==='button'?` type="button" data-x="item" data-v="${n}"`:''}>${IC[i.k]}<b>${rs(i.v)}</b><small>${i.k==='pad'?i.qt+(i.qt===1?' pão':' pães'):PROD[i.k][0]}</small></${tag}>`).join('');
  if(j.ida){
    msg={troco:'A Vitória foi buscar troco…',raq:'A Vitória foi trocar a etiqueta…',gond:'Devolvendo para a gôndola…'}[j.ida.t];
    corpo=`<div class="esteira parada">${j.ida.t==='gond'?'':at?prods(it,'div'):''}</div>`;
  }else if(j.sobra){
    msg='Desistiu! Compra cancelada';
    corpo=`<div class="esteira parada">${prods(j.sobra,'div')}</div><button type="button" class="grande vai" data-x="ir" data-v="gond">Devolver para a gôndola</button>`;
  }else if(!at){msg=contam().length?'Próximo!':'Esperando cliente…';corpo='<div class="esteira"></div>'}
  else if(et==='itens'){
    msg=recl?'Etiqueta errada! Toque na Rachel':'Toque nos produtos para passar';
    corpo=`<div class="esteira">${prods(it,'button')}</div>`;
  }else if(et==='cartao'){
    msg='Vai pagar no cartão';
    corpo=`<button type="button" class="maquina" data-x="cartao">${IC.car}<b>${rs(t)}</b><span>Toque para cobrar</span></button>`;
  }else{
    const f=trocoCerto();
    msg=j.falta?'Acabou o troco! Toque na porta do fundo':f?(j.n===1?'Dê '+rs(f)+' de troco':'Quanto é o troco?'):'Dinheiro certinho!';
    corpo=`<div class="mao">${j.mao.length?j.mao.map((v,i)=>`<button type="button" data-x="tira" data-v="${i}" aria-label="Tirar ${rs(v)}">${nota$(v)}</button>`).join(''):`<em>${j.falta?'Gaveta vazia':f?'Toque nas notas':'Não precisa de troco'}</em>`}</div>
<div class="gaveta${j.falta?' vazia':''}">${DIN.filter(v=>v!==.5||CXA.centavos(j.n)).map(v=>`<button type="button" data-x="nota" data-v="${v}" aria-label="${rs(v)}">${nota$(v)}</button>`).join('')}<button type="button" class="entrega" data-x="entrega">${j.mao.length||!f?'Entregar'+(j.mao.length?'<i>'+rs(soma())+'</i>':''):'Entregar'}</button></div>`;
  }
  pdv.innerHTML=`<div class="visor"><span>Total<b>${rs(t)}</b></span><span>${tr?'Recebido<b>'+rs(j.pago)+'</b>':'Clientes<b>'+(j.total-j.compras.length)+' de '+j.total+'</b>'}</span></div><div class="fala${!j.ida&&(j.falta||recl||j.sobra)?' ruim':''}" role="status">${msg}</div>${corpo}`;
}
// ---------- telas ----------
function telaCx(){
  mudaModo('caixa');$('topo').hidden=$('barra').hidden=false;J_=null;arrumaCx();const n=G.diaCx,v=NOVO_CX[n];
  $('dia').textContent='Dia '+n;$('metaTexto').textContent='R$ 0';$('metaBarra').style.transform='scaleX(0)';$('vidas').innerHTML=IC.cor.repeat(3);
  pdv.innerHTML='<div class="visor"><span>Total<b>R$ 0</b></span></div><div class="esteira"></div>';
  abre(`<h2>Caixa: dia ${n}</h2>${v?`<div class="novo">${IC[v[0]]}<div><b>${v[1]}</b><br>${v[2]}</div></div>`:''}
<p>${CXA.clientes(n)} clientes hoje. Quebra de caixa e cliente que desiste atrapalham a meta. Com 3 desistências, o dia acaba.</p>
<button type="button" class="grande" data-a="comecaCx">Abrir o caixa</button><button type="button" class="leve" data-a="menu">Menu</button>`);
}
function pausaCx(){if(crianca)return pausaKid();abre(`<h2>Pausa</h2><p>Dia ${J_.n}: ${rs(J_.din)} de ${rs(J_.meta)}</p><button type="button" class="grande" data-a="volta">Voltar ao jogo</button><button type="button" class="leve" data-a="caixa">Recomeçar o dia</button>${G.diaCx>1?'<button type="button" class="leve" data-a="zeraCx">Voltar ao dia 1</button>':''}<button type="button" class="leve" data-a="menu">Menu</button><br>${som()}`)}
function fimCx(motivo){
  const j=J_,ok=!motivo&&j.din>=j.meta;
  if(ok){G.recCx=Math.max(G.recCx,j.n);G.diaCx=j.n+1;salva();SOM.festa();for(let i=0;i<4;i++)setTimeout(()=>fogo(r(.2,.8)*W,r(.12,.4)*H),i*350)}else SOM.bravo();
  painelCx();elSeta.className='';
  abre(`<h2>${motivo||(ok?(j.quebra||j.perdidos?'Meta batida!':'Caixa perfeito!'):'Não deu a meta')}</h2><div class="placar"><b>${rs(j.din)}</b>a meta era ${rs(j.meta)}</div>
<div class="conta"><div><b>${j.atendidos}</b>atendidos</div><div><b>${j.perdidos}</b>desistiram</div><div><b>${rs(j.quebra)}</b>quebra</div></div>
<button type="button" class="grande" data-a="caixa">${ok?'Ir para o dia '+G.diaCx:'Tentar o dia '+j.n+' de novo'}</button><button type="button" class="leve" data-a="menu">Menu</button>`);
}
