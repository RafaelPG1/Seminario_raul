/* cada grupo tem uma cor; a cor é a da raiz */
const PAL=['#FFC233','#FF7A59','#35D399','#FF8FB8','#5CC8FF','#A58CFF','#B8E04A','#9AA5BD'];
function rootOf(par,i){while(par[i]!==i)i=par[i];return i;}
function layout(par,o){
  const kids=par.map(()=>[]),roots=[];
  par.forEach((p,i)=>{ if(p===i) roots.push(i); else kids[p].push(i); });
  const R=o.r||24,DX=o.dx||72,DY=o.dy||80,GAP=o.gap||34,pad=R+14;
  const pos={};let x=pad,maxD=0;
  const lay=(u,d)=>{
    maxD=Math.max(maxD,d);
    if(!kids[u].length){pos[u]={x:x,d:d};x+=DX;return;}
    kids[u].forEach(c=>lay(c,d+1));
    pos[u]={x:(pos[kids[u][0]].x+pos[kids[u][kids[u].length-1]].x)/2,d:d};
  };
  roots.forEach(r=>{lay(r,0);x+=GAP;});
  const extra=o.size?16:0;
  return {pos:pos,W:(x-DX-GAP)+pad,H:2*pad+maxD*DY+extra,R:R,Y:d=>pad+extra+d*DY};
}
function forestSVG(par,o){
  o=o||{};const L=layout(par,o),hl=new Set(o.hl||[]),R=L.R;
  let s='<svg viewBox="0 0 '+L.W+' '+L.H+'"'+(o.s?' style="width:'+Math.round(L.W*o.s)+'px;max-width:100%"':'')+' xmlns="http://www.w3.org/2000/svg">';
  const col=i=>PAL[rootOf(par,i)%8];
  for(let i=0;i<par.length;i++) if(par[i]!==i){
    const a=L.pos[i],b=L.pos[par[i]],on=hl.has(i)&&hl.has(par[i]);
    s+='<line class="ed" pathLength="1" x1="'+a.x+'" y1="'+L.Y(a.d)+'" x2="'+b.x+'" y2="'+L.Y(b.d)+'" style="--d:'+i+';stroke:'+(on?'var(--fg)':'var(--edge)')+'" stroke-width="'+(on?8:4)+'" stroke-linecap="round"/>';
  }
  for(let i=0;i<par.length;i++){
    const p=L.pos[i],r=par[i]===i,y=L.Y(p.d);
    s+='<g class="nd" style="--d:'+i+'">';
    if(r) s+='<circle class="rt" cx="'+p.x+'" cy="'+y+'" r="'+(R+8)+'" fill="none" style="stroke:var(--fg)" stroke-width="3.5"/>';
    s+='<circle cx="'+p.x+'" cy="'+y+'" r="'+R+'" fill="'+col(i)+'"'+(hl.has(i)?' style="stroke:var(--fg)" stroke-width="5"':'')+'/>';
    s+='<text class="nt" x="'+p.x+'" y="'+(y+R*0.35)+'" font-size="'+Math.round(R*1.0)+'">'+i+'</text>';
    if(o.size&&r) s+='<text class="sz" x="'+p.x+'" y="'+(y-R-16)+'" font-size="'+Math.round(R*0.64)+'">tam '+o.size[i]+'</text>';
    s+='</g>';
  }
  return s+'</svg>';
}
function arrHTML(par,chg){
  chg=chg||[];
  return '<table class="arr"><tr><td class="ix">i</td>'+par.map((_,i)=>'<td class="ix">'+i+'</td>').join('')+'</tr><tr><td class="ix">pai</td>'+par.map((p,i)=>'<td class="'+(chg.includes(i)?'chg':'')+'">'+p+'</td>').join('')+'</tr></table>';
}
function sizesOf(par){const sz=par.map(()=>1);par.forEach((p,i)=>{let y=i;while(par[y]!==y)y=par[y];if(y!==i)sz[y]++;});return sz;}
document.querySelectorAll('.viz').forEach(el=>{
  const p=JSON.parse(el.dataset.p),o={};
  if(el.dataset.hl)o.hl=JSON.parse(el.dataset.hl);
  ['r','dx','dy','s','gap'].forEach(k=>{if(el.dataset[k])o[k]=+el.dataset[k];});
  if(el.dataset.size)o.size=sizesOf(p);
  if(el.dataset.h)el.style.setProperty('--vh',el.dataset.h+'px');
  el.innerHTML=forestSVG(p,o)+(el.dataset.arr?arrHTML(p,el.dataset.chg?JSON.parse(el.dataset.chg):[]):'');
});

/* motor de floresta animada: usado na capa e nos cantos */
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
function seqFrom(n,us){const p=[...Array(n).keys()],sz=p.map(()=>1),out=[p.slice()];
  const f=x=>{while(p[x]!==x)x=p[x];return x};
  us.forEach(([a,b])=>{let ra=f(a),rb=f(b);if(ra===rb)return;if(sz[ra]<sz[rb])[ra,rb]=[rb,ra];p[rb]=ra;sz[ra]+=sz[rb];out.push(p.slice())});
  return out;}
function makeForest(host,seq,o,cb){
  const n=seq[0].length,R=o.r,K=seq.length,last=K-1,ring=Math.round(R*.27),L=seq.map(p=>layout(p,o));
  const Wm=Math.max.apply(null,L.map(l=>l.W)),Hm=Math.max.apply(null,L.map(l=>l.H));
  const P=L.map(l=>seq[0].map((_,i)=>({x:l.pos[i].x+(Wm-l.W)/2,y:l.Y(l.pos[i].d)})));
  let h='<svg viewBox="0 0 '+Wm+' '+Hm+'" style="width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">';
  for(let i=0;i<n;i++)h+='<line style="stroke:var(--edge)" stroke-width="'+(o.nums===false?3:4)+'" stroke-linecap="round"/>';
  for(let i=0;i<n;i++)h+='<g class="fn"><circle fill="none" r="'+(R+ring)+'" style="stroke:var(--fg)" stroke-width="3"/><circle r="'+R+'"/>'+(o.nums===false?'':'<text class="nt" y="'+(R*0.35)+'" font-size="'+R+'">'+i+'</text>')+'</g>';
  host.innerHTML=h+'</svg>';
  const ln=[...host.querySelectorAll('line')],nd=[...host.querySelectorAll('g.fn')];
  function draw(k,t){
    const k2=o.loop?(k+1)%K:Math.min(k+1,last),cur=seq[k],nxt=seq[k2],A=P[k],B=P[k2],S=t<.5?cur:nxt;
    const pt=i=>({x:A[i].x+(B[i].x-A[i].x)*t,y:A[i].y+(B[i].y-A[i].y)*t});
    for(let i=0;i<n;i++){
      const p=pt(i),g=nd[i],l=ln[i];
      g.setAttribute('transform','translate('+p.x+','+p.y+')');
      g.children[0].style.visibility=S[i]===i?'visible':'hidden';
      g.children[1].setAttribute('fill',PAL[rootOf(S,i)%8]);
      const par=nxt[i]!==i?nxt[i]:cur[i];
      if(par===i)l.style.visibility='hidden';
      else{const q=pt(par);l.style.visibility='visible';l.setAttribute('x1',p.x);l.setAttribute('y1',p.y);l.setAttribute('x2',q.x);l.setAttribute('y2',q.y);l.style.opacity=cur[i]===nxt[i]?1:(nxt[i]!==i?t:1-t);}
    }
  }
  let raf=0;
  function play(){
    cancelAnimationFrame(raf);
    const T0=performance.now(),PER=o.tr+o.pause,fwd=last*PER;
    (function frame(now){
      let e=now-T0-o.hold0,k=0,u=0;
      if(e>=0){
        if(o.loop)e%=fwd+o.endHold+PER;
        if(e<fwd){k=Math.floor(e/PER);u=ease(Math.min(1,(e-k*PER)/o.tr));}
        else if(o.loop){k=last;const r=e-fwd-o.endHold;u=r<0?0:ease(Math.min(1,r/o.tr));}
        else{draw(last,0);if(cb)cb(last);return;}
      }
      draw(k,u);if(cb)cb(u>.5?k+1:k);
      raf=requestAnimationFrame(frame);
    })(T0);
  }
  draw(last,0);if(cb)cb(last);
  return {play:play,stop:()=>cancelAnimationFrame(raf)};
}
/* capa: 7 uniões reais; as cores se fundem */
const SEQ=[[0,1,2,3,4,5,6,7],[0,0,2,3,4,5,6,7],[0,0,2,2,4,5,6,7],[0,0,0,2,4,5,6,7],[0,0,0,2,4,4,6,7],[0,0,0,2,4,4,6,6],[0,0,0,2,4,4,4,6],[0,0,0,2,0,4,4,6]];
const LAB=['8 grupos','union(0,1) · 7 grupos','union(2,3) · 6 grupos','union(0,2) · 5 grupos','union(4,5) · 4 grupos','union(6,7) · 3 grupos','union(4,6) · 2 grupos','union(3,7) · 1 grupo'];
const cap=document.getElementById('coverCap');
const cover=makeForest(document.getElementById('coverViz'),SEQ,{r:30,dx:80,dy:112,gap:36,tr:760,pause:380,hold0:1000},i=>{cap.textContent=LAB[i]});
/* cantos vivos: florestas pequenas que se unem e se desfazem em loop */
const DECO={a:[6,[[0,1],[2,3],[4,5],[0,2],[0,4]]],b:[7,[[1,0],[2,0],[3,4],[5,6],[4,5],[0,4]]],c:[5,[[0,1],[0,2],[3,4],[0,3]]],d:[8,[[0,1],[1,2],[2,3],[4,5],[5,6],[3,6],[7,0]]]};
const decos=[...document.querySelectorAll('.deco')].map(el=>{const d=DECO[el.dataset.d];return {slide:el.closest('.slide'),f:makeForest(el,seqFrom(d[0],d[1]),{r:15,dx:44,dy:54,gap:30,tr:900,pause:700,hold0:700,endHold:2600,loop:true,nums:false})};});

/* navegação */
(function(){
const stage=document.getElementById('stage'),S=[...document.querySelectorAll('.slide')],timer=document.getElementById('timer');
const pad=n=>String(n).padStart(2,'0');let cur=0;
const REV='h1,.lede,h2,.ops,.q,.s2g .stmt,.qrow,.s4g .s4c,.defs p,.key2,.ap,.minis p,.qa>div,.tr,.key,.ls p,.st,.col,.cmp>*,.bars .br,.hero,.s7-r h3,.s7-r p,.uc>div,.dm>div,.tool,.use>div,.band>div,.stmt,.note,.tm,.cv-f .in,.s3-l,.s8-r>*,#coverViz';
function reveal(s){const els=[...s.querySelectorAll(REV)];els.forEach(e=>e.classList.remove('rv'));void s.offsetWidth;els.forEach((e,i)=>{e.style.setProperty('--i',i);e.classList.add('rv')});}
let vzOK=false;
function vzShow(){const v=document.getElementById('vz');v.classList.toggle('on',vzOK&&cur===8);v.classList.toggle('pill',!vzOK&&cur===8);}
let rot=false,fmt='slide';try{fmt=sessionStorage.getItem('uf-fmt')||'slide'}catch(e){}
const fb=document.getElementById('fmt');fb.onclick=()=>{fmt=fmt==='cel'?'slide':'cel';try{sessionStorage.setItem('uf-fmt',fmt)}catch(e){}fit();};
function fit(){const mob=innerWidth<innerHeight&&innerWidth<700;rot=mob&&fmt==='cel'; /* celular em pé: botão alterna entre slide inteiro e coluna rolável */
  fb.style.display=mob?'block':'none';fb.textContent=rot?'Ver como slide':'Formato celular';
  document.documentElement.classList.toggle('pt',rot);
  const W=rot?900:1920,k=rot?innerWidth/W:Math.min(innerWidth/1920,innerHeight/1080);
  stage.style.width=W+'px';stage.style.height=(rot?innerHeight/k:1080)+'px';
  stage.style.transform='translate(-50%,-50%) scale('+k+')';
  const m=rot?0:(innerWidth-1920*k)/2,v=document.getElementById('vz');v.style.setProperty('--mw',Math.min(150,m)+'px');vzOK=m>=100;vzShow();}
addEventListener('resize',fit);fit();
S.forEach((s,i)=>{
  if(!s.dataset.who)return;
  const w=s.dataset.who.split('|');
  const c=document.createElement('div');c.className='chrome';c.style.setProperty('--pc',w[1]);
  c.innerHTML='<i></i>'+w[0]+'<span>'+pad(i+1)+' / '+pad(S.length)+'</span>';
  const p=document.createElement('div');p.className='prog';p.style.width=((i+1)/S.length*100)+'%';
  s.append(c,p);
});
function go(i){
  if(i>=S.length)return; /* último slide: → não faz nada (evita piscar) */
  i=Math.max(0,i); /* primeiro slide: ← reinicia a animação */
  S[cur].classList.remove('on');cur=i;S[cur].classList.add('on');vzShow();
  reveal(S[cur]);
  if(cur===0)cover.play();else cover.stop();
  decos.forEach(d=>d.slide===S[cur]?d.f.play():d.f.stop());
  try{history.replaceState(null,'','#'+(cur+1))}catch(e){}
  try{sessionStorage.setItem('uf-slide',cur+1)}catch(e){}
}
let t0=null,tid=null;
function tick(){const s=Math.floor((Date.now()-t0)/1000);timer.textContent=pad(Math.floor(s/60))+':'+pad(s%60);timer.style.color=s>=900?'#FF8A6B':'#FFC233';}
const vzUrl=()=>document.getElementById('vz').href.split('?')[0]+'?s='+(cur+1);
function openViz(){location.href=vzUrl()}
let rep=0;
addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1),10);if(n>=1&&n<=S.length&&n-1!==cur)go(n-1)});
addEventListener('keydown',e=>{const k=e.key;
 if(k==='ArrowRight'||k==='ArrowLeft'){
  const now=Date.now();
  if(e.repeat){ /* segurar a seta: avança 1 slide a cada 600 ms, sem piscar nas pontas */
   e.preventDefault();
   if(now-rep<600||(k==='ArrowLeft'&&cur===0)||(k==='ArrowRight'&&cur===S.length-1))return;
  }
  rep=now;
 } else if(e.repeat&&(k.startsWith('Arrow')||k==='PageUp'||k==='PageDown'))return;
 if(k==='ArrowRight'||k==='PageDown'||k===' '||k==='ArrowDown'||k==='Enter'){go(cur+1);e.preventDefault()}
 else if(k==='ArrowLeft'||k==='PageUp'||k==='ArrowUp'||k==='Backspace'){go(cur-1);e.preventDefault()}
 else if(k==='Home')go(0);else if(k==='End')go(S.length-1);
 else if(k==='v'||k==='V'){if(e.ctrlKey||e.metaKey){e.preventDefault();if(!window.open(vzUrl(),'_blank'))openViz();}else openViz();}
 else if(k==='t'||k==='T'){if(!tid){t0=Date.now();tick();tid=setInterval(tick,500);timer.classList.add('on');}else{clearInterval(tid);tid=null;timer.classList.remove('on');}}
 else if(k==='f'||k==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}});
document.getElementById('prev').onclick=()=>go(cur-1);document.getElementById('next').onclick=()=>go(cur+1);
let x0=null,y0=null;addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY});
addEventListener('touchend',e=>{if(x0===null)return;const t=e.changedTouches[0],d=t.clientX-x0,dy=t.clientY-y0;if(Math.abs(d)>60&&Math.abs(d)>Math.abs(dy)*1.5)go(cur+(d<0?1:-1));x0=null});
/* 10 min sem mexer (mesmo com a aba em segundo plano): aviso no último minuto e volta ao slide 1 */
let last=Date.now();const IDLE=600000,WARN=60000,idleEl=document.getElementById('idle');
const bump=()=>{last=Date.now();idleEl.classList.remove('on')};
['keydown','pointerdown','pointermove','touchstart','wheel'].forEach(ev=>addEventListener(ev,bump,{passive:true}));
function idleCheck(){
  if(cur===0){idleEl.classList.remove('on');return}
  const left=IDLE-(Date.now()-last);
  if(left<=0){go(0);bump();}
  else if(left<=WARN){idleEl.textContent='Sem atividade: voltando ao slide 1 em '+Math.ceil(left/1000)+' s. Mova o mouse ou toque na tela para ficar aqui.';idleEl.classList.add('on');}
  else idleEl.classList.remove('on');
}
setInterval(idleCheck,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)idleCheck();});
document.body.classList.add('init');let saved=0;try{saved=parseInt(sessionStorage.getItem('uf-slide'),10)}catch(e){}
go((parseInt(location.hash.slice(1),10)||saved||1)-1);
requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('init')));
})();