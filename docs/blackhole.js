const SHADER = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 res,shift;
uniform float time,temp,bright,dop,yaw,el,dist,stepK;

float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);
}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.13+1.7;a*=.5;}return s;}

vec3 blackbody(float k){
  float t=clamp(k,1000.,40000.)/100.;
  vec3 c;
  c.r=t<=66.?1.:1.2929*pow(t-60.,-.1332);
  c.g=t<=66.?.3901*log(t)-.6318:1.1299*pow(t-60.,-.0755);
  c.b=t>=66.?1.:t<=19.?0.:.5432*log(t-10.)-1.1963;
  return pow(clamp(c,0.,1.),vec3(2.2));
}

vec3 stars(vec3 d){
  vec3 col=vec3(0);
  for(int l=0;l<3;l++){
    float S=60.*pow(2.1,float(l));
    vec3 p=d*S,i=floor(p);
    float h=hash(i+float(l)*31.);
    if(h>.9){
      vec3 o=vec3(hash(i+1.3),hash(i+7.1),hash(i+4.7))*.6+.2;
      float r=length(p-i-o);
      col+=blackbody(3000.+9000.*hash(i+9.2))*exp(-r*r*40.)*pow((h-.9)*10.,4.)*(3.-float(l)*.7);
    }
  }
  vec3 n=normalize(vec3(.35,1,.25));
  float band=exp(-pow(dot(d,n)*3.5,2.));
  float c=fbm(d*4.),dust=fbm(d*11.+5.);
  col+=band*pow(c,3.)*mix(vec3(.10,.13,.28),vec3(.30,.18,.16),fbm(d*2.+9.))*(1.-smoothstep(.4,.7,dust)*.85);
  col+=vec3(.012,.006,.028)*pow(fbm(d*2.3-3.),3.)*3.;
  return col;
}

float gas(float r,float a,float t){
  float w=sqrt(.5/(r*r*r));
  float b=a-w*t;
  vec3 q=vec3(cos(b)*2.5,sin(b)*2.5,r*2.2);
  float n=fbm(q+fbm(q*1.7)*.8);
  float fine=noise(vec3(cos(b)*7.,sin(b)*7.,r*9.));
  return n*.8+fine*.3;
}

void main(){
  vec2 uv=(gl_FragCoord.xy*2.-res)/min(res.x,res.y)-shift;
  float rl=-.12; uv=mat2(cos(rl),sin(rl),-sin(rl),cos(rl))*uv;
  vec3 p=dist*vec3(cos(el)*sin(yaw),sin(el),cos(el)*cos(yaw));
  vec3 f=-normalize(p),R=normalize(cross(f,vec3(0,1,0))),U=cross(R,f);
  vec3 d=normalize(f+(uv.x*R+uv.y*U)*.55);
  vec3 rh=normalize(p);
  float dr=dot(d,rh);
  vec3 v=rh*dr+(d-rh*dr)/sqrt(1.-1./dist);
  vec3 h=cross(p,v);
  float h2=dot(h,h),alpha=0.;
  vec3 col=vec3(0),acc=-1.5*h2*p/pow(dot(p,p),2.5);
  bool caught=false;
  for(int i=0;i<700;i++){
    float r=length(p);
    if(r<1.01){caught=true;break;}
    if(r>dist+15.&&dot(p,v)>0.)break;
    if(alpha>.99)break;
    float dt=clamp(stepK*(r-.6),.015,2.);
    vec3 old=p;
    v+=acc*dt*.5; p+=v*dt;
    acc=-1.5*h2*p/pow(dot(p,p),2.5);
    v+=acc*dt*.5;
    if(old.y*p.y<0.){
      vec3 x=mix(old,p,old.y/(old.y-p.y));
      float rr=length(x);
      if(rr>3.&&rr<14.){
        float a=atan(x.z,x.x);
        float T=time*5.,P=40.;
        float m=abs(mod(T,P)/P*2.-1.);
        float n=mix(gas(rr,a,mod(T,P)),gas(rr,a+2.4,mod(T+P*.5,P)),m);
        float tn=pow(rr/3.,-.75)*pow(max(1.-sqrt(3./rr),0.),.25)/.488;
        float g=1.;
        if(dop>.5){
          vec3 e=x/rr; float vr=dot(v,e);
          vec3 toCam=-normalize(e*vr+(v-e*vr)*sqrt(1.-1./rr));
          float beta=sqrt(.5/(rr-1.));
          vec3 orb=vec3(-e.z,0,e.x);
          g=sqrt(1.-beta*beta)/(1.-beta*dot(orb,toCam))*sqrt(1.-1./rr)/sqrt(1.-1./dist);
        }
        float edge=smoothstep(3.,3.35,rr)*(1.-smoothstep(8.,14.,rr));
        float dens=smoothstep(.25,.85,n);
        float op=clamp(edge*(.25+dens),0.,.96);
        vec3 em=blackbody(temp*tn*g)*pow(tn,2.5)*pow(g,4.)*(.12+2.2*dens*dens)*bright*2.2;
        em=mix(em,vec3(.16,.28,.9)*dot(em,vec3(.6))*2.,smoothstep(5.,11.,rr));
        col+=(1.-alpha)*em*op;
        alpha+=(1.-alpha)*op;
      }
    }
  }
  col=clamp(col*(2.51*col+.03)/(col*(2.43*col+.59)+.14),0.,1.);
  col=pow(col,vec3(1./2.2));
  float cover=caught?1.:max(alpha*.6,max(col.r,max(col.g,col.b)));
  O=vec4(col,cover);
}`

const cv = document.getElementById('sky')
const gl = cv.getContext('webgl2')

if (gl) {
  const program = gl.createProgram()
  const vertex = '#version 300 es\nvoid main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}'
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, SHADER]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  gl.useProgram(program)

  const u = (name) => gl.getUniformLocation(program, name)
  for (const [k, v] of Object.entries({ temp: 8500, bright: 1.15, dop: 1, yaw: 0, el: 0.14, dist: 30, stepK: 0.06 })) gl.uniform1f(u(k), v)
  const res = u('res')
  const shift = u('shift')
  const time = u('time')

  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = true
  let last = 0
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv)

  const draw = (now) => {
    requestAnimationFrame(draw)
    if (!visible || now - last < 32) return
    const scale = Math.min(devicePixelRatio, 1)
    const w = (cv.clientWidth * scale) | 0
    const h = (cv.clientHeight * scale) | 0
    const resized = cv.width !== w || cv.height !== h
    if (still.matches && !resized) return
    last = now
    if (resized) {
      cv.width = w
      cv.height = h
      gl.viewport(0, 0, w, h)
    }
    const wide = w / scale > 800
    gl.uniform2f(res, w, h)
    gl.uniform2f(shift, wide ? (w / Math.min(w, h)) * 0.42 : 0, wide ? 0 : 0.55)
    gl.uniform1f(time, now / 1000)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  requestAnimationFrame(draw)
}
