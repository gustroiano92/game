// Desenho da loja em perspectiva (canvas) e caminhada dos personagens. Veio da animação original do MIX.
const $=i=>document.getElementById(i),loja=$('loja'),r=(a,b)=>a+Math.random()*(b-a);
// ---------- câmera: loja vista do alto, da entrada (medidas em metros) ----------
// X: 0 = parede das geladeiras, 9 = parede da direita | Z: 0 = entrada, 16 = fundo (padaria)
const DC=27;let cy,sy,cp,sp;
// em pé no celular a câmera olha mais de cima, para a loja ocupar a altura da tela
function giraCamera(yaw,pit){cy=Math.cos(yaw);sy=Math.sin(yaw);cp=Math.cos(pit);sp=Math.sin(pit)}
let F=1,OX=0,OY=0,dpr=1;
function cam(X,Y,Z){const dx=X-4.5,dz=Z-8,xr=dx*cy+dz*sy,fd=-dx*sy+dz*cy,zc=DC+fd*cp-Y*sp;return[xr/zc,-(Y*cp+fd*sp)/zc,1/zc]}
function pr(X,Y,Z){const q=cam(X,Y,Z);return[OX+q[0]*F,OY+q[1]*F]}
const ppm=(X,Y,Z)=>cam(X,Y,Z)[2]*F;
let g,semente=1;const rn=()=>(semente=(semente*16807)%2147483647)/2147483647,esc=a=>a[rn()*a.length|0];
function pol(P,f,o){g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();if(f){g.fillStyle=f;g.fill()}if(o){g.strokeStyle=o;g.stroke()}}
const q3=(a,b,c,d,f,o)=>pol([pr(...a),pr(...b),pr(...c),pr(...d)],f,o);
function lin(a,b,cor,l){const p=pr(...a),q=pr(...b);g.strokeStyle=cor;g.lineWidth=Math.max(.6,l*ppm(...a));g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke()}
// face: 'x' olha para a direita (plano x fixo, u corre em z) | 'z' olha para a rua (plano z fixo, u corre em x)
const face=(t,k,u0,y0)=>(u,v)=>t=='x'?pr(k,y0+v,u0+u):pr(u0+u,y0+v,k);
const ret=(f,u,v,w,a,cor)=>pol([f(u,v),f(u+w,v),f(u+w,v+a),f(u,v+a)],cor);
function bola(f,u,v,R,cor){const P=[];for(let i=0;i<10;i++){const a=i*.6283;P.push(f(u+Math.cos(a)*R,v+Math.sin(a)*R))}pol(P,cor)}
function letra(f,u,v,w,a,txt,cor,pes=800){const o=f(u,v+a),e=f(u+w,v+a),b=f(u,v);g.save();g.transform((e[0]-o[0])/100,(e[1]-o[1])/100,(b[0]-o[0])/100,(b[1]-o[1])/100,o[0],o[1]);g.fillStyle=cor;g.font=pes+' 100px system-ui,sans-serif';const m=g.measureText(txt).width;g.scale(100/m,1);g.textBaseline='alphabetic';g.fillText(txt,0,88);g.restore()}
const VIV=['#ff2e4d','#ffc400','#1f7bff','#00b36b','#ff7a1a','#8b3dff','#ff4fa8','#00b8d9','#fff','#c4142c','#ffd84d'];
function prod(f,u,v,w,alt,t,cor){if(t==0){ret(f,u,v,w*.9,alt,cor);ret(f,u+w*.12,v+alt*.3,w*.66,alt*.35,cor=='#fff'?'#ff2e4d':'#fff')}else if(t==1){ret(f,u+w*.1,v,w*.72,alt*.68,cor);ret(f,u+w*.32,v+alt*.6,w*.28,alt*.36,cor);ret(f,u+w*.1,v+alt*.2,w*.72,alt*.22,'#fff')}else if(t==2){ret(f,u+w*.05,v,w*.82,alt*.72,cor);ret(f,u+w*.05,v+alt*.62,w*.82,alt*.1,'#e4eaef')}else{pol([f(u,v),f(u+w*.94,v),f(u+w*.86,v+alt*.92),f(u+w*.08,v+alt*.92)],cor);bola(f,u+w*.47,v+alt*.42,w*.24,'#fff6d8')}}
// prateleiras cheias numa face de comprimento L e altura A
function cheia(f,L,A,n,pal){ret(f,0,0,L,A,'#1a1a20');const p=(A-.12)/n;for(let i=0;i<n;i++){const v=.1+i*p;let u=.04;while(u<L-.16){const t=rn()*4|0,cor=esc(pal||VIV),w=[.17,.12,.12,.2][t],alt=p*(.62+rn()*.2),k=3+(rn()*4|0);for(let j=0;j<k&&u<L-w;j++,u+=w)prod(f,u,v+.03,w,alt,t,cor)}
ret(f,0,v-.045,L,.07,'#0b0b0e');for(let u=.1;u<L-.15;u+=.42)ret(f,u,v-.04,.2,.055,rn()<.75?'#ffe14d':'#fff')}
for(let u=1.25;u<L-.4;u+=1.25)ret(f,u-.02,0,.04,A,'#08080b')}
function tampo(x0,x1,z0,z1,A){q3([x0,A,z0],[x1,A,z0],[x1,A,z1],[x0,A,z1],'#484c56');const n=Math.round((z1-z0)/1.25);for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n;q3([x0+.05,A,a+.03],[(x0+x1)/2-.02,A,a+.03],[(x0+x1)/2-.02,A,a+.9],[x0+.05,A,a+.9],'#5d626e');lin([x0,A,a],[x1,A,a],'#23252b',.03)}lin([(x0+x1)/2,A,z0],[(x0+x1)/2,A,z1],'#23252b',.04)}
function caixote(x0,x1,z0,z1,y0,A,cf,cl,ct){q3([x0,y0,z0],[x1,y0,z0],[x1,y0+A,z0],[x0,y0+A,z0],cf);q3([x1,y0,z0],[x1,y0,z1],[x1,y0+A,z1],[x1,y0+A,z0],cl);q3([x0,y0+A,z0],[x1,y0+A,z0],[x1,y0+A,z1],[x0,y0+A,z1],ct)}
const sombra=(x0,x1,z0,z1)=>q3([x0-.05,0,z0-.14],[x1+.2,0,z0-.14],[x1+.2,0,z1],[x0-.05,0,z1],'rgba(20,24,28,.22)');
function gondola(x0,x1,z0,z1,A,pt){sombra(x0,x1,z0,z1);cheia(face('x',x1,z0,0),z1-z0,A,5);cheia(face('z',z0,x0,0),x1-x0,A,6,pt);tampo(x0,x1,z0,z1,A)}
// cada móvel vai para uma tela própria, para as pessoas passarem na frente e atrás
function movel(z,b,des){const[x0,x1,y1,z0,z1]=b,P=[];for(const X of[x0,x1])for(const Y of[0,y1])for(const Z of[z0,z1])P.push(pr(X,Y,Z));const l=Math.floor(Math.min(...P.map(p=>p[0]))-8),t=Math.floor(Math.min(...P.map(p=>p[1]))-8),w=Math.ceil(Math.max(...P.map(p=>p[0]))+10-l),a=Math.ceil(Math.max(...P.map(p=>p[1]))+10-t);const e=document.createElement('canvas');e.className='cv';e.width=w*dpr;e.height=a*dpr;e.style.cssText=`left:${l}px;top:${t}px;width:${w}px;height:${a}px;z-index:${z}`;g=e.getContext('2d');g.setTransform(dpr,0,0,dpr,-l*dpr,-t*dpr);g.lineCap='round';g.lineJoin='round';des();loja.append(e);return e}
const ZF=z=>Math.round(100+(16-z)*20),ZR=z=>Math.round(400+(6-z)*20);
const GA=[1.95,3.05],GB=[4.3,5.25],GC=[6.5,7.3],Z0=5.7,Z1=11.6,ALT=1.5,COR=[1.32,3.68,5.88,7.92];
let CAR,PIL=[],nP=0;function pilha(n){nP=n;PIL.forEach((e,i)=>e.style.visibility=i<n?'visible':'hidden')}
function cenario(){document.querySelectorAll('.cv').forEach(e=>e.remove());semente=77;
movel(1,[-9,19,4,-2.4,16.5],()=>{
// rua, calçada e piso de cimento
q3([-9,0,-2.4],[19,0,-2.4],[19,0,-.9],[-9,0,-.9],'#50545a');q3([-9,0,-.9],[19,0,-.9],[19,0,-.1],[-9,0,-.1],'#a9aba7');
q3([0,0,0],[9,0,0],[9,0,16],[0,0,16],'#c3c8ca');for(const[a,b]of[[.8,2],[4.7,5.4],[6.9,8.2]])q3([a,0,0],[b,0,0],[b+.3,0,16],[a+.3,0,16],'rgba(255,255,255,.2)');for(let z=3.2;z<16;z+=3.2)lin([0,0,z],[9,0,z],'#a4aaad',.025);for(const X of[3,6])lin([X,0,0],[X,0,16],'#a4aaad',.025);
// parede da esquerda, de blocos
const pe=face('x',0,0,0);ret(pe,0,0,16,3.3,'#e6e8e6');g.lineWidth=.8;for(let v=0;v<3.3;v+=.3){lin([0,v,0],[0,v,16],'#c3c7c5',.018);for(let u=(Math.round(v/.3)%2)*.3;u<16;u+=.6)lin([0,v,u],[0,Math.min(3.3,v+.3),u],'#cfd3d1',.014)}
// fundo: parede clara, faixa de cimento queimado, porta do estoque
const f=face('z',16,0,0);ret(f,0,0,9,2.15,'#dcc9c0');ret(f,0,2.15,9,1.15,'#6d757a');for(let i=0;i<46;i++){const u=rn()*8.4,v=2.2+rn()*.95;g.globalAlpha=.16;ret(f,u,v,.3+rn()*.6,.05+rn()*.12,rn()<.5?'#aab3b7':'#3f474c')}g.globalAlpha=1;
ret(f,0.55,0,1.2,2.1,'#8d979c');ret(f,0.63,0,1.04,2.03,'#f4f6f5');ret(f,0.63,0,1.04,.32,'#b9c0c2');ret(f,0.7,.32,.42,1.35,'#dfe5e6');for(let i=0;i<4;i++){ret(f,0.7,.42+i*.33,.42,.03,'#8d979c');ret(f,0.73,.45+i*.33,.16,.2,esc(['#d8954a','#e8a95c']));ret(f,0.92,.45+i*.33,.16,.16,esc(['#c47f36','#e8112d','#1f7bff']))}
// extintor e placa
const pl=face('x',.03,1.25,.95);ret(pl,0,0,1,1,'#b9b49a');ret(pl,.04,.04,.92,.92,'#e9e4cc');ret(pl,.84,.4,.05,.1,'#26262f');pol([pl(.46,.86),pl(.68,.86),pl(.68,.5),pl(.8,.5),pl(.57,.24),pl(.34,.5),pl(.46,.5)],'#e8112d');const m2=face('x',.02,.74,1.25);ret(m2,0,0,.36,.5,'#6d757a');ret(m2,.06,.18,.24,.24,'#cfe6ee');lin([.03,1.95,1.75],[.03,3.2,1.75],'#26262f',.05);lin([.03,1.3,2.25],[.03,1.3,5],'#26262f',.035);
for(let i=0;i<14;i++)lin([.03,.1+i*.2,.05],[.03,.1+i*.2,.6],i%2?'#7c868b':'#98a2a7',.09);caixote(.1,.3,.85,1.05,.1,.55,'#e8112d','#c40a22','#ff5a5f')});
// geladeiras de bebida na parede esquerda
movel(200,[0,.75,2.2,5,12.6],()=>{sombra(0,.7,5,12.5);const f=face('x',.7,5,0);ret(f,0,0,7.5,2.15,'#15151a');for(let i=0;i<8;i++){const u=.06+i*.93,ver=i==0;ret(f,u+.05,.16,.76,ver?1.6:1.66,'#eaf7ff');for(let n=0;n<5;n++){const v=.2+n*.32;let k=esc(VIV.slice(0,8));for(let j=0;j<6;j++){if(j==3)k=esc(VIV.slice(0,8));prod(f,u+.07+j*.12,v,.12,.27,1,k)}ret(f,u+.05,v-.03,.76,.025,'#8b99a5')}
g.globalAlpha=.25;pol([f(u+.1,.2),f(u+.25,.2),f(u+.62,1.76),f(u+.47,1.76)],'#fff');g.globalAlpha=1;ret(f,u+.78,.7,.035,.5,'#9aa6b0')}letra(f,3.1,1.89,1.6,.18,'BEBIDAS','#fff');q3([0,2.15,5],[.7,2.15,5],[.7,2.15,12.5],[0,2.15,12.5],'#2b2e35');const e=face('z',5,0,0);ret(e,0,0,.7,2.15,'#101014');
for(let z=5.3;z<12;z+=.62)caixote(.12,.52,z,z+.5,2.15,.22,'#e8112d','#c40a22','#8f0716')});
// três gôndolas compridas, da frente para o fundo, com pontas
movel(230,[GA[0],GA[1],ALT+.3,Z0-.2,Z1],()=>{gondola(GA[0],GA[1],Z0,Z1,ALT,['#ff7a1a','#ffc400','#c4142c','#fff']);for(let z=6.4;z<11;z+=.8)caixote(2.12,2.88,z,z+.5,ALT,.2,esc(VIV),'#c98a4a','#e0a862')});
movel(260,[GB[0],GB[1],ALT+.3,Z0-.2,Z1],()=>gondola(GB[0],GB[1],Z0,Z1,ALT,['#ff4fa8','#fff','#8b3dff','#00b8d9','#ff2e4d']));
movel(290,[GC[0],GC[1],ALT+.6,Z0-.2,Z1],()=>{gondola(GC[0],GC[1],Z0,Z1,ALT,['#1f7bff','#c4142c','#ffc400','#6b2411','#ff7a1a']);const cf=face('x',GC[1]+.004,10.35,0);ret(cf,0,.08,1.25,1.4,'#17171d');for(let n=0;n<4;n++){for(let u=.04;u<1.15;u+=.15){ret(cf,u,.14+n*.35,.13,.25,'#e0142c');ret(cf,u+.02,.2+n*.35,.09,.09,'#fff');ret(cf,u+.045,.225+n*.35,.04,.04,'#6b2411')}ret(cf,0,.08+n*.35,1.25,.05,'#ffe14d')}letra(cf,.3,1.3,.62,.16,'CAFÉ','#fff');for(let i=0;i<4;i++)caixote(6.52+i*.19,6.69+i*.19,Z0+.08,Z0+.4,ALT,.3,i<2?'#1f7bff':'#ff2e4d',i<2?'#1560cc':'#c40a22',i<2?'#5aa0ff':'#ff7a86')});
// prateleira da parede direita, recortada para dar para ver o corredor
movel(320,[8.55,9,1.7,5.7,12.4],()=>{sombra(8.55,9,5.7,12.4);cheia(face('z',5.7,8.55,0),.45,1.1,4,['#ff9fb0','#ffc400','#ff2e4d']);q3([8.55,1.1,5.7],[9,1.1,5.7],[9,1.1,12.4],[8.55,1.1,12.4],'#4d525c');q3([9,0,5.7],[9,0,12.4],[9,1.1,12.4],[9,1.1,5.7],'#1d1e24');for(let z=6;z<12.2;z+=.36)caixote(8.6,8.9,z,z+.24,1.1,.24,esc(VIV),esc(VIV),esc(VIV))});
// ---- fundo: carrinho de pães, frios, vitrine iluminada, ilha de congelados, mesa ----
desenhaCarro();
movel(ZF(14.5),[3.2,9.1,2.6,14.2,15],()=>{sombra(3.3,8.95,14.2,14.9);
// frios
let f=face('z',14.2,7.15,0);ret(f,0,0,1.85,1,'#9aa4aa');ret(f,.08,.3,1.7,.55,'#e4eaed');ret(f,.12,.34,1.62,.47,'#ffe9a8');for(let i=0;i<6;i++){const u=.16+i*.265;if(i%3==2){bola(f,u+.12,.46,.11,'#ff8fa6');bola(f,u+.12,.46,.05,'#ffd0d9')}else{ret(f,u,.36,.23,.17,i%2?'#ffd21f':'#ffb800');ret(f,u,.55,.23,.13,i%2?'#ff8fa6':'#ffe680')}}q3([7.15,1,14.2],[9,1,14.2],[9,1,14.9],[7.15,1,14.9],'#cdd5da');
// vitrine da padaria, acesa
f=face('z',14.2,3.3,0);ret(f,0,0,3.8,1.22,'#a9b4ba');ret(f,0,.03,3.8,.24,'#c3ccd1');ret(f,0,.12,3.8,.04,'#e4eaed');for(let k=0;k<4;k++){const u=.04+k*.94;ret(f,u-.01,.32,.92,.88,'#e4eaed');ret(f,u+.02,.34,.86,.84,'#ffc93c');ret(f,u+.05,.38,.82,.76,'#ffe390');for(let n=0;n<3;n++){const v=.4+n*.26;for(let j=0;j<5;j++){const c=['#e8963a','#ff4fa8','#6b2411','#c9741f','#fff'][(j+n*2+k)%5];bola(f,u+.13+j*.165,v+.07,.07,c);if(c!='#e8963a')ret(f,u+.06+j*.165,v,.14,.05,'#e8963a')}ret(f,u+.05,v-.025,.82,.025,'#a86a10')}}q3([3.3,1.22,14.2],[7.1,1.22,14.2],[7.1,1.22,14.9],[3.3,1.22,14.9],'#cdd6db');q3([7.1,1,14.2],[7.1,1,14.9],[7.1,1.22,14.9],[7.1,1.22,14.2],'#8f9aa0');q3([9,0,14.2],[9,0,14.9],[9,1,14.9],[9,1,14.2],'#7b858b');
letra(face('z',14.19,7.15,0),.55,.08,.75,.16,'FRIOS','#17171d');letra(face('z',14.19,3.3,0),1.3,.06,1.1,.18,'PADARIA','#17171d')});
// mortadelas penduradas
movel(ZF(14.5)-14,[7.1,9,2.75,14.8,15.6],()=>{for(const X of[7.2,8.95])lin([X,1,15.3],[X,2.5,15.3],'#cfd6da',.045);lin([7.2,2.5,15.3],[8.95,2.5,15.3],'#eef2f4',.055);const f=face('z',15.3,7.2,0);for(let i=0;i<6;i++){const u=.2+i*.27;lin([7.2+u,2.5,15.3],[7.2+u,2.36,15.3],'#fff',.02);const P=[];for(let a=0;a<12;a++)P.push(f(u+Math.cos(a*.5236)*.095,2.17+Math.sin(a*.5236)*.2));pol(P,'#b3243a');ret(f,u-.08,2.12,.16,.09,'#fff')}});
movel(ZF(13.1),[4,6.45,1.05,12.5,13.4],()=>{sombra(4.05,6.4,12.58,13.35);caixote(4.05,6.4,12.58,13.35,0,.92,'#1b1c21','#101114','#8d989f');const f=face('z',12.58,4.05,0);for(let u=.1;u<2.3;u+=.12)lin([4.05+u,.1,12.58],[4.05+u,.76,12.58],'#3b3e46',.012);letra(f,.5,.3,1.35,.25,'CONGELADOS','#fff');for(const[a,b]of[[4.12,5.18],[5.27,6.33]]){q3([a,.93,12.66],[b,.93,12.66],[b,.93,13.28],[a,.93,13.28],'#dff4ff');for(let i=0;i<5;i++)q3([a+.06+i*.19,.93,12.72],[a+.21+i*.19,.93,12.72],[a+.21+i*.19,.93,13.2],[a+.06+i*.19,.93,13.2],esc(['#ff2e4d','#ffc400','#fff','#1f7bff']))}});
movel(ZF(13.2),[3.18,4.03,1.3,12.76,13.6],()=>{for(const[X,Z]of[[3.23,12.81],[3.98,12.81]])lin([X,0,Z],[X,.8,Z],'#f4f7f8',.06);q3([3.18,.8,12.76],[4.03,.8,12.76],[4.03,.8,13.35],[3.18,.8,13.35],'#cfd6da');const f=face('z',13,3.18,.8);for(let i=0;i<4;i++)bola(f,.13+i*.2,.09,.11,i%2?'#e8963a':'#f0ad55')});
// caixas de papelão e engradados ao lado da porta
movel(ZF(15.2),[.05,2.4,1.2,15,15.7],()=>{for(const[X,y]of[[1.85,0],[1.85,.34]])caixote(X,X+.4,15.2,15.6,y,.34,'#d8954a','#b9772f','#eeb069');for(const y of[0,.3])caixote(.08,.42,15.1,15.6,y,.28,'#e8112d','#c40a22','#7a0614')});
// ---- frente: dois caixas paralelos e o freezer de sorvete ----
const caixa=(x0,x1,z0,z1,n)=>{sombra(x0,x1,z0,z1);caixote(x0+.06,x1-.04,z0+.12,z1-.12,0,.8,'#1d1e23','#15161a','#1d1e23');caixote(x0,x1,z0,z1,.76,.12,'#cdd4d8','#e6ebee','#aab2b8');q3([x0+.06,.885,z0+.07],[x1-.06,.885,z0+.07],[x1-.06,.885,z0+.9],[x0+.06,.885,z0+.9],'#33363d');q3([x0+.06,.885,z0+.95],[x1-.06,.885,z0+.95],[x1-.06,.885,z1-.07],[x0+.06,.885,z1-.07],'#5b6169');lin([x1,.82,z0],[x1,.82,z1],'#17181c',.025);letra(face('x',x1-.04,z0,0),.62,.26,.95,.26,'CAIXA '+n,'#ffe14d');
caixote(x0+.1,x0+.42,z0+1.1,z0+1.4,.88,.3,'#0c0c10','#050507','#26272d');q3([x0+.17,1.19,z0+1.14],[x0+.35,1.19,z0+1.14],[x0+.35,1.19,z0+1.36],[x0+.17,1.19,z0+1.36],'#7dff3a');lin([x0+.25,.88,z1-.15],[x0+.25,3.25,z1-.15],'#17171d',.055);const t=face('z',z1-.2,x0-.05,1.4);ret(t,0,0,.6,.36,'#17171d');ret(t,.04,.04,.52,.28,'#2f8fe0')};
const braco=(x0,x1,z0,z1,rua)=>{sombra(x0,x1,z0,z1);caixote(x0+.04,x1,z0+.05,z1-.12,0,.8,'#1d1e23','#15161a','#1d1e23');caixote(x0,x1,z0,z1,.76,.12,'#cdd4d8','#e6ebee','#aab2b8');q3([x0+.06,.885,z0+.06],[x1,.885,z0+.06],[x1,.885,z1-.07],[x0+.06,.885,z1-.07],'#5b6169');if(rua){caixote(x0+.1,x0+.4,z0+.14,z0+.36,.885,.1,'#8fe3c4','#6cc9a7','#b4f2da')}else caixote(x0+.08,x0+.34,z0+.12,z0+.34,.885,.2,'#0c0c10','#050507','#26272d')};
const latinhas=(X,Z,P)=>{for(const[a,b,rosa]of P){const cx=X+a+.07,cz=Z+b+.07,anel=(R,y)=>{const Q=[];for(let i=0;i<22;i++){const t=i*6.2832/22;Q.push(pr(cx+Math.cos(t)*R,y,cz+Math.sin(t)*R))}return Q};for(let y=0;y<=.34;y+=.01)pol(anel(.078,.885+y),y<.025||y>.32?'#c7d1d8':rosa?'#ff4fa8':'#17171d');pol(anel(.078,1.23),'#e4eaee');pol(anel(.05,1.232),'#9aa6b0');const f=face('z',cz-.079,cx-.07,.885);ret(f,.018,.05,.014,.24,rosa?'#ff9acd':'#4a4a55');pol([f(.09,.28),f(.04,.17),f(.075,.17),f(.05,.06),f(.115,.195),f(.08,.195),f(.115,.28)],rosa?'#fff':'#5fe03a')}};
movel(396,[.4,1.05,1.2,2.6,3.2],()=>{braco(.45,1.02,2.65,3.15)});
movel(419,[.4,1.05,1.2,.9,1.5],()=>braco(.45,1.02,.95,1.45,1));
movel(424,[2.35,3.05,1.2,2.6,3.2],()=>{braco(2.4,3.02,2.65,3.15)});
movel(459,[2.35,3.05,1.2,.9,1.5],()=>braco(2.4,3.02,.95,1.45,1));
movel(420,[.95,1.6,3.35,.9,3.2],()=>caixa(1,1.55,.95,3.15,2));
movel(425,[2.2,2.8,1,1.6,2.5],()=>{sombra(2.32,2.72,1.8,2.2);lin([2.52,0,2],[2.52,.45,2],'#17171d',.09);caixote(2.32,2.72,1.8,2.2,.42,.1,'#26272d','#1a1b20','#33353c');caixote(2.34,2.7,2.17,2.25,.52,.5,'#26272d','#1a1b20','#33353c')});
movel(460,[2.95,3.6,3.35,.9,3.2],()=>caixa(3,3.55,.95,3.15,1));
movel(500,[4.7,5.5,1.1,.85,2.8],()=>{sombra(4.75,5.45,.95,2.8);const f=face('z',.95,4.75,0),l=face('x',5.45,.95,0);ret(l,0,.04,1.85,.86,'#1277e0');pol([l(0,.04),l(1.85,.04),l(1.85,.42),l(1.25,.22),l(.65,.3),l(0,.14)],'#ffd21f');pol([l(0,.9),l(1.85,.9),l(1.85,.8),l(1.6,.74),l(1.35,.8),l(1.05,.72),l(.75,.8),l(.45,.73),l(.2,.8),l(0,.75)],'#fff');ret(f,0,.04,.7,.86,'#0d5cb0');pol([f(0,.04),f(.7,.04),f(.7,.14),f(0,.34)],'#e6b800');letra(l,.33,.4,1.2,.27,'SORVETES','#fff');q3([4.75,.9,.9],[5.45,.9,.9],[5.45,.95,2.8],[4.75,.95,2.8],'#737b83');for(const[a,b]of[[1.05,1.83],[1.92,2.7]]){q3([4.83,.91,a],[5.37,.91,a],[5.37,.91,b],[4.83,.91,b],'#d9f3ff');for(let i=0;i<4;i++)for(const X of[4.88,5.13])q3([X,.91,a+.05+i*.18],[X+.19,.91,a+.05+i*.18],[X+.19,.91,a+.18+i*.18],[X,.91,a+.18+i*.18],esc(['#ff4fa8','#ffc400','#fff','#6b2411','#7ad12c']))}});
// corrente zebrada na frente dos caixas e poste preto com câmera
movel(535,[.8,2.7,1.1,.1,.6],()=>{const P=[1,2.5];for(const X of P){for(let i=0;i<5;i++)lin([X,.12+i*.17,.35],[X,.27+i*.17,.35],i%2?'#ffd21f':'#17171d',.07);lin([X-.1,.05,.35],[X+.1,.05,.35],'#17171d',.16)}for(let i=0;i<14;i++){const a=i/14,b=(i+.6)/14,y=v=>.92-Math.sin(v*3.14)*.3;lin([1+a*1.5,y(a),.35],[1+b*1.5,y(b),.35],'#3a3d44',.035)}});
movel(499,[4.8,5.5,3.35,2.6,3.2],()=>{lin([5.1,0,3],[5.1,3.25,3],'#17171d',.06);caixote(5,5.2,2.74,3,2.5,.16,'#fff','#d5dbde','#eef2f3');const f=face('z',2.74,5.1,2.58);bola(f,0,0,.055,'#17171d');caixote(5.03,5.17,2.93,3,1.15,.2,'#f4f7f8','#cfd6da','#fff');const o=face('z',2.92,5.1,1.25);bola(o,-.025,0,.016,'#17171d');bola(o,.025,0,.016,'#17171d');lin([5.1,1.16,2.93],[5.2,.98,2.86],'#17171d',.03);lin([5.2,.98,2.86],[5.2,.55,2.82],'#17171d',.03)});
movel(ZR(5),[8.5,8.9,.9,4.9,5.2],()=>{caixote(8.6,8.82,4.95,5.15,.12,.6,'#e8112d','#b50c19','#ff5a5f');lin([8.71,.72,5],[8.55,.55,4.95],'#17171d',.05)});
kat.lt=movel(421,[.84,.98,1.3,1.16,1.3],()=>latinhas(.84,1.16,[[0,0,1]]));vit.lt=movel(461,[2.84,2.98,1.3,1.16,1.3],()=>latinhas(2.84,1.16,[[0,0,0]]));PIL=[];for(let i=0;i<6;i++){const z=2.5-(i%3)*.62,y=i>2?.42:0;PIL.push(movel(512+Math.round((5.6-z)*5)+(i>2?1:0),[8.3,8.95,1,z,z+.55],()=>{if(i==1||i==5){caixote(8.36,8.9,z,z+.5,y,.38,'#e8112d','#b50c19','#ff6a74');const f=face('z',z,8.36,y);for(let u=.04;u<.5;u+=.125)ret(f,u,.06,.09,.26,'#fff')}else{caixote(8.36,8.9,z,z+.5,y,.42,i%2?'#d8954a':'#e0a35c','#b9772f','#eeb069');q3([8.58,y+.42,z],[8.7,y+.42,z],[8.7,y+.42,z+.5],[8.58,y+.42,z+.5],'#fff0c2')}}))}pilha(nP);
// luzes de LED em trilhos pretos
movel(800,[0,9,3.4,0,16],()=>{const L=(a,b)=>{lin(a,b,'#17171d',.1);g.save();g.shadowColor='#fff';g.shadowBlur=9;lin(a,b,'#ffffff',.045);g.restore()};L([.5,3.25,13.2],[8.5,3.25,13.2]);L([.5,3.25,3],[.5,3.25,13.2]);L([8.5,3.25,3],[8.5,3.25,13.2]);L([.5,3.25,3],[8.5,3.25,3])})}
const FR=5.15,TR=12.2,zona=z=>z<5.4?'f':z>11.9?'t':'m',perto=X=>COR.slice().sort((a,b)=>Math.abs(a-X)-Math.abs(b-X))[0];
// ---------- pessoas ----------
const J={pai:['72px 180px','168px 180px','93px 262px','147px 262px','120px 90px'],livi:['95px 170px','145px 170px','107px 238px','133px 238px','120px 100px'],ceci:['74px 146px','126px 146px','86px 196px','114px 196px','100px 92px']},JA=['96px 168px','144px 168px','108px 258px','132px 258px','120px 93px'];
function gente(id,p,w,x){const el=$(id),vb=el.firstChild.viewBox.baseVal;el.style.width=vb.width+'px';el.style.height=vb.height+'px';['--b1','--b2','--l1','--l2','--o'].forEach((n,i)=>el.style.setProperty(n,(J[id]||JA)[i]));return{id,el,p,cx:w/2,rota:[],fase:'',t:0,leva:false,passo:r(0,6),pulo:0,dir:0,x:0,z:0,...x}}
// caminho pelos corredores, sem atravessar gôndola nem balcão
function rota(p,X,Z){const R=[],a=zona(p.z),b=zona(Z),l=p.lado||0,ca=perto(p.x),cb=perto(X);
if(a=='m'&&b=='m'&&ca==cb){R.push([X,Z])}else{let z=a,px=p.x;if(a=='m'){z=b!='m'?b:(p.z+Z<17?'f':'t');R.push([ca+l,z=='f'?FR:TR]);px=ca+l}else{R.push([p.x,a=='f'?FR+l*.6:TR+l*.6])}
const alvo=b=='m'?z:b;if(z!=alvo){const k=COR.slice(1).sort((m,n)=>Math.abs(px-m)+Math.abs(X-m)-Math.abs(px-n)-Math.abs(X-n))[0]+l;R.push([k,z=='f'?FR:TR],[k,alvo=='f'?FR:TR])}
if(b=='m')R.push([cb+l,alvo=='f'?FR:TR],[X,Z]);else R.push([X,b=='f'?FR+l*.6:TR+l*.6],[X,Z])}p.rota=R;p.fase='anda'}
function anda(p,d){let n=p.vel*d;while(n>0&&p.rota.length){const[X,Z]=p.rota[0],dx=X-p.x,dz=Z-p.z,q=Math.hypot(dx,dz),t=dx*cy+dz*sy;p.dir=Math.abs(t)>.05*q&&q>.02?Math.sign(t)*Math.min(1,Math.abs(t)/q*1.4):0;p.sobe=dz>Math.abs(dx)*.5;if(q<=n){p.x=X;p.z=Z;n-=q;p.rota.shift()}else{p.x+=dx/q*n;p.z+=dz/q*n;n=0}}p.passo+=d*6.28;if(!p.rota.length)p.dir=0;return!p.rota.length}
function camada(p){const z=p.z,k=zona(z);if(k=='f'){const X=p.x,n=Math.round((5.4-z)*5);if(z>4.86)return 402+n;if(z<.8)return 506+n;if(X<.72)return 398+n;if(X<2.95)return 430+n;if(X<4.6)return 470+n;return 510+n}if(k=='t')return ZF(z);const i=COR.indexOf(perto(p.x));return[210,240,270,300][i]+Math.round((12-z)*1.4)}
function em(id,X,Y,Z,w,rz,z){const q=pr(X,Y,Z),s=ppm(X,Y,Z)*w;$(id).style.cssText=`left:${q[0]-s/2}px;top:${q[1]-s*rz}px;width:${s}px;height:${s*rz}px;z-index:${z}`}
// carrinho de pães: 5 esteiras, desenhadas cheias ou vazias, e rodinhas para ir até o forno
let esteiras=5,carX=2.7,carZ=14.25;
function desenhaCarro(){
  if(CAR)CAR.remove();
  CAR=movel(ZF(14.3)-1,[2.35,3.1,1.95,14,14.6],()=>{
    sombra(2.35,3.05,14,14.5);
    for(const[X,Z]of[[2.35,14.5],[3.05,14.5]])lin([X,0,Z],[X,1.9,Z],'#dfe5e8',.05);
    for(let i=0;i<5;i++){
      const y=.28+i*.32;q3([2.35,y,14],[3.05,y,14],[3.05,y,14.5],[2.35,y,14.5],'#aab4ba');
      if(i<esteiras)for(const z of[14.36,14.05]){const f=face('z',z,2.35,y);for(let j=0;j<5;j++)bola(f,.09+j*.13,.08,.085,(i+j)%2?'#e8963a':'#f0ad55')}
    }
    for(const X of[2.35,3.05])lin([X,0,14],[X,1.9,14],'#f4f7f8',.05);lin([2.35,1.9,14],[3.05,1.9,14],'#f4f7f8',.05);
  });
  carro(carX,carZ);
}
function carro(X,Z){
  carX=X;carZ=Z;
  const a=pr(2.7,0,14.25),b=pr(X,0,Z),k=ppm(X,0,Z)/ppm(2.7,0,14.25),l=parseFloat(CAR.style.left),t=parseFloat(CAR.style.top);
  CAR.style.transformOrigin=(a[0]-l)+'px '+(a[1]-t)+'px';
  CAR.style.transform=`translate(${b[0]-a[0]}px,${b[1]-a[1]}px) scale(${k})`;
  CAR.style.zIndex=ZF(Z)-1;CAR.style.opacity=Math.max(0,Math.min(1,(15.9-Z)/.5));
}
