const $=id=>document.getElementById(id), app=$('app'), main=document.querySelector('main'), book=$('book'), range=$('range'),drawer=$('drawer');
const names=['Cover','Profile','Selected works','Between the Rivers','Odyssey','RESTO','AFTER US','Thank you'];
const title=n=>names[n<4?n-1:n<12?3:n<22?4:n<30?5:n<38?6:7];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pad=n=>String(n).padStart(2,'0');
let page=1,spread=true,scale=1,x=0,y=0,start=null,pair=false;
const portrait=()=>matchMedia('(orientation:portrait)').matches;
function position(){
 const limitX=Math.max(0,(book.offsetWidth*scale-main.clientWidth)/2);
 const limitY=Math.max(0,(book.offsetHeight*scale-main.clientHeight)/2);
 x=clamp(x,-limitX,limitX);y=clamp(y,-limitY,limitY);
 book.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
 $('zoom').setAttribute('aria-pressed',scale>1);
}
function resize(){
 const ratio=2381/1684*(pair?2:1);
 const w=Math.min(app.clientWidth*.90,app.clientWidth-2*parseFloat(getComputedStyle($('prev')).left)-58,app.clientHeight*.90*ratio,(main.clientHeight-8)*ratio);
 book.style.width=w+'px';book.style.height=w/ratio+'px';position()
}
new ResizeObserver(resize).observe(main);
// Only retain a small window of decoded pages. A thumbnail fills in during jumps.
const cache=new Map();
const urlFor=k=>window.photos?.[k]||'pages/'+k+'.webp';
function request(k,priority='high'){
 if(cache.has(k)){
  const rec=cache.get(k);cache.delete(k);cache.set(k,rec);
  if(priority==='high')rec.img.fetchPriority='high';
  return rec
 }
 const img=new Image();img.fetchPriority=priority;img.decoding='async';
 const rec={img,ready:false};cache.set(k,rec);
 img.src=urlFor(k);
 rec.done=img.decode().then(()=>rec.ready=true).catch(()=>{cache.delete(k);return false});
 while(cache.size>10)cache.delete(cache.keys().next().value);
 return rec
}
function paint(el,n,large=false){
 const k=(large?'':'m')+n,rec=request(k);
 el.dataset.key=k;
 const swap=()=>{
  if(el.dataset.key!==k||!rec.ready)return;
  const old=el.firstChild;
  if(old===rec.img)return;
  rec.img.alt=old.alt;old.replaceWith(rec.img)
 };
 if(rec.ready)swap();else rec.done.then(ok=>{
  if(ok)swap();else if(!large&&el.isConnected&&el.dataset.key===k)paint(el,n,true)
 })
}
let ahead,finishTurn=()=>{};
function preload(){
 clearTimeout(ahead);
 ahead=setTimeout(()=>{
  const order=pair?[page+2,page+3,page-1,page-2]:[page+1,page-1,page+2];
  for(const n of order)if(n>=1&&n<=38)request('m'+n,'low')
 },140)
}
function previews(){
 for(const img of document.querySelectorAll('img[data-thumb]'))img.srcForPreview?.()
}
window.addEventListener('previews',previews);
function preview(img,n){
 img.dataset.thumb=n;
 img.srcForPreview=()=>{if(window.previews?.[n]){img.src=window.previews[n];delete img.dataset.thumb;delete img.srcForPreview}};
 img.srcForPreview()
}
function leaf(n,side){
 const el=document.createElement('div'),img=new Image();
 el.className='leaf '+side;el.style.width=side?'50%':'100%';el.style.left=side==='right'?'50%':'0';
 img.alt=title(n)+' · Page '+n;el.dataset.page=n;el.append(img);preview(img,n);paint(el,n);
 function link(label,url,l,t,w,h){
 const a=document.createElement('a');a.title=label;a.setAttribute('aria-label',label);
 a.style.cssText='left:'+l+'%;top:'+t+'%;width:'+w+'%;height:'+h+'%';
 if(typeof url==='number'){a.href='#'+url;a.onclick=e=>{e.preventDefault();go(url,false)}}
 else{a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
 el.append(a)
 }
 if(n===3)[4,12,22,30].forEach((p,i)=>link(title(p),p,5,27+i*15.6,90,15));
 if(n===5){
 link('Read research paper','https://drive.google.com/file/d/13vJWoG0qaneMkd6IqknReYfMO_ONBVtf/view?usp=sharing',24,85.4,11.5,2.9);
 link('View site analysis','https://drive.google.com/file/d/1ig2Z6ee-5LW_igkal0t1ppCXXs9OSBUC/view?usp=sharing',36.3,85.4,11.5,2.9)
 }
 if(n===38)link('Email Mariam Khatab','mailto:mariamkhatabb0@gmail.com',32,89,36,6)
 return el
}
function go(n,animate=true){
 finishTurn();
 $('spread').setAttribute('aria-pressed',spread);
 n=clamp(Math.round(n)||1,1,38);
 if(spread&&n!==1)n-=n%2;
 const before=book.offsetWidth/(pair?2:1);
 const old=[...book.children],forward=n>page,wasPair=pair,previous=page;
 page=n;pair=spread&&n>1&&n<38;scale=1;x=y=0;
 const sheets=pair?[leaf(n,'left'),leaf(n+1,'right')]:[leaf(n,'')];
 book.replaceChildren(...sheets);resize();
 $('section').textContent=title(n);$('counter').textContent=pad(n)+(pair?'–'+pad(n+1):'')+' / 38';
 range.value=n;range.style.setProperty('--at',(n-1)/37*100+'%');
 $('prev').disabled=n===1;$('next').disabled=n===38;
 if(location.hash!=='#'+n){try{history.replaceState(null,'','#'+n)}catch{}}
 preload();

 if(!animate||!old.length||previous===page||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const after=book.offsetWidth/(pair?2:1);
 const face=old[forward&&wasPair?1:0],reverse=sheets[!forward&&pair?1:0];
 const left=forward?old[0]:sheets[0],right=forward?sheets.at(-1):old.at(-1);
 const hasLeft=forward?wasPair:pair,hasRight=forward?pair:wasPair;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const W=main.clientWidth,H=main.clientHeight,dpr=Math.min(devicePixelRatio,1.6);
 canvas.width=W*dpr;canvas.height=H*dpr;
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
 canvas.setAttribute('aria-hidden','true');
 let raf,begin;
 function finish(){
  if(finishTurn!==finish)return;
  finishTurn=()=>{};cancelAnimationFrame(raf);canvas.remove();book.style.opacity='';
 }
 finishTurn=finish;
 const ready=img=>img.complete&&img.naturalWidth;
 function frame(now){
  if(W!==main.clientWidth||H!==main.clientHeight)return finish();
  begin??=now;
  const t=Math.min(1,(now-begin)/840);
  if(t===1)return finish();
  raf=requestAnimationFrame(frame);
  if(![face,reverse,hasLeft&&left,hasRight&&right].every(el=>!el||ready(el.firstChild)))return;
  if(!canvas.isConnected){main.append(canvas);book.style.opacity='0'}
  const p=t*t*(3-2*t),a=Math.PI*p,lift=Math.sin(a),dir=forward?1:-1;
  const w=before+(after-before)*p,h=w*1684/2381;
  const spine=W/2+dir*w*.5*((pair?0:p)-(wasPair?0:1-p));
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.translate(spine,H/2);
  function base(el,side){
   const x=side<0?-w:0;
   ctx.drawImage(el.firstChild,x,-h/2,w,h);
   const g=ctx.createLinearGradient(0,0,side*w*(.07+.56*lift),0);
   g.addColorStop(0,'rgba(22,13,6,'+(.18+.24*lift)+')');
   g.addColorStop(.35,'rgba(30,18,7,'+(.05+.13*lift)+')');
   g.addColorStop(1,'rgba(30,18,7,0)');ctx.fillStyle=g;ctx.fillRect(x,-h/2,w,h);
  }
  if(hasLeft)base(left,-1);
  if(hasRight)base(right,1);
  // Integrate a curved sheet from spine to fore-edge. Each strip samples
  // either the front or the back according to its local surface angle.
  const count=96;
  let x=0,z=0;
  for(let i=0;i<count;i++){
   const s=(i+.5)/count,angle=a+lift*(.56-1.24*s);
   const nx=x+dir*w*Math.cos(angle)/count,nz=z+Math.sin(angle)/count;
   const back=angle>Math.PI/2,img=(back?reverse:face).firstChild;
   const sx=(dir<0)!==back?count-1-i:i;
   const snap=v=>Math.round((v+spine)*dpr)/dpr-spine;
   const X=Math.min(snap(x),snap(nx)),width=Math.abs(snap(nx)-snap(x));
   if(!width){x=nx;z=nz;continue}
   const height=h*(1+.115*nz),top=-height/2-h*.034*nz;
   ctx.drawImage(img,sx*img.naturalWidth/count,0,img.naturalWidth/count,img.naturalHeight,X,top,width,height);
   const shade=lift*(.24*Math.sin(angle)+.13*(1-s)-.31*Math.exp(-Math.pow((s-.78)/.21,2)));
   ctx.fillStyle=shade<0?'#fff9ed':'#21180f';ctx.globalAlpha=Math.abs(shade);
   ctx.fillRect(X,top,width,height);ctx.globalAlpha=1;
   if(i===count-1&&Math.abs(nx)<w&&lift>.01){
    const end=nx+dir*Math.sign(Math.cos(angle))*Math.min(w-Math.abs(nx),w*.14*lift);
    const shadow=ctx.createLinearGradient(nx,0,end,0);
    shadow.addColorStop(0,'rgba(28,18,8,'+.24*lift+')');shadow.addColorStop(1,'rgba(28,18,8,0)');
    ctx.fillStyle=shadow;ctx.fillRect(nx,-h/2,end-nx,h);
   }
   x=nx;z=nz;
  }
 }
 raf=requestAnimationFrame(frame);
}
function turn(d){go(page+(spread&&page!==1?2:1)*d)}
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
$('spread').onclick=()=>{spread=!spread;go(page,false)};
range.oninput=()=>{if(+range.value!==page)go(+range.value,false)};
function zoom(){finishTurn();scale=scale===1?2.35:1;x=y=0;position();if(scale>1)for(const el of book.children)paint(el,+el.dataset.page,true)}
$('zoom').onclick=zoom;
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await app.requestFullscreen()}catch{$('full').hidden=true}};
function menu(open){
 drawer.hidden=!open;main.inert=open;document.querySelector('footer').inert=open;
 if(!open){$('menu').focus();return}
 const grid=$('grid');grid.replaceChildren();
 for(let i=1;i<=38;i++){
 const b=document.createElement('button'),im=new Image();preview(im,i);im.alt='';b.append(im,pad(i)+'  '+title(i));
 b.onclick=()=>{menu(false);go(i,false)};if(i===page||(pair&&i===page+1))b.setAttribute('aria-current','page');grid.append(b)
 }
 $('close').focus();grid.children[page-1].scrollIntoView({block:'center'})
}
$('menu').onclick=()=>{finishTurn();menu(true)};$('close').onclick=()=>menu(false);
document.onkeydown=e=>{
 if(e.key==='Escape'){if(!drawer.hidden)menu(false);else if(scale>1)zoom();return}
 if(!drawer.hidden||e.target===range||e.ctrlKey||e.altKey||e.metaKey)return;
 if(['ArrowRight','PageDown'].includes(e.key))turn(1);
 if(['ArrowLeft','PageUp'].includes(e.key))turn(-1);
 if(e.key==='Home')go(1,false);if(e.key==='End')go(38,false)
};
function point(e){return portrait()?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY]}
main.onpointerdown=e=>{
 if(!e.isPrimary||e.target.closest('button,a'))return;
 const [u,v]=point(e);start={u,v,x,y};main.setPointerCapture(e.pointerId)
};
main.onpointermove=e=>{
 if(!start||!e.isPrimary||scale===1)return;const [u,v]=point(e);
 x=start.x+u-start.u;y=start.y+v-start.v;position()
};
main.onpointercancel=()=>start=null;
main.onpointerup=e=>{
 if(!start||!e.isPrimary)return;
 const [u,v]=point(e),dx=u-start.u,dy=v-start.v;start=null;
 if(scale>1){if(Math.hypot(dx,dy)<5)zoom();return}
 if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);
 else if(Math.hypot(dx,dy)<8)turn(u<app.clientWidth*(pair?.5:.35)?-1:1)
};
addEventListener('hashchange',()=>go(+location.hash.slice(1),false));
go(+location.hash.slice(1),false);



