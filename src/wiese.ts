// Belebt das flache Esel-Bild: Der Esel nickt, kaut, wedelt mit dem Schweif und zuckt mit den Ohren,
// Gras und Blumen wiegen sich im Wind. Das Bild wird dazu in WebGL leicht verzogen, es gibt keine Einzelbilder.
// Alle Koordinaten sind Anteile des Bildes (0 bis 1, y nach unten).

/** Ein Körperteil, das sich um einen Drehpunkt bewegt. Wirkt innerhalb der Ellipse, am Rand weich auslaufend. */
export interface Gelenk { um: [number, number], mitte: [number, number], rx: number, ry: number, winkel: number, art: 'grasen' | 'nicken' | 'ohr' | 'schweif' }
/** Eine Pflanzengruppe. Der untere Rand der Ellipse steht fest, oben schwankt sie am stärksten. */
export interface Wind { mitte: [number, number], rx: number, ry: number, kraft?: number }
/** Der ganze Esel verlagert sein Gewicht vor und zurück. Die Hufe (fuss) bleiben stehen, Rücken und Kopf gehen mit. Das erste Gelenk ist der Kopf. */
export interface Leib { mitte: [number, number], rx: number, ry: number, fuss: number, weit: number }
export interface Szene { leib: Leib, gelenke: Gelenk[], wind: Wind[], atem?: { mitte: [number, number], rx: number, ry: number }, kauen?: { mitte: [number, number], r: number } }

const G = 6, W = 8
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
const FS = `precision mediump float;
varying vec2 v; uniform sampler2D bild; uniform float t, seite;
uniform vec4 gel[${G}]; uniform vec2 um[${G}]; uniform float wink[${G}];
uniform vec4 wind[${W}]; uniform float kraft[${W}];
uniform vec4 leib; uniform float fuss, schub;
uniform vec4 atem; uniform float zug; uniform vec3 kau; uniform float biss;
float in_(vec2 q, vec4 e){ vec2 d=(q-e.xy)/e.zw; return 1.-smoothstep(.45,1.,length(d)); }
void main(){
  vec2 q=v;
  for(int i=0;i<${G};i++){
    float w=in_(v,gel[i]); if(w<=0.) continue;
    float a=-wink[i]*w, c=cos(a), s=sin(a);
    vec2 d=(v-um[i])*vec2(seite,1.);
    q+=(vec2(c*d.x-s*d.y, s*d.x+c*d.y)-d)/vec2(seite,1.);
  }
  for(int i=0;i<${W};i++){
    float w=in_(v,wind[i]); if(w<=0.) continue;
    float hoch=clamp((wind[i].y+wind[i].w-v.y)/(2.*wind[i].w),0.,1.);
    float boe=sin(t*1.1+v.x*7.+float(i)*1.7)+.6*sin(t*.43+v.x*3.+float(i))+.25*sin(t*2.6+v.x*13.);
    q.x-=kraft[i]*w*hoch*hoch*boe;
  }
  float lw=1.-smoothstep(.7,1.,length((v-leib.xy)/leib.zw));
  q.x-=schub*lw*max(smoothstep(0.,1.,(fuss-v.y)/(leib.w*1.1)),in_(v,gel[0]));
  q.y-=(v.y-atem.y)*zug*in_(v,atem);
  q.y-=biss*in_(v,vec4(kau.xy,kau.z,kau.z*seite));
  gl_FragColor=texture2D(bild,q);
}`

/** Kurzer Ausschlag ab und zu, sonst Ruhe. */
const zucken = (t: number, takt: number, versatz: number) => { const x = ((t + versatz) % takt) / takt; return x < 0.12 ? Math.sin(x / 0.12 * Math.PI * 2) * (1 - x / 0.12) : 0 }

/** Startet die Bewegung auf der Leinwand. Gibt eine Funktion zum Beenden zurück, oder null, wenn WebGL fehlt. */
export function belebe(leinwand: HTMLCanvasElement, foto: HTMLImageElement, szene: Szene): (() => void) | null {
  const gl = leinwand.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()!
  for (const [art, quelle] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const sh = gl.createShader(art)!; gl.shaderSource(sh, quelle); gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null
    gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const ort = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(ort); gl.vertexAttribPointer(ort, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto) }
  catch { return null }
  for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w)
  const u = (n: string) => gl.getUniformLocation(prog, n)

  const gel = szene.gelenke.slice(0, G), wind = szene.wind.slice(0, W)
  const leer = (n: number, je: number) => new Float32Array(n * je)
  const gelF = leer(G, 4), umF = leer(G, 2), windF = leer(W, 4), kraftF = leer(W, 1)
  gel.forEach((g, i) => { gelF.set([...g.mitte, g.rx, g.ry], i * 4); umF.set(g.um, i * 2) })
  wind.forEach((w, i) => { windF.set([...w.mitte, w.rx, w.ry], i * 4); kraftF[i] = 0.011 * (w.kraft ?? 1) })
  gl.uniform4fv(u('gel[0]'), gelF); gl.uniform2fv(u('um[0]'), umF); gl.uniform4fv(u('wind[0]'), windF); gl.uniform1fv(u('kraft[0]'), kraftF)
  gl.uniform1f(u('seite'), foto.naturalWidth / foto.naturalHeight)
  const a = szene.atem; gl.uniform4f(u('atem'), a?.mitte[0] ?? 0, a?.mitte[1] ?? 0, a?.rx ?? 0.001, a?.ry ?? 0.001)
  const k = szene.kauen; gl.uniform3f(u('kau'), k?.mitte[0] ?? 0, k?.mitte[1] ?? 0, k?.r ?? 0.001)
  const l = szene.leib; gl.uniform4f(u('leib'), l.mitte[0], l.mitte[1], l.rx, l.ry); gl.uniform1f(u('fuss'), l.fuss)
  const uSchub = u('schub')
  const uT = u('t'), uWink = u('wink[0]'), uZug = u('zug'), uBiss = u('biss')
  const wink = leer(G, 1)

  let lauf = 0, zuletzt = 0
  const start = performance.now()
  function bild(jetzt: number) {
    lauf = requestAnimationFrame(bild)
    if (document.hidden || jetzt - zuletzt < 33) return // etwa 30 Bilder je Sekunde reichen
    zuletzt = jetzt
    const breite = Math.round(leinwand.clientWidth * Math.min(devicePixelRatio || 1, 2)), hoehe = Math.round(leinwand.clientHeight * Math.min(devicePixelRatio || 1, 2))
    if (!breite || !hoehe) return
    if (leinwand.width !== breite || leinwand.height !== hoehe) { leinwand.width = breite; leinwand.height = hoehe; gl!.viewport(0, 0, breite, hoehe) }
    const t = (jetzt - start) / 1000
    // Der Esel frisst ein paar Sekunden, hebt den Kopf ein Stück und kaut, dann frisst er weiter.
    const frisst = 0.5 + 0.5 * Math.sin(t * 0.6)
    gel.forEach((g, i) => {
      wink[i] = g.winkel * (
        g.art === 'grasen' ? -0.6 * (1 - frisst) + 0.25 * frisst * Math.sin(t * 2.1)
        : g.art === 'nicken' ? 0.6 * Math.sin(t * 0.5) + 0.4 * Math.sin(t * 0.23 + 1)
        : g.art === 'ohr' ? zucken(t, 4.1, i * 1.3)
        : 0.6 * Math.sin(t * 1.1) + 0.8 * zucken(t, 3.7, 1.5))
    })
    gl!.uniform1f(uT, t); gl!.uniform1fv(uWink, wink)
    // Ein gemächlicher Schritt nach vorn und wieder zurück, mit Pausen dazwischen.
    gl!.uniform1f(uSchub, l.weit * (Math.sin(t * 0.42) + 0.35 * Math.sin(t * 0.17 + 2)))
    gl!.uniform1f(uZug, 0.02 * Math.sin(t * 1.3))
    gl!.uniform1f(uBiss, k ? 0.005 * Math.sin(t * 8.5) * (0.35 + 0.65 * (1 - frisst)) : 0)
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4)
  }
  lauf = requestAnimationFrame(bild)
  return () => { cancelAnimationFrame(lauf); gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

/** Je Wachstumsstufe: was sich bewegt. */
export const SZENEN: Szene[] = [
  { // Junger Esel, steht
    leib: { mitte: [0.46, 0.55], rx: 0.25, ry: 0.34, fuss: 0.81, weit: 0.006 },
    gelenke: [
      { art: 'nicken', um: [0.43, 0.45], mitte: [0.335, 0.42], rx: 0.085, ry: 0.17, winkel: 0.04 },
      { art: 'ohr', um: [0.31, 0.37], mitte: [0.295, 0.31], rx: 0.035, ry: 0.075, winkel: 0.22 },
      { art: 'ohr', um: [0.355, 0.37], mitte: [0.36, 0.31], rx: 0.03, ry: 0.07, winkel: -0.22 },
      { art: 'schweif', um: [0.6, 0.46], mitte: [0.615, 0.55], rx: 0.04, ry: 0.1, winkel: 0.15 },
    ],
    atem: { mitte: [0.5, 0.5], rx: 0.1, ry: 0.075 },
    wind: [
      { mitte: [0.05, 0.8], rx: 0.13, ry: 0.19 }, { mitte: [0.93, 0.82], rx: 0.1, ry: 0.15 },
      { mitte: [0.25, 0.93], rx: 0.14, ry: 0.07, kraft: 0.7 }, { mitte: [0.72, 0.93], rx: 0.14, ry: 0.08, kraft: 0.7 }, { mitte: [0.5, 0.96], rx: 0.12, ry: 0.05, kraft: 0.6 },
    ],
  },
  { // Großer Esel, grast
    leib: { mitte: [0.45, 0.6], rx: 0.33, ry: 0.36, fuss: 0.87, weit: 0.013 },
    gelenke: [
      { art: 'grasen', um: [0.42, 0.47], mitte: [0.275, 0.7], rx: 0.115, ry: 0.24, winkel: 0.065 },
      { art: 'ohr', um: [0.265, 0.665], mitte: [0.232, 0.645], rx: 0.04, ry: 0.05, winkel: 0.22 },
      { art: 'schweif', um: [0.635, 0.335], mitte: [0.67, 0.42], rx: 0.05, ry: 0.11, winkel: 0.15 },
    ],
    atem: { mitte: [0.5, 0.42], rx: 0.13, ry: 0.1 },
    kauen: { mitte: [0.275, 0.85], r: 0.035 },
    wind: [
      { mitte: [0.05, 0.8], rx: 0.12, ry: 0.19 }, { mitte: [0.95, 0.78], rx: 0.1, ry: 0.2 },
      { mitte: [0.175, 0.87], rx: 0.04, ry: 0.07, kraft: 0.7 }, { mitte: [0.52, 0.91], rx: 0.06, ry: 0.07, kraft: 0.6 },
      { mitte: [0.78, 0.89], rx: 0.07, ry: 0.08, kraft: 0.6 }, { mitte: [0.13, 0.9], rx: 0.05, ry: 0.07, kraft: 0.6 },
    ],
  },
  { // Esel mit Satteltaschen
    leib: { mitte: [0.5, 0.5], rx: 0.42, ry: 0.5, fuss: 0.9, weit: 0.006 },
    gelenke: [
      { art: 'nicken', um: [0.4, 0.4], mitte: [0.235, 0.33], rx: 0.1, ry: 0.2, winkel: 0.03 },
      { art: 'ohr', um: [0.205, 0.2], mitte: [0.19, 0.115], rx: 0.04, ry: 0.085, winkel: 0.22 },
      { art: 'ohr', um: [0.255, 0.2], mitte: [0.255, 0.115], rx: 0.035, ry: 0.085, winkel: -0.22 },
      { art: 'schweif', um: [0.8, 0.42], mitte: [0.82, 0.57], rx: 0.04, ry: 0.13, winkel: 0.15 },
    ],
    wind: [
      { mitte: [0.08, 0.92], rx: 0.14, ry: 0.11 }, { mitte: [0.93, 0.85], rx: 0.09, ry: 0.14 },
      { mitte: [0.2, 0.92], rx: 0.05, ry: 0.07, kraft: 0.7 }, { mitte: [0.6, 0.96], rx: 0.07, ry: 0.06, kraft: 0.6 }, { mitte: [0.63, 0.83], rx: 0.03, ry: 0.04, kraft: 0.5 },
    ],
  },
  { // Esel mit Körben
    leib: { mitte: [0.5, 0.5], rx: 0.42, ry: 0.52, fuss: 0.93, weit: 0.006 },
    gelenke: [
      { art: 'nicken', um: [0.4, 0.4], mitte: [0.22, 0.33], rx: 0.1, ry: 0.2, winkel: 0.03 },
      { art: 'ohr', um: [0.2, 0.2], mitte: [0.185, 0.115], rx: 0.04, ry: 0.085, winkel: 0.22 },
      { art: 'ohr', um: [0.25, 0.2], mitte: [0.25, 0.115], rx: 0.035, ry: 0.085, winkel: -0.22 },
      { art: 'schweif', um: [0.815, 0.44], mitte: [0.828, 0.58], rx: 0.035, ry: 0.13, winkel: 0.15 },
    ],
    wind: [
      { mitte: [0.08, 0.92], rx: 0.13, ry: 0.1 }, { mitte: [0.95, 0.9], rx: 0.08, ry: 0.12 },
      { mitte: [0.61, 0.95], rx: 0.06, ry: 0.07, kraft: 0.7 }, { mitte: [0.605, 0.8], rx: 0.03, ry: 0.04, kraft: 0.5 }, { mitte: [0.2, 0.92], rx: 0.05, ry: 0.07, kraft: 0.6 },
    ],
  },
]
