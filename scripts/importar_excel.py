"""Importa la hoja TORNEOS del Excel de Gonzalo a data/federado.json (torneos con origen 'excel').

Uso: python3 scripts/importar_excel.py ruta/TENIS.xlsx
Se puede repetir: sustituye los torneos importados antes del Excel y deja el resto.
"""
import json, re, sys, unicodedata
from pathlib import Path
import openpyxl

RUTA = Path(__file__).resolve().parent.parent / 'data' / 'federado.json'

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def marcador(s):
    # "3-6/6-1/(10-5)" -> "3-6 6-1 10-5"
    return ' '.join(p.strip('() ') for p in str(s).split('/') if p.strip())

SIGLAS = {'CTP', 'ITF', 'IBP', 'VNR', '2XL', 'KIO', 'X'}
MENORES = {'de', 'del', 'y'}
RENOMBRAR = {'Vnr(equipos) //jolaseta': 'VNR (Equipos) · Jolaseta', 'Prince 9-pro Tenis Oviedo': 'Prince 9 Pro Tenis Oviedo'}

def titulo(s):
    s = re.sub(r'º(?=\S)', 'º ', ' '.join(s.split()))
    out = []
    for i, w in enumerate(s.split(' ')):
        base = re.sub(r'[^A-Za-z0-9]', '', w).upper()
        if base in SIGLAS:
            out.append(w.upper())
        elif i and w.lower() in MENORES:
            out.append(w.lower())
        else:
            out.append(w[:1].upper() + w[1:].lower())
    t = ' '.join(out)
    return RENOMBRAR.get(t, t)

def rival(s):
    # "Eduardo, Echeverria" -> "Eduardo Echeverria"
    return ' '.join(p.strip() for p in str(s).split(',') if p.strip())

def principal(xlsx):
    ws = openpyxl.load_workbook(xlsx, data_only=True)['TORNEOS']
    torneos, actual = [], None
    for fila in list(ws.iter_rows(values_only=True))[1:]:
        _, _, nombre, lugar, fecha, ronda, riv, rank, res, _, _, gano, _, total = (list(fila) + [None] * 14)[:14]
        if ronda == 'RESUMEN' or not hasattr(fecha, 'strftime'):
            continue
        mes = fecha.strftime('%Y-%m')
        if nombre:
            nombre = ' '.join(str(nombre).split())
            actual = {
                'id': f'xls-{mes}-{slug(nombre)}', 'origen': 'excel', 'nombre': titulo(nombre),
                'sede': str(lugar or '').strip(), 'fechaInicio': mes, 'fechaFin': mes, 'soloMes': True,
                'estado': 'jugado', 'partidos': [],
            }
            if isinstance(total, (int, float)):
                actual['puntosGanados'] = total
            torneos.append(actual)
        p = {'fecha': mes, 'ronda': str(ronda).strip(), 'rival': rival(riv), 'resultado': marcador(res), 'ganado': str(gano).strip().upper() == 'SI'}
        if rank not in (None, ''):
            p['rankingRival'] = str(rank).strip()
        actual['partidos'].append(p)
    datos = json.loads(RUTA.read_text()) if RUTA.exists() else {'ranking': [], 'torneos': []}
    datos['torneos'] = [t for t in datos.get('torneos', []) if t.get('origen') != 'excel'] + torneos
    datos.pop('_nota', None)
    RUTA.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + '\n')
    print(f'{len(torneos)} torneos, {sum(len(t["partidos"]) for t in torneos)} partidos importados')

if __name__ == '__main__':
    principal(sys.argv[1])
