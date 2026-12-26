// Copia do Avataaars (Pablo Stanley, pelo pacote @dicebear/avataaars) as partes de rosto usadas nos personagens: vila/casa/avatar.js.
// Para usar, em uma pasta fora do repositório:  npm i @dicebear/avataaars   e   node <repositório>/vila/ferramentas/avatar.mjs <essa pasta>
// {pele}, {cabelo}, {chapeu}, {oculos} e {barba} viram cores na hora de desenhar.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const partes = await import(pathToFileURL(path.resolve(process.argv[2] || '.', 'node_modules/@dicebear/avataaars/lib/components/index.js')));
const USA = {
  top: ['curly', 'bigHair', 'fro', 'froBand', 'bob', 'bun', 'longButNotTooLong', 'miaWallace', 'straight01', 'straight02', 'straightAndStrand', 'curvy', 'shaggyMullet', 'dreads', 'shortCurly', 'shortRound', 'shortFlat', 'shortWaved', 'shaggy', 'dreads01', 'frizzle', 'theCaesarAndSidePart', 'sides', 'hijab', 'turban', 'hat', 'winterHat1', 'winterHat02', 'dreads02', 'frida', 'shavedSides', 'theCaesar', 'winterHat03', 'winterHat04'],
  facialHair: ['beardLight', 'beardMedium', 'beardMajestic', 'moustacheFancy', 'moustacheMagnum'],
  accessories: ['round', 'prescription02', 'kurt', 'sunglasses'],
  eyes: ['default', 'happy', 'closed', 'side', 'hearts'], eyebrows: ['defaultNatural'],
  mouth: ['smile', 'twinkle', 'default', 'tongue', 'eating'], nose: ['default']
};
// cada cor aparece como um texto que não existe no desenho, e depois vira a marca
const cores = { skin: '{pele}', hair: '{cabelo}', hat: '{chapeu}', accessories: '{oculos}', facialHair: '{barba}', clothes: '#fff' };
const base = String(partes.base.default);
const onde = {}; // deslocamento de cada parte, como no desenho original
for (const m of base.matchAll(/<g transform="translate\(([-\d. ]+)\)">\$\{\((?:_\w+) = \((?:_\w+) = components\.(\w+)\)/g)) onde[m[2]] = m[1];
const sai = {};
for (const [grupo, nomes] of Object.entries(USA)) for (const n of nomes) {
  const s = partes[grupo][n]({ facialHair: undefined, accessories: undefined }, cores).replaceAll('&#123;', '{');
  (sai[grupo] ||= {})[n] = `<g transform="translate(${onde[grupo] || '0'})">${s}</g>`;
}
console.log(onde);
fs.writeFileSync(path.resolve(import.meta.dirname, '../casa/avatar.js'), `// Partes de rosto do Avataaars, de Pablo Stanley (uso livre, pessoal e comercial). Feito por ferramentas/avatar.mjs: não edite à mão.\nconst AVATAR = ${JSON.stringify(sai, null, 1)};\n`);
