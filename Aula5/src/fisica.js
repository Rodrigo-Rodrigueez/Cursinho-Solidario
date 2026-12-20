/* =================================================================
   FISICA — funcoes puras usadas pelas pranchas de eletricidade.

   Nada aqui desenha: as simulacoes chamam estas funcoes e so pintam
   o resultado. Os testes (tests/fisica.test.html) exercitam este
   bloco isolado, entao toda afirmacao fisica do deck passa por aqui.
   Unidades SI, angulos em radianos.
   ================================================================= */
var Fisica = (function(){
  var E = 1.6e-19;          /* carga elementar (C) */
  var K = 9e9;              /* constante eletrostatica no vacuo (N m2/C2) */

  /* ---------- carga ---------- */
  /* Q = n e: n > 0 falta de eletrons (positivo), n < 0 excesso. */
  function carga(n){ return n * E; }
  /* Corpo com p protons e e eletrons: so os eletrons mudam na eletrizacao. */
  function cargaCorpo(protons, eletrons){ return (protons - eletrons) * E; }

  /* Atrito: o corpo que "segura" menos os eletrons (mais a esquerda na
     serie triboeletrica) entrega n eletrons ao outro. Os dois ficam com
     cargas iguais e opostas; a soma continua zero. */
  var SERIE_TRIBO = ['vidro', 'cabelo', 'lã', 'seda', 'papel', 'algodão', 'borracha', 'PVC', 'teflon'];
  function atrito(a, b, n){
    var ia = SERIE_TRIBO.indexOf(a), ib = SERIE_TRIBO.indexOf(b);
    if (ia < 0 || ib < 0 || ia === ib) return null;
    var perde = ia < ib ? a : b;                 /* mais a esquerda perde eletrons */
    var r = {}; r[a] = (a === perde ? +n : -n) * E; r[b] = (b === perde ? +n : -n) * E;
    return r;
  }
  /* Contato entre condutores IGUAIS: a carga total se divide ao meio. */
  function contato(qa, qb){ var m = (qa + qb) / 2; return [m, m]; }

  /* ---------- forca e campo ---------- */
  /* Lei de Coulomb com sinal: > 0 repulsao, < 0 atracao. */
  function coulomb(q1, q2, d){ return K * q1 * q2 / (d * d); }

  /* Molecula neutra polarizada pelo campo de uma carga Q a distancia d
     (do centro da molecula). A carga induzida em cada ponta e
     proporcional ao campo local (alfa: polarizabilidade, em C por N/C);
     o lado de sinal oposto a Q fica mais perto. Devolve a forca
     resultante na molecula com o sinal de coulomb(): sempre < 0
     (atracao), seja Q positivo ou negativo. */
  function forcaPolarizada(Q, d, s, alfa){
    var Ecampo = K * Math.abs(Q) / (d * d);
    var q = alfa * Ecampo;                        /* modulo da carga de cada ponta */
    var sinal = Q > 0 ? 1 : -1;
    var perto = coulomb(Q, -sinal * q, d - s / 2); /* ponta de sinal oposto, mais perto */
    var longe = coulomb(Q, sinal * q, d + s / 2);
    return perto + longe;
  }

  /* F = q E, vetor: carga negativa (eletron) sente forca CONTRA o campo. */
  function forcaCampo(q, E){ return [q * E[0], q * E[1]]; }

  /* Campo de cargas pontuais no plano (lei de Coulomb, 1/r2).
     cargas: [{x, y, q}], unidades arbitrarias. Devolve [Ex, Ey]. */
  function campo(cargas, x, y){
    var ex = 0, ey = 0;
    for (var i = 0; i < cargas.length; i++){
      var c = cargas[i], dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy, r = Math.sqrt(r2);
      if (r < 1e-9) continue;
      ex += c.q * dx / (r2 * r); ey += c.q * dy / (r2 * r);
    }
    return [ex, ey];
  }

  /* Cilindro condutor neutro (raio a, centro na origem) num campo
     uniforme E0 na direcao +x. Fora: E0(1 + a2(x2-y2)/r4, 2 a2 x y/r4);
     na superficie o campo e radial (perpendicular) e vale 2 E0 cos(t).
     Dentro (r < a), oco ou macico: campo nulo. E a gaiola de Faraday. */
  function campoCilindro(E0, a, x, y){
    var r2 = x * x + y * y;
    if (r2 < a * a) return [0, 0];
    var a2 = a * a, r4 = r2 * r2;
    return [E0 * (1 + a2 * (x * x - y * y) / r4), E0 * 2 * a2 * x * y / r4];
  }
  /* Densidade de carga induzida na superficie (em unidades de eps0 E0):
     positiva do lado para onde o campo aponta, negativa do lado de onde vem. */
  function cargaInduzidaCilindro(teta){ return 2 * Math.cos(teta); }

  /* ---------- corrente, tensao e resistencia ---------- */
  function corrente(Q, t){ return Q / t; }          /* i = Q/dt */
  function cargaPassou(i, t){ return i * t; }        /* Q = i dt (A.h tambem vale) */
  function ohm(U, R){ return U / R; }                /* i = U/R */
  function resistenciaFio(rho, L, A){ return rho * L / A; }   /* 2a lei de Ohm */

  /* Resistor "queimado" (circuito aberto) = Infinity. */
  function serie(Rs){ var s = 0; for (var i = 0; i < Rs.length; i++) s += Rs[i]; return s; }
  function paralelo(Rs){
    var g = 0; for (var i = 0; i < Rs.length; i++) g += 1 / Rs[i];   /* 1/Infinity = 0 */
    return g === 0 ? Infinity : 1 / g;
  }

  /* Fonte U ligada a resistores em serie: mesma corrente, tensoes somam. */
  /* Um queimado abre o circuito: i = 0 e a tensao toda fica nos
     terminais do aberto (o primeiro, se houver mais de um). */
  function circuitoSerie(U, Rs){
    var Req = serie(Rs), i = isFinite(Req) ? U / Req : 0, aberto = Rs.indexOf(Infinity);
    return {Req: Req, i: i,
      U: Rs.map(function(R, k){ return isFinite(Req) ? R * i : (k === aberto ? U : 0); }),
      P: Rs.map(function(R){ return isFinite(R) ? R * i * i : 0; })};
  }
  /* Fonte U ligada a resistores em paralelo: mesma tensao em todos. */
  function circuitoParalelo(U, Rs){
    var is = Rs.map(function(R){ return U / R; });          /* aberto: 0 */
    var it = is.reduce(function(a, b){ return a + b; }, 0);
    return {Req: paralelo(Rs), i: it, ramos: is, P: Rs.map(function(R){ return U * U / R; })};
  }
  /* Misto: R1 em serie com (R2 // R3). */
  function circuitoMisto(U, R1, R2, R3){
    var Rp = paralelo([R2, R3]), Req = R1 + Rp, i = U / Req, Up = i * Rp;
    var i2 = Up / R2, i3 = Up / R3;
    return {Req: Req, i: i, U1: R1 * i, Up: Up, i2: i2, i3: i3,
      P1: R1 * i * i, P2: Up * i2, P3: Up * i3};
  }
  /* Divisor de tensao: fonte U sobre resistores Rs em serie; tensao entre
     os nos a e b (no 0 = antes do primeiro resistor). Com carga Rc entre
     os mesmos nos, calcula a tensao real (o aparelho "puxa" corrente). */
  function divisor(U, Rs, a, b, Rc){
    var lo = Math.min(a, b), hi = Math.max(a, b);
    var dentro = serie(Rs.slice(lo, hi)), fora = serie(Rs) - dentro;
    if (Rc) dentro = paralelo([dentro, Rc]);
    return U * dentro / (dentro + fora);
  }

  /* ---------- interruptores ---------- */
  /* Rede de fios ideais com interruptores de tres pontos (o comum B liga
     em A ou em C) e lampadas. Uma lampada acende quando um terminal esta
     no no + da bateria e o outro no no −. Se + e − caem no mesmo no, e
     curto-circuito: nada acende.
       rede = {fios: [[a, b], ...], chaves: {S1: ['A1', 'B1', 'C1'], ...},
               lampadas: {verde: ['T', 'v'], ...}, mais: 'T', menos: 'N'}
       estados = {S1: 'A' | 'C', ...}
     Devolve {acesas: [nomes], curto: bool}. */
  function acesas(rede, estados){
    var pai = {};
    function raiz(x){ if (pai[x] == null) pai[x] = x; while (pai[x] !== x){ pai[x] = pai[pai[x]]; x = pai[x]; } return x; }
    function une(a, b){ pai[raiz(a)] = raiz(b); }
    rede.fios.forEach(function(f){ une(f[0], f[1]); });
    Object.keys(rede.chaves).forEach(function(k){
      var t = rede.chaves[k]; une(t[1], estados[k] === 'C' ? t[2] : t[0]);
    });
    var mais = raiz(rede.mais), menos = raiz(rede.menos);
    if (mais === menos) return {acesas: [], curto: true};
    return {curto: false, acesas: Object.keys(rede.lampadas).filter(function(n){
      var a = raiz(rede.lampadas[n][0]), b = raiz(rede.lampadas[n][1]);
      return (a === mais && b === menos) || (a === menos && b === mais);
    })};
  }
  /* Interruptores "paralelo" de escada: dois de tres pontos, ligados
     pelos fios A1–A2 e C1–C2. A lampada acende quando os dois estao na
     mesma posicao; virar QUALQUER um muda o estado da lampada. */
  var ESCADA = {fios: [['+', 'B1'], ['A1', 'A2'], ['C1', 'C2'], ['B2', 'l']],
    chaves: {S1: ['A1', 'B1', 'C1'], S2: ['A2', 'B2', 'C2']},
    lampadas: {lampada: ['l', '-']}, mais: '+', menos: '-'};

  /* ---------- geradores ---------- */
  /* Gerador real (fem eps, resistencia interna r) ligado a carga R. */
  function gerador(eps, r, R){
    var i = eps / (r + R);
    return {i: i, U: eps - r * i, Putil: (eps - r * i) * i, Ptotal: eps * i, icc: eps / r};
  }
  /* Pilhas em serie: [{eps, r, invertida}]. Invertida SUBTRAI a fem,
     mas a resistencia interna continua somando. */
  function pilhasSerie(lista){
    var eps = 0, r = 0;
    lista.forEach(function(p){ eps += p.invertida ? -p.eps : p.eps; r += p.r; });
    return {eps: eps, r: r};
  }
  /* n pilhas IGUAIS em paralelo: mesma fem, resistencia interna r/n. */
  function pilhasParalelo(n, eps, r){ return {eps: eps, r: r / n}; }

  /* ---------- potencia e energia ---------- */
  function potencia(U, i){ return U * i; }
  function potenciaR(U, R){ return U * U / R; }      /* P = U2/R */
  function kWh(P, horas){ return P * horas / 1000; } /* P em W */

  return {
    E: E, K: K, SERIE_TRIBO: SERIE_TRIBO,
    carga: carga, cargaCorpo: cargaCorpo, atrito: atrito, contato: contato,
    coulomb: coulomb, forcaPolarizada: forcaPolarizada,
    campo: campo, campoCilindro: campoCilindro, cargaInduzidaCilindro: cargaInduzidaCilindro,
    corrente: corrente, cargaPassou: cargaPassou, ohm: ohm, resistenciaFio: resistenciaFio,
    serie: serie, paralelo: paralelo,
    circuitoSerie: circuitoSerie, circuitoParalelo: circuitoParalelo, circuitoMisto: circuitoMisto,
    divisor: divisor, forcaCampo: forcaCampo,
    acesas: acesas, ESCADA: ESCADA,
    gerador: gerador, pilhasSerie: pilhasSerie, pilhasParalelo: pilhasParalelo,
    potencia: potencia, potenciaR: potenciaR, kWh: kWh
  };
})();
