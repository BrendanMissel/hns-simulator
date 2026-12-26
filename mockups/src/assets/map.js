// Shared mockup helpers. Data is a real Metro Transit snapshot in data.js.
const D=window.DATA, $=s=>document.querySelector(s);
const clock=s=>{let m=Math.floor((D.t0+s)/60),h=Math.floor(m/60)%24;return ((h+11)%12+1)+':'+String(m%60).padStart(2,'0')+(h<12?' am':' pm')};
const dur=m=>m<60?m+' min':Math.floor(m/60)+' h '+(m%60?m%60+' min':'').trim();
const METRO=new Set(['901','902','903','904','905','921','922','923','924','925']);
const color=r=>'#'+((D.routes[r]||[])[1]||'771473');
const darkText=r=>['905','904'].includes(r);
const rname=r=>r==='walk'?'Walk':METRO.has(r)?(D.routes[r][0].replace(' Line','')+' Line'):'Route '+(D.routes[r]||[r])[0];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const bullet=r=>r==='walk'?'<span class="bul" style="background:#e4e8ec;color:#1b2a49">Walk</span>':
  `<span class="bul ${METRO.has(r)?'':'bus'}" style="background:${METRO.has(r)&&+r>920?'#5d5e60':color(r)};color:${darkText(r)?'#1b2a49':'#fff'}">${esc(D.routes[r][0].replace(' Line',''))}</span>`;
const miles=(a,b,c,d)=>Math.hypot((d-b)*Math.cos((a+c)/2*Math.PI/180)*111320,(c-a)*110950)/1609.34;
const cleanStop=n=>n.replace(/\s+(Platform|Gate|Layover|Busway|Station).*$/,'');
function legsHTML(legs){return '<ol class="legs">'+legs.filter(l=>l[0]!=='walk'||l[4]-l[3]>45).map(l=>
  `<li><span class="t">${clock(l[3]).replace(/ .m/,'')}</span>${bullet(l[0])}<span>${l[0]==='walk'?'Walk to':'Ride to'} <b>${esc(cleanStop(l[2]))}</b><small>${Math.max(1,Math.round((l[4]-l[3])/60))} min, arrive ${clock(l[4])}</small></span></li>`).join('')+'</ol>'}
function at(p,t){ // p: flat [t,lat,lon,...]
  if(t<p[0]||t>p[p.length-3])return null;let i=0;while(i+3<p.length&&p[i+3]<t)i+=3;
  if(i+3>=p.length)return[p[i+1],p[i+2]];const f=(t-p[i])/Math.max(1,p[i+3]-p[i]);
  return[p[i+1]+(p[i+4]-p[i+1])*f,p[i+2]+(p[i+5]-p[i+2])*f]}
function slice(route,a,b){ // follow the drawn line between two points when it passes near both
  let best=null;for(const[r,pts]of D.lines){if(r!==route)continue;
    const near=q=>{let m=[1e9];for(let i=0;i<pts.length-1;i++){const k=.71,[y1,x1]=pts[i],[y2,x2]=pts[i+1],dx=(x2-x1)*k,dy=y2-y1,
      f=Math.max(0,Math.min(1,((q[1]-x1)*k*dx+(q[0]-y1)*dy)/(dx*dx+dy*dy||1e-12))),py=y1+dy*f,px=x1+(x2-x1)*f,d=Math.hypot((q[1]-px)*k,q[0]-py);if(d<m[0])m=[d,i,py,px]}return m};
    const A=near(a),B=near(b);if(A[0]>.004||B[0]>.004)continue;
    const mid=A[1]<=B[1]?pts.slice(A[1]+1,B[1]+1):pts.slice(B[1]+1,A[1]+1).reverse();best=[a,[A[2],A[3]],...mid,[B[2],B[3]],b]}
  return best||[a,b]}
class TMap{
  constructor(cv,o){this.cv=cv;this.o=Object.assign({bbox:[44.886,-93.335,45.056,-92.998],bus:true,pan:true,pad:[0,0,0,0]},o);this.k=1;this.cx=this.cy=0;
    new ResizeObserver(()=>this.fit()).observe(cv.parentElement);this.fit();if(this.o.pan)this.input()}
  fit(){const r=this.cv.parentElement.getBoundingClientRect(),dp=Math.min(2,devicePixelRatio||1);if(!r.width||!r.height)return;this.w=r.width;this.h=r.height;this.dp=dp;
    this.cv.width=r.width*dp;this.cv.height=r.height*dp;this.cv.style.width=r.width+'px';this.cv.style.height=r.height+'px';
    const[a,b,c,d]=this.o.bbox,[pt,pr,pb,pl]=this.o.pad;this.s=Math.min((r.width-pl-pr)/((d-b)*.7083),(r.height-pt-pb)/(c-a));this.la=(a+c)/2;this.lo=(b+d)/2;
    this.ox=pl+(r.width-pl-pr)/2;this.oy=pt+(r.height-pt-pb)/2;this.base=null;this.draw()}
  xy(a,b){return[(b-this.lo)*.7083*this.s*this.k+this.ox+this.cx,-(a-this.la)*this.s*this.k+this.oy+this.cy]}
  px(mi){return mi*1609.34/111100*this.s*this.k}
  line(c,p){p.forEach((q,i)=>{const[x,y]=this.xy(q[0],q[1]);i?c.lineTo(x,y):c.moveTo(x,y)})}
  mkBase(){const o=document.createElement('canvas');o.width=this.cv.width;o.height=this.cv.height;const c=o.getContext('2d');c.scale(this.dp,this.dp);
    c.fillStyle='#e6ece8';c.fillRect(0,0,this.w,this.h);c.lineJoin=c.lineCap='round';
    c.fillStyle=c.strokeStyle='#abcbdc';for(const w of D.water){c.beginPath();this.line(c,w);c.fill()}
    c.lineWidth=Math.max(2,this.px(.13));for(const w of D.river){c.beginPath();this.line(c,w);c.stroke()}
    if(this.o.bus){c.strokeStyle='#c3cdca';c.lineWidth=1;for(const[r,p]of D.lines)if(!METRO.has(r)){c.beginPath();this.line(c,p);c.stroke()}}
    const z=this.o.thin?.55:1;for(const pass of[0,1])for(const[r,p]of D.lines)if(METRO.has(r)){const big=+r<920;c.beginPath();this.line(c,p);
      c.strokeStyle=pass?color(r):'#fff';c.lineWidth=((big?4.5:3)+(pass?0:2.5))*z;c.stroke()}
    c.beginPath();c.rect(0,0,this.w,this.h);for(const b of D.border){this.line(c,b.p);c.closePath()}c.fillStyle='#ffffffa6';c.fill('evenodd');
    c.strokeStyle='#55617a';c.lineWidth=1.6;c.setLineDash([6,4]);for(const b of D.border){c.beginPath();this.line(c,b.p);c.closePath();c.stroke()}
    this.base=o}
  draw(){if(!this.w)return;if(!this.base)this.mkBase();const c=this.cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.drawImage(this.base,0,0);c.setTransform(this.dp,0,0,this.dp,0,0);c.lineJoin=c.lineCap='round';this.o.draw&&this.o.draw(c,this)}
  dot(c,a,b,r,fill,ring,w=2){const[x,y]=this.xy(a,b);c.beginPath();c.arc(x,y,r,0,7);if(fill){c.fillStyle=fill;c.fill()}if(ring){c.strokeStyle=ring;c.lineWidth=w;c.stroke()}}
  label(c,a,b,t,{dx=10,dy=4,bg='#1b2a49',fg='#fff'}={}){let[x,y]=this.xy(a,b);c.font='700 13px Overpass,Arial';const w=c.measureText(t).width+12;if(x+dx+w>this.w-4)dx=-w-10;x+=dx;y+=dy-14;c.fillStyle=bg;c.beginPath();c.roundRect(x,y,w,21,3);c.fill();c.fillStyle=fg;c.fillText(t,x+6,y+15.5)}
  route(c,legs,w=5){for(const l of legs){c.beginPath();if(l[0]==='walk'){c.setLineDash([2,6]);this.line(c,[[l[5],l[6]],[l[7],l[8]]])}else{c.setLineDash([]);this.line(c,slice(l[0],[l[5],l[6]],[l[7],l[8]]))}
      c.strokeStyle='#fff';c.lineWidth=w+4;c.stroke();c.strokeStyle='#1b2a49';c.lineWidth=w;c.stroke()}c.setLineDash([])}
  vehicles(c,t,all=true){for(const[r,p]of D.moving){const m=METRO.has(r);if(!m&&!all)continue;const q=at(p,t);if(!q)continue;const[x,y]=this.xy(q[0],q[1]);if(x<-9||y<-9||x>this.w+9||y>this.h+9)continue;
      const s=m?4.5:2.4;c.fillStyle='#fff';c.fillRect(x-s-1.3,y-s-1.3,2*s+2.6,2*s+2.6);c.fillStyle=color(r);c.fillRect(x-s,y-s,2*s,2*s)}}
  zoom(f,x=this.ox,y=this.oy){const k=Math.max(.7,Math.min(14,this.k*f));f=k/this.k;this.cx=(x-this.ox)*(1-f)+this.cx*f;this.cy=(y-this.oy)*(1-f)+this.cy*f;this.k=k;this.base=null;this.draw()}
  input(){const v=this.cv,P=new Map;let mv=0;v.addEventListener('pointerdown',e=>{v.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.offsetX,e.offsetY]);mv=0});
    v.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p){this.o.hover&&this.o.hover(e.offsetX,e.offsetY,e);return}
      const dx=e.offsetX-p[0],dy=e.offsetY-p[1];if(P.size===2){const o=[...P].find(z=>z[0]!==e.pointerId)[1],d0=Math.hypot(p[0]-o[0],p[1]-o[1]);P.set(e.pointerId,[e.offsetX,e.offsetY]);this.zoom(Math.hypot(e.offsetX-o[0],e.offsetY-o[1])/Math.max(1,d0),o[0],o[1]);mv=9;return}
      mv+=Math.abs(dx)+Math.abs(dy);if(mv>4){this.cx+=dx;this.cy+=dy;P.set(e.pointerId,[e.offsetX,e.offsetY]);this.base=null;this.draw()}});
    const up=e=>{if(P.delete(e.pointerId)&&mv<=4&&e.type==='pointerup'&&this.o.click)this.o.click(e.offsetX,e.offsetY)};v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
    v.addEventListener('pointerleave',()=>this.o.hover&&this.o.hover(-99,-99));
    v.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*.0016),e.offsetX,e.offsetY)},{passive:false})}
  nearest(x,y,max=16){let b=null;D.stations.forEach((s,i)=>{const[a,c]=this.xy(s.lat,s.lon),d=Math.hypot(a-x,c-y);if(d<max){max=d;b=i}});return b}}
document.fonts&&document.fonts.load('700 13px Overpass').then(()=>dispatchEvent(new Event('fontsready')));
