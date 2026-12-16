/* GALERIJA: carousel sa prethodnih kongresa. Traka se skroluje sama (dodir, točkić, tastatura),
   dugmad pomeraju za jednu sliku, mišem se može i vući. Bez automatskog listanja. */
{
const tr=document.getElementById('galTrack');
if(tr){
  const prev=document.getElementById('galPrev'),next=document.getElementById('galNext'),cnt=document.getElementById('galCount'),bar=document.getElementById('galBar');
  const items=[...tr.children],n=items.length,two=x=>String(x).padStart(2,'0');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const step=()=>items.length>1?items[1].offsetLeft-items[0].offsetLeft:tr.clientWidth;
  let raf=0;
  function sync(){
    raf=0;const max=tr.scrollWidth-tr.clientWidth,x=tr.scrollLeft;
    const i=Math.min(n-1,Math.round(x/step()));
    cnt.textContent=two((max>0&&x>=max-2?n-1:i)+1)+' / '+two(n);
    prev.disabled=x<=2;next.disabled=x>=max-2;
    bar.style.setProperty('--gp',max>0?Math.max(.08,x/max).toFixed(3):1);
  }
  const go=d=>tr.scrollBy({left:d*step(),behavior:calm.matches?'instant':'smooth'});
  prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));
  tr.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(sync)},{passive:true});
  tr.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
  /* vučenje mišem */
  let down=false,sx=0,sl=0,moved=false;
  tr.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;down=true;moved=false;sx=e.clientX;sl=tr.scrollLeft});
  addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(!moved&&Math.abs(dx)>4){moved=true;tr.classList.add('is-drag')}if(moved)tr.scrollLeft=sl-dx});
  addEventListener('pointerup',()=>{if(!down)return;down=false;if(moved){tr.classList.remove('is-drag');const i=Math.round(tr.scrollLeft/step());tr.scrollTo({left:i*step(),behavior:calm.matches?'instant':'smooth'})}});
  addEventListener('resize',sync);document.addEventListener('view',()=>requestAnimationFrame(sync));
  sync();
}
}
