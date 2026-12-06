const $=s=>document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* mesma paleta dos slides: cada grupo tem uma cor, a cor é a da raiz */
const PAL=['#FFC233','#FF7A59','#35D399','#FF8FB8','#5CC8FF','#A58CFF','#B8E04A','#9AA5BD'];
function rootOf(par,i){while(par[i]!==i)i=par[i];return i;}
function layout(par,o){
  const kids=par.map(()=>[]),roots=[];
  par.forEach((p,i)=>{ if(p===i) roots.push(i); else kids[p].push(i); });
  const R=o.r||22,DX=o.dx||58,DY=o.dy||74,GAP=o.gap||30,pad=R+14;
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
  o=o||{};const L=layout(par,o),hl=new Set(o.hl||[]),ord0=(o.hl||[])[0],R=L.R,n=par.length;
  let s='<svg viewBox="0 0 '+L.W+' '+L.H+'" style="max-width:'+Math.round(L.W*3.4)+'px" xmlns="http://www.w3.org/2000/svg">';
  for(let i=0;i<n;i++) if(par[i]!==i){
    const a=L.pos[i],b=L.pos[par[i]],on=hl.has(i)&&hl.has(par[i]);
    s+='<line class="ed" pathLength="1" x1="'+a.x+'" y1="'+L.Y(a.d)+'" x2="'+b.x+'" y2="'+L.Y(b.d)+'" style="--d:'+i+';stroke:'+(on?'rgba(255,255,255,.95)':'var(--edge)')+'" stroke-width="'+(on?5.5:4)+'" stroke-linecap="round"/>';
  }
  for(let i=0;i<n;i++){
    const p=L.pos[i],r=par[i]===i,y=L.Y(p.d),lb=o.label?o.label(i):i;
    s+='<g class="nd" style="--d:'+i+'">';
    if(r&&!hl.has(i)) s+='<circle class="rt" cx="'+p.x+'" cy="'+y+'" r="'+(R+7)+'" fill="none" style="stroke:var(--fg)" stroke-width="3"/>';
    if(hl.has(i)) s+='<circle class="halo on '+(o.gold?'fd':(ord0===i?'dn':'un'))+'" cx="'+p.x+'" cy="'+y+'" r="'+(R+12)+'"/>';
    s+='<circle cx="'+p.x+'" cy="'+y+'" r="'+R+'" fill="'+PAL[rootOf(par,i)%8]+'"/>';
    s+='<text class="nt" x="'+p.x+'" y="'+(y+R*0.35)+'" font-size="'+Math.round(R*0.95)+'">'+lb+'</text>';
    if(o.size&&r) s+='<text class="sz" x="'+p.x+'" y="'+(y-R-14)+'" font-size="'+Math.round(R*0.6)+'">tam '+o.size[i]+'</text>';
    s+='</g>';
  }
  return s+'</svg>';
}

/* floresta animada: nós deslizam até a nova posição, arestas seguem os nós */
function animForest(host,par,o){
  const L=layout(par,o),n=par.length,R=L.R,hl=new Set(o.hl||[]),ord=o.hl||[],TW=650;
  const tgt=par.map((_,i)=>({x:L.pos[i].x,y:L.Y(L.pos[i].d)})),vbT=[L.W,L.H];
  let a=host._af;
  if(!a||a.n!==n){
    let h='<svg xmlns="http://www.w3.org/2000/svg">';
    for(let i=0;i<n;i++)h+='<line class="ed" pathLength="1" stroke-linecap="round" style="--d:'+i+'"/>';
    for(let i=0;i<n;i++)h+='<g class="nd" style="--d:'+i+'"><g class="nn"><circle class="halo" r="'+(R+12)+'"/><g class="rg"><circle class="rt" r="'+(R+7)+'" fill="none" style="stroke:var(--fg)" stroke-width="3"/></g><circle class="c" r="'+R+'"/><text class="nt" y="'+(R*0.35)+'" font-size="'+Math.round(R*0.95)+'">'+(o.label?o.label(i):i)+'</text><text class="sz" y="'+(-R-14)+'" font-size="'+Math.round(R*0.6)+'"></text></g></g>';
    host.innerHTML=h+'</svg>';
    const q=c=>[...host.querySelectorAll(c)];
    a=host._af={n:n,svg:host.firstChild,ln:q('line'),nn:q('.nn'),rg:q('.rg'),c:q('circle.c'),ha:q('circle.halo'),sz:q('text.sz'),pos:tgt.map(p=>({x:p.x,y:p.y})),vb:vbT.slice(),prev:par.slice(),raf:0};
  }
  cancelAnimationFrame(a.raf);
  const from=a.pos.map(p=>({x:p.x,y:p.y})),vbF=a.vb.slice(),ch=par.map((p,i)=>p!==a.prev[i]);
  for(let i=0;i<n;i++){
    const r=par[i]===i,c=a.c[i];
    c.setAttribute('fill',PAL[rootOf(par,i)%8]);
    c.style.stroke='none';c.setAttribute('stroke-width',0);
    /* halo de vidro, um nó de cada vez, na ordem em que o find sobe */
    const k=ord.indexOf(i),h=a.ha[i];
    h.classList.remove('on','end','fd','un','dn');h.style.setProperty('--hd',(k*130)+'ms');
    if(k>=0){void h.getBoundingClientRect();h.classList.add('on',o.gold?'fd':(k===0?'dn':'un'));if(o.gold&&ord.length>1&&k===ord.length-1)h.classList.add('end');}
    a.rg[i].style.opacity=(r&&!h.classList.contains('on'))?1:0;
    a.sz[i].textContent=(o.size&&r)?'tam '+o.size[i]:'';
    const ke=ord.indexOf(i),on=!r&&ke>=0&&ord[ke+1]===par[i],l=a.ln[i];
    l.classList.remove('hot');
    l.style.stroke=on?'#E79BFF':'var(--edge)';l.setAttribute('stroke-width',on?5.5:4);
    if(on){l.style.setProperty('--hd',(ke*130+90)+'ms');void l.getBoundingClientRect();l.classList.add('hot');}
  }
  const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,t0=performance.now();
  (function frame(now){
    const e=ease(Math.min(1,Math.max(0,now-t0)/TW));
    a.vb=[vbF[0]+(vbT[0]-vbF[0])*e,vbF[1]+(vbT[1]-vbF[1])*e];
    a.svg.setAttribute('viewBox','0 0 '+a.vb[0]+' '+a.vb[1]);a.svg.style.maxWidth=Math.round(a.vb[0]*3.4)+'px';
    for(let i=0;i<n;i++){a.pos[i]={x:from[i].x+(tgt[i].x-from[i].x)*e,y:from[i].y+(tgt[i].y-from[i].y)*e};a.nn[i].setAttribute('transform','translate('+a.pos[i].x+','+a.pos[i].y+')');}
    for(let i=0;i<n;i++){const l=a.ln[i],p=par[i];
      if(p===i){l.style.opacity=0;continue;}
      l.setAttribute('x1',a.pos[i].x);l.setAttribute('y1',a.pos[i].y);l.setAttribute('x2',a.pos[p].x);l.setAttribute('y2',a.pos[p].y);
      l.style.opacity=ch[i]?e:1;}
    if(e<1)a.raf=requestAnimationFrame(frame);else a.prev=par.slice();
  })(t0);
}
function arrHTML(par,chg,label){
  label=label||(i=>i);
  return '<table class="arr"><tr><td class="ix">i</td>'+par.map((_,i)=>'<td class="ix">'+label(i)+'</td>').join('')+'</tr><tr><td class="ix">pai</td>'+par.map((p,i)=>'<td class="'+(chg.includes(i)?'chg':'')+'">'+label(p)+'</td>').join('')+'</tr></table>';
}
/* a animação de entrada só toca ao carregar, reiniciar ou trocar de aba */
function play(sel){const el=$(sel);el.classList.remove('pl');void el.offsetWidth;el.classList.add('pl');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('pl'),2200);}

/* ---------- núcleo Union-Find ---------- */
function mkState(n){return {par:[...Array(n).keys()],sz:Array(n).fill(1)};}
function pathOf(s,x){const p=[x];while(s.par[x]!==x){x=s.par[x];p.push(x);}return p;}
function link(s,ra,rb,bySize){
  if(ra===rb) return null;
  let child,parent;
  if(bySize){ if(s.sz[ra]<s.sz[rb]){const t=ra;ra=rb;rb=t;} parent=ra;child=rb; }
  else { parent=rb;child=ra; }
  s.par[child]=parent; s.sz[parent]+=s.sz[child];
  return {child:child,parent:parent};
}
function depth(s,x){let d=0;while(s.par[x]!==x){x=s.par[x];d++;}return d;}

/* ---------- ABA 1 ---------- */
let N=10,s,bySize=true,comp=true,steps=0,hl=[],changed=[],busy=false,delay=650,before=null,bLabel='',hlKind='';
const FO={r:18,dx:46,dy:62,gap:14};
const sel=$('#n');
for(let i=4;i<=16;i++){const o=document.createElement('option');o.value=i;o.textContent=i;if(i===10)o.selected=true;sel.appendChild(o);}

function say(html){const d=document.createElement('div');d.innerHTML=html;$('#log').prepend(d);$('#now').innerHTML=html;}
function render(){
  animForest($('#forest'),s.par,{hl:hl,gold:hlKind==='find',size:s.sz,r:FO.r,dx:FO.dx,dy:FO.dy,gap:FO.gap});
  $('#arr').innerHTML=arrHTML(s.par,changed);
  let g=0,h=0;
  for(let i=0;i<s.par.length;i++){ if(s.par[i]===i)g++; h=Math.max(h,depth(s,i)); }
  $('#sG').textContent=g;$('#sH').textContent=h;$('#sS').textContent=steps;if(typeof updOps==='function'&&hist.length)updOps();
  renderCode();
}
function renderBefore(){
  const t=$('#bTitle'),h=$('#bforest'),a=$('#barr');
  if(!before){t.textContent='Antes';h.innerHTML='<div class="bempty">Faça uma operação (find, union ou testar) e o estado de antes aparece aqui, ao lado do depois.</div>';a.innerHTML='';return;}
  t.textContent='Antes de '+bLabel;
  h.innerHTML=forestSVG(before.par,{size:before.sz,r:FO.r,dx:FO.dx,dy:FO.dy,gap:FO.gap});
  a.innerHTML=arrHTML(before.par,[]);
}
function snap(label){before={par:s.par.slice(),sz:s.sz.slice()};bLabel=label;renderBefore();}
function reset(n){codeAct=null;
  play('#forest');$('#forest')._af=null;
  if(n) {N=n;sel.value=n;} else N=+sel.value;
  s=mkState(N);steps=0;hl=[];changed=[];before=null;renderBefore();$('#log').innerHTML='';
  ['fx','ua','ub'].forEach(id=>{$('#'+id).max=N-1;});
  render();say('Reiniciado com '+N+' elementos (0 a '+(N-1)+'), cada um em seu próprio grupo.');hInit();
}
function setBtns(b){document.querySelectorAll('button.b').forEach(x=>x.disabled=b);if(!b)hBtns();}
/* desfazer / refazer: um instantâneo por operação */
let hist=[],hi=-1;
function cap(){return {N,par:s.par.slice(),sz:s.sz.slice(),steps,hlKind,hl:hl.slice(),changed:changed.slice(),before:before&&{par:before.par.slice(),sz:before.sz.slice()},bLabel,log:$('#log').innerHTML,now:$('#now').innerHTML};}
function hInit(){hist=[cap()];hi=0;hBtns();}
function hPush(){hist=hist.slice(0,hi+1);hist.push(cap());hi=hist.length-1;hBtns();}
function rootS(x){while(s.par[x]!==x)x=s.par[x];return x;}
function validNode(id){const v=parseInt($(id).value,10);return v>=0&&v<N;}
function updOps(){
  if(busy)return;
  const okF=validNode('#fx'),okA=validNode('#ua'),okB=validNode('#ub');
  $('#bFind').disabled=!okF;
  const can=okA&&okB&&rootS(+$('#ua').value)!==rootS(+$('#ub').value);
  $('#bUnion').disabled=!can;
  $('#bUnion').title=can?'':(okA&&okB?'Os dois já estão no mesmo grupo':'Use números de 0 a '+(N-1));
}
['#fx','#ua','#ub'].forEach(id=>$(id).addEventListener('input',updOps));
function hBtns(){if(busy)return;updOps();$('#bBack').disabled=hi<=0;$('#bUndo').disabled=hi<=0;$('#bRedo').disabled=hi>=hist.length-1;}
function hGo(i){codeAct=null;
  if(i<0||i>=hist.length)return;
  hi=i;const h=hist[i];
  N=h.N;sel.value=N;s={par:h.par.slice(),sz:h.sz.slice()};steps=h.steps;hlKind=h.hlKind||'';hl=h.hl.slice();changed=h.changed.slice();before=h.before;bLabel=h.bLabel;
  $('#log').innerHTML=h.log;$('#now').innerHTML=h.now;
  ['fx','ua','ub'].forEach(id=>{$('#'+id).max=N-1;});
  render();renderBefore();hBtns();
}
let rnd=false,paused=false,rndId=0;
function rndEnable(){$('#bPause').disabled=$('#bStop').disabled=$('#bNext').disabled=false;$('#bBack').disabled=hi<=0;}
function rndUI(on){$('#rnd2').style.display=on?'':'none';$('#bRand').style.display=on?'none':'';$('#bPause').style.display=$('#bStop').style.display=on?'':'none';$('#bPause').textContent='⏸ Pausar';}
rndUI(false);
function cancelRnd(){if(!rnd)return;rskip=false;rnd=false;paused=false;rndId++;busy=false;rndUI(false);setBtns(false);}
/* espera ms; 'stop' se parou, 'paused' se houve pausa no meio, senão 'ok' */
var codeAct=null;let speed=1;
function setSpeed(v){speed=+v;delay=Math.round(650/speed);['#spd','#kspd'].forEach(id=>{if($(id))$(id).value=String(v);});}
['#spd','#kspd'].forEach(id=>$(id).addEventListener('change',e=>setSpeed(e.target.value)));
let rskip=false,racting=false;
async function waitMs(my,ms,kind){
  let p=false;
  for(let t=0;t<ms/speed;t+=100){
    while(paused&&rnd&&my===rndId){p=true;await sleep(100);}
    if(!rnd||my!==rndId)return 'stop';
    if(rskip){if(kind==='ann')rskip=false;return p?'paused':'ok';}   /* Passar: pula a espera */
    await sleep(100);
  }
  return p?'paused':'ok';
}
function pickPair(){
  const n=s.par.length;
  if(new Set(s.par.map((_,i)=>rootS(i))).size<2)return null;
  let a,b;do{a=Math.floor(Math.random()*n);b=Math.floor(Math.random()*n);}while(rootS(a)===rootS(b));
  return [a,b];
}
function announce(a,b){
  setv('#ua',a);setv('#ub',b);
  const ra=rootS(a),rb=rootS(b),sa=s.sz[ra],sb=s.sz[rb];
  const lo=(!bySize||sa<sb)?ra:rb;hl=[lo,lo===ra?rb:ra];hlKind='';changed=[];render();
  codeAct={m:'union',keys:new Set(['u0']),call:'uf.union('+a+', '+b+')',res:'…',note:'<b>Próximo:</b> vai chamar union('+a+', '+b+').'};renderCode();
  say('<b>Próximo:</b> union('+a+','+b+'). Raízes '+ra+' (tam '+sa+') e '+rb+' (tam '+sb+'): '+(!bySize?'a 1ª entra sob a 2ª.':sa===sb?'empate, a 2ª entra sob a 1ª.':'o menor entra sob o maior.'));
}
/* Voltar / Passar: pausam o exemplo e andam um union de cada vez */
$('#bBack').onclick=()=>{if(!rnd)return;if(!paused)$('#bPause').click();hGo(hi-1);};
$('#bNext').onclick=()=>{
  if(!rnd)return;
  if(!paused){if(!racting)rskip=true;return;}   /* rodando: continua sem parar, só adianta */
  if(hi<hist.length-1){hGo(hi+1);return;}
  run(async()=>{
    const pr=pickPair();if(!pr){say('<b>Fim:</b> todos no mesmo grupo.');return;}
    announce(pr[0],pr[1]);await sleep(900);
    await doUnion(pr[0],pr[1]);hPush();
  });
};
$('#bPause').onclick=()=>{
  if(!rnd)return;
  paused=!paused;$('#bPause').textContent=paused?'▶ Continuar':'⏸ Pausar';
  if(paused){busy=false;setBtns(false);}            /* pausado: dá para fazer find, desfazer etc. */
  else{busy=true;setBtns(true);rndEnable();}
};
$('#bStop').onclick=()=>{if(rnd){rnd=false;paused=false;}};
$('#bRand').onclick=async()=>{
  if(rnd||busy)return;
  const my=++rndId;rnd=true;paused=false;rskip=false;busy=true;setBtns(true);rndUI(true);rndEnable();
  try{
    say('<b>Exemplo aleatório</b>: unions escolhidos ao acaso. Use <b>Pausar</b> para olhar com calma ou <b>Parar</b> para encerrar.');
    while(rnd&&my===rndId){
      const pr=pickPair();
      if(!pr){say('<b>Fim:</b> todos no mesmo grupo.');break;}
      const [a,b]=pr;announce(a,b);
      const w=await waitMs(my,1600,'ann');
      if(w==='stop'){if(my===rndId)say('<b>Parado:</b> esse union não foi feito.');break;}
      if(w==='paused')continue;               /* o estado pode ter mudado na pausa: sorteia de novo */
      racting=true;await doUnion(a,b);racting=false;
      if(my!==rndId)break;
      hPush();
      if(await waitMs(my,800,'post')==='stop'){if(my===rndId)say('<b>Exemplo aleatório parado.</b>');break;}
    }
  }finally{if(my===rndId){rnd=false;paused=false;busy=false;rndUI(false);setBtns(false);}}
};
$('#bUndo').onclick=()=>hGo(hi-1);
$('#bRedo').onclick=()=>hGo(hi+1);
async function run(fn){ if(busy)return; busy=true;setBtns(true); try{await fn();} finally{busy=false;setBtns(false);} }
function readNode(id){
  const v=parseInt($(id).value,10);
  if(!(v>=0&&v<N)){say('<span class="bad">Valor inválido:</span> use inteiros de 0 a '+(N-1)+'.');return null;}
  return v;
}
async function opFind(x){
  const p=pathOf(s,x),r=p[p.length-1];
  steps+=p.length-1;hl=p;hlKind='find';changed=[];render();
  codeSet('find',comp?['f0','f1']:['f1','f2'],'Sobe pelos pais: <b>'+p.join(' → ')+'</b>'+(p.length>1?' · a raiz é '+r+'.':' · já é a raiz.'));
  await sleep(delay);
  let ch=[];
  if(comp){ ch=p.filter(v=>v!==r&&s.par[v]!==r); p.forEach(v=>{s.par[v]=r;}); changed=ch; }
  render();
  codeSet('find',comp?['f2','f3']:['f3'],comp?(ch.length?'Na volta, cada nó aponta para a raiz: <b>'+ch.map(v=>'pai['+v+'] = '+r).join(', ')+'</b>.':'Nada a comprimir: o caminho já era curto.'):'Devolve a raiz <b>'+r+'</b>. O vetor não muda.',{res:String(r)});
  return {r:r,p:p,ch:ch};
}
async function doFind(x){
  snap('find('+x+')');codeAct={m:'find',keys:new Set(),call:'uf.find('+x+')',res:'…',note:''};
  const res=await opFind(x);
  say('<b>find('+x+')</b>: '+res.p.join(' → ')+' · '+(res.p.length-1)+' passo(s)'+(comp&&res.ch.length?' · <span class="ac">compressão:</span> '+res.ch.join(', ')+' agora apontam direto para '+res.r:''));
  return res;
}
async function doUnion(a,b){
  snap('union('+a+','+b+')');codeAct={m:'union',keys:new Set(),call:'uf.union('+a+', '+b+')',res:'…',note:''};
  const ra=pathOf(s,a).pop(),rb=pathOf(s,b).pop();
  if(ra===rb){codeSet('union',['u1','u2','u3'],'As duas raízes são <b>'+ra+'</b>: já estão juntos, devolve False.',{res:'False'});say('<b>union('+a+','+b+')</b>: já estão no mesmo grupo.');return;}
  const sw=bySize&&s.sz[ra]<s.sz[rb];
  const l=link(s,ra,rb,bySize);
  changed=[l.child];hl=[l.child,l.parent];hlKind='';render();
  codeSet('union',['u1'].concat(bySize?(sw?['u4','u5']:['u4']):[],['u6','u7','u8']),'Raízes <b>'+ra+'</b> e <b>'+rb+'</b> → <b>pai['+l.child+'] = '+l.parent+'</b>, tam['+l.parent+'] = '+s.sz[l.parent]+'.',{res:'True'});
  say('<b>union('+a+','+b+')</b>: '+l.child+' fica sob '+l.parent+(bySize?(s.sz[l.child]===s.sz[l.parent]-s.sz[l.child]?' (tamanhos iguais: a 2ª raiz entra sob a 1ª)':' (o menor entra sob o maior)'):'')+'.');
  await sleep(delay);
}

/* ---------- painel de código Python ---------- */
function codeLines(){
  const L=[],add=(m,k,t)=>L.push({m:m,k:k,t:t}),gap=()=>L.push({gap:1});
  add('init','i0','def __init__(self, n):');add('init','i1','    self.pai = list(range(n))');add('init','i2','    self.tam = [1] * n');gap();
  add('find','f0','def find(self, x):');
  if(comp){add('find','f1','    if self.pai[x] != x:');add('find','f2','        self.pai[x] = self.find(self.pai[x])');add('find','f3','    return self.pai[x]');}
  else{add('find','f1','    while self.pai[x] != x:');add('find','f2','        x = self.pai[x]');add('find','f3','    return x');}
  gap();
  add('union','u0','def union(self, a, b):');add('union','u1','    ra, rb = self.find(a), self.find(b)');
  add('union','u2','    if ra == rb:');add('union','u3','        return False');
  if(bySize){add('union','u4','    if self.tam[ra] < self.tam[rb]:');add('union','u5','        ra, rb = rb, ra');add('union','u6','    self.pai[rb] = ra');add('union','u7','    self.tam[ra] += self.tam[rb]');}
  else{add('union','u6','    self.pai[ra] = rb');add('union','u7','    self.tam[rb] += self.tam[ra]');}
  add('union','u8','    return True');
  return L;
}
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function pyColor(t){
  return esc(t).replace(/\bdef (__init__|find|union)\b/,'<span class="k">def</span> <span class="f">$1</span>')
    .replace(/\b(if|while|return)\b/g,'<span class="k">$1</span>')
    .replace(/\b(self)\b/g,'<span class="s">$1</span>')
    .replace(/\b(True|False)\b/g,'<span class="k">$1</span>')
    .replace(/\b(list|range)\b/g,'<span class="b">$1</span>')
    .replace(/(?<![\w"#])(\d+)(?![\w"])/g,'<span class="n">$1</span>');
}
function codeSet(m,keys,note,extra){
  const keep=codeAct&&codeAct.m===m?{call:codeAct.call,res:codeAct.res}:{};
  codeAct=Object.assign({m:m,keys:new Set(keys),note:note},keep,extra||{});renderCode();
}
function renderCode(){
  const el=$('#code');if(!el||$('#codepane').hidden)return;
  const A=codeAct,L=codeLines();let n=0,h='';
  L.forEach(l=>{
    if(l.gap){h+='<span class="gap"></span>';return;}
    n++;const on=A&&A.keys.has(l.k),dim=A&&A.m!==l.m&&l.m!=='init'?' dim':(A&&l.m==='init'?' dim':'');
    h+='<span class="cl'+(on?' on':'')+(on?'':dim)+'"><i>'+n+'</i>'+pyColor(l.t)+'</span>';
  });
  el.innerHTML=h;
  const pai='pai = ['+s.par.join(', ')+']',tam='tam = ['+s.sz.join(', ')+']';
  $('#repl').innerHTML=(A&&A.call?'<span class="p">&gt;&gt;&gt; </span><span class="call">'+esc(A.call)+'</span>\n'+(A.res?'<span class="r">'+esc(A.res)+'</span>\n':''):'<span class="m"># escolha uma operação: o código aparece aqui</span>\n')+'<span class="m">'+pai+'\n'+tam+'</span>';
  $('#cnote').innerHTML=A&&A.note?A.note:'Use <b>find</b>, <b>union</b> ou um exemplo: as linhas em destaque são as que rodam.';
}
function setRTab(t){
  const code=t==='code';
  document.querySelectorAll('#rseg button').forEach(b=>b.classList.toggle('on',b.dataset.r===t));
  $('#logpane').hidden=code;$('#codepane').hidden=!code;
  $('#free .ws').classList.toggle('wcode',code);
  rtab=t;renderCode();
}
var rtab='log';
$('#rseg').addEventListener('click',e=>{const b=e.target.closest('button[data-r]');if(b)setRTab(b.dataset.r);});
$('#oComp').addEventListener('change',()=>setTimeout(renderCode,0));
$('#oSize').onchange=e=>{bySize=e.target.checked;};
$('#oComp').onchange=e=>{comp=e.target.checked;};
$('#bReset').onclick=()=>{cancelRnd();run(async()=>reset());};
sel.onchange=()=>{cancelRnd();run(async()=>reset());};
$('#bFind').onclick=()=>run(async()=>{const x=readNode('#fx');if(x!==null){await doFind(x);hPush();}});
$('#bUnion').onclick=()=>run(async()=>{const a=readNode('#ua'),b=readNode('#ub');if(a!==null&&b!==null){await doUnion(a,b);hPush();}});
$('#pEx').onclick=()=>{cancelRnd();run(async()=>{
  const old=delay;delay=40;
  const ob=bySize,oc=comp;
  bySize=true;comp=false;$('#oSize').checked=true;$('#oComp').checked=false;
  reset(8);
  const seq=[[0,1],[2,3],[0,2],[4,5],[6,7],[4,6],[3,7]];
  for(const [a,b] of seq) await doUnion(a,b);
  delay=old;
  setv('#fx',7);setv('#ua',3);setv('#ub',7);
  hPush();
  say('<b>Exemplo dos slides montado</b> (último union: 3 e 7). Faça <code>find(7)</code>: 3 passos. Ligue a <b>compressão</b> e repita: <code>pai[6]</code> e <code>pai[7]</code> passam a 0.');
});};


/* ---------- passo a passo guiado ---------- */
const setv=(id,v)=>{$(id).value=v;};
function opt(sz,cp){bySize=sz;comp=cp;$('#oSize').checked=sz;$('#oComp').checked=cp;}
/* carrega um estado pronto (sem animar) e limpa o antes/registro */
function loadState(par){codeAct=null;
  const n=par.length,sz=Array(n).fill(0);
  const root=x=>{while(par[x]!==x)x=par[x];return x;};
  par.forEach((_,i)=>sz[root(i)]++);
  N=n;sel.value=n;s={par:par.slice(),sz:sz.map(v=>v||1)};
  steps=0;hl=[];changed=[];before=null;$('#log').innerHTML='';
  ['fx','ua','ub'].forEach(id=>{$('#'+id).max=N-1;});
  $('#forest')._af=null;render();renderBefore();
}
const TOUR=[
 {sl:4,t:'Cada número começa sozinho',d:'8 elementos, 8 grupos. Cada um é a própria <b>raiz</b> (anel).',b:'Começar',
  act:async()=>{opt(true,false);reset(8);},a:'8 grupos. Todo número aponta para si mesmo.'},
 {sl:4,t:'union(0,1) e union(2,3)',d:'Em empate de tamanho, a 2ª raiz fica sob a 1ª.',b:'Fazer os dois union',
  act:async()=>{await doUnion(0,1);await doUnion(2,3);},a:'1 ficou sob 0 e 3 sob 2. Grupos: 6.'},
 {sl:4,t:'union(0,2)',d:'Tamanhos 2 e 2: a raiz 2 fica sob a 0.',b:'Fazer union(0, 2)',
  act:async()=>{setv('#ua',0);setv('#ub',2);await doUnion(0,2);},a:'Um grupo de 4, raiz 0. Grupos: 5.'},
 {sl:4,t:'find(3)',d:'Sobe pelos pais até a raiz e devolve a raiz.',b:'Fazer find(3)',
  act:async()=>{setv('#fx',3);await doFind(3);},a:'3 → 2 → 0: raiz 0. find(1) também dá 0, então 1 e 3 estão juntos.'},
 {sl:5,t:'Sem cuidado: uma cadeia',d:'Sem a regra de tamanho, 6 números viram uma linha reta.',b:'Mostrar a cadeia e fazer find(0)',
  act:async()=>{opt(false,false);loadState([1,2,3,4,5,5]);setv('#fx',0);await doFind(0);},a:'find(0) sobe 5 degraus: 0 → 1 → 2 → 3 → 4 → 5.'},
 {sl:5,t:'Grande sob pequeno',d:'Grupos {0,1,2,3} e {4,5}. Regra desligada: a raiz 0 (tam 4) fica sob a 4 (tam 2).',b:'Fazer union(0, 4)',
  act:async()=>{opt(false,false);loadState([0,0,0,2,4,4]);setv('#ua',0);setv('#ub',4);await doUnion(0,4);},a:'Altura 3. Pior.'},
 {sl:5,t:'Pequeno sob grande',d:'Mesmo estado, regra ligada: a raiz menor (4) fica sob a maior (0).',b:'Fazer union(0, 4)',
  act:async()=>{opt(true,false);loadState([0,0,0,2,4,4]);setv('#ua',0);setv('#ub',4);await doUnion(0,4);},a:'Altura 2. Menor sob maior segura a altura.'},
 {sl:6,t:'Compressão de caminho',d:'Estado do slide: <code>find(7)</code> sobe 7 → 6 → 4 → 0.',b:'Ligar compressão e fazer find(7)',
  act:async()=>{opt(true,true);loadState([0,0,0,2,0,4,4,6]);setv('#fx',7);await doFind(7);},a:'3 degraus. Agora 7 e 6 apontam direto para 0 (4 já apontava).'},
 {sl:6,t:'Novo find: 1 passo',d:'Repetimos <code>find(7)</code>. Vale o mesmo para <code>find(6)</code>.',b:'Fazer find(7) de novo',
  act:async()=>{setv('#fx',7);await doFind(7);},a:'1 passo. O 5 não foi visitado: continua sob o 4.'},
 {sl:7,t:'Com as duas, quase constante',d:'A mesma sequência que formou cadeia (0-1, 1-2… até 7), agora com as duas otimizações.',b:'Juntar 0-1, 1-2… até 7',
  act:async()=>{
    opt(true,true);reset(8);const o=delay;delay=0;
    for(let i=0;i<7;i++)await doUnion(i,i+1);
    delay=o;
  },a:'Altura 1, sem cadeia. Custo amortizado O(α(n)): veja o slide 7.'}
];
let ti=0,tdone=false;
function renderTour(){
  const T=TOUR[ti];
  $('#gp').textContent='Passo '+(ti+1)+' de '+TOUR.length+' · slide '+T.sl;
  $('#gt').textContent=T.t;$('#gd').innerHTML=T.d;
  $('#ga').innerHTML=tdone?T.a:'';
  $('#gBtn').textContent=tdone?(ti<TOUR.length-1?'Próximo passo →':'Recomeçar'):T.b;
  $('#gPrev').style.visibility=ti?'visible':'hidden';
  $('#gdots').innerHTML=TOUR.map((_,i)=>'<i class="'+(i===ti?'on':i<ti?'ok':'')+'" data-i="'+i+'" title="Passo '+(i+1)+'"></i>').join('');
  $('#gdots').querySelectorAll('i').forEach(d=>d.onclick=()=>goStep(+d.dataset.i));
}
/* refaz tudo até o passo k (usado para voltar/pular) sem esperar as animações */
function goStep(k){
  if(busy||k===ti&&!tdone)return;
  run(async()=>{
    const o=delay;delay=0;
    for(let i=0;i<k;i++){if(TOUR[i].act)await TOUR[i].act();}
    delay=o;ti=k;tdone=false;renderTour();
    if(k===0){opt(true,true);reset(8);}
  });
}
$('#gPrev').onclick=()=>goStep(Math.max(0,ti-1));
$('#gBtn').onclick=()=>{
  const T=TOUR[ti];
  if(tdone){if(ti===TOUR.length-1){goStep(0);return;}ti++;tdone=false;renderTour();return;}
  run(async()=>{await T.act();tdone=true;renderTour();});
};
renderTour();
document.querySelectorAll('#view button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#view button').forEach(x=>x.classList.toggle('on',x===b));
  $('#free').classList.toggle('only-after',b.dataset.v==='after');
});
let curMode='tour';
function setMode(m){
  cancelRnd();
  if(m!==curMode){ /* trocar de aba recomeça o exemplo */
    curMode=m;
    if(m==='tour'){opt(true,false);ti=0;tdone=false;renderTour();reset(8);}
    else if(m==='free'){opt(true,false);reset(10);}
    else kReset();
  }
  document.querySelectorAll('.tab[data-t]').forEach(x=>x.classList.toggle('on',x.dataset.t===m));
  $('#free').classList.toggle('on',m!=='kr');$('#kr').classList.toggle('on',m==='kr');
  $('#free').classList.toggle('mode-free',m==='free');
  play(m==='kr'?'#kforest':'#forest');
}

/* ---------- ABA 2: Kruskal ---------- */
const KV='ABCDEF'.split('');
const KP=[[80,150],[230,60],[230,240],[420,240],[420,60],[570,150]];
const KE=[[0,1,1],[2,3,2],[1,2,3],[0,2,4],[3,4,5],[1,4,6],[4,5,7],[3,5,8]];
let ks,kst,kw,ka,kh=[],khi=0;
const KMIN=18;
function kNextIdx(){return kst.findIndex(v=>v===0);}
function kCap(){return {par:ks.par.slice(),sz:ks.sz.slice(),kst:kst.slice(),kw,ka,body:$('#kbody').innerHTML,msg:$('#kmsg').innerHTML};}
function kPush(){kh=kh.slice(0,khi+1);kh.push(kCap());khi=kh.length-1;}
function kGo(i){
  if(i<0||i>=kh.length)return;
  khi=i;const h=kh[i];
  ks={par:h.par.slice(),sz:h.sz.slice()};kst=h.kst.slice();kw=h.kw;ka=h.ka;
  $('#kbody').innerHTML=h.body;$('#kmsg').innerHTML=h.msg;kRender();
}
const K_HELP='Passe aresta por aresta. Para cada uma: dois <code>find</code>; raízes diferentes → <code>union</code> (aceita); iguais → ciclo (rejeita).';
function kReset(){
  kStopAuto();
  play('#kforest');$('#kforest')._af=null;
  ks=mkState(6);kst=Array(KE.length).fill(0);kw=0;ka=0;
  $('#kbody').innerHTML='';$('#kmsg').innerHTML=K_HELP;
  kh=[];khi=-1;kPush();kRender();
}
function kRoot(x){const p=pathOf(ks,x),r=p[p.length-1];p.forEach(v=>{ks.par[v]=r;});return r;}
/* decide a aresta i (qualquer ordem) */
function kDo(i){
  if(kst[i]!==0)return;
  const e=KE[i],u=e[0],v=e[1],w=e[2];
  const early=kst.findIndex(x=>x===0),ooo=early!==i;   /* ooo: existe aresta mais barata ainda não decidida */
  const ru=kRoot(u),rv=kRoot(v);
  let acc=false;
  if(ru!==rv){link(ks,ru,rv,true);acc=true;kw+=w;ka++;}
  kst[i]=acc?1:2;
  const tr=document.createElement('tr');
  tr.innerHTML='<td>'+(i+1)+'</td><td>'+KV[u]+'–'+KV[v]+'</td><td>'+w+'</td><td>'+KV[ru]+' · '+KV[rv]+'</td><td class="'+(acc?'ok':'bad')+'">'+(acc?'aceita (union)':'rejeita (ciclo)')+(ooo?' <small>fora de ordem</small>':'')+'</td>';
  $('#kbody').appendChild(tr);
  let m='<b>'+KV[u]+'–'+KV[v]+'</b> (custo '+w+'): chefe de '+KV[u]+' é '+KV[ru]+', chefe de '+KV[v]+' é '+KV[rv]+'. '+(acc?'<span class="ok">Chefes diferentes</span>: ligamos os dois grupos e a aresta entra.':'<span class="bad">Mesmo chefe</span>: ligar fecharia um ciclo, então a aresta é rejeitada.');
  if(ooo)m+=' <i>Fora da ordem: o Kruskal pegaria antes <b>'+KV[KE[early][0]]+'–'+KV[KE[early][1]]+'</b> (custo '+KE[early][2]+').</i>';
  if(ka===KV.length-1)m='<b class="ok">Todas as cidades ligadas:</b> '+ka+' arestas e peso total <b>'+kw+'</b>. '+(kw===KMIN?'É o mínimo possível.':'O mínimo possível é <b>'+KMIN+'</b>: escolhendo sempre a mais barata, como o Kruskal faz, chega-se a ele.');
  $('#kmsg').innerHTML=m;
  kPush();kRender();
}
function kAnnounce(i){const e=KE[i];$('#kmsg').innerHTML='<b>Próxima:</b> '+KV[e[0]]+'–'+KV[e[1]]+' (custo '+e[2]+'). Pergunta: <code>find('+KV[e[0]]+')</code> e <code>find('+KV[e[1]]+')</code> dão raízes diferentes?';}
/* automático: anuncia, espera, decide. Passar adianta sem parar */
let kauto=false,kskip=false,kid=0,kact=false;
function kAutoUI(){$('#kAuto').textContent=kauto?'⏸ Pausar':'▶ Automático';}
function kStopAuto(){kauto=false;kid++;kskip=false;if($('#kAuto'))kAutoUI();}
async function kRun(){
  if(kauto){kauto=false;kid++;kAutoUI();return;}
  const my=++kid;kauto=true;kskip=false;kAutoUI();
  const wait=async(n,ann)=>{for(let t=0;t<n/speed&&kauto&&my===kid;t++){if(kskip){if(ann)kskip=false;return;}await sleep(100);}};
  while(kauto&&my===kid){
    const i=kNextIdx();if(i<0)break;
    kAnnounce(i);kRender();
    await wait(14,true);
    if(!kauto||my!==kid)break;
    kact=true;kDo(kNextIdx());kact=false;
    await wait(8,false);
  }
  if(my===kid){kauto=false;kAutoUI();}
}
function kRender(){
  let g='<svg viewBox="0 0 650 300" font-family="Hanken Grotesk,sans-serif">';
  KE.forEach((e,i)=>{
    const a=KP[e[0]],b=KP[e[1]],st=kst[i],nxt=(i===kNextIdx());
    const col=st===1?'#FFFFFF':st===2?'#FF7A59':nxt?'#5CC8FF':'rgba(255,255,255,.3)';
    const dash=(st===2||nxt)?' stroke-dasharray="9 9"':'';
    g+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+col+'" stroke-width="'+(st===1?7:4)+'"'+dash+' stroke-linecap="round"/><line class="hit" data-i="'+i+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="transparent" stroke-width="26"/>';
    const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
    g+='<g class="kc" data-i="'+i+'"><rect x="'+(mx-15)+'" y="'+(my-15)+'" width="30" height="28" rx="9" fill="#141A3D" stroke="rgba(255,255,255,.25)" stroke-width="1.5"/><text x="'+mx+'" y="'+(my+6)+'" text-anchor="middle" font-size="20" font-weight="800" fill="'+(st===0&&!nxt?'#B7BEE3':col)+'">'+e[2]+'</text></g>';
  });
  KP.forEach((p,i)=>{
    g+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="25" fill="'+PAL[rootOf(ks.par,i)%8]+'" stroke="#141A3D" stroke-width="4" style="transition:fill .35s"/><text x="'+p[0]+'" y="'+(p[1]+8)+'" text-anchor="middle" font-size="23" font-weight="800" fill="#141A3D">'+KV[i]+'</text>';
  });
  $('#kgraph').innerHTML=g+'</svg>';
  animForest($('#kforest'),ks.par,{label:i=>KV[i],size:ks.sz,r:22});$('#karr').innerHTML=arrHTML(ks.par,[],i=>KV[i]);
  $('#kA').textContent=ka;$('#kW').textContent=kw;
  const nx=kNextIdx();
  $('#kNext').disabled=nx<0;$('#kAuto').disabled=nx<0&&!kauto;$('#kBack').disabled=khi<=0;
}
$('#kgraph').addEventListener('click',e=>{const t=e.target.closest('[data-i]');if(t)kDo(+t.dataset.i);});
$('#kNext').onclick=()=>{
  if(kauto){if(!kact)kskip=true;return;}   /* automático ligado: Passar adianta e segue */
  const i=kNextIdx();if(i>=0)kDo(i);
};
$('#kBack').onclick=()=>{kStopAuto();kGo(khi-1);};
$('#kAuto').onclick=kRun;
$('#kReset').onclick=kReset;

/* voltar aos slides: fecha esta aba se foi aberta pelos slides; senão vai até eles */
/* Esc = voltar aos slides (o link acima é um link normal para a apresentação) */
/* volta ao slide de onde veio (?s=N); sem isso, ao slide 9 */
(function(){const m=/[?&]s=(\d+)/.exec(location.search),b=document.getElementById('back');if(m&&b)b.href=b.href.replace(/#\d+$/,'#'+m[1]);})();
addEventListener('keydown',e=>{if((e.key==='Escape'||((e.key==='v'||e.key==='V')&&!e.ctrlKey&&!e.metaKey&&!e.altKey))&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))location.href=$('#back').href;});
/* ---------- abas ---------- */
document.querySelectorAll('.tab[data-t]').forEach(t=>t.onclick=()=>setMode(t.dataset.t));

function fit(){ /* tamanho útil da janela já descontado o zoom da página */
  const z=parseFloat(getComputedStyle(document.documentElement).zoom)||1,R=document.documentElement;
  R.style.setProperty('--ws',(innerHeight/z-document.querySelector('header').offsetHeight)+'px');
  R.classList.toggle('narrow',innerWidth/z<1500);
}
addEventListener('resize',fit);fit();
opt(true,false);reset(8);kReset();play('#forest');
/* salva o que estava fazendo: sobrevive ao F5 e a ir aos slides e voltar (mesma aba) */
const SKEY='uf-viz-v1';
function saveAll(){try{
  const o={mode:curMode,speed,bySize,comp,ti,tdone,rtab,view:$('#free').classList.contains('only-after')?'after':'both',inp:{fx:$('#fx').value,ua:$('#ua').value,ub:$('#ub').value}};
  if(curMode==='kr'){o.kh=kh;o.khi=khi;}else{o.hist=curMode==='tour'?[cap()]:hist;o.hi=curMode==='tour'?0:hi;}
  sessionStorage.setItem(SKEY,JSON.stringify(o));}catch(e){}}
function loadAll(){try{
  const o=JSON.parse(sessionStorage.getItem(SKEY)||'null');if(!o||!['tour','free','kr'].includes(o.mode))return;
  setSpeed(o.speed||1);
  document.querySelectorAll('#view button').forEach(x=>x.classList.toggle('on',x.dataset.v===o.view));$('#free').classList.toggle('only-after',o.view!=='both');
  curMode=o.mode;
  if(o.mode==='kr'){kh=o.kh;kGo(o.khi);}
  else{hist=o.hist;hGo(o.hi);opt(o.bySize,o.comp);ti=o.ti||0;tdone=!!o.tdone;renderTour();
    for(const k in o.inp)$('#'+k).value=o.inp[k];updOps();}
  setMode(o.mode);setRTab(o.rtab==='code'?'code':'log');
}catch(e){}}
loadAll();
setInterval(saveAll,500);
addEventListener('pagehide',saveAll);document.addEventListener('visibilitychange',saveAll);