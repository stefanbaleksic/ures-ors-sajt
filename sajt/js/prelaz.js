/* PRELAZ „PLIMA“ (mirna verzija)
   Tamnoplavi list u boji hero gradijenta podigne se odozdo, sa blago zatalasanom mekom ivicom
   i tankim kobaltnim pojasom ispred sebe. Na njemu se kratko pojavi naslov nove stranice,
   pa list ode naviše i otkrije stranicu. Jedna boja, bez šarenih slojeva.
   Crta se u WebGL fragment šejderu. Bez WebGL-a window.Prelaz nije upotrebljiv i shell.js koristi običnu zavesu. */
{
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform vec2 u_res;uniform float u_t;uniform float u_a;uniform float u_b;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res;float asp=u_res.x/u_res.y;vec2 P=vec2(uv.x*asp,uv.y);
  /* ivica: blag nagib i spor, širok talas */
  float wv=(fbm(vec2(P.x*.9,u_t*.22))-.5)*.11+(uv.x-.5)*.07;
  float y1=u_a*1.32-.16+wv, y2=u_b*1.36-.1+wv;
  float soft=.006;
  float on1=step(.0005,u_a),on2=step(.0005,u_b);
  float aN=smoothstep(-soft,soft,y1-uv.y)*on1*(1.-smoothstep(-soft,soft,y2-uv.y)*on2);
  float aC=smoothstep(-soft,soft,y1+.05-uv.y)*on1*(1.-smoothstep(-soft,soft,y2-.05-uv.y)*on2);
  vec3 cob=vec3(.122,.231,.82),deep=vec3(.063,.102,.4),night=vec3(.039,.059,.2);
  float N=fbm(P*1.3+vec2(0.,u_t*.12));
  vec3 nb=mix(night,deep,smoothstep(.2,.85,N));
  nb=mix(nb,cob,.22*smoothstep(.5,.9,fbm(P*1.1+3.7-u_t*.08)));
  float rim=(exp(-abs(y1-uv.y)*90.)*on1+exp(-abs(y2-uv.y)*90.)*on2)*.16;
  vec4 acc=vec4(mix(deep,cob,.55),1.)*aC*.9;
  vec3 col=nb+vec3(.56,.63,1.)*rim;
  acc=vec4(mix(acc.rgb,col,aN),max(acc.a,aN));
  acc.rgb+=(hash(gl_FragCoord.xy+fract(u_t)*91.)-.5)*.045*acc.a;
  gl_FragColor=vec4(clamp(acc.rgb,0.,1.),acc.a);
}`;
const root=document.createElement('div');root.className='veil veil--izvor';root.setAttribute('aria-hidden','true');
root.innerHTML='<canvas class="veil__gl"></canvas><div class="veil__t"><p class="veil__k"></p><p class="veil__h"></p><i class="veil__rule"></i></div>';
const cv=root.firstChild,kEl=root.querySelector('.veil__k'),hEl=root.querySelector('.veil__h'),rule=root.querySelector('.veil__rule'),tEl=root.querySelector('.veil__t');
let gl=null,U={},lost=false;
function init(){
  try{
    gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
    if(!gl)return false;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    for(const n of ['u_res','u_t','u_a','u_b'])U[n]=gl.getUniformLocation(pr,n);
    return true;
  }catch(e){console.warn('Prelaz: WebGL nije dostupan, ostaje obična zavesa.',e);gl=null;return false}
}
if(init()){
document.body.appendChild(root);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
cv.addEventListener('webglcontextrestored',()=>{lost=!init()});

const io3=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const clamp=x=>Math.max(0,Math.min(1,x));
const T={cover:520,hold:1360,open:640};
let W=0,H=0,A=0,B=0,t0=0,raf=0;
function size(){
  const d=Math.min(devicePixelRatio||1,innerWidth*innerHeight>1.6e6?1.25:1.75);
  W=Math.round(innerWidth*d);H=Math.round(innerHeight*d);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  gl.viewport(0,0,W,H);
}
function draw(){
  gl.uniform2f(U.u_res,W,H);gl.uniform1f(U.u_t,(performance.now()-t0)/1000);
  gl.uniform1f(U.u_a,A);gl.uniform1f(U.u_b,B);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
}
function phase(ms,f){return new Promise(done=>{const b=performance.now();(function tick(){const x=clamp((performance.now()-b)/ms);f(x);draw();if(x<1)raf=requestAnimationFrame(tick);else done()})()})}
function idle(ms){return new Promise(done=>{const b=performance.now();(function tick(){draw();if(performance.now()-b<ms)raf=requestAnimationFrame(tick);else done()})()})}

function setTitle(kicker,title){
  kEl.textContent=kicker;
  const words=title.split(' ');
  hEl.innerHTML=words.map((w,i)=>`<span class="veil__w${i&&i===words.length-1?' is-acc':''}"><span class="veil__c">${w}</span></span>`).join(' ');
  /* redni broj reči za kašnjenje animacije; preko CSSOM-a, jer CSP ne dozvoljava style="" */
  hEl.querySelectorAll('.veil__c').forEach((c,i)=>c.style.setProperty('--n',i));
}

window.Prelaz={
  get ok(){return !!gl&&!lost},
  /* kicker i naslov nove stranice; covered() se zove kad je ekran prekriven i tada se stranica menja */
  async run({kicker,title,covered,opening}){
    size();t0=performance.now();A=0;B=0;
    setTitle(kicker,title);
    root.classList.add('is-on');root.classList.remove('is-title','is-out');
    await phase(T.cover,x=>{A=io3(x)});
    covered();
    root.classList.add('is-title');
    await idle(T.hold);
    root.classList.add('is-out');opening&&opening();
    root.style.pointerEvents='none';
    await phase(T.open,x=>{B=x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2});
    root.classList.remove('is-on','is-title','is-out');root.style.pointerEvents='';
    gl.clear(gl.COLOR_BUFFER_BIT);
  },
  stop(){cancelAnimationFrame(raf);root.classList.remove('is-on','is-title','is-out');root.style.pointerEvents=''}
};
}
}
