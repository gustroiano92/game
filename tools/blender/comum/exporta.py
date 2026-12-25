"""Saida dos scripts do Blender (ARQUITETURA 21): .glb bruto em /opt/estudio/obra/<area>/, depois tools/otimiza.mjs e tools/confere-glb.mjs.

  exporta.limpa()                                          cena vazia a 30 quadros por segundo, 2 linhas de processamento
  bruto = exporta.malhas('postos', 'postos.glb', objs)     malhas, com esqueleto e morphs se houver
  bruto = exporta.clipes('clipes', 'base.glb', arm)        so esqueleto + todas as Actions da cena (uma por clipe, nome = nome da acao)
  exporta.publica(bruto, 'postos/postos.glb')              otimiza para recursos/ e confere"""
import os
import subprocess
import sys

import bpy

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
OBRA = '/opt/estudio/obra'


def limpa():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.fps, s.render.fps_base = 30, 1.
    s.render.threads_mode, s.render.threads = 'FIXED', 2
    return s


def _destino(area, arq):
    pasta = os.path.join(OBRA, area)
    os.makedirs(pasta, exist_ok=True)
    return os.path.join(pasta, arq)


def _so(objs):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objs:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


def malhas(area, arq, objs, cor=True, tangente=False):
    """Exporta os objetos (e a armadura que os deforma). Cor de vertice: o atributo de cor ativo, sempre presente no arquivo."""
    objs = list(objs)
    for o in list(objs):
        for m in o.modifiers:
            if m.type == 'ARMATURE' and m.object and m.object not in objs:
                objs.append(m.object)
        ks = o.data.shape_keys if o.type == 'MESH' else None
        for k in (ks.key_blocks if ks else ()):
            k.value = 0                                     # no Blender 5.3 a shape key nasce valendo 1
    _so(objs)
    f = _destino(area, arq)
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_def_bones=False,
                              export_rest_position_armature=True, export_animations=False, export_skins=True, export_all_influences=False,
                              export_morph=True, export_morph_normal=False, export_normals=True, export_tangents=tangente,
                              export_vertex_color='ACTIVE' if cor else 'NONE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=cor,
                              export_image_format='WEBP', export_cameras=False, export_lights=False, export_extras=True)
    return f


def clipes(area, arq, arm):
    """Exporta so o esqueleto com todas as Actions, 30 qps, primeiro quadro 0. Quem apaga faixas proibidas e o otimiza.mjs."""
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = None
    for b in arm.pose.bones:
        b.rotation_quaternion, b.location, b.scale = (1, 0, 0, 0), (0, 0, 0), (1, 1, 1)
    _so([arm])
    f = _destino(area, arq)
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_def_bones=False, export_skins=True, export_rest_position_armature=True,
                              export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=False,
                              export_morph=False, export_cameras=False, export_lights=False)
    return f


def publica(bruto, nome, *opcoes, confere=True):
    """bruto -> recursos/<nome>, conferido. Devolve True se passou."""
    saida = os.path.join(REPO, 'recursos', nome)
    subprocess.run(['node', os.path.join(REPO, 'tools/otimiza.mjs'), bruto, saida, *opcoes], check=True, cwd=REPO)
    if not confere:
        return True
    sys.stdout.flush()
    return subprocess.run(['node', os.path.join(REPO, 'tools/confere-glb.mjs'), saida], cwd=REPO).returncode == 0
