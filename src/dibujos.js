/* ---------- Dibujos ----------
   Cada dibujo guarda puntos {t: segundos, p: precio}, así se mantiene al cambiar de temporalidad. */
const ico=d=>`<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">${d}</svg>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="2.2"/>`;
const TOOLS={
  text:{name:'Texto',n:1,icon:ico('<path d="M6 8V5h16v3M14 5v18M11 23h6"/>')},
  range:{name:'Rango de precios',n:2,icon:ico('<path d="M4 5h16M8 23h16M14 20V8M11 11l3-3 3 3"/>'+dot(22,5)+dot(6,23))},
  hray:{name:'Rayo horizontal',n:1,icon:ico('<path d="M7 14h18"/>'+dot(5,14))},
  gann:{name:'Abanico de Gann',n:2,icon:ico('<path d="M7 21 24 4M6 21 9 4M6 21 15 4M7 22 24 13M7 23 24 20"/>'+dot(5,23)+dot(15,13))},
  fib:{name:'Retroceso de Fibonacci',n:2,icon:ico('<path d="M4 5h20M4 11h15M4 17h20M9 23h15"/>'+dot(21,11)+dot(6,23))},
  rect:{name:'Rectángulo',n:2,icon:ico('<path d="M8 6h12M8 22h12M6 8v12M22 8v12"/>'+dot(6,6)+dot(22,6)+dot(6,22)+dot(22,22))},
  vline:{name:'Línea vertical',n:1,icon:ico('<path d="M14 3v9M14 16v9"/>'+dot(14,14))},
  trend:{name:'Línea de tendencia',n:2,icon:ico('<path d="M7 21 21 7"/>'+dot(5,23)+dot(23,5))}};
const FIBS=[[0,'#93a0ad'],[.236,'#ee6a5f'],[.382,'#e8b04a'],[.5,'#35b58a'],[.618,'#4fc3c7'],[.786,'#5aa9e6'],[1,'#93a0ad'],[1.618,'#c58be0']];
const GANN=[[1/8,'1/8'],[1/4,'1/4'],[1/3,'1/3'],[1/2,'1/2'],[1,'1/1'],[2,'2/1'],[3,'3/1'],[4,'4/1'],[8,'8/1']];
const DKEY='mi-terminal-dibujos-v1',INK='#5aa9e6',FONT='13px system-ui,sans-serif';
const okDraw=d=>d&&Object.hasOwn(TOOLS,d.type)&&Array.isArray(d.pts)&&d.pts.length===TOOLS[d.type].n&&d.pts.every(q=>q&&Number.isFinite(q.t)&&Number.isFinite(q.p))&&(d.type!=='text'||typeof d.text==='string');
let store={},draws=[],tool=null,draft=null,sel=null,drag=null,undo=[],redraw=()=>{};
try{const s=JSON.parse(localStorage.getItem(DKEY));if(s&&typeof s==='object')for(const k in s)if(okSym(k)&&Array.isArray(s[k]))store[k]=s[k].filter(okDraw)}catch{}
function saveDraws(){if(draws.length)store[st.symbol]=draws;else delete store[st.symbol];try{localStorage.setItem(DKEY,JSON.stringify(store))}catch{}}
const remember=()=>{undo.push(JSON.stringify(draws));if(undo.length>50)undo.shift()};
function resetDraws(){closeText(false);draws=store[st.symbol]||[];undo=[];draft=sel=drag=null;setTool(null)}

/* Tiempo <-> posición. Interpola entre velas y extrapola fuera de los datos cargados. */
const STEP={'1m':60,'5m':300,'15m':900,'1h':3600,'4h':14400,'1d':86400,'1w':604800};
function toLogical(t){const n=bars.length,s=STEP[st.tf],a=bars[0].time,z=bars[n-1].time;
  if(t<=a)return(t-a)/s;if(t>=z)return n-1+(t-z)/s;
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(bars[m].time<=t)lo=m;else hi=m}
  return lo+(t-bars[lo].time)/(bars[hi].time-bars[lo].time)}
function toTime(i){const n=bars.length,s=STEP[st.tf];return i<0?bars[0].time+i*s:i>=n?bars[n-1].time+(i-n+1)*s:bars[i].time}
function xy(q){const l=toLogical(q.t),f=Math.floor(l),ts=chart.timeScale(),a=ts.logicalToCoordinate(f),b=ts.logicalToCoordinate(f+1),y=candles.priceToCoordinate(q.p);
  return a===null||b===null||y===null?null:{x:a+(b-a)*(l-f),y}}
const area=()=>({w:chart.timeScale().width(),h:chart.panes()[0].getHeight()});
function at(x,y){const i=chart.timeScale().coordinateToLogical(x),p=candles.coordinateToPrice(y);return i===null||p===null?null:{t:toTime(i),p:+p.toFixed(digits)}}

/* Geometría: la usan tanto el pintado como la detección de clics. */
const measure=document.createElement('canvas').getContext('2d');measure.font=FONT;
function geom(d){
  const P=d.pts.map(xy);if(P.includes(null))return null;
  const {w,h}=area(),[a,b]=P,g={lines:[],fills:[],labels:[],box:null,handles:P.map((q,i)=>({...q,ti:i,pi:i}))};
  const ln=(x1,y1,x2,y2,o)=>g.lines.push({x1,y1,x2,y2,...o}),lab=(t,x,y,o)=>g.labels.push({t,x,y,...o});
  if(d.type==='trend')ln(a.x,a.y,b.x,b.y);
  if(d.type==='hray'){ln(a.x,a.y,Math.max(w,a.x),a.y);lab(num(d.pts[0].p),w-6,a.y-9,{align:'right'})}
  if(d.type==='vline'){ln(a.x,0,a.x,h);g.handles[0].y=h/2}
  if(d.type==='rect'){g.fills.push([a.x,a.y,b.x,b.y,INK+'22']);ln(a.x,a.y,b.x,a.y);ln(b.x,a.y,b.x,b.y);ln(b.x,b.y,a.x,b.y);ln(a.x,b.y,a.x,a.y);
    g.handles.push({x:a.x,y:b.y,ti:0,pi:1},{x:b.x,y:a.y,ti:1,pi:0})}
  if(d.type==='range'){const df=d.pts[1].p-d.pts[0].p,c=df>=0?UP:DOWN,m=(a.x+b.x)/2,s=b.y<a.y?1:-1,k=Math.min(7,Math.abs(a.y-b.y)/2);
    g.fills.push([a.x,a.y,b.x,b.y,c+'22']);ln(a.x,a.y,b.x,a.y,{c});ln(a.x,b.y,b.x,b.y,{c});ln(m,a.y,m,b.y,{c});ln(m-5,b.y+s*k,m,b.y,{c});ln(m+5,b.y+s*k,m,b.y,{c});
    const pct=d.pts[0].p?df/Math.abs(d.pts[0].p)*100:0,sg=df>0?'+':'';
    lab(`${sg}${num(df)} (${sg}${num(pct,2)} %)`,m,Math.min(h-12,Math.max(12,b.y-s*14)),{align:'center',c,bg:true})}
  if(d.type==='fib'){const [p1,p2]=d.pts,x1=Math.min(a.x,b.x),x2=Math.max(a.x,b.x);let last=null;ln(a.x,a.y,b.x,b.y,{c:'#93a0ad',dash:true});
    for(const [r,c] of FIBS){const p=p2.p+(p1.p-p2.p)*r,y=candles.priceToCoordinate(p);if(y===null)continue;
      if(last!==null)g.fills.push([x1,last,x2,y,c+'18']);last=y;ln(x1,y,x2,y,{c});lab(`${num(r,3)} (${num(p)})`,x1-6,y,{align:x1>150?'right':'left',c,...(x1>150?{}:{x:x1+6,y:y-8})})}}
  if(d.type==='gann'){const dx=b.x-a.x,dy=b.y-a.y;if(dx||dy)GANN.forEach(([r,t],i)=>{const vx=dx,vy=dy*r;
      // Alarga cada línea hasta el borde del panel.
      const k=Math.min(vx>0?(w-a.x)/vx:vx<0?-a.x/vx:1e9,vy>0?(h-a.y)/vy:vy<0?-a.y/vy:1e9);if(!(k>0)||k>=1e9)return;
      const ex=a.x+vx*k,ey=a.y+vy*k,c=['#ee6a5f','#e8b04a','#35b58a','#4fc3c7','#5aa9e6','#4fc3c7','#35b58a','#e8b04a','#ee6a5f'][i];
      ln(a.x,a.y,ex,ey,{c});lab(t,Math.min(w-14,Math.max(14,a.x+vx*k*.93)),Math.min(h-10,Math.max(10,a.y+vy*k*.93)),{align:'center',c})})}
  if(d.type==='text'){const L=d.text.split('\n'),tw=Math.max(20,...L.map(t=>measure.measureText(t).width));
    L.forEach((t,i)=>lab(t,a.x,a.y+9+i*18,{align:'left',c:'#e4e8ec'}));g.box=[a.x-5,a.y-3,a.x+tw+5,a.y+L.length*18+3];g.handles=[]}
  return g}
function paintDraw(c,d,on){const g=geom(d);if(!g)return;c.font=FONT;c.textBaseline='middle';
  for(const [x1,y1,x2,y2,f] of g.fills){c.fillStyle=f;c.fillRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1))}
  for(const l of g.lines){c.strokeStyle=l.c||INK;c.lineWidth=on?2:1.4;c.setLineDash(l.dash?[4,4]:[]);c.beginPath();c.moveTo(l.x1,l.y1);c.lineTo(l.x2,l.y2);c.stroke()}
  c.setLineDash([]);
  for(const l of g.labels){c.textAlign=l.align;if(l.bg){const m=c.measureText(l.t).width/2+6;c.fillStyle='#11151aee';c.fillRect(l.x-m,l.y-10,m*2,20)}c.fillStyle=l.c||INK;c.fillText(l.t,l.x,l.y)}
  if(on){c.strokeStyle=INK;c.lineWidth=1.5;if(g.box)c.strokeRect(g.box[0],g.box[1],g.box[2]-g.box[0],g.box[3]-g.box[1]);
    c.fillStyle='#11151a';for(const q of g.handles){c.beginPath();c.arc(q.x,q.y,5,0,7);c.fill();c.stroke()}}}
candles.attachPrimitive({attached:p=>{redraw=p.requestUpdate},detached(){},updateAllViews(){},
  paneViews:()=>[{zOrder:()=>'top',renderer:()=>({draw:t=>t.useMediaCoordinateSpace(({context:c})=>{if(!bars.length)return;
    draws.forEach(d=>{if(d!==editing)paintDraw(c,d,d===sel)});if(draft)paintDraw(c,draft,true)})})}]});

function segDist(x,y,l){const dx=l.x2-l.x1,dy=l.y2-l.y1,q=dx*dx+dy*dy,k=q?Math.max(0,Math.min(1,((x-l.x1)*dx+(y-l.y1)*dy)/q)):0;return Math.hypot(x-l.x1-k*dx,y-l.y1-k*dy)}
function hit(x,y,tol){
  if(sel){const g=geom(sel),k=g?.handles.find(q=>Math.hypot(q.x-x,q.y-y)<=tol+4);if(k)return{d:sel,k}}
  for(let i=draws.length-1;i>=0;i--){const g=geom(draws[i]);if(!g)continue;
    if(g.box?x>=g.box[0]&&x<=g.box[2]&&y>=g.box[1]&&y<=g.box[3]:g.lines.some(l=>segDist(x,y,l)<=tol))return{d:draws[i]}}
  return null}

/* ---------- Barra ---------- */
const bar=$('tools');
function setTool(t){tool=t;draft=null;if(t)sel=null;$('chart').classList.toggle('drawing',!!t);
  bar.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));sync();redraw()}
function sync(){$('trash').disabled=!sel}
// Actúa al pulsar: Chrome móvil descarta el clic si llega justo tras un arrastre. El clic queda para el teclado.
function press(b,f){b.onpointerdown=e=>{if(!e.button&&!b.disabled)f()};b.onclick=e=>{if(!e.detail)f()}}
for(const [k,v] of Object.entries(TOOLS)){const b=document.createElement('button');b.dataset.t=k;b.title=v.name;b.setAttribute('aria-label',v.name);b.innerHTML=v.icon;
  press(b,()=>setTool(tool===k?null:k));bar.insertBefore(b,$('trash'))}
function removeSel(){if(!sel)return;remember();draws=draws.filter(d=>d!==sel);sel=null;saveDraws();sync();redraw()}
$('trash').innerHTML=ico('<path d="M6 8h16M11 8V5h6v3M8 8l1 15h10l1-15M12 12v7M16 12v7"/>');press($('trash'),removeSel);
{const grip=$('grip'),place=(x,y)=>{const m=bar.parentElement;bar.style.transform='none';bar.style.bottom='auto';
    bar.style.left=Math.max(0,Math.min(m.clientWidth-bar.offsetWidth,x))+'px';bar.style.top=Math.max(0,Math.min(m.clientHeight-bar.offsetHeight,y))+'px'};
  let g=null;grip.onpointerdown=e=>{g={x:e.clientX-bar.offsetLeft+(bar.style.transform?0:bar.offsetWidth/2),y:e.clientY-bar.offsetTop};grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{if(g)place(e.clientX-g.x,e.clientY-g.y)};grip.onpointerup=grip.onpointercancel=()=>g=null;
  addEventListener('resize',()=>{if(bar.style.transform)place(bar.offsetLeft,bar.offsetTop)})}

/* ---------- Texto ---------- */
let editing=null,editNew=false;
function openText(d,isNew){editing=d;editNew=isNew;const q=xy(d.pts[0]),i=$('note'),{w}=area();if(!q){editing=null;return}
  i.value=d.text;i.hidden=false;i.style.left=Math.max(0,Math.min(q.x-6,w-190))+'px';i.style.top=Math.max(0,q.y-6)+'px';i.focus();i.select();redraw()}
function closeText(keep){if(!editing)return;const d=editing,t=$('note').value.trim();editing=null;$('note').hidden=true;
  if(keep&&t&&(editNew||t!==d.text)){remember();d.text=t;if(editNew){draws.push(d);sel=d}saveDraws()}
  sync();redraw()}
$('note').onblur=()=>closeText(true);
$('note').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')closeText(true);if(e.key==='Escape')closeText(false)};

/* ---------- Ratón y dedo ---------- */
const freeze=on=>chart.applyOptions({handleScroll:!on,handleScale:!on});
const box=$('chart'),pos=e=>{const r=box.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const clampPos=q=>{const {w,h}=area();return{x:Math.max(0,Math.min(w-1,q.x)),y:Math.max(0,Math.min(h-1,q.y))}};
function finish(){const d=draft;remember();draws.push(d);setTool(null);sel=d;saveDraws();sync();redraw()}
box.addEventListener('pointerdown',e=>{
  if(e.button||!e.isPrimary||!bars.length||editing)return;const q=pos(e),{w,h}=area();if(q.x>=w||q.y>=h)return;const v=at(q.x,q.y);if(!v)return;
  if(tool){freeze(true);
    if(draft){draft.pts[1]=v;drag={mode:'end'}}
    else{draft={type:tool,pts:TOOLS[tool].n===2?[v,{...v}]:[v]};if(tool==='text')draft.text='';drag={mode:'new',q}}
    redraw();return}
  const f=hit(q.x,q.y,e.pointerType==='touch'?12:6);sel=f?f.d:null;sync();redraw();
  if(f){freeze(true);const i=chart.timeScale().coordinateToLogical(q.x);
    drag={mode:'move',k:f.k,q,i,p:v.p,from:JSON.parse(JSON.stringify(f.d.pts)),logs:f.d.pts.map(a=>toLogical(a.t)),before:JSON.stringify(draws),moved:false}}},true);
addEventListener('pointermove',e=>{if(!e.isPrimary)return;
  if(!drag&&!draft){if(e.target.closest?.('#chart')&&!tool&&bars.length&&e.pointerType!=='touch'){const q=pos(e),{w,h}=area();box.classList.toggle('hit',q.x<w&&q.y<h&&!!hit(q.x,q.y,6))}return}
  const q=clampPos(pos(e)),v=at(q.x,q.y);if(!v)return;
  if(draft){draft.pts[draft.pts.length-1]=v;redraw();return}
  if(drag.mode!=='move'||(!drag.moved&&Math.hypot(q.x-drag.q.x,q.y-drag.q.y)<4))return;drag.moved=true;
  if(drag.k){sel.pts[drag.k.ti].t=v.t;if(sel.type!=='vline')sel.pts[drag.k.pi].p=v.p}
  else{const di=chart.timeScale().coordinateToLogical(q.x)-drag.i,dp=v.p-drag.p;
    sel.pts=drag.from.map((a,j)=>({t:di?toTime(Math.round(drag.logs[j]+di)):a.t,p:+(a.p+dp).toFixed(digits)}))}
  redraw()});
addEventListener('pointerup',e=>{if(!drag||!e.isPrimary)return;const d=drag;drag=null;freeze(false);
  if(d.mode==='move'){if(d.moved){undo.push(d.before);saveDraws()}return}
  if(!draft)return;
  if(draft.type==='text'){const t=draft;setTool(null);openText(t,true);return}
  if(draft.pts.length===1||d.mode==='end')return finish();
  const q=pos(e);if(Math.hypot(q.x-d.q.x,q.y-d.q.y)>8)finish()});  // Arrastrar también vale; si no, espera al segundo clic.
addEventListener('pointercancel',()=>{if(drag){if(drag.mode==='move'&&drag.moved)saveDraws();drag=null;draft=null;freeze(false);redraw()}});
box.addEventListener('dblclick',e=>{const q=pos(e),f=bars.length&&hit(q.x,q.y,6);if(f&&f.d.type==='text')openText(f.d,false)});
addEventListener('keydown',e=>{if(e.target.closest?.('input'))return;
  if(e.key==='Escape'){sel=null;setTool(null)}
  if((e.key==='Delete'||e.key==='Backspace')&&sel){e.preventDefault();removeSel()}
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&undo.length){e.preventDefault();draws=JSON.parse(undo.pop());sel=draft=null;saveDraws();sync();redraw()}});
