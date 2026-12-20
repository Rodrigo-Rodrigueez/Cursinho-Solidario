"use strict";
/* =================================================================
   PRANCHAS 2D — canvas desenhado por JS, relogio e transicoes GSAP.
   Toda grandeza fisica mostrada vem de Fisica.*; aqui so se desenha.
   Convencao de cor: carga positiva em laranja (laser), negativa e
   eletron em azul-claro (neg).
   ================================================================= */

/* transicao de parametro: some com prefers-reduced-motion */
function tween(obj, props, L){
  return gsap.to(obj, Object.assign({duration: REDUZIR || IMPRIMIR ? 0 : .7, ease: 'power2.inOut',
    onUpdate: function(){ if (L) L.agita(); }}, props));
}
function suave(a, b, k){ return a + (b - a) * k; }
/* rampa 0..1 entre t0 e t1, com saida suave */
function rampa(t, t0, t1){ var u = clamp((t - t0) / (t1 - t0), 0, 1); return u * u * (3 - 2 * u); }
function sci(v){                                   /* 3,2 × 10⁻¹⁹ */
  if (v === 0) return '0';
  var ex = Math.floor(Math.log10(Math.abs(v))), m = v / Math.pow(10, ex);
  var sup = String(ex).replace(/-/g, '⁻').replace(/\d/g, function(d){ return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; });
  return fmt(m, 1) + ' × 10' + sup;
}

/* ---------- glifos ---------- */
/* carga: bolinha com o sinal dentro */
function carga(g, x, y, r, s, alfa){
  g.save(); g.globalAlpha = alfa == null ? 1 : alfa;
  g.fillStyle = s > 0 ? COR.laser : COR.neg;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = COR.tinta; g.lineWidth = Math.max(1.6, r * .22); g.lineCap = 'round';
  var k = r * .5;
  g.beginPath(); g.moveTo(x - k, y); g.lineTo(x + k, y);
  if (s > 0){ g.moveTo(x, y - k); g.lineTo(x, y + k); }
  g.stroke(); g.restore();
}
/* sinal solto (sem bolinha), para cargas de superficie */
function sinal(g, x, y, s, tam, alfa){
  g.save(); g.globalAlpha = alfa == null ? 1 : alfa;
  g.strokeStyle = s > 0 ? COR.laser : COR.neg; g.lineWidth = 3; g.lineCap = 'round';
  var k = tam || 7;
  g.beginPath(); g.moveTo(x - k, y); g.lineTo(x + k, y);
  if (s > 0){ g.moveTo(x, y - k); g.lineTo(x, y + k); }
  g.stroke(); g.restore();
}
function fio(g, pts, cor, lw){
  g.strokeStyle = cor || COR.traco; g.lineWidth = lw || 3; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.stroke();
}
/* lampada: brilho 0..1 (potencia / potencia nominal) */
function lampada(g, x, y, brilho, queimada, r){
  r = r || 28;
  if (!queimada && brilho > .01){
    var gl = g.createRadialGradient(x, y, r * .3, x, y, r * 3.4);
    gl.addColorStop(0, 'rgba(255,214,120,' + (.75 * Math.min(1, brilho)) + ')');
    gl.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.4, 0, 7); g.fill();
  }
  /* raiz: o olho percebe brilho de forma comprimida; sem ela, 10% da
     potencia nominal some na tela, mas a lampada esta visivelmente acesa */
  brilho = Math.sqrt(Math.max(0, brilho));
  var b = clamp(brilho, 0, 1);
  g.fillStyle = queimada ? '#1d3550' : 'rgb(' + Math.round(40 + 215 * b) + ',' + Math.round(62 + 160 * b) + ',' + Math.round(96 + 30 * b) + ')';
  g.strokeStyle = COR.folha; g.lineWidth = 2.5;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  /* filamento */
  g.strokeStyle = queimada ? COR.folha2 : (b > .2 ? '#fff6dc' : COR.folha); g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(x - r * .5, y + r * .25);
  if (queimada){ g.lineTo(x - r * .1, y - r * .25); g.moveTo(x + r * .1, y - r * .1); g.lineTo(x + r * .5, y + r * .25); }
  else { g.lineTo(x - r * .25, y - r * .3); g.lineTo(x, y + r * .2); g.lineTo(x + r * .25, y - r * .3); g.lineTo(x + r * .5, y + r * .25); }
  g.stroke();
  if (queimada) texto(g, 'queimada', x, y + r + 22, COR.laser, 16, 'center');
}
/* resistor em zigue-zague entre dois pontos */
function resistor(g, x0, y0, x1, y1, cor){
  var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  var n = 7, a = 9, pa = L * .2;
  g.strokeStyle = cor || COR.folha; g.lineWidth = 3; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + ux * pa, y0 + uy * pa);
  for (var i = 0; i < n; i++){
    var s = pa + (L - 2 * pa) * (i + .5) / n, k = i % 2 ? -a : a;
    g.lineTo(x0 + ux * s + nx * k, y0 + uy * s + ny * k);
  }
  g.lineTo(x1 - ux * pa, y1 - uy * pa); g.lineTo(x1, y1); g.stroke();
}
/* pilha/bateria: traco longo (+) e curto (-), eixo de x0,y0 para x1,y1
   (x0,y0 e o terminal positivo) */
function pilha(g, x0, y0, x1, y1, rot){
  var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, gap = 7;
  fio(g, [[x0, y0], [mx - ux * gap, my - uy * gap]]);
  fio(g, [[mx + ux * gap, my + uy * gap], [x1, y1]]);
  g.strokeStyle = COR.folha; g.lineCap = 'butt';
  g.lineWidth = 3; g.beginPath(); g.moveTo(mx - ux * gap + nx * 24, my - uy * gap + ny * 24); g.lineTo(mx - ux * gap - nx * 24, my - uy * gap - ny * 24); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(mx + ux * gap + nx * 12, my + uy * gap + ny * 12); g.lineTo(mx + ux * gap - nx * 12, my + uy * gap - ny * 12); g.stroke();
  g.lineCap = 'butt';
  sinal(g, mx - ux * 26 + nx * 26, my - uy * 26 + ny * 26, +1, 6);
  if (rot) texto(g, rot, mx - nx * 46, my - ny * 46, COR.folha, 19, 'center');
}
/* medidor (amperimetro / voltimetro) */
function medidor(g, x, y, letra, leitura){
  g.fillStyle = COR.fundo; g.strokeStyle = COR.folha; g.lineWidth = 2.5;
  g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.stroke();
  texto(g, letra, x, y + 1, COR.folha, 22, 'center', FONTE.serif);
  if (leitura) texto(g, leitura, x, y - 40, COR.laser, 18, 'center');
}

/* Percurso fechado ou aberto por pontos; at(s) devolve [x, y] a s px do
   inicio. Os eletrons andam sobre ele. */
function percurso(pts){
  var seg = [], tot = 0;
  for (var i = 1; i < pts.length; i++){
    var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(l); tot += l;
  }
  return {len: tot, at: function(s){
    s = ((s % tot) + tot) % tot;
    for (var i = 0; i < seg.length; i++){
      if (s <= seg[i]){ var u = seg[i] ? s / seg[i] : 0;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; }
      s -= seg[i];
    }
    return pts[pts.length - 1];
  }};
}
/* eletrons sobre um percurso descrito no sentido CONVENCIONAL: eles
   andam ao contrario dele. desl = distancia ja percorrida (px). */
function eletronsNo(g, P, desl, passo, r){
  var n = Math.max(1, Math.floor(P.len / passo));
  for (var k = 0; k < n; k++){
    var p = P.at(k * P.len / n - desl);
    g.fillStyle = COR.neg; g.beginPath(); g.arc(p[0], p[1], r || 4.5, 0, 7); g.fill();
  }
}

/* ---------------------------------------------------------------
   CAPA — linhas de campo de um dipolo, correndo em cianotipia
   --------------------------------------------------------------- */
function tracaLinhas(campoFn, sementes, opts){
  /* integra a direcao do campo (RK2) a partir de cada semente */
  var out = [], h = opts.passo || 4, max = opts.max || 1400;
  sementes.forEach(function(s){
    var x = s[0], y = s[1], sg = s[2] || 1, pts = [[x, y]];
    for (var i = 0; i < max; i++){
      var e = campoFn(x, y), m = Math.hypot(e[0], e[1]); if (m < 1e-12) break;
      var mx = x + sg * h / 2 * e[0] / m, my = y + sg * h / 2 * e[1] / m;
      e = campoFn(mx, my); m = Math.hypot(e[0], e[1]); if (m < 1e-12) break;
      x += sg * h * e[0] / m; y += sg * h * e[1] / m; pts.push([x, y]);
      if (opts.para && opts.para(x, y)){ pts.fim = true; break; }
    }
    if (sg < 0) pts.reverse();               /* sempre no sentido do campo */
    pts.semente = s; out.push(pts);
  });
  return out;
}
function desenhaLinha(g, pts, cor, lw, offset, alfaFn){
  if (pts.length < 2) return;
  g.save(); g.strokeStyle = cor; g.lineWidth = lw; g.lineCap = 'round';
  if (offset != null){ g.setLineDash([14, 12]); g.lineDashOffset = -offset; }
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.stroke(); g.restore();
}
function setaNaLinha(g, pts, frac, cor){
  if (pts.length < 6) return;
  var i = Math.floor(pts.length * frac), a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)];
  seta(g, a[0], a[1], b[0], b[1], cor, 2, 13);
}

SIM.capa = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var Q = [{x: w * .70, y: h * .34, q: 1}, {x: w * .90, y: h * .64, q: -1}];
  var fn = function(x, y){ return Fisica.campo(Q, x, y); };
  var sem = [];
  for (var k = 0; k < 26; k++){ var a = k / 26 * Math.PI * 2; sem.push([Q[0].x + 9 * Math.cos(a), Q[0].y + 9 * Math.sin(a), 1]); }
  var linhas = tracaLinhas(fn, sem, {passo: 5, max: 900, para: function(x, y){
    return Math.hypot(x - Q[1].x, y - Q[1].y) < 10 || x < -200 || x > w + 200 || y < -200 || y > h + 200; }});
  function alfa(x, y){ var u = x / w, v = y / h; return clamp(.12 + 1.25 * u - .6 * v * (1 - u), 0, 1); }
  var L = laco(function(t){
    T.limpa();
    linhas.forEach(function(p){
      /* cada linha em trechos, com a mascara que esmaece sob o titulo */
      for (var i = 0; i + 8 < p.length; i += 8){
        var a = alfa(p[i][0], p[i][1]);
        if (a < .03) continue;
        g.save(); g.globalAlpha = a * .85;
        desenhaLinha(g, p.slice(i, i + 9), COR.traco, 1.8, t * 40 - i * 5);
        g.restore();
      }
    });
    carga(g, Q[0].x, Q[0].y, 22, +1); carga(g, Q[1].x, Q[1].y, 22, -1);
  });
  return L;
};

/* ---------------------------------------------------------------
   BALAO — o balao esfregado gruda na parede neutra (abertura)
   --------------------------------------------------------------- */
SIM.balao = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var parede = w - 300, by = h * .44, R = 92;
  var st = {x: w * .28, q: 0}, alvo = {neutro: {x: w * .28, q: 0}, carregado: {x: parede - R - 2, q: 1}};
  var mol = [];
  for (var i = 0; i < 5; i++) for (var j = 0; j < 11; j++) mol.push({x: parede + 38 + i * 52, y: 60 + j * 52, a0: Math.random() * 6.28});
  var Ncar = 9, pos = [];
  for (var k = 0; k < Ncar; k++){ var a = k / Ncar * 6.28; pos.push([Math.cos(a) * R * .62, Math.sin(a) * R * .72]); }
  var L = laco(function(t){
    T.limpa();
    /* parede */
    g.fillStyle = rgba(COR.traco, .1); g.fillRect(parede, 0, w - parede, h);
    g.strokeStyle = COR.traco; g.lineWidth = 2; g.beginPath(); g.moveTo(parede, 0); g.lineTo(parede, h); g.stroke();
    texto(g, 'PAREDE (neutra)', parede + 18, h - 70, COR.traco, 17);
    /* moleculas: dipolos que giram e esticam para o balao */
    mol.forEach(function(m){
      var dx = st.x - m.x, dy = by - m.y, r = Math.hypot(dx, dy);
      var forca = st.q * clamp(26000 / (r * r), 0, 1);
      var ang = Math.atan2(dy, dx), a = forca > .02 ? ang : m.a0 + .3 * Math.sin(t * 1.3 + m.a0);
      var s = 7 + 9 * forca, cx = Math.cos(a), cy = Math.sin(a);
      g.save(); g.translate(m.x, m.y); g.rotate(a);
      g.fillStyle = rgba(COR.folha, .12); g.beginPath(); g.ellipse(0, 0, s + 9, 10, 0, 0, 7); g.fill();
      g.restore();
      /* lado + virado para o balao negativo */
      sinal(g, m.x + cx * s, m.y + cy * s, +1, 5, .35 + .65 * forca);
      sinal(g, m.x - cx * s, m.y - cy * s, -1, 5, .35 + .65 * forca);
    });
    /* barbante e balao */
    var bx = st.x + (st.q > .5 ? 0 : 6 * Math.sin(t * 1.4));
    g.strokeStyle = COR.folha2; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx, by + R); g.quadraticCurveTo(bx - 20, by + R + 80, bx + 10, h - 30); g.stroke();
    var gr = g.createRadialGradient(bx - 30, by - 36, 10, bx, by, R * 1.2);
    gr.addColorStop(0, '#ffb39a'); gr.addColorStop(1, '#c4452a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, R * .9, R, 0, 0, 7); g.fill();
    for (var k = 0; k < Ncar; k++) if (st.q > .5) carga(g, bx + pos[k][0], by + pos[k][1], 11, -1, clamp(st.q * 2 - 1, 0, 1));
    texto(g, st.q > .5 ? 'balão esfregado no cabelo' : 'balão neutro', bx + 40, by - R - 26, COR.folha, 18, 'right');
  });
  botoes(fig, 'b', function(v){
    tween(st, {x: alvo[v].x, q: alvo[v].q, duration: REDUZIR || IMPRIMIR ? 0 : 1.2}, L);
    etiqueta(fig, v === 'neutro' ? 'balão: neutro\nnão gruda' : 'balão: ganhou elétrons (−)\nparede: continua neutra, e mesmo assim gruda');
  });
  etiqueta(fig, 'balão: neutro\nnão gruda');
  if (IMPRIMIR){ st.x = alvo.carregado.x; st.q = 1; }
  return L;
};

/* ---------------------------------------------------------------
   ATOMO — protons presos no nucleo, eletrons podem sair ou entrar
   --------------------------------------------------------------- */
SIM.atomo = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var cx = w * .5, cy = h * .47, Z = 6;
  var n = 0, viajando = [];        /* n: eletrons perdidos (>0) ou ganhos (<0) */
  var nuc = [];
  for (var i = 0; i < 12; i++){ var a = i * 2.4, r = 14 * Math.sqrt(i); nuc.push([Math.cos(a) * r, Math.sin(a) * r, i % 2 === 0]); }
  function externos(){ return 4 - n; }   /* camada de fora: 4 no neutro */
  var L = laco(function(t){
    T.limpa();
    /* orbitas */
    g.strokeStyle = rgba(COR.traco, .45); g.lineWidth = 1.5; g.setLineDash([5, 8]);
    [95, 190].forEach(function(r){ g.beginPath(); g.ellipse(cx, cy, r * 1.25, r, 0, 0, 7); g.stroke(); });
    g.setLineDash([]);
    /* nucleo: protons (+) e neutrons (cinza) */
    nuc.forEach(function(p){
      if (p[2]) carga(g, cx + p[0], cy + p[1], 13, +1);
      else { g.fillStyle = '#7d93ab'; g.beginPath(); g.arc(cx + p[0], cy + p[1], 13, 0, 7); g.fill(); }
    });
    /* eletrons */
    for (var k = 0; k < 2; k++){ var a = t * 1.6 + k * Math.PI; carga(g, cx + Math.cos(a) * 95 * 1.25, cy + Math.sin(a) * 95, 12, -1); }
    var ne = externos();
    for (var k = 0; k < ne; k++){ var a = -t * .8 + k * 6.283 / ne; carga(g, cx + Math.cos(a) * 190 * 1.25, cy + Math.sin(a) * 190, 12, -1); }
    /* eletrons saindo / chegando */
    viajando = viajando.filter(function(v){
      var u = clamp((t - v.t0) / 1.1, 0, 1);
      var r = v.sai ? suave(190, 420, u) : suave(420, 190, u), al = v.sai ? 1 - u : u;
      carga(g, cx + Math.cos(v.a) * r * 1.25, cy + Math.sin(v.a) * r, 12, -1, al);
      return u < 1;
    });
    texto(g, 'núcleo: prótons (+) e nêutrons', cx, cy + 250, COR.folha2, 17, 'center');
  });
  function rotulo(){
    var e = Z - n, Q = Fisica.cargaCorpo(Z, e);
    etiqueta(fig, 'prótons: ' + Z + '   elétrons: ' + e + '\nQ = (' + Z + ' − ' + e + ')·e = ' + (Q > 0 ? '+' : Q < 0 ? '−' : '') + sci(Math.abs(Q)) + ' C' +
      (n > 0 ? '\nperdeu elétrons: POSITIVO' : n < 0 ? '\nganhou elétrons: NEGATIVO' : '\nneutro'));
  }
  botoes(fig, 'n', function(v){
    var novo = +v, t = L.tempo();
    for (var k = 0; k < Math.abs(novo - n); k++) viajando.push({sai: novo > n, a: k * 1.1 + .6, t0: t + k * .15});
    n = novo; rotulo(); L.agita();
  });
  rotulo();
  return L;
};

/* ---------------------------------------------------------------
   ATRITO — esfregar transfere eletrons do cabelo para o balao
   --------------------------------------------------------------- */
SIM.atrito = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var N = 4, t0 = null, transf = 0;
  var hx = w * .30, bx0 = w * .68, cy = h * .40, R = 100;
  /* cargas: 8 protons e 8 eletrons em cada objeto (posicoes relativas) */
  function grade(n, rx, ry, sem){ var out = []; for (var i = 0; i < n; i++){ var a = i * 2.39996 + sem, r = Math.sqrt((i + .5) / n); out.push([Math.cos(a) * r * rx, Math.sin(a) * r * ry]); } return out; }
  var cabP = grade(8, 95, 120, 0), cabE = grade(8, 95, 120, 1.2), balP = grade(8, R * .62, R * .72, .4), balE = grade(8 + N, R * .62, R * .72, 2);
  function estado(t){
    if (t0 === null) return {bx: bx0, k: 0, mov: 0};
    var u = t - t0;
    var ida = rampa(u, 0, .6), volta = rampa(u, 3.0, 3.7);
    var bx = suave(bx0, hx + 120 + R * .9, ida - volta);
    var esf = u > .6 && u < 3 ? Math.sin((u - .6) * 9) : 0;
    /* um eletron atravessa a cada meio segundo, entre 0,8 s e 2,8 s */
    var prog = (u - .8) / 2 * N, k = u >= 2.8 ? N : clamp(Math.floor(prog), 0, N);
    return {bx: bx, k: k, mov: esf, u: u, voa: u > .8 && u < 2.8 ? prog % 1 : -1};
  }
  var L = laco(function(t){
    T.limpa();
    var s = estado(t);
    if (s.k !== transf){ transf = s.k; rotulo(); }
    /* cabelo: bloco com fios */
    g.fillStyle = rgba(COR.folha2, .14); g.fillRect(hx - 120, cy - 150, 240, 300);
    g.strokeStyle = rgba(COR.folha2, .55); g.lineWidth = 2;
    for (var i = 0; i < 12; i++){ var x = hx - 110 + i * 20; g.beginPath(); g.moveTo(x, cy - 150); g.bezierCurveTo(x + 14, cy - 50, x - 14, cy + 50, x + 6, cy + 150); g.stroke(); }
    texto(g, 'cabelo', hx, cy - 176, COR.folha, 21, 'center');
    cabP.forEach(function(p){ carga(g, hx + p[0], cy + p[1], 11, +1); });
    var voando = s.voa >= 0 && transf < N ? 1 : 0;
    cabE.forEach(function(p, i){ if (i >= 8 - transf - voando) return; carga(g, hx + p[0] + 4, cy + p[1] + 6, 11, -1); });
    /* balao */
    var bx = s.bx, by = cy + s.mov * 26;
    var gr = g.createRadialGradient(bx - 30, by - 36, 10, bx, by, R * 1.2);
    gr.addColorStop(0, '#ffb39a'); gr.addColorStop(1, '#c4452a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, R * .9, R, 0, 0, 7); g.fill();
    texto(g, 'balão (borracha)', bx, by + R + 28, COR.folha, 21, 'center');
    balP.forEach(function(p){ carga(g, bx + p[0], by + p[1], 11, +1, .95); });
    balE.forEach(function(p, i){ if (i >= 8 + transf) return; carga(g, bx + p[0] + 4, by + p[1] + 6, 11, -1); });
    /* eletron em voo: o proximo a passar */
    if (voando){
      var f = s.voa, de = cabE[7 - transf], pa = balE[8 + transf];
      var x = suave(hx + de[0], bx + pa[0], f), y = suave(cy + de[1], by + pa[1], f) - 40 * Math.sin(f * Math.PI);
      carga(g, x, y, 12, -1);
    }
    /* serie triboeletrica */
    var S = Fisica.SERIE_TRIBO, x0 = 60, x1 = w - 60, yS = h - 108;
    texto(g, 'perde elétrons', x0, yS - 30, COR.laser, 16); texto(g, 'ganha elétrons', x1, yS - 30, COR.neg, 16, 'right');
    g.strokeStyle = rgba(COR.traco, .5); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, yS); g.lineTo(x1, yS); g.stroke();
    S.forEach(function(m, i){
      var x = x0 + (x1 - x0) * i / (S.length - 1), dest = m === 'cabelo' || m === 'borracha';
      g.fillStyle = dest ? COR.folha : COR.traco; g.beginPath(); g.arc(x, yS, dest ? 7 : 4, 0, 7); g.fill();
      texto(g, m, x, yS + 24, dest ? COR.folha : COR.folha2, dest ? 18 : 16, 'center');
    });
  });
  function rotulo(){
    etiqueta(fig, 'cabelo: ' + (transf ? '+' + transf : '0') + '   balão: ' + (transf ? '−' + transf : '0') +
      '\ntotal: 0 (nada foi criado, só transferido)');
  }
  acao(fig, 'esfregar', function(){ t0 = L.tempo(); transf = 0; rotulo(); });
  acao(fig, 'zerar', function(){ t0 = null; transf = 0; rotulo(); L.agita(); });
  rotulo();
  if (IMPRIMIR) t0 = -10;
  return L;
};

/* ---------------------------------------------------------------
   CONTATO e INDUCAO — so as cargas em excesso aparecem
   --------------------------------------------------------------- */
SIM.contato = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var modo = 'contato', passo = 0, cy = h * .44, R = 110;
  var A = {x: w * .30, y: cy}, B = {x: w * .66, y: cy}, bastao = {x: w + 200};
  var parts = [];                   /* {s, x, y, tx, ty, al, tal} */
  var terra = 0;
  function p(s, x, y){ return {s: s, x: x, y: y, tx: x, ty: y, al: 1, tal: 1}; }
  function naBorda(c, a, r){ return [c.x + Math.cos(a) * (r || R * .78), c.y + Math.sin(a) * (r || R * .78)]; }
  var LEG = {
    contato: ['A tem 6 cargas + em excesso (faltam 6 elétrons). B é neutra.',
              'Encostou: 3 elétrons passam de B para A.',
              'Separou: as duas ficam com +3. Mesmo sinal, carga dividida.'],
    inducao: ['Esfera neutra. O bastão negativo ainda está longe.',
              'Bastão perto: os elétrons livres fogem para o lado de longe.',
              'Liga a terra: os elétrons empurrados escoam para o chão.',
              'Corta a terra e afasta o bastão: sobra +4. Sinal oposto ao do bastão.']
  };
  function monta(){
    parts = []; terra = 0;
    if (modo === 'contato'){
      A.x = w * .30; B.x = w * .66; bastao.x = w + 200;
      for (var i = 0; i < 6; i++){ var q = naBorda(A, i / 6 * 6.283 - 1.2); parts.push(p(+1, q[0], q[1])); }
      for (var i = 0; i < 3; i++){ var q = naBorda(B, Math.PI + (i - 1) * .45, R * .45); var e = p(-1, q[0], q[1]); e.livre = true; e.al = e.tal = 0; parts.push(e); }
    } else {
      A.x = w * .40; bastao.x = w + 200;
      for (var i = 0; i < 4; i++){ var a = i / 4 * 6.283 + .4; var q = naBorda(A, a, R * .4);
        parts.push(p(+1, q[0], q[1])); var e = p(-1, q[0] + 14, q[1] + 10); e.livre = true; parts.push(e); }
      /* neutro: pares sobrepostos, quase invisiveis */
      parts.forEach(function(c){ c.al = c.tal = .25; });
    }
  }
  function aplica(){
    var t = passo;
    if (modo === 'contato'){
      var es = parts.filter(function(c){ return c.livre; }), mais = parts.filter(function(c){ return !c.livre; });
      if (t === 0){ B.x = w * .66; es.forEach(function(e, i){ var q = naBorda(B, Math.PI + (i - 1) * .45, R * .45); e.tx = q[0]; e.ty = q[1]; e.tal = 0; });
        mais.forEach(function(c, i){ var q = naBorda({x: w * .30, y: cy}, i / 6 * 6.283 - 1.2); c.tx = q[0]; c.ty = q[1]; c.tal = 1; }); }
      if (t === 1){ B.x = A.x + 2 * R; es.forEach(function(e, i){ e.tal = 1; var alvo = mais[i]; e.tx = alvo.tx; e.ty = alvo.ty; }); }
      if (t === 2){ B.x = w * .70;
        es.forEach(function(e){ e.tal = 0; });
        mais.slice(0, 3).forEach(function(c){ c.tal = 0; });
        /* B perdeu 3 eletrons: ganha 3 "+" */
        if (!parts.some(function(c){ return c.deB; }))
          for (var i = 0; i < 3; i++){ var q = naBorda({x: w * .70, y: cy}, i / 3 * 6.283 + .5); var c = p(+1, q[0], q[1]); c.deB = true; c.al = 0; parts.push(c); }
        mais.slice(3).forEach(function(c, i){ var q = naBorda(A, i / 3 * 6.283 + .5); c.tx = q[0]; c.ty = q[1]; });
      }
      parts.forEach(function(c){ if (c.deB){ c.tal = t === 2 ? 1 : 0; } });
    } else {
      var es = parts.filter(function(c){ return c.livre; }), mais = parts.filter(function(c){ return !c.livre; });
      bastao.x = t === 0 || t === 3 ? w + 200 : A.x + R + 130;
      terra = t === 2 ? 1 : 0;
      es.forEach(function(e, i){
        if (t === 0){ e.tx = mais[i].tx + 14; e.ty = mais[i].ty + 10; e.tal = .25; }
        if (t === 1){ var q = naBorda(A, Math.PI + (i - 1.5) * .42); e.tx = q[0]; e.ty = q[1]; e.tal = 1; }
        if (t === 2){ e.tx = A.x - R - 110 + (i - 1.5) * 10; e.ty = cy + R + 60; e.tal = 0; }
        if (t === 3){ e.tal = 0; }
      });
      mais.forEach(function(c, i){
        if (t === 0){ c.tal = .25; }
        if (t === 1 || t === 2){ var q = naBorda(A, (i - 1.5) * .42); c.tx = q[0]; c.ty = q[1]; c.tal = 1; }
        if (t === 3){ var q = naBorda(A, i / 4 * 6.283 + .4); c.tx = q[0]; c.ty = q[1]; c.tal = 1; }
      });
    }
    etiqueta(fig, (modo === 'contato' ? 'contato' : 'indução') + ' · passo ' + (passo + 1) + ' de ' + LEG[modo].length + '\n' + LEG[modo][passo]);
  }
  var bx = {v: w + 200}, bX = {a: w * .66};
  var L = laco(function(t, dt){
    T.limpa();
    var k = dt ? 1 - Math.pow(.02, dt) : 1;
    bx.v = suave(bx.v, bastao.x, k); bX.a = suave(bX.a, B.x, k);
    parts.forEach(function(c){ c.x = suave(c.x, c.tx, k * .9); c.y = suave(c.y, c.ty, k * .9); c.al = suave(c.al, c.tal, k); });
    function esfera(c, rot){
      var gr = g.createRadialGradient(c.x - 35, c.y - 40, 10, c.x, c.y, R);
      gr.addColorStop(0, '#9fb6cc'); gr.addColorStop(1, '#3d5875');
      g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, R, 0, 7); g.fill();
      g.strokeStyle = COR.folha2; g.lineWidth = 1.5; g.stroke();
      texto(g, rot, c.x, c.y - R - 24, COR.folha, 20, 'center');
      g.fillStyle = '#2b4157'; g.fillRect(c.x - 5, c.y + R, 10, h - 80 - c.y - R);   /* haste isolante */
    }
    esfera(A, modo === 'contato' ? 'esfera A' : 'esfera metálica');
    if (modo === 'contato') esfera({x: bX.a, y: cy}, 'esfera B');
    /* terra */
    if (modo === 'inducao'){
      var gx = A.x - R - 110, gy = cy + R + 60;
      if (terra > .5) fio(g, [[A.x - R * .9, cy + R * .4], [gx, cy + R * .4], [gx, gy]], COR.folha, 2.5);
      g.strokeStyle = COR.folha2; g.lineWidth = 2.5;
      [0, 1, 2].forEach(function(i){ g.beginPath(); g.moveTo(gx - 26 + i * 9, gy + i * 8); g.lineTo(gx + 26 - i * 9, gy + i * 8); g.stroke(); });
      texto(g, 'terra', gx, gy + 36, COR.folha2, 15, 'center');
      /* bastao negativo */
      g.fillStyle = '#3a2a4a'; g.fillRect(bx.v - 22, cy - 150, 44, 300);
      for (var i = 0; i < 6; i++) carga(g, bx.v, cy - 120 + i * 48, 12, -1);
      texto(g, 'bastão (−)', bx.v, cy - 174, COR.folha, 18, 'center');
    }
    parts.forEach(function(c){ if (c.al > .03) carga(g, c.x, c.y, 13, c.s, c.al); });
  });
  botoes(fig, 'modo', function(v){ modo = v; passo = 0; monta(); aplica(); L.agita(); });
  acao(fig, 'passo', function(){ passo = (passo + 1) % LEG[modo].length; if (passo === 0) monta(); aplica(); L.agita(); });
  monta(); aplica();
  if (IMPRIMIR){ passo = 2; aplica(); parts.forEach(function(c){ c.x = c.tx; c.y = c.ty; c.al = c.tal; }); bX.a = B.x; }
  return L;
};

/* ---------------------------------------------------------------
   COULOMB — forca entre duas cargas, 1/d2
   --------------------------------------------------------------- */
SIM.coulomb = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var st = {d: 2}, s1 = 1, s2 = -1, cy = h * .40, PX = 210;
  var L = laco(function(t){
    T.limpa();
    var x1 = w / 2 - st.d * PX / 2, x2 = w / 2 + st.d * PX / 2;
    var F = Fisica.coulomb(s1, s2, st.d) / Fisica.coulomb(1, 1, 1);   /* em unidades de F0 (d = 1) */
    var mod = Math.abs(F), len = clamp(170 * mod, 10, 170), rep = F > 0;
    /* forcas iguais e opostas (acao e reacao), uma em cima, outra embaixo */
    var d1 = rep ? -1 : 1;
    seta(g, x1, cy - 52, x1 + d1 * len, cy - 52, COR.folha, 4, 18);
    seta(g, x2, cy + 52, x2 - d1 * len, cy + 52, COR.folha, 4, 18);
    carga(g, x1, cy, 30, s1); carga(g, x2, cy, 30, s2);
    cota(g, x1, cy + 90, x2, cy + 90, 'd = ' + fmt(st.d, 1) + ' d₀', COR.traco);
    texto(g, rep ? 'REPULSÃO' : 'ATRAÇÃO', w / 2, cy - 130, rep ? COR.laser : COR.neg, 24, 'center');
    /* grafico F x d no rodape */
    var gx = 90, gy = h - 110, gw = w - 180, gh = 110;
    g.strokeStyle = rgba(COR.traco, .6); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(gx, gy - gh); g.lineTo(gx, gy); g.lineTo(gx + gw, gy); g.stroke();
    g.strokeStyle = COR.traco; g.lineWidth = 2.5; g.beginPath();
    for (var d = 1; d <= 4.001; d += .05){ var X = gx + gw * (d - 1) / 3, Y = gy - gh / (d * d); d === 1 ? g.moveTo(X, Y) : g.lineTo(X, Y); }
    g.stroke();
    var X = gx + gw * (st.d - 1) / 3, Y = gy - gh / (st.d * st.d);
    g.fillStyle = COR.laser; g.beginPath(); g.arc(X, Y, 7, 0, 7); g.fill();
    texto(g, 'F', gx - 22, gy - gh, COR.folha2, 17, 'center'); texto(g, 'd', gx + gw + 18, gy, COR.folha2, 17, 'center');
    etiqueta(fig, 'd = ' + fmt(st.d, 1) + ' d₀\nF = F₀ / ' + fmt(st.d * st.d, 2) + ' = ' + fmt(mod, 2) + ' F₀');
  });
  faixa('cou-d', function(v){ st.d = v; L.agita(); });
  st.d = parseFloat(document.getElementById('cou-d').value);
  botoes(fig, 'par', function(v){ s1 = v[0] === '+' ? 1 : -1; s2 = v[1] === '+' ? 1 : -1; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   POLARIZACAO — o neutro e atraido (isolante e condutor)
   --------------------------------------------------------------- */
SIM.polariza = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var st = {d: 1.6}, sQ = 1, obj = 'isolante', cy = h * .52;
  var bxR = 150;                                  /* bastao a esquerda */
  var L = laco(function(t){
    T.limpa();
    var ox = bxR + 60 + st.d * 160, ow = 230, oh = 270;
    /* bastao */
    g.fillStyle = '#3a2a4a'; g.fillRect(bxR - 26, cy - 150, 52, 300);
    for (var i = 0; i < 6; i++) carga(g, bxR, cy - 120 + i * 48, 12, sQ);
    texto(g, 'bastão eletrizado', bxR, cy + 176, COR.folha, 18, 'center');
    /* objeto neutro */
    g.fillStyle = obj === 'isolante' ? 'rgba(238,243,246,.10)' : 'rgba(150,170,190,.28)';
    g.strokeStyle = COR.folha2; g.lineWidth = 2;
    g.beginPath(); g.rect(ox, cy - oh / 2, ow, oh); g.fill(); g.stroke();
    texto(g, obj === 'isolante' ? 'papel (isolante)' : 'lata (condutor)', ox + ow / 2, cy - oh / 2 - 26, COR.folha, 18, 'center');
    var Ecampo = function(x, y){ var dx = x - bxR, dy = y - cy, r = Math.hypot(dx, dy); return [dx / r, dy / r, 1 / (r * r)]; };
    var E0 = 1 / Math.pow(ox - bxR, 2);
    if (obj === 'isolante'){
      /* moleculas: cada uma vira um dipolo, lado oposto ao bastao mais perto */
      for (var i = 0; i < 4; i++) for (var j = 0; j < 5; j++){
        var x = ox + 32 + i * 56, y = cy - oh / 2 + 31 + j * 52, e = Ecampo(x, y);
        var s = 5 + 12 * clamp(e[2] / E0 * .9, 0, 1.3);
        g.save(); g.translate(x, y); g.rotate(Math.atan2(e[1], e[0]));
        g.fillStyle = rgba(COR.folha, .12); g.beginPath(); g.ellipse(0, 0, s + 10, 10, 0, 0, 7); g.fill(); g.restore();
        /* e aponta para longe do bastao: de frente para ele, o sinal oposto */
        sinal(g, x - e[0] * s, y - e[1] * s, -sQ, 5);
        sinal(g, x + e[0] * s, y + e[1] * s, sQ, 5);
      }
    } else {
      /* condutor: eletrons livres migram; cargas na superficie */
      var n = 7, k = clamp(1.6 / st.d, .4, 1);
      for (var i = 0; i < n; i++){
        var y = cy - oh / 2 + 24 + i * (oh - 48) / (n - 1);
        sinal(g, ox + 14, y, -sQ, 8, .3 + .7 * k);           /* face de perto: sinal oposto */
        sinal(g, ox + ow - 14, y, sQ, 8, .3 + .7 * k);       /* face de longe: mesmo sinal */
      }
    }
    /* forca resultante: soma da atracao (perto) com a repulsao (longe) */
    /* tamanho da seta: forca relativa a do mesmo objeto na menor distancia */
    var sep = ow / 1000 * (obj === 'isolante' ? .25 : .8), Fd = function(d){ return Fisica.forcaPolarizada(sQ * 1e-7, (60 + d * 160 + ow / 2) / 1000, sep, 1e-21); };
    var len = clamp(190 * Math.pow(Fd(st.d) / Fd(.6), .4), 24, 190);
    seta(g, ox + ow / 2 + len / 2, cy + oh / 2 + 44, ox + ow / 2 - len / 2, cy + oh / 2 + 44, COR.laser, 4, 18);
    texto(g, 'força resultante: ATRAÇÃO', ox + ow / 2, cy + oh / 2 + 76, COR.laser, 18, 'center');
    etiqueta(fig, 'bastão ' + (sQ > 0 ? 'positivo' : 'negativo') + ' · objeto NEUTRO\nlado de perto: sinal oposto (atrai mais)\nlado de longe: mesmo sinal (repele menos)');
  });
  botoes(fig, 'sinal', function(v){ sQ = +v; L.agita(); });
  botoes(fig, 'obj', function(v){ obj = v; L.agita(); });
  st.d = faixa('pol-d', function(v){ st.d = v; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   CAMPO — linhas de campo de cargas e de placas
   --------------------------------------------------------------- */
SIM.campo = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var modo = 'pos', linhas = [], Q = [], cx = w / 2, cy = h * .46;
  var CONF = {
    pos: [{x: cx, y: cy, q: 1}],
    neg: [{x: cx, y: cy, q: -1}],
    dipolo: [{x: cx - 170, y: cy, q: 1}, {x: cx + 170, y: cy, q: -1}],
    iguais: [{x: cx - 170, y: cy, q: 1}, {x: cx + 170, y: cy, q: 1}]
  };
  function calcula(){
    linhas = [];
    if (modo === 'placas') return;
    Q = CONF[modo];
    var fn = function(x, y){ return Fisica.campo(Q, x, y); };
    var sem = [];
    var fontes = Q.filter(function(c){ return c.q > 0; }), sg = 1;
    if (!fontes.length){ fontes = Q; sg = -1; }
    fontes.forEach(function(c){ for (var k = 0; k < 18; k++){ var a = (k + .5) / 18 * 6.283; sem.push([c.x + 26 * Math.cos(a), c.y + 26 * Math.sin(a), sg]); } });
    linhas = tracaLinhas(fn, sem, {passo: 4, max: 700, para: function(x, y){
      return Q.some(function(c){ return c.q * sg < 0 && Math.hypot(x - c.x, y - c.y) < 24; }) || x < -20 || x > w + 20 || y < -20 || y > h + 20; }});
  }
  var L = laco(function(t){
    T.limpa();
    if (modo === 'placas'){
      var xa = 200, xb = w - 200, y0 = 90, y1 = h - 130;
      for (var y = y0 + 20; y < y1; y += 44){
        desenhaLinha(g, [[xa + 10, y], [xb - 10, y]], COR.traco, 2, t * 40);
        seta(g, (xa + xb) / 2 - 8, y, (xa + xb) / 2 + 8, y, COR.traco, 2, 13);
      }
      g.fillStyle = COR.folha; g.fillRect(xa - 10, y0, 10, y1 - y0); g.fillRect(xb, y0, 10, y1 - y0);
      for (var y = y0 + 25; y < y1; y += 55){ sinal(g, xa - 34, y, +1, 9); sinal(g, xb + 34, y, -1, 9); }
      texto(g, 'campo UNIFORME: mesma intensidade e direção em todo ponto', w / 2, y1 + 34, COR.folha2, 18, 'center');
      return;
    }
    linhas.forEach(function(p){ desenhaLinha(g, p, rgba(COR.traco, .9), 2, t * 40); setaNaLinha(g, p, .35, COR.traco); });
    Q.forEach(function(c){ carga(g, c.x, c.y, 24, c.q); });
  });
  var TXT = {
    pos: 'carga positiva: o campo aponta para FORA',
    neg: 'carga negativa: o campo aponta para DENTRO',
    dipolo: 'as linhas saem do + e chegam no −',
    iguais: 'cargas iguais: as linhas se afastam (repulsão)',
    placas: 'placas paralelas carregadas'
  };
  botoes(fig, 'cfg', function(v){ modo = v; calcula(); etiqueta(fig, TXT[v]); L.agita(); });
  calcula(); etiqueta(fig, TXT[modo]);
  return L;
};

/* ---------------------------------------------------------------
   GAIOLA — cilindro condutor oco entre placas: campo zero dentro
   --------------------------------------------------------------- */
SIM.gaiola = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var xa = 110, xb = w - 110, y0 = 60, y1 = h - 110, cx = w / 2, cy = (y0 + y1) / 2, a = 120;
  var com = true, linhas = [];
  function fn(x, y){ return com ? Fisica.campoCilindro(1, a, x - cx, y - cy) : [1, 0]; }
  function calcula(){
    var para = function(x, y){ return (com && Math.hypot(x - cx, y - cy) < a + 1.5) || x < xa || x > xb; };
    var ida = [], volta = [];
    for (var y = y0 + 18; y < y1; y += 30){ ida.push([xa + 2, y, 1]); volta.push([xb - 2, y, -1]); }
    linhas = tracaLinhas(fn, ida, {passo: 3, max: 900, para: para});
    /* as que SAEM do cilindro: tracadas de tras para frente a partir da placa B */
    if (com) tracaLinhas(fn, volta, {passo: 3, max: 900, para: para}).forEach(function(p){
      var ini = p[0]; if (Math.hypot(ini[0] - cx, ini[1] - cy) < a + 3) linhas.push(p); });
  }
  var L = laco(function(t){
    T.limpa();
    linhas.forEach(function(p){ desenhaLinha(g, p, rgba(COR.traco, .9), 2, t * 40); setaNaLinha(g, p, .5, COR.traco); });
    g.fillStyle = COR.folha; g.fillRect(xa - 10, y0, 10, y1 - y0); g.fillRect(xb, y0, 10, y1 - y0);
    for (var y = y0 + 22; y < y1; y += 52){ sinal(g, xa - 32, y, +1, 9); sinal(g, xb + 32, y, -1, 9); }
    if (com){
      g.fillStyle = COR.fundo; g.beginPath(); g.arc(cx, cy, a - 3, 0, 7); g.fill();
      g.strokeStyle = COR.folha; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, a, 0, 7); g.stroke();
      /* cargas induzidas: + do lado para onde o campo aponta, − do outro */
      for (var k = 0; k < 24; k++){
        var te = (k + .5) / 24 * 6.283, s = Fisica.cargaInduzidaCilindro(te);
        if (Math.abs(s) < .5) continue;
        sinal(g, cx + Math.cos(te) * (a + 20), cy + Math.sin(te) * (a + 20), s, 6, Math.min(1, Math.abs(s) / 1.6));
      }
      texto(g, 'E = 0', cx, cy - 10, COR.laser, 34, 'center', FONTE.serif);
      texto(g, 'nenhuma linha entra', cx, cy + 30, COR.folha2, 16, 'center');
    }
    texto(g, 'A', xa - 5, y1 + 30, COR.folha, 22, 'center', FONTE.serif); texto(g, 'B', xb + 5, y1 + 30, COR.folha, 22, 'center', FONTE.serif);
  });
  botoes(fig, 'cil', function(v){ com = v === 'com'; calcula();
    etiqueta(fig, com ? 'cilindro metálico oco entre as placas\nas linhas chegam perpendiculares\ne param na superfície' : 'só as placas: campo uniforme'); L.agita(); });
  calcula(); etiqueta(fig, 'cilindro metálico oco entre as placas\nas linhas chegam perpendiculares\ne param na superfície');
  return L;
};

/* ---------------------------------------------------------------
   CORRENTE — eletrons andando; amperimetro em serie, voltimetro em paralelo
   --------------------------------------------------------------- */
SIM.corrente = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var U = 6, R = 12, desl = 0;
  var xl = 150, xr = w - 190, yt = 150, yb = h - 170, ym = (yt + yb) / 2;
  /* percurso convencional: sai do + (em cima da pilha), volta pelo − */
  var P = percurso([[xl, ym - 30], [xl, yt], [xr, yt], [xr, ym - 40], [xr, ym + 40], [xr, yb], [xl, yb], [xl, ym + 30]]);
  var L = laco(function(t, dt){
    T.limpa();
    var i = Fisica.ohm(U, R);
    desl += dt * 160 * i;
    fio(g, [[xl, ym - 30], [xl, yt], [xr, yt], [xr, ym - 34]]);
    fio(g, [[xr, ym + 34], [xr, yb], [xl, yb], [xl, ym + 30]]);
    pilha(g, xl, ym - 30, xl, ym + 30, U ? fmt(U, 1) + ' V' : '0 V');
    lampada(g, xr, ym, Fisica.potenciaR(U, R) / Fisica.potenciaR(12, R), false, 32);
    /* voltimetro em paralelo com a lampada */
    fio(g, [[xr, ym - 80], [xr + 100, ym - 80], [xr + 100, ym - 24]], COR.folha2, 2);
    fio(g, [[xr, ym + 80], [xr + 100, ym + 80], [xr + 100, ym + 24]], COR.folha2, 2);
    medidor(g, xr + 100, ym, 'V'); texto(g, fmt(U, 1) + ' V', xr + 100, ym - 120, COR.laser, 18, 'center');
    eletronsNo(g, P, desl, 30);
    /* amperimetro em serie, no fio de baixo */
    medidor(g, w / 2, yb, 'A', fmt(i, 2) + ' A');
    /* sentido convencional */
    seta(g, w / 2 - 90, yt + 34, w / 2 + 90, yt + 34, COR.laser, 3, 15);
    texto(g, 'sentido convencional: sai do + da fonte', w / 2, yt + 62, COR.laser, 17, 'center');
    texto(g, 'elétrons (azuis) andam ao contrário', w / 2, yb + 64, COR.neg, 17, 'center');
    texto(g, 'amperímetro: em SÉRIE', w / 2, yb + 92, COR.folha2, 16, 'center');
    texto(g, 'voltímetro: em PARALELO', w - 14, ym + 112, COR.folha2, 16, 'right');
    etiqueta(fig, 'U = ' + fmt(U, 1) + ' V · R = ' + R + ' Ω\ni = U/R = ' + fmt(i, 2) + ' A\n= ' + fmt(i, 2) + ' coulomb por segundo');
  });
  U = faixa('cor-u', function(v){ U = v; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   OHM — grafico U x i: a inclinacao e a resistencia
   --------------------------------------------------------------- */
SIM.ohm = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var R = 12, gx = 110, gy = h - 120, gw = w - 220, gh = h - 280, iMax = 3, uMax = 12;
  var X = function(i){ return gx + gw * i / iMax; }, Y = function(u){ return gy - gh * u / uMax; };
  var L = laco(function(t){
    T.limpa();
    g.strokeStyle = rgba(COR.traco, .2); g.lineWidth = 1;
    for (var u = 0; u <= uMax; u += 2){ g.beginPath(); g.moveTo(gx, Y(u)); g.lineTo(gx + gw, Y(u)); g.stroke(); texto(g, String(u), gx - 14, Y(u), COR.folha2, 15, 'right'); }
    for (var i = 0; i <= iMax; i += .5){ g.beginPath(); g.moveTo(X(i), gy); g.lineTo(X(i), gy - gh); g.stroke(); texto(g, fmt(i, 1), X(i), gy + 20, COR.folha2, 15, 'center'); }
    texto(g, 'U (V)', gx, gy - gh - 26, COR.folha, 17, 'center'); texto(g, 'i (A)', gx + gw + 30, gy, COR.folha, 17, 'left');
    /* referencias */
    [4, 24].forEach(function(r){
      g.strokeStyle = rgba(COR.traco, .45); g.lineWidth = 2; g.setLineDash([6, 6]);
      var i1 = Math.min(iMax, uMax / r); g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(i1), Y(i1 * r)); g.stroke(); g.setLineDash([]);
      texto(g, r + ' Ω', X(i1) + 8, Y(i1 * r) - 12, COR.folha2, 15);
    });
    /* a escolhida, com o ponto varrendo a tensao */
    var i1 = Math.min(iMax, uMax / R);
    g.strokeStyle = COR.laser; g.lineWidth = 3.5; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(i1), Y(i1 * R)); g.stroke();
    var U = (IMPRIMIR ? .6 : .5 - .5 * Math.cos(t * .9)) * Math.min(uMax, iMax * R), i = Fisica.ohm(U, R);
    g.strokeStyle = rgba(COR.laser, .5); g.lineWidth = 1.5; g.setLineDash([4, 5]);
    g.beginPath(); g.moveTo(gx, Y(U)); g.lineTo(X(i), Y(U)); g.lineTo(X(i), gy); g.stroke(); g.setLineDash([]);
    g.fillStyle = COR.laser; g.beginPath(); g.arc(X(i), Y(U), 8, 0, 7); g.fill();
    texto(g, 'R = ' + R + ' Ω', X(i1) - 10, Y(i1 * R) - 26, COR.laser, 20, 'right');
    etiqueta(fig, 'U = ' + fmt(U, 1) + ' V  →  i = U/R = ' + fmt(i, 2) + ' A\nreta mais inclinada = resistência maior');
  });
  R = faixa('ohm-r', function(v){ R = v; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   SERIE / PARALELO — lampadas iguais, eletrons em cada ramo
   --------------------------------------------------------------- */
function associacao(fig, tipo){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var U = 12, R = 12, n = 3, queima = false, desl = [0, 0, 0, 0];
  var xl = 120, xr = w - 110, yt = 175, yb = h - 150, ym = (yt + yb) / 2;
  var L = laco(function(t, dt){
    T.limpa();
    var Rs = []; for (var k = 0; k < n; k++) Rs.push(queima && k === 1 ? Infinity : R);
    var Pn = Fisica.potenciaR(U, R), lamps = [], caminhos = [], ramos;
    if (tipo === 'serie'){
      var c = Fisica.circuitoSerie(U, Rs);
      for (var k = 0; k < n; k++) lamps.push({x: xl + 170 + (xr - xl - 260) * (n === 1 ? .5 : k / (n - 1)), y: yt, P: c.P[k], Ul: c.U[k], i: c.i, q: !isFinite(Rs[k])});
      caminhos.push({P: percurso([[xl, ym - 30], [xl, yt], [xr, yt], [xr, yb], [xl, yb], [xl, ym + 30]]), i: c.i});
      fio(g, [[xl, ym - 30], [xl, yt], [xr, yt], [xr, yb], [xl, yb], [xl, ym + 30]]);
      ramos = 'i = ' + fmt(c.i, 2) + ' A (a mesma em todas)\nReq = ' + (isFinite(c.Req) ? fmt(c.Req, 0) + ' Ω' : '∞ (circuito aberto)');
    } else {
      var c = Fisica.circuitoParalelo(U, Rs);
      for (var k = 0; k < n; k++){
        var x = xl + 260 + (xr - xl - 260) * (n === 1 ? 1 : k / (n - 1));
        lamps.push({x: x, y: ym, P: c.P[k], Ul: U, i: c.ramos[k], q: !isFinite(Rs[k])});
        caminhos.push({P: percurso([[xl, ym - 30], [xl, yt], [x, yt], [x, yb], [xl, yb], [xl, ym + 30]]), i: c.ramos[k]});
        fio(g, [[x, yt], [x, yb]]);
      }
      fio(g, [[xl, ym - 30], [xl, yt], [lamps[n - 1].x, yt]]); fio(g, [[lamps[n - 1].x, yb], [xl, yb], [xl, ym + 30]]);
      ramos = 'U = 12 V em cada lâmpada\ni total = ' + fmt(c.i, 2) + ' A · Req = ' + fmt(c.Req, 1) + ' Ω';
    }
    pilha(g, xl, ym - 30, xl, ym + 30, '12 V');
    caminhos.forEach(function(cm, k){ desl[k] += dt * 150 * cm.i; eletronsNo(g, cm.P, desl[k], 36, 4); });
    lamps.forEach(function(l, k){
      g.fillStyle = COR.fundo; g.beginPath(); g.arc(l.x, l.y, 36, 0, 7); g.fill();
      lampada(g, l.x, l.y, l.P / Pn, l.q, 30);
      var ty = tipo === 'serie' ? l.y + 62 : l.y + 64;
      texto(g, 'L' + (k + 1), l.x, l.y - 52, COR.folha2, 17, 'center');
      if (!l.q) texto(g, fmt(l.Ul, 1) + ' V · ' + fmt(l.i, 2) + ' A', l.x, ty, COR.folha, 16, 'center');
    });
    etiqueta(fig, n + ' lâmpadas de ' + R + ' Ω' + (queima ? ', L2 queimada' : '') + '\n' + ramos);
  });
  botoes(fig, 'n', function(v){ n = +v; L.agita(); });
  acao(fig, 'queima', function(b){ queima = !queima; b.classList.toggle('sel', queima); b.textContent = queima ? 'trocar L2' : 'queimar L2'; L.agita(); });
  return L;
}
SIM.serie = function(fig){ return associacao(fig, 'serie'); };
SIM.paralelo = function(fig){ return associacao(fig, 'paralelo'); };

/* ---------------------------------------------------------------
   MISTO — L1 em serie com (L2 // L3)
   --------------------------------------------------------------- */
SIM.misto = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var U = 12, R = 12, queima = false, d2 = 0, d3 = 0;
  var xl = 120, x1 = 330, x2 = 600, x3 = w - 120, yt = 175, yb = h - 150, ym = (yt + yb) / 2;
  var P2 = percurso([[xl, ym - 30], [xl, yt], [x2, yt], [x2, yb], [xl, yb], [xl, ym + 30]]);
  var P3 = percurso([[xl, ym - 30], [xl, yt], [x3, yt], [x3, yb], [xl, yb], [xl, ym + 30]]);
  var ref = Fisica.circuitoMisto(U, R, R, R);
  var L = laco(function(t, dt){
    T.limpa();
    var c = Fisica.circuitoMisto(U, R, R, queima ? Infinity : R), Pn = Fisica.potenciaR(U, R);
    fio(g, [[xl, ym - 30], [xl, yt], [x3, yt], [x3, yb], [xl, yb], [xl, ym + 30]]);
    fio(g, [[x2, yt], [x2, yb]]);
    pilha(g, xl, ym - 30, xl, ym + 30, '12 V');
    d2 += dt * 150 * c.i2; d3 += dt * 150 * c.i3;
    eletronsNo(g, P2, d2, 36, 4); eletronsNo(g, P3, d3, 36, 4);
    [[x1, yt, c.P1, c.U1, c.i, false, 'L1'], [x2, ym, c.P2, c.Up, c.i2, false, 'L2'], [x3, ym, c.P3, c.Up, c.i3, queima, 'L3']].forEach(function(l){
      g.fillStyle = COR.fundo; g.beginPath(); g.arc(l[0], l[1], 36, 0, 7); g.fill();
      lampada(g, l[0], l[1], l[2] / Pn, l[5], 30);
      texto(g, l[6], l[0], l[1] - 52, COR.folha2, 17, 'center');
      if (!l[5]) texto(g, fmt(l[3], 1) + ' V · ' + fmt(l[4], 2) + ' A', l[0], l[1] + 62, COR.folha, 16, 'center');
    });
    etiqueta(fig, 'L1: ' + fmt(c.P1, 1) + ' W' + (queima ? '  (era ' + fmt(ref.P1, 1) + ')' : '') +
      '\nL2: ' + fmt(c.P2, 1) + ' W' + (queima ? '  (era ' + fmt(ref.P2, 1) + ')' : '') +
      '\nReq = ' + fmt(c.Req, 0) + ' Ω · i = ' + fmt(c.i, 2) + ' A');
  });
  acao(fig, 'queima', function(b){ queima = !queima; b.classList.toggle('sel', queima); b.textContent = queima ? 'trocar L3' : 'queimar L3'; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   GERADOR — fem, resistencia interna e a reta U = eps - r i
   --------------------------------------------------------------- */
SIM.gerador = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var eps = 12, r = 2, R = 6, desl = 0;
  var xl = 110, xr = 470, yt = 130, yb = h - 170, ym = (yt + yb) / 2;
  var P = percurso([[xl, ym - 60], [xl, yt], [xr, yt], [xr, yb], [xl, yb], [xl, ym + 90]]);
  var gx = 590, gy = h - 150, gw = w - 680, gh = h - 300;
  var L = laco(function(t, dt){
    T.limpa();
    var G = Fisica.gerador(eps, r, R);
    desl += dt * 120 * G.i;
    /* a pilha "por dentro": fem ideal + resistencia interna */
    g.strokeStyle = rgba(COR.laser, .7); g.setLineDash([6, 6]); g.lineWidth = 2;
    g.strokeRect(xl - 70, ym - 100, 140, 230); g.setLineDash([]);
    texto(g, 'a pilha real', xl, ym - 120, COR.laser, 16, 'center');
    pilha(g, xl, ym - 60, xl, ym + 10, '');
    texto(g, 'ε', xl - 42, ym - 26, COR.folha, 24, 'center', FONTE.serif);
    resistor(g, xl, ym + 22, xl, ym + 90, COR.laser); fio(g, [[xl, ym + 10], [xl, ym + 22]]);
    texto(g, 'r', xl - 36, ym + 56, COR.laser, 24, 'center', FONTE.serif);
    fio(g, [[xl, ym - 60], [xl, yt], [xr, yt], [xr, ym - 50]]); fio(g, [[xr, ym + 50], [xr, yb], [xl, yb], [xl, ym + 90]]);
    resistor(g, xr, ym - 50, xr, ym + 50); texto(g, 'R = ' + fmt(R, 1) + ' Ω', xr + 22, ym, COR.folha, 18);
    eletronsNo(g, P, desl, 34, 4);
    medidor(g, (xl + xr) / 2, yb, 'A', fmt(G.i, 2) + ' A');
    texto(g, 'U nos terminais = ' + fmt(G.U, 1) + ' V', (xl + xr) / 2, yt - 36, COR.folha, 18, 'center');
    /* grafico U x i */
    var X = function(i){ return gx + gw * i / (G.icc * 1.08); }, Y = function(u){ return gy - gh * u / (eps * 1.15); };
    g.strokeStyle = rgba(COR.traco, .6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx, gy - gh); g.lineTo(gx, gy); g.lineTo(gx + gw, gy); g.stroke();
    texto(g, 'U', gx, gy - gh - 18, COR.folha2, 17, 'center'); texto(g, 'i', gx + gw + 14, gy, COR.folha2, 17, 'center');
    g.strokeStyle = COR.traco; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), Y(eps)); g.lineTo(X(G.icc), Y(0)); g.stroke();
    texto(g, 'ε = ' + eps + ' V', X(0) + 12, Y(eps) - 16, COR.folha, 16);
    texto(g, 'icc = ε/r = ' + fmt(G.icc, 0) + ' A', X(G.icc) - 4, Y(0) + 24, COR.folha, 16, 'right');
    g.fillStyle = COR.laser; g.beginPath(); g.arc(X(G.i), Y(G.U), 8, 0, 7); g.fill();
    etiqueta(fig, 'i = ε/(R + r) = ' + fmt(G.i, 2) + ' A\nU = ε − r·i = ' + fmt(G.U, 1) + ' V\nperdido dentro da pilha: r·i = ' + fmt(r * G.i, 1) + ' V');
  });
  R = faixa('ger-r', function(v){ R = v; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   PILHAS — serie, serie com uma invertida, paralelo
   --------------------------------------------------------------- */
SIM.pilhas = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var modo = 'serie', Rl = 3, e1 = 1.5, r1 = .5, desl = 0;
  var xl = 150, xr = w - 160, yt = 150, yb = h - 160, ym = (yt + yb) / 2;
  function eq(){
    if (modo === 'paralelo') return Fisica.pilhasParalelo(3, e1, r1);
    return Fisica.pilhasSerie([{eps: e1, r: r1}, {eps: e1, r: r1, invertida: modo === 'invertida'}, {eps: e1, r: r1}]);
  }
  var Pref = Fisica.gerador(4.5, 1.5, Rl);
  var L = laco(function(t, dt){
    T.limpa();
    var E = eq(), G = Fisica.gerador(E.eps, E.r, Rl);
    desl += dt * 150 * G.i;
    /* lampada a direita */
    fio(g, [[xr, yt], [xr, ym - 34]]); fio(g, [[xr, ym + 34], [xr, yb]]);
    lampada(g, xr, ym, G.Putil / (Pref.Putil), false, 32);
    texto(g, 'lâmpada ' + Rl + ' Ω', xr, ym + 64, COR.folha2, 16, 'center');
    if (modo === 'paralelo'){
      var xs = 330, xe = 560;
      [yt + 70, ym, yb - 70].forEach(function(y){ pilha(g, xe, y, xs, y); fio(g, [[xs - 60, y], [xs, y]]); fio(g, [[xe, y], [xe + 60, y]]); });
      fio(g, [[xs - 60, yt + 70], [xs - 60, yb - 70]]); fio(g, [[xe + 60, yt + 70], [xe + 60, yb - 70]]);
      fio(g, [[xe + 60, ym], [xe + 60, yt], [xr, yt]]); fio(g, [[xr, yb], [xs - 60, yb], [xs - 60, ym]]);
      eletronsNo(g, percurso([[xe + 60, yt], [xr, yt], [xr, yb], [xs - 60, yb]]), desl, 34, 4);
    } else {
      var xs = [300, 470, 640];
      fio(g, [[xl, yt], [xl, yb], [xr, yb]]);
      fio(g, [[xl, yt], [xs[0] - 50, yt]]); fio(g, [[xs[2] + 50, yt], [xr, yt]]);
      xs.forEach(function(x, k){
        var inv = modo === 'invertida' && k === 1;
        /* terminal + a direita (corrente sai para a lampada) */
        if (inv) pilha(g, x - 50, yt, x + 50, yt); else pilha(g, x + 50, yt, x - 50, yt);
        if (inv) texto(g, 'invertida', x, yt + 52, COR.laser, 17, 'center');
      });
      eletronsNo(g, percurso([[xs[2] + 50, yt], [xr, yt], [xr, yb], [xl, yb], [xl, yt], [xs[0] - 50, yt]]), desl, 34, 4);
    }
    texto(g, 'cada pilha: ε = 1,5 V, r = 0,5 Ω', (xl + xr) / 2, yb + 50, COR.folha2, 17, 'center');
    etiqueta(fig, 'ε total = ' + fmt(E.eps, 1) + ' V · r total = ' + fmt(E.r, 2) + ' Ω\ni = ε/(R + r) = ' + fmt(G.i, 2) + ' A\nlâmpada: ' + fmt(G.Putil, 2) + ' W');
  });
  botoes(fig, 'assoc', function(v){ modo = v; L.agita(); });
  return L;
};

/* ---------------------------------------------------------------
   INTERRUPTORES — dois de tres pontos comandando a mesma lampada
   (o da escada). Quem decide se acende e Fisica.acesas().
   --------------------------------------------------------------- */
SIM.interruptor = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var est = {S1: 'A', S2: 'C'}, ang = {S1: -1, S2: 1}, desl = 0;
  var yt = 150, yb = h - 150, ym = (yt + yb) / 2 - 10, xb = 110, x1 = 300, x2 = w - 340, xl = w - 110;
  /* terminais: B e o comum (pivo); A em cima, C embaixo */
  var P1 = {A: [x1 + 50, ym - 70], B: [x1 - 50, ym], C: [x1 + 50, ym + 70]};
  var P2 = {A: [x2 - 50, ym - 70], B: [x2 + 50, ym], C: [x2 - 50, ym + 70]};
  var alvo = function(s){ return s === 'A' ? -1 : 1; };
  function chave(P, k, rot){
    /* lamina: do pivo B ate perto de A (a = -1) ou de C (a = +1) */
    var a = ang[k], tx = P.A[0], ty = suave(P.A[1], P.C[1], (a + 1) / 2);
    var dx = tx - P.B[0], dy = ty - P.B[1], L = Math.hypot(dx, dy);
    g.strokeStyle = COR.folha; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(P.B[0], P.B[1]); g.lineTo(P.B[0] + dx / L * (L - 6), P.B[1] + dy / L * (L - 6)); g.stroke();
    ['A', 'B', 'C'].forEach(function(t){
      g.fillStyle = COR.folha; g.beginPath(); g.arc(P[t][0], P[t][1], 7, 0, 7); g.fill();
      texto(g, t, P[t][0] + (P === P1 ? (t === 'B' ? -22 : 22) : (t === 'B' ? 22 : -22)), P[t][1] - 16, COR.folha2, 17, 'center');
    });
    texto(g, rot, (P.A[0] + P.B[0]) / 2, ym + 120, COR.folha, 18, 'center');
  }
  var L = laco(function(t, dt){
    T.limpa();
    var k = dt ? 1 - Math.pow(.001, dt) : 1;
    ang.S1 = suave(ang.S1, alvo(est.S1), k); ang.S2 = suave(ang.S2, alvo(est.S2), k);
    var on = Fisica.acesas(Fisica.ESCADA, est).acesas.length > 0;
    /* fios */
    fio(g, [[xb, ym - 30], [xb, ym], [P1.B[0], P1.B[1]]]);
    fio(g, [[P1.A[0], P1.A[1]], [P2.A[0], P2.A[1]]]); fio(g, [[P1.C[0], P1.C[1]], [P2.C[0], P2.C[1]]]);
    fio(g, [[P2.B[0], P2.B[1]], [xl, ym], [xl, ym + 20]]);
    fio(g, [[xl, ym + 84], [xl, yb], [xb, yb], [xb, ym + 60]]);
    pilha(g, xb, ym, xb, ym + 60, '');
    texto(g, 'dois fios ligam os interruptores: A com A, C com C', (x1 + x2) / 2, ym - 112, COR.folha2, 16, 'center');
    chave(P1, 'S1', 'interruptor 1'); chave(P2, 'S2', 'interruptor 2');
    g.fillStyle = COR.fundo; g.beginPath(); g.arc(xl, ym + 52, 36, 0, 7); g.fill();
    lampada(g, xl, ym + 52, on ? 1 : 0, false, 30);
    if (on){
      var t1 = P1[est.S1], t2 = P2[est.S2];
      var P = percurso([[xb, ym], P1.B, t1, t2, P2.B, [xl, ym], [xl, yb], [xb, yb], [xb, ym + 60]]);
      desl += dt * 90; eletronsNo(g, P, desl, 34, 4);
    }
    etiqueta(fig, 'interruptor 1: B–' + est.S1 + '   interruptor 2: B–' + est.S2 +
      '\nlâmpada ' + (on ? 'ACESA: caminho fechado' : 'apagada: o caminho está aberto'));
  });
  acao(fig, 's1', function(){ est.S1 = est.S1 === 'A' ? 'C' : 'A'; L.agita(); });
  acao(fig, 's2', function(){ est.S2 = est.S2 === 'A' ? 'C' : 'A'; L.agita(); });
  if (IMPRIMIR){ est.S2 = 'A'; ang.S2 = -1; }
  return L;
};

/* ---------------------------------------------------------------
   CIRCUITO — o caminho fechado: fonte, fios, interruptor, lampada;
   aberto, fechado e curto-circuito (a corrente vem de Fisica.gerador)
   --------------------------------------------------------------- */
/* interruptor simples: dois terminais e a lamina, fechada ou levantada */
function chaveSimples(g, x0, x1, y, fechado){
  var a = fechado ? 0 : -0.6, L = x1 - x0;
  g.strokeStyle = COR.folha; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  [x0, x1].forEach(function(x){ g.fillStyle = COR.folha; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
}
SIM.circuito = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var fechado = false, curto = false, desl = 0, eps = 12, r = .5, R = 12;
  var xl = 140, xr = w - 150, xc = w - 290, xs = w / 2 - 40, yt = 190, yb = h - 160, ym = (yt + yb) / 2;
  var L = laco(function(t, dt){
    T.limpa();
    var G = fechado ? Fisica.gerador(eps, r, curto ? 1e-3 : R) : {i: 0, U: eps};
    /* fios: o de cima e cortado pelo interruptor */
    fio(g, [[xl, ym - 30], [xl, yt], [xs - 40, yt]]);
    fio(g, [[xs + 40, yt], [xr, yt], [xr, ym - 34]]);
    fio(g, [[xr, ym + 34], [xr, yb], [xl, yb], [xl, ym + 30]]);
    pilha(g, xl, ym - 30, xl, ym + 30, '12 V');
    chaveSimples(g, xs - 40, xs + 40, yt, fechado);
    if (curto){
      var quente = fechado ? .5 + .5 * Math.sin(t * 9) : 0;
      fio(g, [[xc, yt], [xc, yb]], fechado ? 'rgb(255,' + Math.round(106 + 80 * quente) + ',61)' : COR.laser, fechado ? 5 : 3);
      texto(g, 'fio direto', xc - 14, ym, COR.laser, 16, 'right');
    }
    g.fillStyle = COR.fundo; g.beginPath(); g.arc(xr, ym, 36, 0, 7); g.fill();
    lampada(g, xr, ym, fechado && !curto ? Fisica.potenciaR(G.U, R) / Fisica.potenciaR(eps, R) : 0, false, 30);
    /* eletrons: velocidade cresce com a corrente (limitada, para o olho acompanhar) */
    if (G.i > 0){
      var xb = curto ? xc : xr;
      var P = percurso([[xl, ym - 30], [xl, yt], [xb, yt], [xb, yb], [xl, yb], [xl, ym + 30]]);
      desl += dt * 110 * Math.min(G.i, 4); eletronsNo(g, P, desl, 34, 4.5);
    }
    /* nomes */
    texto(g, 'fonte (pilha)', xl, ym + 92, COR.folha2, 17, 'center');
    texto(g, 'interruptor', xs, yt - 46, COR.folha2, 17, 'center');
    texto(g, 'fios', (xs + xr) / 2 + 30, yt - 22, COR.folha2, 17, 'center');
    texto(g, 'lâmpada', xr, ym + 66, COR.folha2, 17, 'center');
    texto(g, '(receptor)', xr, ym + 88, COR.folha2, 15, 'center');
    etiqueta(fig, !fechado ? 'circuito ABERTO: falta um pedaço do caminho\ni = 0' :
      curto ? 'CURTO-CIRCUITO: a corrente foge pelo fio\ni = ε/r = ' + fmt(G.i, 0) + ' A, a lâmpada apaga e o fio esquenta' :
      'circuito FECHADO: a corrente circula\ni = ' + fmt(G.i, 2) + ' A');
  });
  acao(fig, 'chave', function(b){ fechado = !fechado; b.classList.toggle('sel', fechado); b.textContent = fechado ? 'abrir o interruptor' : 'fechar o interruptor'; L.agita(); });
  acao(fig, 'curto', function(b){ curto = !curto; b.classList.toggle('sel', curto); b.textContent = curto ? 'tirar o fio' : 'ligar um fio direto'; L.agita(); });
  if (IMPRIMIR) fechado = true;
  return L;
};

/* ---------------------------------------------------------------
   ELEMENTOS — os simbolos de um circuito, com o que cada um faz
   --------------------------------------------------------------- */
SIM.elementos = function(fig){
  var T = tela(fig), g = T.g, w = T.w, h = T.h;
  var E = [
    ['gerador (pilha, bateria)', 'fornece a energia: cria a ddp', function(x, y){ pilha(g, x + 60, y, x - 60, y); }],
    ['fio condutor', 'liga tudo; resistência ≈ 0', function(x, y){ fio(g, [[x - 70, y], [x + 70, y]]); }],
    ['resistor', 'transforma energia elétrica em calor', function(x, y){ resistor(g, x - 70, y, x + 70, y); }],
    ['lâmpada', 'transforma em luz (e calor)', function(x, y){ fio(g, [[x - 70, y], [x - 30, y]]); fio(g, [[x + 30, y], [x + 70, y]]); lampada(g, x, y, .55, false, 26); }],
    ['interruptor (chave)', 'abre ou fecha o caminho', function(x, y){ fio(g, [[x - 70, y], [x - 34, y]]); fio(g, [[x + 34, y], [x + 70, y]]); chaveSimples(g, x - 34, x + 34, y, false); }],
    ['fusível / disjuntor', 'abre sozinho se a corrente passar do limite', function(x, y){
      fio(g, [[x - 70, y], [x + 70, y]]);
      g.fillStyle = COR.fundo; g.fillRect(x - 34, y - 13, 68, 26); g.strokeStyle = COR.folha; g.lineWidth = 2.5; g.strokeRect(x - 34, y - 13, 68, 26);
      fio(g, [[x - 34, y], [x + 34, y]], COR.laser, 2); }],
    ['amperímetro', 'mede a corrente: entra em SÉRIE', function(x, y){ fio(g, [[x - 70, y], [x + 70, y]]); medidor(g, x, y, 'A'); }],
    ['voltímetro', 'mede a tensão: entra em PARALELO', function(x, y){ fio(g, [[x - 70, y], [x + 70, y]]); medidor(g, x, y, 'V'); }]
  ];
  var cols = 2, rows = 4, cw = w / cols, ch = (h - 30) / rows;
  var L = laco(function(){
    T.limpa();
    E.forEach(function(e, k){
      var c = k % cols, rI = Math.floor(k / cols), x0 = c * cw, y0 = 15 + rI * ch;
      g.strokeStyle = rgba(COR.traco, .25); g.lineWidth = 1; g.strokeRect(x0 + 10, y0 + 6, cw - 20, ch - 12);
      e[2](x0 + 130, y0 + ch / 2);
      /* descricao quebrada em linhas que cabem na celula */
      g.font = '17px ' + FONTE.sans;
      var linhas = [''], max = cw - 280;
      e[1].split(' ').forEach(function(p){
        var tenta = linhas[linhas.length - 1] ? linhas[linhas.length - 1] + ' ' + p : p;
        if (g.measureText(tenta).width > max && linhas[linhas.length - 1]) linhas.push(p); else linhas[linhas.length - 1] = tenta;
      });
      var yT = y0 + ch / 2 - 11 * linhas.length;
      texto(g, e[0], x0 + 250, yT - 4, COR.folha, 21, 'left', FONTE.sans);
      linhas.forEach(function(l, i){ texto(g, l, x0 + 250, yT + 24 + i * 21, COR.folha2, 17, 'left', FONTE.sans); });
    });
  });
  return L;
};
