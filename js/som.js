// Sons feitos na hora, sem arquivos de áudio. Só tocam depois do primeiro toque na tela.
let audio=null,comSom=true,volume=1;
function acordaSom(){try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch(e){}}
function nota(f,quando=0,dur=.12,tipo='triangle',vol=.16){
  if(!comSom||!audio||audio.state!=='running')return;
  const t=audio.currentTime+quando,o=audio.createOscillator(),g=audio.createGain();
  o.type=tipo;o.frequency.value=f;
  g.gain.setValueAtTime(vol*volume,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur);
}
const SOM={
  bip(){nota(1500,0,.08,'square',.06)},
  toca(){nota(520,0,.08)},
  perfeito(n=0){const b=660*2**(Math.min(n,8)/12);nota(b,0,.1);nota(b*1.26,.07,.1);nota(b*1.5,.14,.2)},
  erra(){nota(170,0,.2,'sawtooth',.08)},
  pronto(){nota(620,0,.09);nota(780,.08,.12)},
  caixa(){nota(1200,0,.06,'square',.06);nota(1600,.07,.25,'square',.06)},
  bravo(){nota(300,0,.15,'sawtooth',.09);nota(210,.13,.25,'sawtooth',.09)},
  alerta(){for(let i=0;i<4;i++)nota(i%2?700:930,i*.13,.12,'square',.07)},
  festa(){[523,659,784,1047].forEach((f,i)=>nota(f,i*.11,.25))},
  fim(){[392,392,523].forEach((f,i)=>nota(f,i*.18,.3))}
};
