/* ANIMIRANI GRADIJENT U HERU: sopstveni WebGL šejder, bez spoljne biblioteke.
   Četiri boje sajta (noć, tamni kobalt, kobalt, uz magentu i tirkiz kao akcente) polako teku
   kroz izvijeno polje šuma. Jedno platno za ceo sajt seli se u hero aktivne stranice;
   svaka stranica ima svoj položaj u polju (OFF), a skrol ga blago pomera.
   Crta se u niskoj rezoluciji (preliv je mek, pa se ne vidi) i samo dok je hero na ekranu.
   Bez WebGL-a, uz prefers-reduced-motion ili uštedu podataka ostaje statičan CSS preliv iz sections.css. */
{
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;uniform float u_t;uniform float u_y;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.62+noise(p*2.07+vec2(13.1,7.7))*.38;}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res;
  vec2 p=vec2(uv.x*u_res.x/u_res.y*.55,uv.y*.55+u_y);
  float t=u_t*.045;
  /* izvijanje domena: boje se prelivaju umesto da klize */
  vec2 w=vec2(fbm(p*1.1+vec2(t,-t*.6)),fbm(p*1.1+vec2(5.2-t*.7,1.3+t)));
  vec2 q=p+(w-.5)*1.5;
  float a=fbm(q*.9+vec2(-t*.5,t*.3));
  float b=fbm(q*.8+vec2(7.3+t*.4,2.1-t*.2));
  float c=fbm(q*.7+vec2(3.1-t*.3,9.4+t*.35));
  vec3 night=vec3(.039,.059,.2),deep=vec3(.063,.102,.4),cob=vec3(.122,.231,.82),mag=vec3(.722,.094,.541),teal=vec3(.227,.722,.604);
  vec3 col=mix(deep,cob,smoothstep(.25,.75,a));
  col=mix(col,night,.42*smoothstep(.55,.2,b));
  col=mix(col,mag,.72*smoothstep(.56,.84,b)*smoothstep(.1,.75,1.-uv.y*.7));
  col=mix(col,teal,.62*smoothstep(.6,.86,c)*smoothstep(.15,.95,uv.x));
  gl_FragColor=vec4(col,1.);
}`;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const save=navigator.connection&&navigator.connection.saveData;
const small=matchMedia('(max-width: 42rem)').matches;
/* položaj svake stranice u polju boja, pa svaki hero izgleda malo drugačije */
const OFF={pocetna:0,program:1.7,registracija:3.9,predavaci:6.4,smestaj:8.8,arhiva:11.3,sponzorstvo:13.6,en:16.1,pravila:18.4};
/* follow: platno prati hero aktivne stranice; inače stoji u svom pojasu (canvas[data-grad] = položaj u polju) */
function mount(canvas,follow){
let gl=null;const U={};
function init(){
  try{
    gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl)return false;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    for(const n of ['u_res','u_t','u_y'])U[n]=gl.getUniformLocation(pr,n);
    return true;
  }catch(e){console.warn('Gradijent nije pokrenut, ostaje statičan preliv.',e);gl=null;return false}
}
if(init()){
  const SCALE=small?.25:.33;            /* udeo CSS piksela koji se stvarno crta */
  let host=canvas.parentElement,visible=false,raf=0,last=0,time=0,base=follow?0:+canvas.dataset.grad||0,off=base,tw=0,lost=false;
  function size(){
    const r=host.getBoundingClientRect(),w=Math.max(2,Math.round(r.width*SCALE)),h=Math.max(2,Math.round(r.height*SCALE));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  }
  function frame(now){
    raf=0;if(!visible||document.hidden||lost)return;
    time+=Math.min(.1,(now-last)/1000);last=now;
    gl.uniform2f(U.u_res,canvas.width,canvas.height);gl.uniform1f(U.u_t,time);gl.uniform1f(U.u_y,off-scrollY*.0009);
    gl.drawArrays(gl.TRIANGLES,0,3);
    raf=requestAnimationFrame(frame);
  }
  const play=()=>{if(raf||!visible||document.hidden||lost)return;size();last=performance.now();raf=requestAnimationFrame(frame);canvas.classList.add('is-live')};
  const pause=()=>{cancelAnimationFrame(raf);raf=0};
  /* posle prelaza gradijent „teče“ od položaja prethodne stranice do položaja nove */
  const flow=()=>{cancelAnimationFrame(tw);const from=base+Math.max(-1.2,Math.min(1.2,off-base)),t0=performance.now(),d=1800;
    const step=t=>{const p=Math.min(1,(t-t0)/d);off=from+(base-from)*(1-Math.pow(1-p,3));if(p<1)tw=requestAnimationFrame(step)};tw=requestAnimationFrame(step)};
  /* futer koji se otkriva uvek je „na ekranu“ (ispod sadržaja), pa se gleda da li je sadržaj već otklizao */
  const rev='gradReveal' in canvas.dataset,mainEl=document.getElementById('main');
  const seen=()=>{const r=host.getBoundingClientRect();return r.height>0&&r.top<innerHeight&&r.bottom>0&&(!document.documentElement.classList.contains('reveal')||mainEl.getBoundingClientRect().bottom<innerHeight)};
  const io=new IntersectionObserver(es=>{for(const e of es)if(e.target===host){visible=rev?seen():e.isIntersecting;visible?play():pause()}});
  io.observe(host);
  if(!follow&&window.ResizeObserver)new ResizeObserver(()=>{if(visible)size()}).observe(host);
  if(rev)addEventListener('scroll',()=>{const v=seen();if(v!==visible){visible=v;v?play():pause()}},{passive:true});
  document.addEventListener('visibilitychange',()=>document.hidden?pause():play());
  addEventListener('resize',()=>{if(visible)size()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;pause();canvas.classList.remove('is-live')});
  canvas.addEventListener('webglcontextrestored',()=>{lost=!init();play()});
  if(follow)document.addEventListener('view',e=>{
    const h=document.querySelector('.view:not([hidden]) .hero');
    if(!h)return;
    base=OFF[e.detail]||0;flow();
    if(h!==host){io.unobserve(host);host=h;h.prepend(canvas);io.observe(h)}
    visible=h.getBoundingClientRect().bottom>0;
    pause();play();
  });
  /* pojas van hera: njegova stranica može biti skrivena, pa se vidljivost proverava i pri promeni stranice */
  else document.addEventListener('view',()=>requestAnimationFrame(()=>{const r=host.getBoundingClientRect();visible=rev?seen():r.height>0&&r.top<innerHeight&&r.bottom>0;pause();play()}));
}
}
if(!calm&&!save){
  const main=document.getElementById('gradient');if(main)mount(main,true);
  for(const c of document.querySelectorAll('canvas[data-grad]'))mount(c,false);
}
}
