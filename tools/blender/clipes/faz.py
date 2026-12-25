# Faz todos os clipes: /opt/estudio/bl/bin/python tools/blender/clipes/faz.py  (depois: node tools/otimiza.mjs <bruto> recursos/clipes/<nome>.glb)
# Escreve base.glb e mais.glb brutos em /opt/estudio/obra/clipes e a tabela de passadas em src/gente/movimento/medidas.js.
import json, os, subprocess, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import base as B, captura, corpo, equipe, maos
from gesto import CAMADA

JOGO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
OBRA = '/opt/estudio/obra/clipes'
ACOES = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import {{ACOES}} from '{JOGO}/src/contratos/nomes.js'; console.log(JSON.stringify(ACOES))"]))
CLIPES = {**captura.CLIPES, **corpo.CLIPES, **equipe.CLIPES, **maos.CLIPES}

sobra, falta = set(CLIPES) - set(ACOES), set(ACOES) - set(CLIPES)
assert not sobra and not falta, (sobra, falta)
arquivos = {1: {}, 2: {}}
for nome, a in ACOES.items():
    p = CLIPES[nome]()
    d = (p.F - 1) / B.QPS
    assert abs(d - a['dur']) < .051, (nome, d, a['dur'])
    arquivos[a['etapa']][nome] = (p, CAMADA[a['camada']])
for e, n in ((1, 'base'), (2, 'mais')):
    print(n, len(arquivos[e]), 'clipes', B.grava_glb(f'{OBRA}/{n}.glb', arquivos[e]), 'chaves')

captura.FEITO['passaDeLado'] = .5
linhas = ',\n'.join(f"  {n}: {{ passada: {v:.4f}, vel: {v / ACOES[n]['dur']:.3f} }}" for n, v in captura.FEITO.items())
open(f'{JOGO}/src/gente/movimento/medidas.js', 'w').write(
    '// Gerado por tools/blender/clipes/faz.py: não edite. Metros andados por ciclo (dois passos) na perna de referência, medidos no clipe, e a velocidade natural dele.\n'
    '/** @type {Record<string, {passada:number, vel:number}>} */\nexport const PASSADAS = {\n' + linhas + ',\n};\n')
open(f'{JOGO}/src/gente/movimento/medidas.js', 'a').write(
    '/** Segunda dobra dos dedos a partir da primeira: eixo no corpo em repouso, e graus = a + b * graus da primeira. */\nexport const DOBRA = {\n' + ''.join(
        f"  {n}_{l}: {{ eixo: {[round(float(x), 5) for x in e[l]]}, a: {a:.4f}, b: {b:.4f} }},\n" for n, e, a, b in (('dedos', B._ED, 10 - 8 * 88 / 74, 88 / 74), ('indicador', B._ED, 10 - 8 * 88 / 74, 88 / 74), ('polegar', B._EP, 6 - 4 * 52 / 46, 52 / 46)) for l in 'LR') + '};\n')
