/* Bat3D: egna ritade 3D-båtar för Boatspeed. Inga externa bibliotek.
   x = styrbord, y = föröver, z = uppåt, i meter. Vattenytan ligger på z = 0. */
window.Bat3D = (() => {
  const mix = (a, b, t) => a+(b-a)*t, PI = Math.PI;
  function kurva(p){ // mjuk monoton kurva genom [y, värde]
    p = [...p].sort((a, b) => a[0]-b[0]); const n = p.length, d = [], m = [];
    for (let i = 0; i < n-1; i++) d.push((p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n-1 ? d[n-2] : d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i]));
    return y => { if (y <= p[0][0]) return p[0][1]; if (y >= p[n-1][0]) return p[n-1][1]; let i = 0; while (y > p[i+1][0]) i++;
      const h = p[i+1][0]-p[i][0], t = (y-p[i][0])/h, a = t*t, b = a*t; return (2*b-3*a+1)*p[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*p[i+1][1]+(b-a)*h*m[i+1]; };
  }
  // Material: 0 skrov, 1 vit gelcoat, 2 teak, 3 glas, 4 svart, 5 krom, 6 dyna, 7 segel, 8 hytt med fönsterband, 9 inredning grå
  const MODELL = {
    day:{L:7.4, hojd:1.9, ram:1}, hytt:{L:8.8, hojd:3, ram:1.03}, segel:{L:9.6, hojd:12.4, ram:1.34}
  };
  function byggare(){
    const V = [], I = [], n0 = () => V.length/10;
    const P = (p, n, q, m) => { const l = Math.hypot(...n) || 1; V.push(p[0], p[1], p[2], n[0]/l, n[1]/l, n[2]/l, q[0], q[1], q[2], m); };
    // rutnät av punkter med uträknade normaler; ut = riktning som normalen ska peka åt (funktion av punkten)
    function yta(rader, m, ut, q){
      const R = rader.length, K = rader[0].length, b = n0(), g = (i, k) => rader[Math.max(0, Math.min(R-1, i))][Math.max(0, Math.min(K-1, k))];
      for (let i = 0; i < R; i++) for (let k = 0; k < K; k++){ const a = g(i+1, k), c = g(i-1, k), d = g(i, k+1), e = g(i, k-1), u = [a[0]-c[0], a[1]-c[1], a[2]-c[2]], v = [d[0]-e[0], d[1]-e[1], d[2]-e[2]], p = g(i, k);
        let n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]; const o = ut(p); if (Math.hypot(...n) < 1e-9) n = o; if (n[0]*o[0]+n[1]*o[1]+n[2]*o[2] < 0) n = n.map(x => -x); P(p, n, q ? q(i/(R-1), k/(K-1), p) : [0, 0, 0], m); }
      for (let i = 0; i < R-1; i++) for (let k = 0; k < K-1; k++){ const a = b+i*K+k; I.push(a, a+1, a+K, a+1, a+K+1, a+K); }
    }
    // rundad låda (superellipsoid). lut: skjuter överdelen bakåt, smal: smalnar av uppåt
    function lada(c, h, m, e = 5, o = {}){
      const A = 22, B = 44, b = n0(), f = (v, e) => Math.sign(v)*Math.pow(Math.abs(v), 2/e);
      for (let i = 0; i <= A; i++) for (let k = 0; k <= B; k++){ const a = -PI/2+PI*i/A, t = 2*PI*k/B, ca = f(Math.cos(a), e), sa = f(Math.sin(a), e), x = ca*f(Math.cos(t), e), y = ca*f(Math.sin(t), e), s = 1-(o.smal || 0)*(sa+1)/2, nn = v => Math.sign(v)*Math.pow(Math.abs(v), e-1);
        const py = c[1]+h[1]*y*(1-(o.smalY || 0)*(sa+1)/2)-(o.lut || 0)*(sa+1)/2*(o.lutFram ? (y+1)/2 : 1); P([c[0]+h[0]*x*s*(1-(o.for || 0)*Math.max(0, y)), py, c[2]+h[2]*sa], [nn(x)/h[0], nn(y)/h[1], nn(sa)/h[2]+(o.smal || 0)*.3*(Math.abs(x)+Math.abs(y))/h[2]*.3], [x, y, sa], m); }
      for (let i = 0; i < A; i++) for (let k = 0; k < B; k++){ const a = b+i*(B+1)+k; I.push(a, a+1, a+B+1, a+1, a+B+2, a+B+1); }
    }
    function ror(pts, r, m, K = 10){ const b = n0(), N = pts.length; pts.forEach((p, i) => { const a = pts[Math.max(0, i-1)], c = pts[Math.min(N-1, i+1)], t = [c[0]-a[0], c[1]-a[1], c[2]-a[2]], l = Math.hypot(...t), T = t.map(x => x/l), h = Math.abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1];
        let u = [T[1]*h[2]-T[2]*h[1], T[2]*h[0]-T[0]*h[2], T[0]*h[1]-T[1]*h[0]]; const ul = Math.hypot(...u); u = u.map(x => x/ul); const v = [T[1]*u[2]-T[2]*u[1], T[2]*u[0]-T[0]*u[2], T[0]*u[1]-T[1]*u[0]], R = typeof r === 'function' ? r(i/(N-1)) : r;
        for (let k = 0; k <= K; k++){ const w = 2*PI*k/K, n = [0, 1, 2].map(j => u[j]*Math.cos(w)+v[j]*Math.sin(w)); P([p[0]+n[0]*R, p[1]+n[1]*R, p[2]+n[2]*R], n, [0, 0, 0], m); } });
      for (let i = 0; i < N-1; i++) for (let k = 0; k < K; k++){ const a = b+i*(K+1)+k; I.push(a, a+1, a+K+1, a+1, a+K+2, a+K+1); } }
    return {V, I, yta, lada, ror};
  }
  const steg = (a, b, n) => Array.from({length:n+1}, (_, i) => a+(b-a)*i/n);
  function skrov(B, f, bak, fram, o = {}){ // f: ws, zs, wc, zc, zk som funktioner av y
    const ys = steg(0, 1, 70).map(t => mix(bak, fram, 1-Math.pow(1-t, 1.35)));
    for (const s of [1, -1]){
      B.yta(ys.map(y => steg(0, 1, 6).map(t => [s*mix(0, f.wc(y), t), y, mix(f.zk(y), f.zc(y), t)])), 0, () => [s*.5, 0, -1], (i, k, p) => [1, 0, 0]);
      B.yta(ys.map(y => steg(0, 1, 16).map(t => { const b = o.buk ?? .05, fl = (o.flare ?? .1)*Math.max(0, (y-fram*.25)/(fram*.75)); return [s*(mix(f.wc(y), f.ws(y), t)+(b*(1-fl*6)-fl)*4*t*(1-t)*Math.min(1, f.ws(y)*1.5)), y, mix(f.zc(y), f.zs(y), t)]; })), 0, p => [s, .3*(p[1] > 0 ? 1 : 0), -.1], (i, k) => [0, k, i]);
      B.ror(ys.filter((_, i) => i % 2 === 0).map(y => [s*(f.ws(y)+.012), y, f.zs(y)+.005]), .032, o.list ?? 4, 8);
    }
    const y = bak; B.yta(steg(-1, 1, 24).map(u => steg(0, 1, 10).map(t => { const a = Math.abs(u), w = f.ws(y), c = f.wc(y), zb = a*w < c ? mix(f.zk(y), f.zc(y), a*w/c) : mix(f.zc(y), f.zs(y), (a*w-c)/Math.max(.001, w-c)); return [u*w, y-.0, mix(zb, f.zs(y), t)]; })), 0, () => [0, -1, 0], (i, k) => [0, k, 0]);
    return ys;
  }
  const deckrad = (w, z, kr, n = 16) => y => steg(-1, 1, n).map(u => [u*w(y), y, z(y)+kr*(1-u*u)*Math.min(1, w(y))]);
  function bygg(id){
    const B = byggare();
    if (id === 'segel'){
      const f = {ws:kurva([[-4.7, 1.12], [-2.5, 1.5], [0, 1.6], [2, 1.32], [3.6, .7], [4.6, .14], [4.8, .02]]), zs:kurva([[-4.7, 1.02], [0, 1.05], [4.8, 1.36]]), wc:kurva([[-4.7, .7], [-2.5, 1.15], [0, 1.28], [2, .9], [3.6, .36], [4.5, .03], [4.8, 0]]), zc:kurva([[-4.7, .2], [0, -.1], [3, -.05], [4.5, .2], [4.8, 1.1]]), zk:kurva([[-4.7, .1], [0, -.5], [3, -.35], [4.5, .0], [4.8, 1.1]])};
      skrov(B, f, -4.7, 4.8, {buk:.10, flare:.0, list:5});
      B.yta(steg(-4.68, 4.72, 60).map(deckrad(y => Math.max(.01, f.ws(y)-.03), y => f.zs(y)+.01, .08)), 1, () => [0, 0, 1]);
      B.yta(steg(-4.5, -1.3, 12).map(deckrad(y => f.ws(y)*.62, y => f.zs(y)+.07, .05)), 2, () => [0, 0, 1]);            // teak i sittbrunnen
      B.lada([0, .75, 1.22], [1.02, 2.05, .34], 8, 4.5, {smal:.18, for:.35, smalY:.05}); B.lada([.78, -2.9, 1.2], [.24, 1.35, .2], 1, 6); B.lada([-.78, -2.9, 1.2], [.24, 1.35, .2], 1, 6);
      B.ror([[0, -3.7, 1.1], [0, -3.7, 1.65]], .04, 5); B.ror(steg(0, 2*PI, 28).map(a => [.5*Math.cos(a), -3.75, 1.62+.5*Math.sin(a)]), .022, 5, 6);
      B.ror([[0, 1.0, 1.4], [0, 1.0, 12.4]], .075, 5, 12); B.ror([[0, .95, 2.35], [.35, -3.1, 2.3]], .07, 5, 12);
      B.yta(steg(0, 1, 26).map(h => steg(0, 1, 18).map(t => { const le = 4.0*Math.pow(1-h, .82)+.12, y = .92-le*t, buk = .62*Math.sin(PI*Math.pow(t, .8))*(1-h*.55)+.35*t*(1-h*.2); return [buk, y, 2.5+9.7*h]; })), 7, () => [1, 0, .1], (i, k) => [i, k, 0]);
      B.yta(steg(0, 1, 26).map(h => steg(0, 1, 18).map(t => { const y0 = mix(4.55, 1.1, h), le = 3.9*(1-h)+.04, y = y0-le*t, buk = .75*Math.sin(PI*Math.pow(t, .75))*(1-h*.4)+.45*t*(1-h); return [buk, y, mix(1.5, 11.3, h)]; })), 7, () => [1, 0, .1], (i, k) => [i, k, 1]);
      B.ror([[0, 4.6, 1.4], [0, 1.05, 11.4]], .018, 5, 6); B.ror([[0, -4.6, 1.1], [0, 1, 12.3]], .015, 5, 6); for (const s of [1, -1]) B.ror([[s*1.5, .7, 1.1], [s*.05, 1, 10.5]], .014, 5, 6);
      for (const s of [1, -1]){ const st = steg(-4.4, 4.2, 8); st.forEach(y => B.ror([[s*(f.ws(y)-.08), y, f.zs(y)], [s*(f.ws(y)-.08), y, f.zs(y)+.6]], .014, 5, 6)); B.ror(steg(-4.4, 4.2, 30).map(y => [s*(f.ws(y)-.08), y, f.zs(y)+.6]), .01, 5, 6); }
    } else {
      const h = id === 'hytt', k = h ? 1.19 : 1, zl = h ? .22 : 0, Y = p => p.map(([y, v]) => [y*k, v]);
      const f = {ws:kurva(Y([[-3.6, 1.14], [-2, 1.25], [0, 1.27], [1.3, 1.14], [2.4, .78], [3.15, .36], [3.6, .03]]).map(([y, v]) => [y, v*(h ? 1.14 : 1)])), zs:kurva(Y([[-3.6, .8+zl], [0, .88+zl], [2, 1.05+zl], [3.6, 1.3+zl]])), wc:kurva(Y([[-3.6, 1.02], [0, 1.06], [1.4, .84], [2.5, .42], [3.2, .1], [3.6, 0]]).map(([y, v]) => [y, v*(h ? 1.12 : 1)])),
        zc:kurva(Y([[-3.6, .1], [0, .12], [1.5, .24], [2.6, .48], [3.25, .8], [3.6, 1.14+zl]])), zk:kurva(Y([[-3.6, -.35], [1.5, -.33], [2.5, -.1], [3.2, .4], [3.6, 1.14+zl]]))};
      skrov(B, f, -3.6*k, 3.6*k, {buk:.03, flare:.09});
      const br = h ? -.2 : .72*k, inn = .2, go = h ? .62 : .36, wi = y => f.ws(y)-inn;                                       // sittbrunnens främre kant
      B.yta(steg(br, 3.58*k, 44).map(deckrad(y => Math.max(.005, f.ws(y)-.01), y => f.zs(y)+.025, .09)), 1, () => [0, 0, 1]);
      for (const s of [1, -1]){ B.yta(steg(-3.58*k, br, 26).map(y => steg(0, 1, 5).map(t => [s*mix(f.ws(y)-.01, wi(y), t), y, f.zs(y)+.025+.03*Math.sin(PI*t)])), 1, () => [0, 0, 1]); B.yta(steg(-3.4*k, br, 20).map(y => steg(0, 1, 5).map(t => [s*wi(y), y, mix(f.zs(y)+.025, go, t)])), 9, () => [-s, 0, 0]); }
      B.yta([br, br-.001].map((y, i) => steg(-1, 1, 12).map(u => [u*wi(br), br, i ? go : f.zs(br)+.05])), 9, () => [0, -1, 0]);
      B.yta(steg(-3.5*k, br, 24).map(y => steg(-1, 1, 16).map(u => [u*wi(y), y, go+.005])), 2, () => [0, 0, 1]);
      B.lada([0, -3.48*k, mix(go, f.zs(-3.5), .5)+.05], [1.0*(h ? 1.1 : 1), .13, (f.zs(-3.5)-go)/2+.03], 1, 7);
      B.lada([0, -3.95*k, .36], [.98*(h ? 1.1 : 1), .36, .05], 2, 8);                                                       // badbrygga
      if (!h){
        const vr = (a, t) => { const u = a*1.95, w = 1.02, r = .78; return [Math.sin(u)*mix(w, w*.86, t), .72*k-.35+r*Math.cos(u)*(1-.0*t)-.34*t, f.zs(.7)+.06+.46*t]; };
        B.yta(steg(-1, 1, 44).map(a => steg(0, 1, 8).map(t => vr(a, t))), 3, p => [p[0], p[1]-.1, .4]); B.ror(steg(-1, 1, 44).map(a => vr(a, 1)), .02, 5, 8); B.ror(steg(-1, 1, 44).map(a => vr(a, 0)), .02, 4, 8);
        B.lada([.5, .42, .78], [.4, .24, .32], 1, 5, {smal:.15}); B.lada([-.5, .42, .74], [.38, .22, .28], 1, 5, {smal:.15}); B.ror(steg(0, 2*PI, 24).map(a => [.5+.17*Math.cos(a), .12-.05*Math.sin(a), .98+.16*Math.sin(a)]), .018, 4, 6);
        for (const x of [.5, -.5]){ B.lada([x, -.55, .58], [.29, .28, .17], 6, 5); B.lada([x, -.85, .92], [.28, .09, .3], 6, 5); }
        B.lada([0, -2.45, .6], [.92, .42, .2], 6, 7); B.lada([0, -2.95, .84], [.95, .14, .27], 6, 7); for (const s of [1, -1]) B.lada([s*.82, -1.75, .6], [.2, .5, .19], 6, 6);
        B.lada([0, 2.0, f.zs(2)+.13], [.36, .5, .035], 6, 6, {for:.35});
      } else {
        B.lada([0, .55, 1.72], [1.08, 1.75, .68], 8, 6, {smal:.13, lut:.25, lutFram:0, for:.16, smalY:.14}); B.lada([0, .05, 2.45], [1.06, 1.75, .06], 1, 7, {for:.12}); B.lada([0, -.2, 2.56], [.32, .2, .07], 4, 4); B.ror([[0, -.5, 2.5], [0, -.75, 3.1]], .03, 1, 8); B.lada([0, -.75, 3.08], [.3, .06, .03], 1, 4);
        for (const s of [1, -1]) B.ror([[s*1.02, -1.45, f.zs(-1.5)], [s*.98, -1.6, 2.44]], .035, 1, 8);
        B.lada([0, -3.2, .92], [1.1, .3, .28], 6, 7); B.lada([.95, -2.3, .88], [.24, .7, .24], 6, 6); B.lada([0, 2.75, f.zs(2.75)+.14], [.5, .7, .05], 6, 6, {for:.4});
      }
      const rk = steg(.9*k, 3.4*k, 20); for (const s of [1, -1]){ B.ror(rk.map(y => [s*Math.max(.02, f.ws(y)-.1), y, f.zs(y)+.34*Math.min(1, (y-.9*k)/.5)]), .018, 5, 8); [1.5, 2.3, 3.0].forEach(y => B.ror([[s*(f.ws(y*k)-.1), y*k, f.zs(y*k)], [s*(f.ws(y*k)-.1), y*k, f.zs(y*k)+.34]], .014, 5, 6)); }
      for (const x of h ? [.42, -.42] : [0]){ B.lada([x, -4.02*k, .98], [.25, .34, .3], 4, 4.5, {smal:.12, lut:.06}); B.lada([x, -4.0*k, .45], [.13, .2, .36], 4, 4); B.lada([x, -4.02*k, .80], [.252, .342, .025], 5, 4.5); }
      B.lada([0, 3.5*k, f.zs(3.5*k)+.04], [.05, .09, .03], 5, 4);
    }
    return {v:new Float32Array(B.V), i:new Uint32Array(B.I)};
  }

  const ENV = `
  float sm(float a, float w){ return smoothstep(-w, w, a); } float band(float a, float b, float x, float w){ return sm(x-a, w)*sm(b-x, w); }
  vec3 env(vec3 r){ float up = r.z; vec3 c = mix(vec3(.03, .05, .075), vec3(.16, .2, .26), smoothstep(-.12, .15, up)); c = mix(c, vec3(.34, .42, .54), smoothstep(.1, .9, up)*.8);
    if (up > .02){ vec2 p = r.xy/up; c += vec3(1.9, 1.95, 2.05)*sm(.24-abs(abs(p.x)-.55), .09)*sm(2.6-abs(p.y), .5); c += vec3(1.1, 1.15, 1.25)*sm(.3-abs(abs(p.x)-2.), .1)*sm(3.6-abs(p.y), .5); }
    c += vec3(.42, .5, .62)*band(.06, .3, r.z/max(.001, length(r.xy)), .06); return c; }`;
  const VS = `#version 300 es
  in vec3 aP, aN; in vec4 aQ; uniform mat4 uM; uniform mat3 uR; uniform float uSp; out vec3 vP, vN, vW, vQ; flat out float vK;
  void main(){ vP = aP; vQ = aQ.xyz; vK = aQ.w; vN = uR*aN; vW = uR*aP; vec3 w = vW; if (uSp > .5) w.z = -w.z; gl_Position = uM*vec4(w, 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vP, vN, vW, vQ; flat in float vK; out vec4 ut; uniform vec3 uC, uV, uAcc; uniform float uSp, uE, uLj, uSeg, uStu;
  ${ENV}
  void main(){
    if (vW.z < 0.) discard; float w = max(.002, length(fwidth(vP))*.55); vec3 N = normalize(vN); if (dot(N, uV) < 0.) N = vK > 6.5 && vK < 7.5 ? -N : normalize(N-1.02*dot(N, uV)*uV);
    vec3 C = vec3(.8); float glans = .05, al = 1., amb = .5, met = 0.; vec3 em = vec3(0.);
    if (vK < .5){ C = uC; glans = .07; float s = 1.-vQ.x; C = mix(C, vec3(.02, .025, .03), sm(.11-vP.z, w)*.9); float str = s*band(.62, .70, vQ.y, max(w*.8, .004))*uSeg; C = mix(C, uAcc, str); C = mix(C, uAcc, s*band(.73, .745, vQ.y, max(w*.8, .004))*uSeg); }
    else if (vK < 1.5) C = vec3(.78, .79, .80);
    else if (vK < 2.5){ float p = abs(fract(vP.x/.085)-.5)*.085; C = mix(vec3(.045, .035, .028), vec3(.36, .215, .115)*(.9+.16*sin(floor(vP.x/.085)*12.9+vP.y*3.)), smoothstep(.0385-w*.6, .0385-w*.6-.004, p)); glans = .025; }
    else if (vK < 3.5){ C = vec3(.012, .018, .024); glans = .14; al = .78; amb = .2; }
    else if (vK < 4.5){ C = vec3(.012); glans = .05; }
    else if (vK < 5.5){ C = vec3(.32); met = 1.; }
    else if (vK < 6.5){ C = mix(vec3(.62, .60, .56), vec3(.42, .40, .37), smoothstep(.02, .0, abs(fract(vP.x/.24)-.5)*.24-.0)*.7); glans = .012; }
    else if (vK < 7.5){ C = vec3(.84, .85, .87); glans = .0; amb = .68; float l = smoothstep(.012, .0, abs(fract(vQ.x*6.+vQ.y*.25)-.5)/6.); C *= 1.-.16*l; if (vQ.z < .5) C = mix(C, uAcc, band(.70, .76, vQ.x, .004)*.85); al = .97; }
    else if (vK < 8.5){ C = vec3(.78, .79, .80); float f = band(-.18, .74, vQ.z, .03)*(1.-step(.985, vQ.z)); float st = max(band(-.46, -.40, vQ.y, .01), band(.22, .28, vQ.y, .01))*step(.8, abs(vQ.x)); f *= 1.-st; f *= 1.-band(-.02, .02, vQ.x, .006)*step(.8, abs(vQ.y)); C = mix(C, vec3(.008, .012, .017), f); glans = mix(.05, .12, f); amb = mix(.5, .25, f); }
    else { C = vec3(.52, .53, .55); glans = .02; }
    vec3 R = reflect(-uV, N); float nv = max(dot(N, uV), 0.), fr = pow(1.-nv, 5.); vec3 L = normalize(vec3(-.45, -.35, 1.)); float d = max(dot(N, L), 0.), ao = mix(.5, 1., smoothstep(-.1, .7, vW.z));
    vec3 c = C*(amb+.62*d)*ao*mix(1., .2, met)+env(R)*(glans+(1.-glans)*fr*.75+met*.62)*mix(.6, 1., ao); c *= uStu;
    c += vec3(.55, .68, .85)*uE*pow(1.-nv, 2.8)*.25; c = c*(1.+c*.12)/(1.+c*.42); c = pow(clamp(c, 0., 1.), vec3(1./2.2)); if (uSp > .5) al *= .34*pow(clamp(1.-vW.z/2.6, 0., 1.), 1.4); ut = vec4(c*al, al); }`;
  // Vattenytan: svall, skum och skugga. uVat > 0 ger även ett riktigt vatten runt båten (startanimationen)
  const VG = `#version 300 es
  in vec2 aP; uniform mat4 uM; uniform mat3 uRz; uniform vec2 uB; out vec2 vU; void main(){ vU = aP*uB; gl_Position = uM*vec4(uRz*vec3(vU, 0.), 1.); }`;
  const FG = `#version 300 es
  precision highp float; in vec2 vU; out vec4 ut; uniform float uL, uBr, uF, uT, uVat, uSk; uniform vec3 uV2;
  ${ENV}
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1, 0)), f.x), mix(h(i+vec2(0, 1)), h(i+vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08; }
  void main(){ vec2 p = vU; vec3 c = vec3(0.); float a = 0.;
    if (uVat > 0.){ vec2 q = p*.8; float e = .06; float b = fbm(q+vec2(0., uT*.5))+.5*fbm(q*2.3-vec2(uT*.3, uT*.2)), bx = fbm(q+vec2(e, uT*.5))+.5*fbm(q*2.3+vec2(e*2.3, 0.)-vec2(uT*.3, uT*.2)), by = fbm(q+vec2(0., e+uT*.5))+.5*fbm(q*2.3+vec2(0., e*2.3)-vec2(uT*.3, uT*.2));
      vec3 N = normalize(vec3((b-bx)/e*.16, (b-by)/e*.16, 1.)), R = reflect(-uV2, N); float fr = .03+.97*pow(1.-max(dot(N, uV2), 0.), 4.); vec3 w = vec3(.004, .018, .032)+env(vec3(R.xy, abs(R.z)))*fr*.5; w = pow(w/(1.+w*.5), vec3(1./2.2)); float r = length(p)/(uL*1.75); float va = uVat*smoothstep(1., .25, r); c = w*va; a = va; }
    float hb = uBr*.92*(1.-smoothstep(uL*.05, uL*.5, p.y)*.9), iS = smoothstep(.5, -.1, max(abs(p.x)-hb, abs(p.y)-uL*.5)); float sk = iS*uSk; c *= 1.-sk; a = a+sk*(1.-a);
    float d = -p.y-uL*.42, v = uF; if (v > .01){ float br = hb*.5+.34*max(0., d)+.25, edge = abs(abs(p.x)-br), s = 0., nn = fbm(p*vec2(2.2, 1.1)+vec2(0., uT*2.2));
      if (d > 0.){ float f = exp(-d/(uL*(.35+1.05*v))); s += smoothstep(.55, .0, edge/(.35+.10*d))*f*(.45+nn)*1.1; s += smoothstep(1., .2, abs(p.x)/(hb*.85+.05*d))*exp(-d/(uL*(.25+.7*v)))*(.35+1.1*nn); }
      float bog = smoothstep(uL*.34, uL*.05, p.y)*smoothstep(.9, -.9, d), kant = abs(p.x)-(uBr*mix(1.06, .62, smoothstep(-uL*.1, uL*.36, p.y))); s += bog*smoothstep(.34, .0, abs(kant-.08))*(.35+nn)*.95;
      s = clamp(s*smoothstep(0., .35, v)*(.55+.5*v), 0., 1.)*smoothstep(1., .8, abs(p.y)/(uL*1.75)); c = c*(1.-s)+vec3(.95, .98, 1.)*s; a = a+s*(1.-a); }
    ut = vec4(c, a); }`;

  let gl = null, cv = null, P = null, G = null, U = {}, Ug = {}, plan = null, fel = false; const nat = {};
  function program(v, f, attr){ const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } attr.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; }
  function starta(){
    if (fel) return false; if (gl && !gl.isContextLost()) return true;
    try {
      cv = document.createElement('canvas'); gl = cv.getContext('webgl2', {alpha:true, antialias:true, premultipliedAlpha:true}); if (!gl) throw Error('WebGL2 saknas'); for (const k in nat) delete nat[k];
      P = program(VS, FS, ['aP', 'aN', 'aQ']); G = program(VG, FG, ['aP']);
      for (const n of ['uM', 'uR', 'uSp', 'uC', 'uV', 'uAcc', 'uE', 'uLj', 'uSeg', 'uStu']) U[n] = gl.getUniformLocation(P, n); for (const n of ['uM', 'uRz', 'uB', 'uL', 'uBr', 'uF', 'uT', 'uVat', 'uSk', 'uV2']) Ug[n] = gl.getUniformLocation(G, n);
      plan = gl.createVertexArray(); gl.bindVertexArray(plan); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return true;
    } catch(e){ fel = true; Bat3D.fel = String(e.message || e); gl = null; return false; }
  }
  function natet(id){ if (nat[id]) return nat[id]; const b = bygg(id), a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b.v, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.i, gl.STATIC_DRAW); return nat[id] = {a, n:b.i.length}; }
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; };
  const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i+2), 16)/255)**2.2);
  let tc = null; function tona(px){ tc = tc || document.createElement('canvas'); if (tc.width !== px) tc.width = tc.height = px; const c = tc.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, px, px); c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'destination-in'; for (const [x, y] of [[px, 0], [0, px]]){ const g = c.createLinearGradient(0, 0, x, y); g.addColorStop(0, '#0000'); g.addColorStop(.12, '#000'); g.addColorStop(x ? .88 : .78, '#000'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, px, px); } return tc; }
  /* Ritar båten i en kvadrat på en 2D-canvas. vinkel 0 = akterifrån, hojd = kamerans vinkel över vattnet, fart 0–1 ger svall och lyft i fören */
  function rita(mal, o){
    if (!starta()) return false; const px = Math.max(2, Math.round(o.px*(o.skarp || 1))); if (cv.width !== px || cv.height !== px) cv.width = cv.height = px;
    const id = o.modell in MODELL ? o.modell : 'day', s = MODELL[id], m = natet(id), r = PI/180, e = o.hojd*r, a = (o.vinkel || 0)*r, v = o.fart || 0, f = 1/Math.tan((o.fov || 22)*r/2), D = s.L*.62*s.ram*f/(o.skala || 1), zc = o.mitt ?? (id === 'segel' ? 4.2*Math.cos(e) : .5);
    const n = .5, F = D+60, Pm = [f, 0, 0, 0, 0, f, 0, 0, 0, 0, (F+n)/(n-F), -1, 0, 0, 2*F*n/(n-F), 0], se = Math.sin(e), ce = Math.cos(e), Vm = [1, 0, 0, 0, 0, se, -ce, 0, 0, ce, se, 0, 0, -ce*zc, -se*zc-D, 1], M = mul(Pm, Vm);
    const ca = Math.cos(a), sa = Math.sin(a), tr = ((id === 'segel' ? 0 : 4.2*Math.sin(Math.min(1, v*1.4)*PI*.75))+(o.stamp || 0))*r, kr = ((id === 'segel' ? 9*Math.min(1, v*2) : 0)+(o.rull || 0))*r, ct = Math.cos(tr), st = Math.sin(tr), ck = Math.cos(kr), sk = Math.sin(kr);
    const Rz = [ca, sa, 0, -sa, ca, 0, 0, 0, 1], m3 = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let q = 0; q < 3; q++) o[c*3+q] = A[q]*B[c*3]+A[3+q]*B[c*3+1]+A[6+q]*B[c*3+2]; return o; }, R = m3(Rz, m3([1, 0, 0, 0, ct, st, 0, -st, ct], [ck, 0, -sk, 0, 1, 0, sk, 0, ck])), vd = [0, -ce, se];
    gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    const bat = sp => { gl.useProgram(P); gl.bindVertexArray(m.a); gl.uniformMatrix4fv(U.uM, false, M); gl.uniformMatrix3fv(U.uR, false, R); gl.uniform1f(U.uSp, sp); gl.uniform3fv(U.uC, lin(o.farg || '#eceef0')); gl.uniform3fv(U.uAcc, lin(o.accent || '#1d6fe0')); gl.uniform3fv(U.uV, sp ? [0, -ce, -se] : vd); gl.uniform1f(U.uE, o.kant || 0); gl.uniform1f(U.uSeg, 1); gl.uniform1f(U.uStu, o.studio ?? 1); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
    const yta = (vat, sku, ska) => { gl.useProgram(G); gl.bindVertexArray(plan); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.uniformMatrix4fv(Ug.uM, false, M); gl.uniformMatrix3fv(Ug.uRz, false, Rz); gl.uniform2f(Ug.uB, s.L*1.8, s.L*1.8); gl.uniform1f(Ug.uL, s.L); gl.uniform1f(Ug.uBr, id === 'segel' ? 1.5 : id === 'hytt' ? 1.42 : 1.25); gl.uniform1f(Ug.uF, ska ? v : 0); gl.uniform1f(Ug.uT, o.tid || 0); gl.uniform1f(Ug.uVat, vat); gl.uniform1f(Ug.uSk, sku); gl.uniform3f(Ug.uV2, -ce*sa, -ce*ca, se); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); };
    if (o.vatten){ yta(o.vatten, 0, false); bat(1); gl.clear(gl.DEPTH_BUFFER_BIT); yta(0, .25, true); } else yta(0, o.skugga ?? .4, true);
    bat(0); gl.bindVertexArray(null); const kalla = o.mjuk ? tona(px) : cv;
    const c = mal.getContext('2d'); if (o.rensa !== false) c.clearRect(0, 0, mal.width, mal.height); c.globalAlpha = o.alfa ?? 1; c.imageSmoothingQuality = 'high'; const w = o.w || mal.width; c.drawImage(kalla, 0, 0, px, px, o.x || 0, o.y || 0, w, w); c.globalAlpha = 1; return true;
  }
  return {rita, starta, MODELL, fel:null};
})();
