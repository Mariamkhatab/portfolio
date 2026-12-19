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

let audio,noise,enabled=true,sources=new Set();
try{enabled=localStorage.getItem('pageSound')!=='off'}catch{}
function soundUI(){
 $('sound').setAttribute('aria-pressed',enabled);
 $('sound').title=enabled?'Mute page sounds':'Enable page sounds'
}
soundUI();
function unlock(){
 if(!enabled)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state!=='running')audio.resume().catch(()=>{});
 }catch{}
}
$('sound').onclick=()=>{
 enabled=!enabled;soundUI();
 if(enabled)unlock();else for(const src of sources)src.stop();
 try{localStorage.setItem('pageSound',enabled?'on':'off')}catch{}
};
document.addEventListener('pointerdown',unlock,{passive:true});
document.addEventListener('keydown',unlock);
function rustle(duration=.72){
 if(!enabled)return;unlock();if(!audio)return;
 // A short fingertip scrape, fluttering sheet and soft landing.
 if(!noise){
  noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 const t=audio.currentTime,rate=.94+Math.random()*.12;
 function layer(offset,length,lo,hi,volume){
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  const at=t+offset*duration,d=length*duration;
  src.buffer=noise;filter.type='bandpass';filter.Q.value=.84;
  filter.frequency.setValueAtTime(lo*rate,at);filter.frequency.exponentialRampToValueAtTime(hi*rate,at+d);
  gain.gain.setValueAtTime(0,at);
  for(const [f,v] of [[.1,.5],[.26,1],[.4,.56],[.52,.75],[.72,.32],[1,0]])
   gain.gain.linearRampToValueAtTime(v*volume,at+f*d);
  src.connect(filter).connect(gain).connect(audio.destination);
  sources.add(src);src.onended=()=>{sources.delete(src);gain.disconnect()};
  src.start(at,Math.random()*.2,d)
 }
 layer(0,.24,5100,2200,.065);layer(.09,.75,3200,620,.16);
 layer(.24,.56,750,240,.21);layer(.78,.19,1700,350,.13);layer(.83,.15,380,125,.27)
}
function go(n,animate=true,drag=null){
 finishTurn();
 $('spread').setAttribute('aria-pressed',spread);
 n=clamp(Math.round(n)||1,1,38);
 if(spread&&n!==1)n-=n%2;
 const before=book.offsetWidth/(pair?2:1);
 const old=[...book.children],forward=n>page,wasPair=pair,previous=page;
 const nextPair=spread&&n>1&&n<38;
 const sheets=nextPair?[leaf(n,"left"),leaf(n+1,"right")]:[leaf(n,"")];
 function commit(){
 page=n;pair=nextPair;scale=1;x=y=0;

 book.replaceChildren(...sheets);resize();
 $('section').textContent=title(n);$('counter').textContent=pad(n)+(pair?'–'+pad(n+1):'')+' / 38';
 range.value=n;range.style.setProperty('--at',(n-1)/37*100+'%');
 $('prev').disabled=n===1;$('next').disabled=n===38;
 if(location.hash!=='#'+n){try{history.replaceState(null,'','#'+n)}catch{}}
 preload();


 }
 if(!drag)commit();
 if(!animate||!old.length||previous===page&&!drag)return;
 if(!drag)rustle();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduced&&!drag)return;
 const W=main.clientWidth,H=main.clientHeight,dir=forward?1:-1;
 const ratio=2381/1684;
 const after=drag?Math.min((W-2*parseFloat(getComputedStyle($('prev')).left)-58)/(nextPair?2:1),W*.9/(nextPair?2:1),app.clientHeight*.9*ratio,(H-8)*ratio):book.offsetWidth/(nextPair?2:1);
 const face=old[forward&&wasPair?1:0],reverse=sheets[!forward&&nextPair?1:0];
 const left=forward?old[0]:sheets[0],right=forward?sheets.at(-1):old.at(-1);
 const hasLeft=forward?wasPair:nextPair,hasRight=forward?nextPair:wasPair;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),dpr=Math.min(devicePixelRatio,1.6);
 canvas.width=W*dpr;canvas.height=H*dpr;
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
 canvas.setAttribute('aria-hidden','true');
 let raf,begin,from=0,to=1,duration=840,holding=!!drag,bend=0;
 function finish(){
  if(finishTurn!==finish)return;
  if(holding)start=null;
  finishTurn=()=>{};cancelAnimationFrame(raf);canvas.remove();book.style.opacity='';
  main.classList.remove('grabbing')
 }
 finishTurn=finish;
 if(drag){
  drag.travel=(wasPair?before:before/2)+(nextPair?after:after/2);
  drag.move=(dx,dy)=>{
   from=clamp(-dx*dir/drag.travel,.001,.999);
   bend=clamp(-dy*drag.corner/(before/ratio),-.3,.72);
   cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)
  };
  drag.release=accept=>{
   holding=false;to=accept?1:0;begin=null;
   duration=260+480*Math.abs(to-from);
   if(accept){commit();rustle(duration/1000)}
   if(reduced)return finish();
   cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)
  }
 }
 function frame(now){
  if(W!==main.clientWidth||H!==main.clientHeight)return finish();
  begin??=now;
  const t=holding?0:Math.min(1,(now-begin)/duration);
  if(t===1)return finish();
  const k=t*t*(3-2*t),p=from+(to-from)*k;
  if(!holding)raf=requestAnimationFrame(frame);
  if(![face,reverse,hasLeft&&left,hasRight&&right].every(el=>!el||el.firstChild.naturalWidth)){
   if(holding)raf=requestAnimationFrame(frame);return
  }
  if(!canvas.isConnected){main.append(canvas);book.style.opacity='0'}
  const w=before+(after-before)*p,h=w/ratio,corner=drag?.corner||1;
  const spine=W/2+dir*w*.5*((nextPair?0:p)-(wasPair?0:1-p));
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.translate(spine,H/2);
  function sheet(el,side){
   ctx.drawImage(el.firstChild,side<0?-w:0,-h/2,w,h)
  }
  if(hasLeft)sheet(left,-1);
  if(hasRight)sheet(right,1);
  // The fold bisects the segment joining the resting corner to the pointer.
  // Constrain both distances to the binding so the paper cannot stretch.
  const lift=Math.sin(Math.PI*p);
  let u=w*(1-2*p),v=h*(drag?clamp(bend*(1-k)+.055*lift,.012*lift,.75):.29*lift);
  v=Math.min(v,Math.sqrt(Math.max(0,w*w-u*u)));
  const len=Math.hypot(w-u,v)||1,nx=dir*(w-u)/len,ny=corner*v/len;
  const mx=dir*(w+u)/2,my=corner*(h-v)/2;
  function unturned(){
   ctx.beginPath();ctx.moveTo(mx-ny*4*w,my+nx*4*w);ctx.lineTo(mx+ny*4*w,my-nx*4*w);
   ctx.lineTo(mx+ny*4*w-nx*4*w,my-nx*4*w-ny*4*w);ctx.lineTo(mx-ny*4*w-nx*4*w,my+nx*4*w-ny*4*w);ctx.closePath();ctx.clip()
  }
  ctx.save();unturned();sheet(face,dir);ctx.restore();
  const gutter=ctx.createLinearGradient(-w*.055,0,w*.055,0);
  gutter.addColorStop(0,'transparent');gutter.addColorStop(.5,'#24120433');gutter.addColorStop(1,'transparent');
  ctx.fillStyle=gutter;ctx.fillRect(-w*.055,-h/2,w*.11,h);
  ctx.save();unturned();
  // Reflect the printed reverse around the oblique crease.
  ctx.translate(mx,my);ctx.transform(1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny,0,0);
  ctx.translate(-mx,-my);ctx.scale(-1,1);
  ctx.shadowColor='rgba(20,12,5,'+.36*lift+')';ctx.shadowBlur=w*.045*dpr*lift;ctx.shadowOffsetX=-dir*w*.025*dpr*lift;
  sheet(reverse,-dir);ctx.shadowColor='transparent';
  ctx.beginPath();ctx.rect(dir>0?-w:0,-h/2,w,h);ctx.clip();
  const r=w*(.025+.28*lift),g=ctx.createLinearGradient(-mx,my,-mx-nx*r,my+ny*r);
  g.addColorStop(0,'#20160865');g.addColorStop(.12,'#60472a26');g.addColorStop(.35,'#fffdf449');
  g.addColorStop(.76,'#34220913');g.addColorStop(1,'#21160700');
  ctx.globalAlpha=Math.min(1,lift*5);ctx.fillStyle=g;ctx.fillRect(-w,-h/2,w*2,h);ctx.restore()
 }
 if(!drag)raf=requestAnimationFrame(frame)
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

function cornerAt(u,v){
 if(scale!==1)return;
 const w=book.offsetWidth,h=book.offsetHeight,dx=u-main.clientWidth/2,dy=v-main.clientHeight/2;
 const d=dx>0?1:-1;
 if(d>0?page===38:page===1)return;
 if(Math.abs(Math.abs(dx)-w/2)<Math.min(100,w*.2)&&Math.abs(Math.abs(dy)-h/2)<Math.min(86,h*.28))
  return {d,corner:dy>0?1:-1}
}
main.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('button,a'))return;
 finishTurn();
 const [u,v]=point(e);start={u,v,x,y,...cornerAt(u,v)};main.setPointerCapture(e.pointerId)
};
main.onpointermove=e=>{
 if(!e.isPrimary)return;
 const [u,v]=point(e);
 if(!start){main.style.cursor=cornerAt(u,v)?'grab':'';return}
 const dx=u-start.u,dy=v-start.v;
 if(scale>1){x=start.x+dx;y=start.y+dy;position();return}
 if(!start.d)return;
 if(!start.move&&-dx*start.d>4){
  main.classList.add('grabbing');
  go(page+(spread&&page!==1?2:1)*start.d,true,start)
 }
 start?.move?.(dx,dy)
};
function cancelDrag(){const prev=start;start=null;prev?.release?.(false)}
main.onpointercancel=cancelDrag;main.onlostpointercapture=cancelDrag;
window.addEventListener('blur',cancelDrag);
main.onpointerup=e=>{
 if(!start||!e.isPrimary)return;
 const [u,v]=point(e),dx=u-start.u,dy=v-start.v,drag=start;start=null;
 if(drag.release){drag.move(dx,dy);drag.release(-dx*drag.d>drag.travel*.29);return}
 if(scale>1){if(Math.hypot(dx,dy)<5)zoom();return}
 if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1);
 else if(Math.hypot(dx,dy)<8)turn(drag.d||(u<app.clientWidth*(pair?.5:.35)?-1:1))
};
addEventListener('hashchange',()=>go(+location.hash.slice(1),false));
go(+location.hash.slice(1),false);



