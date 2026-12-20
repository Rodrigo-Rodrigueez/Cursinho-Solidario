"""Recorta as questoes de eletricidade dos cadernos do INEP, no mesmo
metodo de Aula4/figuras/FONTES.md: topo no rotulo da questao, base no
ultimo conteudo real antes do proximo rotulo, laterais pela mancha de
conteudo da coluna; rodape e marca d'agua descartados."""
import glob, pymupdf, io, os, sys
from PIL import Image

PROVAS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'Provas_antigas_ENEM', '')
SAIDA = os.path.dirname(os.path.abspath(__file__)) + '/'
DPI = 250
LIXO = ('ENEM20', 'enem20', 'CN - 2', 'CN • 2', 'CIÊNCIAS DA NATUREZA E SUAS TECNOLOGIAS •', 'CIÊNCIAS DA NATUREZA E SUAS TECNOLOGIAS ▪')

# nome: (arquivo, [(pagina, x0, x1, topo, limite), ...], modo)
Q = {
 'q2020_125': ('2020_PV_impresso_D2_CD5.pdf', [(12, 25, 548, 70, 390)], ''),
 'q2020_112': ('2020_PV_impresso_D2_CD5.pdf', [(8, 25, 281, 358, 582)], ''),
 'q2024_104': ('2024_PV_impresso_D2_CD6.pdf', [(6, 286, 548, 61, 742)], 'duas'),
 'q2022_099': ('2022_PV_impresso_D2_CD5.pdf', [(4, 25, 281, 454, 735), (4, 287, 548, 61, 152)], 'lado'),
 'q2023_098': ('2023_PV_impresso_D2_CD5.pdf', [(4, 286, 548, 61, 738)], 'duas:328'),
 'q2020_096': ('2020_PV_impresso_D2_CD5.pdf', [(3, 25, 281, 69, 735)], 'duas:347'),
 # 2025: caderno amarelo regular (o arquivo pode vir com sufixo, ex. " (1)")
 'q2025_104': ('2025_PV_impresso_D2_CD5*.pdf', [(6, 25, 285, 72, 665)], 'duas:372'),
 'q2025_113': ('2025_PV_impresso_D2_CD5*.pdf', [(9, 18, 278, 72, 288, 'fixa'),
     (9, 18, 160, 290, 366, 'fixa'), (9, 18, 160, 381, 457, 'fixa'),
     (9, 18, 160, 472, 548, 'fixa'), (9, 18, 160, 563, 639, 'fixa'), (9, 18, 160, 654, 729, 'fixa')], 'texto+2'),
 'q2025_125': ('2025_PV_impresso_D2_CD5*.pdf', [(12, 288, 550, 72, 348, 'fixa'),
     (12, 288, 400, 347, 424, 'fixa'), (12, 288, 400, 426, 502, 'fixa'),
     (12, 288, 400, 505, 582, 'fixa'), (12, 288, 400, 584, 660, 'fixa'), (12, 288, 400, 663, 739, 'fixa')], 'texto+2'),
 'q2020_106': ('2020_PV_impresso_D2_CD5.pdf', [(6, 25, 548, 69, 520)], ''),
 'q2022_133': ('2022_PV_impresso_D2_CD5.pdf', [(16, 25, 548, 61, 213)], ''),
 # 2021 Q127: alternativas em duas colunas com muito branco; enunciado em
 # cima e as cinco alternativas numa fila embaixo (caixas fixas: a fonte
 # do caderno de 2021 nao tem mapa Unicode e a base automatica falha)
 'q2021_127': ('2021_PV_impresso_D2_CD5.pdf', [(14, 25, 548, 73, 338, 'fixa'),
     (14, 25, 140, 352, 448, 'fixa'), (14, 25, 140, 478, 572, 'fixa'), (14, 25, 140, 606, 702, 'fixa'),
     (14, 262, 390, 352, 448, 'fixa'), (14, 262, 390, 478, 572, 'fixa')], 'fila'),
 # 2021 Q105: enunciado e A, B na coluna esquerda; C, D, E na direita. Seis
 # caixas fixas (fonte sem mapa Unicode) remontadas numa grade 3 x 2.
 'q2021_105': ('2021_PV_impresso_D2_CD5.pdf', [(6, 25, 281, 70, 378, 'fixa'),
     (6, 25, 281, 380, 542, 'fixa'), (6, 25, 281, 548, 730, 'fixa'),
     (6, 287, 548, 72, 236, 'fixa'), (6, 287, 548, 300, 478, 'fixa'), (6, 287, 548, 520, 730, 'fixa')], 'grade3'),
 'q2022_119': ('2022_PV_impresso_D2_CD5.pdf', [(12, 25, 281, 61, 735)], 'duas'),
}

def caixa(pg, x0, x1, top, lim):
    bb = []
    for b in pg.get_text('blocks'):
        r = pymupdf.Rect(b[:4])
        if any(s in b[4] for s in LIXO): continue
        if r.x0 >= x0 - 1 and r.x1 <= x1 + 1 and r.y0 >= top - 1 and r.y1 <= lim + 1: bb.append(r)
    for im in pg.get_image_info():
        r = pymupdf.Rect(im['bbox']) & pymupdf.Rect(x0, top, x1, lim)
        if not r.is_empty and r.height > 2: bb.append(r)
    for d in pg.get_drawings():
        r = d['rect']
        if r.x0 >= x0 - 1 and r.x1 <= x1 + 1 and r.y0 >= top - 1 and r.y1 <= lim + 1 and r.width < 300 or (r.y0 >= top + 20 and r.y1 <= lim and r.x0 >= x0 and r.x1 <= x1):
            bb.append(r)
    u = bb[0]
    for r in bb[1:]: u |= r
    return pymupdf.Rect(max(u.x0 - 4, x0), top, min(u.x1 + 4, x1), min(u.y1 + 6, lim))

def render(pg, r):
    pix = pg.get_pixmap(dpi=DPI, clip=r)
    return Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB')

def corta_meio(im):
    """faixa branca mais larga entre 35% e 65% da altura"""
    g = im.convert('L'); w, h = g.size; px = g.load()
    brancas = [all(px[x, y] > 235 for x in range(0, w, 3)) for y in range(h)]
    melhor, ini = (0, h // 2), None
    for y in range(int(h * .35), int(h * .65)):
        if brancas[y]:
            ini = y if ini is None else ini
            if y - ini > melhor[0]: melhor = (y - ini, (ini + y) // 2)
        else: ini = None
    return melhor[1]

def apara(im):
    g = im.convert('L').point(lambda v: 255 if v > 235 else 0)
    inv = Image.eval(g, lambda v: 255 - v); b = inv.getbbox()
    return im.crop((max(b[0]-12,0), max(b[1]-12,0), min(b[2]+12, im.width), min(b[3]+12, im.height))) if b else im

for nome, (arq, partes, modo) in Q.items():
    if len(sys.argv) > 1 and nome not in sys.argv[1:]: continue
    d = pymupdf.open(sorted(glob.glob(PROVAS + arq))[0])
    ims = [render(d[pt[0]-1], pymupdf.Rect(pt[1], pt[3], pt[2], pt[4]) if len(pt) > 5 else caixa(d[pt[0]-1], *pt[1:]))
           for pt in partes]
    if modo == 'fila':   # primeira parte em cima, as demais lado a lado embaixo
        topo, alts = ims[0], [apara(i) for i in ims[1:]]
        W = sum(i.width for i in alts) + 50 * (len(alts) - 1)
        fila = Image.new('RGB', (W, max(i.height for i in alts)), 'white'); x = 0
        for i in alts: fila.paste(i, (x, 0)); x += i.width + 50
        if fila.width > topo.width: fila = fila.resize((topo.width, round(fila.height * topo.width / fila.width)), Image.LANCZOS)
        im = Image.new('RGB', (topo.width, topo.height + fila.height + 30), 'white')
        im.paste(topo, (0, 0)); im.paste(fila, (0, topo.height + 30)); ims = [im]
    if modo == 'grade3':   # celulas em linhas de tres, cada uma aparada
        cel = [apara(i) for i in ims]; lin = [cel[k:k + 3] for k in range(0, len(cel), 3)]
        cw = [max(l[c].width for l in lin if c < len(l)) for c in range(3)]
        rh = [max(c.height for c in l) for l in lin]
        im = Image.new('RGB', (sum(cw) + 120, sum(rh) + 50 * (len(rh) - 1)), 'white'); y = 0
        for l, hh in zip(lin, rh):
            x = 0
            for c, cc in enumerate(l): im.paste(cc, (x, y)); x += cw[c] + 60
            y += hh + 50
        ims = [im]
    if modo == 'texto+2':   # enunciado a esquerda; alternativas em duas colunas a direita
        cel = [apara(i) for i in ims]; txt, alt = cel[0], cel[1:]
        lin = [alt[k:k + 2] for k in range(0, len(alt), 2)]
        cw = max(c.width for c in alt); rh = [max(c.height for c in l) for l in lin]
        W = txt.width + 80 + 2 * cw + 50; H = max(txt.height, sum(rh) + 30 * (len(rh) - 1))
        im = Image.new('RGB', (W, H), 'white'); im.paste(txt, (0, 0)); y = 0
        for l, hh in zip(lin, rh):
            for c, cc in enumerate(l): im.paste(cc, (txt.width + 80 + c * (cw + 50), y))
            y += hh + 30
        ims = [im]
    if modo == 'lado':   # emenda: continua na coluna da direita, lado a lado
        a, b = apara(ims[0]), apara(ims[1])
        im = Image.new('RGB', (a.width + b.width + 60, max(a.height, b.height)), 'white')
        im.paste(a, (0, 0)); im.paste(b, (a.width + 60, 0)); ims = [im]
    if len(ims) > 1:   # emenda: empilha
        W = max(i.width for i in ims); im = Image.new('RGB', (W, sum(i.height for i in ims) + 20), 'white'); y = 0
        for i in ims: im.paste(i, (0, y)); y += i.height + 20
    else: im = ims[0]
    if modo.startswith('duas'):
        c = round((float(modo[5:]) - partes[0][3]) * DPI / 72) if ':' in modo else corta_meio(im); a, b = apara(im.crop((0, 0, im.width, c))), apara(im.crop((0, c, im.width, im.height)))
        im = Image.new('RGB', (a.width + b.width + 60, max(a.height, b.height)), 'white')
        im.paste(a, (0, 0)); im.paste(b, (a.width + 60, 0))
    if im.width > 1800: im = im.resize((1800, round(im.height * 1800 / im.width)), Image.LANCZOS)
    im = im.quantize(colors=32)
    im.save(SAIDA + nome + '.png', optimize=True)
    print('%s %dx%d' % (nome, im.width, im.height))
