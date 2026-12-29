/* Acqua bassa sopra il greto. L'immagine dei sassi viene rifratta da un'increspatura
   che nasce dove si tocca e si spegne quando ci si ferma.
   Senza WebGL, o con le animazioni ridotte, resta l'immagine ferma. */
(function () {
  var riquadro = document.querySelector('.fiume'), tela = riquadro.querySelector('canvas'), foto = riquadro.querySelector('img');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { riquadro.classList.add('ferma'); return; }
  var gl = tela.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { riquadro.classList.add('ferma'); return; }

  var N = 12;
  var vert = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var frag = [
    'precision highp float;',
    'uniform sampler2D sassi;uniform vec2 dim;uniform float t;uniform vec4 onde[' + N + '];',
    // pendenza della superficie: corrente lenta piu' i cerchi lasciati dal tocco
    'vec2 pendenza(vec2 p){',
    '  vec2 g=vec2(0.);',
    '  g+=vec2(.80,.60)*cos(dot(p,vec2(.80,.60))*9.+t*.55)*.0042;',
    '  g+=vec2(-.45,.89)*cos(dot(p,vec2(-.45,.89))*13.+t*.72)*.0034;',
    '  g+=vec2(.98,-.17)*cos(dot(p,vec2(.98,-.17))*21.-t*.95)*.0022;',
    '  g+=vec2(.26,.97)*cos(dot(p,vec2(.26,.97))*31.+t*1.2)*.0014;',
    '  for(int i=0;i<' + N + ';i++){',
    '    vec4 o=onde[i];float eta=t-o.z;if(o.w<=0.||eta>4.5)continue;',
    '    vec2 d=p-o.xy;float r=length(d)+1e-4;float f=r-eta*.34;',
    '    float forza=o.w*exp(-eta*1.15)*exp(-f*f*90.);',
    '    g+=d/r*cos(f*62.)*forza*.025;',
    '  }',
    '  return g;',
    '}',
    // luce che il pelo dell'acqua raccoglie sul fondo
    'float caustica(vec2 p){',
    '  vec2 q=p*7.;',
    '  for(int i=0;i<4;i++){float k=float(i);q+=.55*sin(q.yx*1.25+vec2(t*.42+k*1.7,-t*.36+k*2.3));}',
    '  float v=abs(sin(q.x)+sin(q.y))*.5;return pow(1.-v,5.);',
    '}',
    'void main(){',
    '  vec2 p=gl_FragCoord.xy/dim;p.y=1.-p.y;float lato=max(dim.x,dim.y);',
    '  vec2 q=(gl_FragCoord.xy-.5*dim)/lato;q.y=-q.y;',       // coordinate quadrate, centrate
    '  vec2 g=pendenza(q);',
    '  vec2 uv=q+.5+g;',
    '  vec3 c=vec3(texture2D(sassi,uv+g*.03).r,texture2D(sassi,uv).g,texture2D(sassi,uv-g*.03).b);',
    '  c=c*mix(vec3(.70,.84,.84),vec3(.86,.95,.94),.5+.5*sin(q.x*3.+q.y*2.+t*.1));',
    '  c+=caustica(q*1.15+g*2.5)*vec3(.24,.25,.22)*(.35+c);',
    '  vec3 n=normalize(vec3(-g*26.,1.));',
    '  c+=pow(max(dot(n,normalize(vec3(-.42,-.50,.76))),0.),46.)*.42;',
    '  c=mix(c,vec3(.12,.36,.38),.12);',
    '  gl_FragColor=vec4(c,1.);',
    '}'
  ].join('\n');

  function compila(tipo, testo) {
    var s = gl.createShader(tipo); gl.shaderSource(s, testo); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compila(gl.VERTEX_SHADER, vert)); gl.attachShader(prog, compila(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog); gl.useProgram(prog);
  } catch (e) { console.warn(e.message); riquadro.classList.add('ferma'); return; }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  var uDim = gl.getUniformLocation(prog, 'dim'), uT = gl.getUniformLocation(prog, 't'), uOnde = gl.getUniformLocation(prog, 'onde');

  var onde = new Float32Array(N * 4), prossima = 0, inizio = performance.now(), visibile = true, giro = 0;
  function ora() { return (performance.now() - inizio) / 1000; }
  function tocca(x, y, forza) {
    var r = tela.getBoundingClientRect(), lato = Math.max(r.width, r.height);
    onde.set([(x - r.left - r.width / 2) / lato, (y - r.top - r.height / 2) / lato, ora(), forza], prossima * 4);
    prossima = (prossima + 1) % N;
  }
  function misura() {
    var d = Math.min(devicePixelRatio || 1, 1.5);
    tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientHeight * d);
    gl.viewport(0, 0, tela.width, tela.height);
  }
  function disegna() {
    giro = 0;
    if (!visibile || document.hidden) return;
    gl.uniform2f(uDim, tela.width, tela.height); gl.uniform1f(uT, ora()); gl.uniform4fv(uOnde, onde);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    giro = requestAnimationFrame(disegna);
  }
  function riparti() { if (!giro) giro = requestAnimationFrame(disegna); }

  function avvia() {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    misura(); addEventListener('resize', misura);
    var ux = -99, uy = -99;
    riquadro.addEventListener('pointermove', function (e) {
      if (Math.hypot(e.clientX - ux, e.clientY - uy) < 46) return;
      ux = e.clientX; uy = e.clientY; tocca(ux, uy, .5);
    });
    riquadro.addEventListener('pointerdown', function (e) { tocca(e.clientX, e.clientY, 1.25); });
    new IntersectionObserver(function (v) { visibile = v[0].isIntersecting; if (visibile) riparti(); }).observe(riquadro);
    document.addEventListener('visibilitychange', riparti);
    tela.classList.add('pronta');
    // una prima goccia, per far capire che l'acqua risponde
    setTimeout(function () { var r = tela.getBoundingClientRect(); tocca(r.left + r.width * .5, r.top + r.height * .45, 1.25); }, 700);
    riparti();
  }
  if (foto.complete && foto.naturalWidth) avvia(); else foto.addEventListener('load', avvia);
})();
