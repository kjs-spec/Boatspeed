/* Bil3D: egen ritad 3D-bil för Alset Dash. Inga externa bibliotek.
   Karossen är en yta som byggs av tvärsnitt längs bilen. Rutor, lyktor, springor och hjulhus ritas i skuggaren.
   x = höger, y = framåt, z = uppåt, i meter. */
window.Bil3D = (() => {
  const mix = (a, b, t) => a+(b-a)*t;
  // Mjuk kurva genom punkter [y, värde] (monoton, så den aldrig skjuter över)
  function kurva(p){
    p = [...p].sort((a, b) => a[0]-b[0]); const n = p.length, d = [], m = [];
    for (let i = 0; i < n-1; i++) d.push((p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n-1 ? d[n-2] : d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i]));
    return y => { if (y <= p[0][0]) return p[0][1]; if (y >= p[n-1][0]) return p[n-1][1]; let i = 0; while (y > p[i+1][0]) i++;
      const h = p[i+1][0]-p[i][0], t = (y-p[i][0])/h, a = t*t, b = a*t; return (2*b-3*a+1)*p[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*p[i+1][1]+(b-a)*h*m[i+1]; };
  }
  const MODELL = {
    suv:{kind:0, fram:2.37, bak:-2.38, hjul:[1.44, -1.45, .385], bredd:.965, hojd:1.69,
      w:[[-2.38, .85], [-2.1, .93], [-1.45, .982], [-.75, .945], [0, .935], [.8, .942], [1.44, .975], [1.95, .925], [2.2, .86], [2.37, .76]],
      zb:[[-2.38, .42], [-2, .31], [0, .26], [1.9, .28], [2.37, .34]],
      zs:[[-2.38, 1.11], [-1.7, 1.12], [-.5, 1.06], [.9, 1.01], [1.5, .97], [2, .88], [2.37, .74]],
      zr:[[-2.38, 1.20], [-2.26, 1.225], [-2.08, 1.305], [-1.65, 1.505], [-1.15, 1.64], [-.55, 1.695], [-.05, 1.68], [.38, 1.565], [.9, 1.27], [1.2, 1.12], [1.6, 1.05], [2.05, .945], [2.37, .79]],
      wr:[[-2.38, .76], [-2.05, .71], [-1.5, .645], [-.4, .61], [.4, .635], [1, .75], [1.3, .775], [2, .72], [2.37, .58]],
      kr:[[-2.38, .03], [-1.5, .05], [0, .055], [1, .06], [2.37, .04]], rutor:[1.1, .3, .22, -1.15, -1.23, -2.14], sida:[1.0, -1.9], dorr:[.98, -.1, -1.12]},
    sedan:{kind:0, fram:2.35, bak:-2.37, hjul:[1.45, -1.42, .345], bredd:.925, hojd:1.44,
      w:[[-2.37, .82], [-2.1, .89], [-1.42, .93], [0, .915], [1.3, .925], [1.9, .89], [2.2, .82], [2.35, .72]],
      zb:[[-2.37, .32], [-2, .22], [0, .17], [1.9, .19], [2.35, .23]],
      zs:[[-2.37, .96], [-1.7, .96], [-.5, .9], [.9, .85], [1.5, .8], [2, .7], [2.35, .57]],
      zr:[[-2.37, 1.04], [-2.2, 1.065], [-1.95, 1.085], [-1.6, 1.16], [-1.15, 1.32], [-.6, 1.43], [-.1, 1.44], [.35, 1.34], [.9, 1.06], [1.2, .93], [1.6, .86], [2.05, .76], [2.35, .62]],
      wr:[[-2.37, .7], [-1.95, .69], [-1.5, .6], [-.4, .565], [.4, .6], [1, .72], [1.3, .74], [2, .68], [2.35, .53]],
      kr:[[-2.37, .025], [-1.5, .045], [0, .05], [1, .055], [2.35, .035]], rutor:[1.1, .26, .18, -.84, -.92, -1.72], sida:[1.0, -1.5], dorr:[.98, -.12, -1.1]},
    H:{kind:1, fram:3.35, bak:-3.3, hjul:[2.25, -1.55, .36], bredd:1.12, hojd:2.85,
      w:[[-3.3, 1.1], [0, 1.12], [2.4, 1.11], [3, 1.06], [3.35, .95]], zb:[[-3.3, .42], [0, .34], [3.35, .36]],
      zs:[[-3.3, 1.2], [1.5, 1.2], [3.35, 1.12]], zr:[[-3.3, 2.78], [-3, 2.84], [1.2, 2.85], [2, 2.78], [2.5, 2.5], [3, 1.75], [3.2, 1.35], [3.35, 1.18]],
      wr:[[-3.3, 1.03], [1.5, 1.05], [2.4, 1.0], [3, .95], [3.35, .85]], kr:[[-3.3, .05], [3.35, .06]], rutor:[3.14, 2.22, 0, 0, 0, 0], sida:[2.6, 1.55], dorr:[2.45, 1.45, 1.45]}
  };
  const NV = 92;
  function bygg(id){
    const s = MODELL[id], f = {}; for (const k of ['w', 'zb', 'zs', 'zr', 'wr', 'kr']) f[k] = kurva(s[k]);
    const V = [], I = [], ro = s.kind ? .1 : .13, L = s.fram-s.bak;
    // halva tvärsnittet som styrpunkter, mjukat med kvadratisk B-spline
    const snitt = y => { const w = f.w(y), b = f.zb(y), zs = f.zs(y), zr = f.zr(y), wr = Math.min(f.wr(y), w*.985), ze = Math.max(zs+.015, zr-f.kr(y)), zm = b+(zs-b)*.5;
      const P = s.kind ? [[0, b], [w*.9, b], [w, b+.1], [w, zm], [w, zs], [mix(w, wr, .5), mix(zs, ze, .5)], [wr, ze-.06], [wr*.93, ze], [0, zr]]
        : [[0, b], [w*.84, b], [w*.965, b+.1], [w*.998, zm-.02], [w*.968, zs-.19], [w*.99, zs-.085], [w*.945, zs], [mix(w*.945, wr, .5), mix(zs, ze, .5)], [wr, ze], [wr*.55, zr-.01], [0, zr]];
      return {P, zs, ze, w, b, zr}; };
    const rad = (y, skala, dy, inset) => { const q = snitt(y), P = q.P, n = P.length-1, h = NV/2, ut = [], zc = (q.b+Math.min(q.zr, q.zs+.1))/2, kx = Math.max(0, 1-inset/q.w)*skala, kz = Math.max(0, 1-inset/((q.zr-q.b)/2))*skala;
      for (let k = 0; k < h; k++){ const t = k/(h-1)*n; let i = Math.min(n-1, Math.floor(t)), u = t-i, a, b, c, x, z;
        // mittpunkter mellan styrpunkterna ger en mjuk kurva
        const G = j => P[Math.max(0, Math.min(n, j))], e = t+.5, j = Math.min(n, Math.floor(e)), w = e-j; a = G(j-1); b = G(j); c = G(j+1);
        const A = j === 0 ? [-P[1][0], P[1][1]] : a, C = j === n ? [-P[n-1][0], P[n-1][1]] : c, M0 = [(A[0]+b[0])/2, (A[1]+b[1])/2], M1 = [(b[0]+C[0])/2, (b[1]+C[1])/2];
        x = (1-w)*(1-w)*M0[0]+2*w*(1-w)*b[0]+w*w*M1[0]; z = (1-w)*(1-w)*M0[1]+2*w*(1-w)*b[1]+w*w*M1[1];
        ut.push([Math.max(0, x), z, t/n]); }
      const r = []; const lagg = (p, sx) => { const X = sx*p[0]*kx, Z = zc+(p[1]-zc)*kz;
        // luta nos och bakdel så att ytan inte blir en platt vägg
        let yy = y+dy; if (!s.kind){ const nf = Math.max(0, 1-(s.fram-yy)/.5), nb = Math.max(0, 1-(yy-s.bak)/.42); yy -= nf*nf*(.2*Math.max(0, Z-.48)+.16*(X*X)+.25*Math.max(0, .36-Z)); yy += nb*nb*(.24*Math.max(0, Math.min(Z, s.zs[0][1])-.62)-.20*Math.max(0, Z-s.zs[0][1]-.02)+.1*X*X+.3*Math.max(0, .5-Z)); } else { const nf = Math.max(0, 1-(s.fram-yy)/.6); yy -= nf*nf*(.12*X*X); }
        r.push([X, yy, Z, Z-q.zs, q.ze-Z, p[2]]); };
      for (let k = 0; k < h; k++) lagg(ut[k], 1); for (let k = h-1; k >= 0; k--) lagg(ut[k], -1); return r; };
    const rader = [];
    for (const k of [0, .3, .6, .85]) rader.push(rad(s.fram, k, .05*(1-k*k)-.0, ro));
    for (let i = 0; i <= 8; i++){ const a = Math.PI/2*i/8; rader.push(rad(s.fram-ro*(1-Math.cos(a)), 1, 0, ro*(1-Math.sin(a)))); }
    const N = 104; for (let i = 1; i < N; i++) rader.push(rad(s.fram-ro-(L-2*ro)*i/N, 1, 0, 0));
    for (let i = 8; i >= 0; i--){ const a = Math.PI/2*i/8; rader.push(rad(s.bak+ro*(1-Math.cos(a)), 1, 0, ro*(1-Math.sin(a)))); }
    for (const k of [.85, .6, .3, 0]) rader.push(rad(s.bak, k, -.035*(1-k*k), ro));
    const R = rader.length, g = (i, k) => rader[Math.max(0, Math.min(R-1, i))][(k+NV)%NV];
    for (let i = 0; i < R; i++) for (let k = 0; k < NV; k++){ const a = g(i+1, k), b = g(i-1, k), c = g(i, k+1), d = g(i, k-1), u = [a[0]-b[0], a[1]-b[1], a[2]-b[2]], v = [c[0]-d[0], c[1]-d[1], c[2]-d[2]];
      let n = [u[2]*v[1]-u[1]*v[2], u[0]*v[2]-u[2]*v[0], u[1]*v[0]-u[0]*v[1]], l = Math.hypot(...n); const p = g(i, k);
      if (l < 1e-7 || i === 0 || i === R-1) n = [0, i < R/2 ? 1 : -1, 0], l = 1;
      V.push(p[0], p[1], p[2], n[0]/l, n[1]/l, n[2]/l, p[3], p[4], p[5], 0); }
    for (let i = 0; i < R-1; i++) for (let k = 0; k < NV; k++){ const a = i*NV+k, b = i*NV+(k+1)%NV, c = a+NV, d = b+NV; I.push(a, b, c, b, d, c); }
    // kontrollera att normalerna pekar utåt (taket ska peka uppåt)
    { const t = (Math.floor(R/2)*NV+NV/2)*10; if (V[t+5] < 0) for (let i = 0; i < V.length; i += 10) if (V[i+4] !== 1 && V[i+4] !== -1) V[i+3] *= -1, V[i+4] *= -1, V[i+5] *= -1; }
    const punkt = (p, n, q, m) => (V.push(...p, ...n, ...q, m), V.length/10-1);
    // svarvad yta kring x-axeln: profil [x, r, nx, nr]
    const svarv = (x0, sx, y, z, prof, m, nn = 56) => prof.forEach((p, j) => { for (let k = 0; k <= nn; k++){ const a = k/nn*2*Math.PI, c = Math.cos(a), t = Math.sin(a), id = punkt([x0+sx*p[0], y+p[1]*c, z+p[1]*t], [sx*p[2], p[3]*c, p[3]*t], [p[1]*c, p[1]*t, p[1]], m); if (j && k) I.push(id, id-1, id-nn-2, id, id-nn-2, id-nn-1); } });
    const [yf, yb, r] = s.hjul, ut = s.bredd-.012;
    for (const sx of [1, -1]) for (const y of [yf, yb]){
      const B = .235, x0 = sx*(ut-B), e = .045, P = [[0, r*.6, -1, 0], [0, r-e, -1, 0]]; for (let i = 0; i <= 4; i++){ const a = i/4*Math.PI/2; P.push([e*(1-Math.sin(a)), r-e+e*Math.sin(a), -Math.cos(a), Math.sin(a)]); }
      for (let i = 0; i <= 5; i++){ const a = i/5*Math.PI/2; P.push([B-e+e*Math.sin(a), r-e+e*Math.cos(a), Math.sin(a), Math.cos(a)]); } P.push([B, r*.76, 1, 0]); svarv(x0, sx, y, r, P, 2);
      svarv(x0, sx, y, r, [[B-.002, r*.765, .7, .7], [B-.012, r*.74, .8, .5], [B-.02, r*.6, .97, .2], [B-.006, r*.2, .99, .1], [B-.002, 0, 1, 0]], 5);
      svarv(sx*(s.bredd-.42), sx, y, r, [[0, 0, 1, 0], [0, r+.06, 1, 0], [.41, r+.052, 0, -1]], 3);                 // mörkt hjulhus
    }
    if (!s.kind) for (const sx of [1, -1]){ // backspeglar
      const n0 = V.length/10, a = 12, b = 20, c = [sx*(s.bredd+.07), .74, f.zs(.74)+.1]; for (let i = 0; i <= a; i++) for (let k = 0; k <= b; k++){ const u = i/a*Math.PI, t = k/b*2*Math.PI, n = [Math.sin(u)*Math.cos(t), Math.cos(u), Math.sin(u)*Math.sin(t)], e = v => v; punkt([c[0]+.115*e(n[0]), c[1]+(n[1] > 0 ? .1 : .045)*n[1], c[2]+.068*e(n[2])], n, [0, 0, 0], 2); if (i && k){ const q = n0+i*(b+1)+k; I.push(q, q-1, q-b-2, q, q-b-2, q-b-1); } } }
    else for (const sx of [1, -1]){ const n0 = V.length/10, c = [sx*(s.bredd+.13), 2.72, 1.75]; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 16; k++){ const u = i/10*Math.PI, t = k/16*2*Math.PI, n = [Math.sin(u)*Math.cos(t), Math.cos(u), Math.sin(u)*Math.sin(t)]; punkt([c[0]+.1*n[0], c[1]+.06*n[1], c[2]+.2*n[2]], n, [0, 0, 0], 3); if (i && k){ const q = n0+i*17+k; I.push(q, q-1, q-18, q, q-18, q-17); } } }
    if (!s.kind){ const zt = s.zr[0][1]+.002, n0 = V.length/10, A = 44, B = 16; for (let i = 0; i <= A; i++) for (let k = 0; k <= B; k++){ const u = i/A*2-1, t = k/B*2*Math.PI, x = u*.70, av = Math.sqrt(Math.max(0, 1-Math.pow(Math.abs(u), 7))), cy = s.bak+.125+.13*u*u, cz = zt-.045*u*u;
      punkt([x, cy+.115*av*Math.cos(t), cz+(.5*.03*av)*Math.sin(t)+.035*-Math.cos(t)*.5], [u*.15, Math.cos(t)*.35, Math.sin(t)], [0, 0, 0], 6); if (i && k){ const q = n0+i*(B+1)+k; I.push(q, q-1, q-B-2, q, q-B-2, q-B-1); } } }
    return {v:new Float32Array(V), i:new Uint32Array(I), s, L};
  }

  const VS = `#version 300 es
  in vec3 aP, aN; in vec4 aQ; uniform mat4 uM; uniform vec2 uR; uniform float uSp; out vec3 vP, vN, vW; out vec3 vQ; flat out float vK;
  void main(){ vP = aP; vQ = aQ.xyz; vK = aQ.w; vec3 p = aP; if (uSp > .5) p.z = -p.z;
    vec3 n = aN; vN = vec3(uR.x*n.x-uR.y*n.y, uR.y*n.x+uR.x*n.y, n.z); vW = vec3(uR.x*aP.x-uR.y*aP.y, uR.y*aP.x+uR.x*aP.y, aP.z); gl_Position = uM*vec4(p, 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vP, vN, vW, vQ; flat in float vK; out vec4 ut;
  uniform vec3 uC, uV; uniform vec4 uH; uniform vec3 uRu, uRb, uD; uniform vec2 uS; uniform float uKind, uSp, uBr, uLj, uE, uStu, uRot, uSk;
  float sm(float a, float w){ return smoothstep(-w, w, a); }                       // 1 när a > 0
  float band(float a, float b, float x, float w){ return sm(x-a, w)*sm(b-x, w); }
  // Studio: stort takljus, två sidoljus och mjuk horisont
  vec3 env(vec3 r){
    float up = r.z; vec3 c = mix(vec3(.018, .019, .022), vec3(.075, .082, .098), smoothstep(-.12, .12, up)); c = mix(c, vec3(.11, .12, .145), smoothstep(.1, .9, up)*.8);
    if (up > .02){ vec2 p = r.xy/up; float a = sm(.17-abs(abs(p.x)-.42), .07)*sm(2.6-abs(p.y), .5)*(.65+.35*smoothstep(2.4, -1., abs(p.y))); c += vec3(2.9, 3., 3.15)*a; float b = sm(.3-abs(abs(p.x)-1.9), .1)*sm(3.6-abs(p.y), .5); c += vec3(1.5, 1.58, 1.7)*b; c += vec3(.5, .53, .58)*smoothstep(.5, 1.5, p.y)*smoothstep(3.2, 1.6, p.y); }
    float s = r.z/max(.001, length(r.xy)); c += vec3(.55, .6, .7)*band(.1, .3, s, .05)*(.45+.55*abs(r.x)/max(.001, length(r.xy)));
    c += vec3(.5, .53, .58)*smoothstep(-.34, -.10, up)*smoothstep(.03, -.03, up)*(.35+.65*abs(r.x)/max(.001, length(r.xy)));           // ljust golv mot horisonten
    c += vec3(.5, .53, .58)*band(-.62, -.44, up, .035)*abs(r.x);
    return c*uStu; }
  void main(){
    float w = max(.0016, length(fwidth(vP))*.55), ax = abs(vP.x), y = vP.y, z = vP.z; vec3 N = normalize(vN); if (!gl_FrontFacing && vK < .5) N = -N; if (dot(N, uV) < 0.) N = normalize(N-1.02*dot(N, uV)*uV);
    vec3 C = uC; float glod = 0., trim = 0., gl = 0., matt = 0., em = 0., tak = 1.; vec3 ec = vec3(0.);
    if (vK < .5){
      vec2 h1 = vec2(y-uH.x, z-uH.z), h2 = vec2(y-uH.y, z-uH.z); float hd = min(length(h1), length(h2)), ra = uH.z+.045;
      if (ax > .5 && hd < ra) discard;
      float side = sm(abs(normalize(vN).z) < .97 ? 1. : 0., .1);
      if (ax > .5) trim = sm(ra+.045-hd, w);                  // skärmkant
      float nere = mix(.335, .42, smoothstep(1.5, 2.2, abs(y)))*(uH.z < .355 ? .945 : 1.17); if (uKind > .5) nere = .5;
      trim = max(trim, sm(nere-z, w)); matt = max(matt, trim); C = mix(C, vec3(.016, .0165, .018), trim);                                                                     // tröskel och stötfångare
      if (uKind < .5){
        float ov = step(vQ.y, .03);                                                                        // ovanför takkanten
        // sidorutor: under takkanten, över axellinjen
        float botten = .028+.13*smoothstep(uS.y+.75, uS.y, y), sr = sm(vQ.x-botten, w)*sm(vQ.y-.045, w)*band(uS.y, uS.x, y-(vQ.x-.1)*-.12, w*1.5)*step(.4, ax);
        float st = band(uD.y-.05, uD.y+.03, y, w); gl = max(gl, sr*(1.-st)); matt = max(matt, sr*st*.0); if (sr*st > .01){ C = mix(C, vec3(.006), sr*st); }
        float ram = sm(vQ.x-botten+.016, w)*sm(vQ.y-.03, w)*band(uS.y-.03, uS.x+.03, y-(vQ.x-.1)*-.12, w*1.5)*step(.4, ax)*(1.-sr); C = mix(C, vec3(.008), ram); // svart list runt rutorna
        // vindruta, glastak och bakruta
        float kant = -vQ.y+.012; float t = step(.66, vQ.z)*sm(kant, w);
        float br = ax/(.56+.0*y); float vr = band(uRu.y, uRu.x-.10*ax*ax, y, w), gt = band(uRb.x, uRu.z, y, w), bk = band(uRb.z+.05*ax*ax, uRb.y, y, w); gl = max(gl, t*max(vr, max(gt, bk))); C = mix(C, vec3(.004), t*band(uRb.y, uRu.x-.10*ax*ax, y, w));
        // springor: dörrar, huv, baklucka
        float sp = 0., sida = step(.45, ax)*step(vQ.x, botten)*step(nere+.02, z), lb = .0035+w*.7;
        sp = max(sp, sida*(1.-smoothstep(0., lb, abs(y-uD.x-.10*(z-.7))))); sp = max(sp, sida*(1.-smoothstep(0., lb, abs(y-uD.y)))); sp = max(sp, sida*(1.-smoothstep(0., lb, abs(y-uD.z-.30*smoothstep(.55, 1.05, z)+.30))));
        float hk = step(1.12, y)*step(y, 2.1); sp = max(sp, hk*step(vQ.y, .2)*(1.-smoothstep(0., lb, abs(ax-(.80-.09*(y-1.1)*(y-1.1)))))*step(.6, z));
        float bb = step(y, -2.02); sp = max(sp, bb*step(nere+.10, z)*step(z, 1.08)*(1.-smoothstep(0., lb, abs(ax-.64)))); sp = max(sp, bb*step(ax, .64)*(1.-smoothstep(0., lb, abs(z-nere-.10))));
        C *= 1.-.93*sp; tak = 1.-.8*sp;
        // handtag
        float ht = max(band(uD.y+.12, uD.y+.30, y, w), band(uD.z+.16, uD.z+.34, y, w))*band(-.115, -.088, vQ.x, w)*step(.5, ax); C = mix(C, C*.25+.004, ht);
        // strålkastare: smal kniv
        float fz = (uH.z < .355 ? .62 : .735)+.055*(ax-.45), fr = step(1.7, y)*band(fz, fz+.032+.03*(ax-.45), z, w)*band(.46, .84, ax, w); float fh = step(1.7, y)*band(fz-.018, fz+.062, z, w)*band(.43, .87, ax, w); C = mix(C, vec3(.008), fh*.95); em = max(em, fr); ec = mix(ec, vec3(1., .98, .94)*(.35+1.5*uLj), fr);
        float gr = step(2.0, y)*band(.34, .43, z, w)*sm(.62-ax, w); C = mix(C, vec3(.004), gr); matt = max(matt, gr);
        // bakljus: dubbla smala blad som viker runt hörnet
        float bz = uH.z < .355 ? .905 : 1.005, b0 = step(y, -1.93); float hus2 = b0*band(bz-.036, bz+.082, z, w)*sm(ax-.385, w); glod = b0*exp(-abs(z-bz-.02)*11.)*smoothstep(.15, .75, ax); C = mix(C, vec3(.01, .003, .003), hus2);
        float bl = b0*max(band(bz+.030, bz+.066, z, w)*sm(ax-.42, w), band(bz-.018, bz+.010, z, w)*sm(ax-.60, w)); em = max(em, bl); ec = mix(ec, vec3(1., .055, .045)*(1.05+2.2*uBr), bl);
        float rf = b0*band(nere+.035, nere+.055, z, w)*band(.48, .74, ax, w); C = mix(C, vec3(.25, .005, .008), rf);
        float df = step(y, -2.0)*step(z, nere-.045)*step(ax, .52); C = mix(C, vec3(.004), df*(.55+.45*smoothstep(.02, .0, abs(fract(ax/.13)-.5)*.13-.045)));
        C = mix(C, vec3(.10, .102, .108), step(y, -2.0)*band(nere-.052, nere-.038, z, w)*sm(.56-ax, w));
        float pl = uSk*step(y, -2.1)*band(nere+.16, nere+.275, z, w)*sm(.26-ax, w); C = mix(C, vec3(.62, .64, .66), pl); matt = max(matt, pl);
      } else {
        float t = step(.6, vQ.z); gl = max(gl, band(uRu.y, uRu.x, y, w)*step(vQ.y, .5)*step(1.42, z)*sm(.9-ax, w)*step(2.1, y));
        float si = step(.7, ax); gl = max(gl, si*band(1.62, 2.52+.0*z, y+(z-1.4)*.35, w)*band(1.38, 2.05, z, w)); gl = max(gl, si*band(-.55, .65, y, w)*band(1.45, 2.05, z, w)); gl = max(gl, si*band(-2.75, -1.75, y, w)*band(1.5, 2.05, z, w));
        float bk = step(y, -3.1); gl = max(gl, bk*sm(.55-ax, w)*band(1.5, 2.1, z, w));
        float li = band(.98, 1.2, z, w)*(1.-gl); C = mix(C, vec3(.03, .09, .22), li); li = band(1.23, 1.26, z, w); C = mix(C, vec3(.03, .09, .22), li);
        float sp = si*max(max(1.-smoothstep(0., .004+w, abs(y-1.45)), 1.-smoothstep(0., .004+w, abs(y-2.5)))*step(z, 2.1), band(-1.5, -1.5+.008, y, w)*0.); C *= 1.-.8*sp*step(.5, z);
        float lj = step(y, -3.05)*band(.95, 1.5, ax, w)*band(.72, 1.32, z, w); em = max(em, lj); ec = mix(ec, vec3(1., .06, .05)*(.7+1.5*uBr), lj);
        float fl = step(3., y)*band(.78, .93, z, w)*band(.5, .92, ax, w); em = max(em, fl); ec = mix(ec, vec3(1., .98, .94)*(.35+1.5*uLj), fl);
        float pl = step(y, -3.1)*band(.62, .74, z, w)*sm(.26-ax, w); C = mix(C, vec3(.62), pl);
        float lu = step(2.7, z)*max(band(-1.1, -.5, y, w)*sm(.3-ax, w), band(.5, 1.0, y, w)*sm(.25-ax, w)); C = mix(C, vec3(.5), lu*.6);
        float so = step(2.7, z)*band(-2.9, -1.5, y, w)*sm(.8-ax, w); C = mix(C, vec3(.01, .02, .05), so);
      }
    } else if (vK < 1.5) { }
    else if (vK < 2.5){ C = vec3(.011); matt = 1.; }
    else if (vK < 3.5){ C = vec3(.0025); matt = 1.; tak = .25; }
    else if (vK > 5.5){ C = vec3(.003); }
    else { // fälg med fem breda ekrar och mörka öppningar
      float q = vQ.z/uH.z, a = atan(vQ.y, vQ.x)+uRot+q*.55, k = abs(fract(a/6.28318*5.)-.5)*2., oppen = smoothstep(.56, .62, k+(.55-q)*.25)*smoothstep(.2, .26, q)*smoothstep(.70, .66, q);
      C = mix(vec3(.05, .052, .056), vec3(.003), oppen); float kl = smoothstep(.10, .0, abs(k-.52+(.55-q)*.25))*smoothstep(.24, .3, q)*smoothstep(.70, .62, q); C += kl*.09*(1.-oppen); matt = .55+.45*oppen; tak = 1.-.9*oppen;
    }
    vec3 R = reflect(-uV, N); float nv = max(dot(N, uV), 0.), fr = pow(1.-nv, 5.);
    float dif = .40+.52*max(dot(N, normalize(vec3(-.25, -.2, 1.))), 0.)+.22*max(N.z, 0.), ao = mix(.35, 1., smoothstep(.1, .75, z));
    vec3 lack = C*dif*ao+env(R)*(.075+.925*fr)*tak*mix(.55, 1., ao);
    vec3 glas = vec3(.006, .007, .009)+env(R)*(.07+.9*fr)*.95;
    vec3 mat = C*(dif*1.1)*ao+vec3(.018)*pow(max(dot(R, normalize(vec3(-.2, .1, 1.))), 0.), 6.)*tak+env(R)*fr*.10*tak;
    vec3 c = mix(mix(lack, mat, clamp(matt, 0., 1.)), glas, clamp(gl, 0., 1.)); c = mix(c, ec, em);
    c += vec3(1., .05, .035)*glod*(.035+.16*uBr)*(1.-em);
    if (vK < 1.5) c += vec3(.5, .56, .66)*uE*pow(1.-nv, 2.8)*.3*(1.-em)*(1.-.7*trim);                                                  // kantljus mot mörk bakgrund
    c = c*(1.+c*.12)/(1.+c*.55); c = pow(clamp(c, 0., 1.), vec3(1./2.2));
    float al = 1.; if (uSp > .5) al = .30*pow(clamp(1.-z/1.15, 0., 1.), 1.6); ut = vec4(c*al, al); }`;
  const VG = `#version 300 es
  in vec2 aP; uniform mat4 uM; uniform vec2 uB; out vec2 vU; void main(){ vU = aP*1.5; gl_Position = uM*vec4(aP*uB*1.5, .004, 1.); }`;
  const FG = `#version 300 es
  precision highp float; in vec2 vU; uniform vec2 uB; uniform float uA; out vec4 ut; void main(){ vec2 p = abs(vU)*uB, d = p-(uB-.55); float s = length(max(d, 0.))+min(max(d.x, d.y), 0.); float a = smoothstep(.62, -.25, s); ut = vec4(0., 0., 0., a*uA); }`;

  let gl = null, cv = null, P = null, G = null, U = {}, Ug = {}, plan = null, fel = false; const nat = {};
  function program(v, f, attr){ const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } attr.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; }
  function starta(){
    if (fel) return false; if (gl && !gl.isContextLost()) return true;
    try {
      cv = document.createElement('canvas'); gl = cv.getContext('webgl2', {alpha:true, antialias:true, premultipliedAlpha:true}); if (!gl) throw Error('WebGL2 saknas');
      for (const k in nat) delete nat[k];
      P = program(VS, FS, ['aP', 'aN', 'aQ']); G = program(VG, FG, ['aP']);
      for (const n of ['uM', 'uR', 'uSp', 'uC', 'uV', 'uH', 'uRu', 'uRb', 'uD', 'uS', 'uKind', 'uBr', 'uLj', 'uE', 'uStu', 'uRot', 'uSk']) U[n] = gl.getUniformLocation(P, n); for (const n of ['uM', 'uB', 'uA']) Ug[n] = gl.getUniformLocation(G, n);
      plan = gl.createVertexArray(); gl.bindVertexArray(plan); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      return true;
    } catch(e){ fel = true; Bil3D.fel = String(e.message || e); gl = null; return false; }
  }
  function natet(id){
    if (nat[id]) return nat[id]; const b = bygg(id), a = gl.createVertexArray(); gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.i, gl.STATIC_DRAW); return nat[id] = {a, n:b.i.length, s:b.s, L:b.L};
  }
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; };
  const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i+2), 16)/255)**2.2);
  /* Ritar bilen i en kvadrat på en vanlig 2D-canvas. vinkel: 0 = bakifrån. hojd: kamerans vinkel över marken i grader.
     En bil på L meter fyller kvadraten vid skala 1. */
  function rita(mal, o){
    if (!starta()) return false; const px = Math.max(2, Math.round(o.px*(o.skarp || 1))); if (cv.width !== px || cv.height !== px) cv.width = cv.height = px;
    const m = natet(o.modell in MODELL ? o.modell : 'suv'), s = m.s, rad = Math.PI/180, e = o.hojd*rad, a = (o.vinkel || 0)*rad, fov = (o.fov || 22)*rad, f = 1/Math.tan(fov/2), D = m.L*.60*f/(o.skala || 1), zc = o.mitt ?? s.hojd*.42;
    const n = .5, F = D+30, Pm = [f, 0, 0, 0, 0, f, 0, 0, 0, 0, (F+n)/(n-F), -1, 0, 0, 2*F*n/(n-F), 0], se = Math.sin(e), ce = Math.cos(e);
    // kamera bakom bilen: höger = x, upp på skärmen = framåt och uppåt
    const Vm = [1, 0, 0, 0, 0, se, -ce, 0, 0, ce, se, 0, 0, -ce*zc, -se*zc-D, 1], ca = Math.cos(a), sa = Math.sin(a), Rm = [ca, sa, 0, 0, -sa, ca, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], M = mul(mul(Pm, Vm), Rm), vd = [0, -ce, se];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    const bil = sp => { gl.useProgram(P); gl.bindVertexArray(m.a); gl.uniformMatrix4fv(U.uM, false, M); gl.uniform2f(U.uR, ca, sa); gl.uniform1f(U.uSp, sp); gl.uniform3fv(U.uC, lin(o.farg || '#0b0c0e')); gl.uniform3fv(U.uV, sp ? [0, -ce, -se] : vd);
      gl.uniform4f(U.uH, s.hjul[0], s.hjul[1], s.hjul[2], 0); gl.uniform3fv(U.uRu, s.rutor.slice(0, 3)); gl.uniform3fv(U.uRb, s.rutor.slice(3)); gl.uniform3fv(U.uD, s.dorr); gl.uniform2fv(U.uS, s.sida); gl.uniform1f(U.uKind, s.kind);
      gl.uniform1f(U.uBr, o.broms || 0); gl.uniform1f(U.uLj, o.ljus ?? 1); gl.uniform1f(U.uE, o.kant || 0); gl.uniform1f(U.uStu, o.studio ?? 1); gl.uniform1f(U.uRot, o.rull || 0); gl.uniform1f(U.uSk, o.skylt ?? 1); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
    if (o.spegel){ bil(1); gl.clear(gl.DEPTH_BUFFER_BIT); }
    if (o.skugga !== 0){ gl.useProgram(G); gl.bindVertexArray(plan); gl.depthMask(false); gl.uniformMatrix4fv(Ug.uM, false, M); gl.uniform2f(Ug.uB, s.bredd+.28, m.L/2+.22); gl.uniform1f(Ug.uA, o.skugga ?? .6); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); }
    bil(0); gl.bindVertexArray(null);
    const c = mal.getContext('2d'); if (o.rensa !== false) c.clearRect(0, 0, mal.width, mal.height); c.globalAlpha = o.alfa ?? 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const w = o.w || mal.width; c.drawImage(cv, 0, 0, px, px, o.x || 0, o.y || 0, w, w); c.globalAlpha = 1; return true;
  }
  return {rita, starta, MODELL, fel:null};
})();
