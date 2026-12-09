import { useEffect, useRef } from 'react'

// The slow blue light behind the glass: a small fragment shader on a fixed canvas.
// `preserveDrawingBuffer` keeps the picture readable, so the glass can bend it.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
const FS = `precision highp float;uniform vec2 r;uniform float t;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){return n(p)*.62+n(p*2.03+7.1)*.27+n(p*4.1+3.3)*.11;}
void main(){vec2 uv=gl_FragCoord.xy/r.y*1.25;float s=t*.045;
vec2 q=vec2(fb(uv*.8+vec2(s,-s*.7)),fb(uv*.8+vec2(5.2-s*.8,1.3+s*.6)));
vec2 w=vec2(fb(uv*.6+2.2*q+vec2(1.7,9.2)+s*.5),fb(uv*.6+2.2*q+vec2(8.3,2.8)-s*.4));
float f=fb(uv*.55+1.9*w+vec2(s*.3,-s*.25));
float I=0.;float d=f-.575;I+=smoothstep(-.06,0.,d)*exp(-d*10.);d=f-.34;I+=.5*smoothstep(0.,-.06,d)*exp(d*11.);
float m=n(uv*.45+vec2(-s,s*.8)+w);
vec3 c=mix(vec3(.07,.09,.85),vec3(.16,.42,1.),smoothstep(.3,.75,m));c=mix(c,vec3(.25,.7,1.),smoothstep(.55,.2,q.x)*.35);
vec3 o=c*I*.6+vec3(.6,.85,1.)*pow(I,5.)*.1;
o+=(h(gl_FragCoord.xy+fract(t))-.5)*.01;
gl_FragColor=vec4(max(o,0.),1.);}`

export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true })
    if (!canvas || !gl) return
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source)
      gl.compileShader(s)
      return s
    }
    const program = gl.createProgram()!
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VS))
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(program, 'a')
    gl.enableVertexAttribArray(a)
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
    const ur = gl.getUniformLocation(program, 'r')
    const ut = gl.getUniformLocation(program, 't')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = 0
    let last = 0
    const frame = (now: number) => {
      if (!still) raf = requestAnimationFrame(frame)
      if (now - last < 40) return
      last = now
      const k = Math.min(1, 720 / canvas.clientWidth)
      const w = Math.max(1, Math.round(canvas.clientWidth * k))
      const hgt = Math.max(1, Math.round(canvas.clientHeight * k))
      if (canvas.width !== w || canvas.height !== hgt) {
        canvas.width = w
        canvas.height = hgt
        gl.viewport(0, 0, w, hgt)
      }
      gl.uniform2f(ur, w, hgt)
      gl.uniform1f(ut, 20 + (now - start) / 1000)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
}
