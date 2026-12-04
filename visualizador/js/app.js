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
  o=o||{};const L=layout(par,o),hl=new Set(o.hl||[]),R=L.R,n=par.length;
  let s='<svg viewBox="0 0 '+L.W+' '+L.H+'" style="max-width:'+Math.round(L.W*1.5)+'px" xmlns="http://www.w3.org/2000/svg">';
  for(let i=0;i<n;i++) if(par[i]!==i){
    const a=L.pos[i],b=L.pos[par[i]],on=hl.has(i)&&hl.has(par[i]);
    s+='<line class="ed" pathLength="1" x1="'+a.x+'" y1="'+L.Y(a.d)+'" x2="'+b.x+'" y2="'+L.Y(b.d)+'" style="--d:'+i+';stroke:'+(on?'var(--fg)':'var(--edge)')+'" stroke-width="'+(on?7:4)+'" stroke-linecap="round"/>';
  }
  for(let i=0;i<n;i++){
    const p=L.pos[i],r=par[i]===i,y=L.Y(p.d),lb=o.label?o.label(i):i;
    s+='<g class="nd" style="--d:'+i+'">';
    if(r) s+='<circle class="rt" cx="'+p.x+'" cy="'+y+'" r="'+(R+7)+'" fill="none" style="stroke:var(--fg)" stroke-width="3"/>';
    s+='<circle cx="'+p.x+'" cy="'+y+'" r="'+R+'" fill="'+PAL[rootOf(par,i)%8]+'"'+(hl.has(i)?' style="stroke:var(--fg)" stroke-width="5"':'')+'/>';
    s+='<text class="nt" x="'+p.x+'" y="'+(y+R*0.35)+'" font-size="'+Math.round(R*0.95)+'">'+lb+'</text>';
    if(o.size&&r) s+='<text class="sz" x="'+p.x+'" y="'+(y-R-14)+'" font-size="'+Math.round(R*0.6)+'">tam '+o.size[i]+'</text>';
    s+='</g>';
  }
  return s+'</svg>';
}

/* floresta animada: nós deslizam até a nova posição, arestas seguem os nós */
function animForest(host,par,o){
  const L=layout(par,o),n=par.length,R=L.R,hl=new Set(o.hl||[]),TW=650;
  const tgt=par.map((_,i)=>({x:L.pos[i].x,y:L.Y(L.pos[i].d)})),vbT=[L.W,L.H];
  let a=host._af;
  if(!a||a.n!==n){
    let h='<svg xmlns="http://www.w3.org/2000/svg">';
    for(let i=0;i<n;i++)h+='<line class="ed" pathLength="1" stroke-linecap="round" style="--d:'+i+'"/>';
    for(let i=0;i<n;i++)h+='<g class="nd" style="--d:'+i+'"><g class="nn"><g class="rg"><circle class="rt" r="'+(R+7)+'" fill="none" style="stroke:var(--fg)" stroke-width="3"/></g><circle class="c" r="'+R+'"/><text class="nt" y="'+(R*0.35)+'" font-size="'+Math.round(R*0.95)+'">'+(o.label?o.label(i):i)+'</text><text class="sz" y="'+(-R-14)+'" font-size="'+Math.round(R*0.6)+'"></text></g></g>';
    host.innerHTML=h+'</svg>';
    const q=c=>[...host.querySelectorAll(c)];
    a=host._af={n:n,svg:host.firstChild,ln:q('line'),nn:q('.nn'),rg:q('.rg'),c:q('circle.c'),sz:q('text.sz'),pos:tgt.map(p=>({x:p.x,y:p.y})),vb:vbT.slice(),prev:par.slice(),raf:0};
  }
  cancelAnimationFrame(a.raf);
  const from=a.pos.map(p=>({x:p.x,y:p.y})),vbF=a.vb.slice(),ch=par.map((p,i)=>p!==a.prev[i]);
  for(let i=0;i<n;i++){
    const r=par[i]===i,c=a.c[i];
    c.setAttribute('fill',PAL[rootOf(par,i)%8]);
    c.style.stroke=hl.has(i)?'var(--fg)':'none';c.setAttribute('stroke-width',hl.has(i)?5:0);
    a.rg[i].style.opacity=r?1:0;
    a.sz[i].textContent=(o.size&&r)?'tam '+o.size[i]:'';
    const on=!r&&hl.has(i)&&hl.has(par[i]),l=a.ln[i];
    l.style.stroke=on?'var(--fg)':'var(--edge)';l.setAttribute('stroke-width',on?7:4);
  }
  const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,t0=performance.now();
  (function frame(now){
    const e=ease(Math.min(1,Math.max(0,now-t0)/TW));
    a.vb=[vbF[0]+(vbT[0]-vbF[0])*e,vbF[1]+(vbT[1]-vbF[1])*e];
    a.svg.setAttribute('viewBox','0 0 '+a.vb[0]+' '+a.vb[1]);a.svg.style.maxWidth=Math.round(a.vb[0]*1.5)+'px';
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
let N=10,s,bySize=true,comp=true,steps=0,hl=[],changed=[],busy=false,delay=650,before=null,bLabel='';
const FO={r:18,dx:46,dy:62,gap:14};
const sel=$('#n');
for(let i=4;i<=16;i++){const o=document.createElement('option');o.value=i;o.textContent=i;if(i===10)o.selected=true;sel.appendChild(o);}

function say(html){const d=document.createElement('div');d.innerHTML=html;$('#log').prepend(d);$('#now').innerHTML=html;}
function render(){
  animForest($('#forest'),s.par,{hl:hl,size:s.sz,r:FO.r,dx:FO.dx,dy:FO.dy,gap:FO.gap});
  $('#arr').innerHTML=arrHTML(s.par,changed);
  let g=0,h=0;
  for(let i=0;i<s.par.length;i++){ if(s.par[i]===i)g++; h=Math.max(h,depth(s,i)); }
  $('#sG').textContent=g;$('#sH').textContent=h;$('#sS').textContent=steps;
}
function renderBefore(){
  const t=$('#bTitle'),h=$('#bforest'),a=$('#barr');
  if(!before){t.textContent='Antes';h.innerHTML='<div class="bempty">Faça uma operação (find, union ou testar) e o estado de antes aparece aqui, ao lado do depois.</div>';a.innerHTML='';return;}
  t.textContent='Antes de '+bLabel;
  h.innerHTML=forestSVG(before.par,{size:before.sz,r:FO.r,dx:FO.dx,dy:FO.dy,gap:FO.gap});
  a.innerHTML=arrHTML(before.par,[]);
}
function snap(label){before={par:s.par.slice(),sz:s.sz.slice()};bLabel=label;renderBefore();}
function reset(n){
  play('#forest');$('#forest')._af=null;
  if(n) {N=n;sel.value=n;} else N=+sel.value;
  s=mkState(N);steps=0;hl=[];changed=[];before=null;renderBefore();$('#log').innerHTML='';
  ['fx','ua','ub','ca','cb'].forEach(id=>{$('#'+id).max=N-1;});
  render();say('Reiniciado com '+N+' elementos (0 a '+(N-1)+'), cada um em seu próprio grupo.');
}
function setBtns(b){document.querySelectorAll('button.b').forEach(x=>x.disabled=b);}
async function run(fn){ if(busy)return; busy=true;setBtns(true); try{await fn();} finally{busy=false;setBtns(false);} }
function readNode(id){
  const v=parseInt($(id).value,10);
  if(!(v>=0&&v<N)){say('<span class="bad">Valor inválido:</span> use inteiros de 0 a '+(N-1)+'.');return null;}
  return v;
}
async function opFind(x){
  const p=pathOf(s,x),r=p[p.length-1];
  steps+=p.length-1;hl=p;changed=[];render();
  await sleep(delay);
  let ch=[];
  if(comp){ ch=p.filter(v=>v!==r&&s.par[v]!==r); p.forEach(v=>{s.par[v]=r;}); changed=ch; }
  render();
  return {r:r,p:p,ch:ch};
}
async function doFind(x){
  snap('find('+x+')');
  const res=await opFind(x);
  say('<b>find('+x+')</b>: '+res.p.join(' → ')+' · raiz <b>'+res.r+'</b> · '+(res.p.length-1)+' passo(s)'+(comp&&res.ch.length?' · <span class="ac">compressão:</span> '+res.ch.join(', ')+' agora apontam direto para '+res.r:''));
  return res;
}
async function doUnion(a,b){
  snap('union('+a+','+b+')');
  const A=await opFind(a),B=await opFind(b);
  if(A.r===B.r){say('<b>union('+a+','+b+')</b>: já estão no mesmo grupo (raiz '+A.r+'). Nada a fazer.');return;}
  const szA=s.sz[A.r],szB=s.sz[B.r];
  const l=link(s,A.r,B.r,bySize);
  changed=[l.child];hl=[l.child,l.parent];render();
  say('<b>union('+a+','+b+')</b>: raízes '+A.r+' (tam '+szA+') e '+B.r+' (tam '+szB+') → <b>'+l.child+'</b> fica sob <b>'+l.parent+'</b>'+(bySize?(szA===szB?' (empate: raiz do 2º sob a do 1º)':' (menor sob a maior)'):' (raiz do 1º sob a do 2º)'));
}
$('#oSize').onchange=e=>{bySize=e.target.checked;};
$('#oComp').onchange=e=>{comp=e.target.checked;};
$('#bReset').onclick=()=>run(async()=>reset());
sel.onchange=()=>run(async()=>reset());
$('#bFind').onclick=()=>run(async()=>{const x=readNode('#fx');if(x!==null)await doFind(x);});
$('#bUnion').onclick=()=>run(async()=>{const a=readNode('#ua'),b=readNode('#ub');if(a!==null&&b!==null)await doUnion(a,b);});
async function doConn(a,b){
  snap('conectados('+a+','+b+')');
  const A=await opFind(a),B=await opFind(b);
  say('<b>conectados('+a+','+b+')</b>: o chefe de '+a+' é '+A.r+' e o de '+b+' é '+B.r+' → '+(A.r===B.r?'<span class="ok">SIM</span>, mesmo grupo':'<span class="bad">NÃO</span>, grupos diferentes'));
}
$('#bConn').onclick=()=>run(async()=>{
  const a=readNode('#ca'),b=readNode('#cb');if(a===null||b===null)return;
  await doConn(a,b);
});
$('#pChain').onclick=()=>run(async()=>{
  const old=delay;delay=40;
  reset();
  for(let i=0;i<N-1;i++) await doUnion(i,i+1);
  delay=old;
  say('<b>Cadeia montada.</b> Agora faça <code>find(0)</code> e veja quantos passos custa.');
});
$('#pEx').onclick=()=>run(async()=>{
  const old=delay;delay=40;
  const ob=bySize,oc=comp;
  bySize=true;comp=false;$('#oSize').checked=true;$('#oComp').checked=false;
  reset(8);
  const seq=[[0,1],[2,3],[0,2],[4,5],[6,7],[4,6],[3,7]];
  for(const [a,b] of seq) await doUnion(a,b);
  delay=old;
  setv('#fx',7);setv('#ua',3);setv('#ub',7);
  say('<b>Estado do slide 6 atingido.</b> Veja o antes e o depois de <code>union(3,7)</code>. Agora faça <code>find(7)</code> (3 passos, sem compressão). Depois ligue a <b>compressão de caminho</b> e repita: <code>pai[6]</code> e <code>pai[7]</code> passam a 0.');
});


/* ---------- passo a passo guiado ---------- */
const setv=(id,v)=>{$(id).value=v;};
function opt(sz,cp){bySize=sz;comp=cp;$('#oSize').checked=sz;$('#oComp').checked=cp;}
function chainNow(){ /* monta a cadeia 0→1→…→7 de uma vez, sem reanimar */
  opt(false,false);N=8;sel.value=8;
  const mk=k=>{const t=mkState(8);for(let i=0;i<k;i++){t.par[i]=i+1;t.sz[i+1]=i+2;t.sz[i]=1;}return t;};
  s=mk(7);before={par:mk(6).par.slice(),sz:mk(6).sz.slice()};bLabel='union(6,7)';
  steps=0;hl=[];changed=[];$('#log').innerHTML='';
  ['fx','ua','ub','ca','cb'].forEach(id=>{$('#'+id).max=7;});
  $('#forest')._af=null;render();renderBefore();
  say('<b>union(6,7)</b>: último passo da cadeia. Cada número ficou sob o seguinte.');
}
const TOUR=[
 {t:'Cada número começa sozinho',d:'Cada círculo é um elemento e é o <b>chefe</b> (anel) de si mesmo: 8 grupos.',b:'Começar',
  act:async()=>{opt(true,false);reset(8);},a:'8 grupos, 8 chefes. Veja “Grupos = 8”.'},
 {t:'Juntar dois grupos',d:'<code>union(0, 1)</code> junta o grupo do 0 com o do 1: um chefe passa a obedecer ao outro.',b:'Fazer union(0, 1)',
  act:async()=>{setv('#ua',0);setv('#ub',1);await doUnion(0,1);},a:'1 ficou sob o 0. Um grupo só, chefe 0. Grupos: 7.'},
 {t:'Juntar mais alguns',d:'<code>union(2, 3)</code> e depois <code>union(0, 2)</code>: {0,1} encontra {2,3}.',b:'Fazer os dois union',
  act:async()=>{setv('#ua',2);setv('#ub',3);await doUnion(2,3);setv('#ua',0);setv('#ub',2);await doUnion(0,2);},a:'Grupo de 4 com chefe 0 (o 3 está sob o 2). Os outros 4 seguem sozinhos. Grupos: 5.'},
 {t:'Estão juntos?',d:'<code>conectados(1, 3)</code> compara o chefe de 1 com o chefe de 3.',b:'Testar conectados(1, 3)',
  act:async()=>{setv('#ca',1);setv('#cb',3);await doConn(1,3);},a:'Chefe de 1 = 0 e chefe de 3 = 0: SIM. Antes e depois iguais: perguntar não muda a árvore.'},
 {t:'Achar o chefe com find',d:'<code>find(3)</code> sobe de pai em pai até o chefe. O caminho fica com contorno escuro.',b:'Fazer find(3)',
  act:async()=>{setv('#fx',3);await doFind(3);},a:'Caminho 3 → 2 → 0: 2 passos (contador verde). O chefe é o 0.'},
 {t:'O pior caso: uma cadeia',d:'Sem otimizações, juntar 0-1, 1-2, 2-3… até o 7 forma uma linha reta.',b:'Mostrar a cadeia',
  act:async()=>{chainNow();},a:'Linha reta: altura 7. find(0) vai custar 7 passos.'},
 {t:'A compressão conserta',d:'Com a compressão ligada, <code>find(0)</code> faz todo o caminho apontar direto para o chefe.',b:'Ligar e fazer find(0)',
  act:async()=>{opt(false,true);setv('#fx',0);await doFind(0);},a:'Linha virou leque: altura 7 → 1. Os próximos find custam 1 passo.'},
 {t:'Agora é com você',d:'Na aba <b>Teste você mesmo</b> você digita os números e liga/desliga as otimizações.',b:'Recomeçar',act:null,a:''}
];
let ti=0,tdone=false;
function renderTour(){
  const T=TOUR[ti];
  $('#gp').textContent='Passo '+(ti+1)+' de '+TOUR.length;
  $('#gt').textContent=T.t;$('#gd').innerHTML=T.d;
  $('#ga').innerHTML=tdone?T.a:'';
  $('#gBtn').textContent=tdone?(ti<TOUR.length-2?'Próximo passo →':'Ir para o último passo →'):T.b;
  if(tdone&&ti===TOUR.length-2)$('#gBtn').textContent='Concluir →';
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
  if(tdone){ti++;tdone=false;renderTour();return;}
  if(!T.act){goStep(0);return;}
  run(async()=>{await T.act();tdone=true;renderTour();});
};
renderTour();
function setMode(m){
  document.querySelectorAll('.tab[data-t]').forEach(x=>x.classList.toggle('on',x.dataset.t===m));
  $('#free').classList.toggle('on',m!=='kr');$('#kr').classList.toggle('on',m==='kr');
  $('#free').classList.toggle('mode-free',m==='free');
  play(m==='kr'?'#kforest':'#forest');
}

/* ---------- ABA 2: Kruskal ---------- */
const KV='ABCDEF'.split('');
const KP=[[80,150],[230,60],[230,240],[420,240],[420,60],[570,150]];
const KE=[[0,1,1],[2,3,2],[1,2,3],[0,2,4],[3,4,5],[1,4,6],[4,5,7],[3,5,8]];
let ks,ki,kst,kw,ka;
function kReset(){
  play('#kforest');$('#kforest')._af=null;
  ks=mkState(6);ki=0;kst=Array(KE.length).fill(0);kw=0;ka=0;
  $('#kbody').innerHTML='';
  $('#kmsg').innerHTML='Clique em “Próxima aresta”. Para cada aresta fazemos dois <code>find</code>: raízes diferentes → <code>union</code> (aceita); iguais → ciclo (rejeita).';
  kRender();
}
function kRoot(x){const p=pathOf(ks,x),r=p[p.length-1];p.forEach(v=>{ks.par[v]=r;});return r;}
function kStep(){
  if(ki>=KE.length) return;
  const e=KE[ki],u=e[0],v=e[1],w=e[2];
  const ru=kRoot(u),rv=kRoot(v);
  let acc=false;
  if(ru!==rv){link(ks,ru,rv,true);acc=true;kw+=w;ka++;}
  kst[ki]=acc?1:2;
  const tr=document.createElement('tr');
  tr.innerHTML='<td>'+(ki+1)+'</td><td>'+KV[u]+'–'+KV[v]+'</td><td>'+w+'</td><td>'+KV[ru]+' · '+KV[rv]+'</td><td class="'+(acc?'ok':'bad')+'">'+(acc?'aceita (union)':'rejeita (ciclo)')+'</td>';
  $('#kbody').appendChild(tr);
  ki++;
  $('#kmsg').innerHTML='<b>'+KV[u]+'–'+KV[v]+'</b> (custo '+w+'): chefe de '+KV[u]+' é '+KV[ru]+', chefe de '+KV[v]+' é '+KV[rv]+'. '+(acc?'<span class="ok">Chefes diferentes</span>, então ligamos os dois grupos e a aresta entra.':'<span class="bad">Mesmo chefe</span>: ligar fecharia um ciclo, então a aresta é rejeitada.');
  if(ka===KV.length-1) $('#kmsg').innerHTML='<b class="ok">Árvore geradora mínima completa:</b> '+ka+' arestas (n−1) e peso total <b>'+kw+'</b>. As arestas restantes só seriam rejeitadas.';
  kRender();
}
function kRender(){
  let g='<svg viewBox="0 0 650 300" style="width:100%;height:auto;max-height:320px" font-family="Hanken Grotesk,sans-serif">';
  KE.forEach((e,i)=>{
    const a=KP[e[0]],b=KP[e[1]],st=kst[i],nxt=(i===ki&&st===0);
    const col=st===1?'#141A3D':st===2?'#C8361A':nxt?'#2F3DE0':'rgba(20,26,61,.3)';
    const dash=(st===2||nxt)?' stroke-dasharray="9 9"':'';
    g+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+col+'" stroke-width="'+(st===1?7:4)+'"'+dash+' stroke-linecap="round"/>';
    const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
    g+='<rect x="'+(mx-15)+'" y="'+(my-15)+'" width="30" height="28" rx="9" fill="#fff"/><text x="'+mx+'" y="'+(my+6)+'" text-anchor="middle" font-size="20" font-weight="800" fill="'+(st===0&&!nxt?'#4D557D':col)+'">'+e[2]+'</text>';
  });
  KP.forEach((p,i)=>{
    g+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="25" fill="'+PAL[rootOf(ks.par,i)%8]+'" style="transition:fill .35s"/><text x="'+p[0]+'" y="'+(p[1]+8)+'" text-anchor="middle" font-size="23" font-weight="800" fill="#141A3D">'+KV[i]+'</text>';
  });
  $('#kgraph').innerHTML=g+'</svg>';
  animForest($('#kforest'),ks.par,{label:i=>KV[i],size:ks.sz,r:22});$('#karr').innerHTML=arrHTML(ks.par,[],i=>KV[i]);
  $('#kA').textContent=ka;$('#kW').textContent=kw;
  $('#kNext').disabled=ki>=KE.length;$('#kAll').disabled=ki>=KE.length;
}
$('#kNext').onclick=kStep;
$('#kAll').onclick=()=>{while(ki<KE.length)kStep();};
$('#kReset').onclick=kReset;

/* voltar aos slides: fecha esta aba se foi aberta pelos slides; senão vai até eles */
function voltar(e){e.preventDefault();
  if(window.parent!==window){window.parent.postMessage({ufViz:'close'},'*');return;} /* dentro dos slides: só fecha o painel */
  const h=$('#back').href;window.close();setTimeout(()=>{location.href=h;},150);}
$('#back').onclick=voltar;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!/INPUT|SELECT/.test(e.target.tagName))voltar(e);});
/* ---------- abas ---------- */
document.querySelectorAll('.tab[data-t]').forEach(t=>t.onclick=()=>setMode(t.dataset.t));

reset();kReset();play('#kforest');