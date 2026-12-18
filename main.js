'use strict';
(() => {
const $=s=>document.querySelector(s), app=$('#app'), {key,book}=document.body.dataset;
const {title,topics}=window.bank;
const hw=initHandwriting({mount:'#tools',labels:{penOff:'✎ ペン',penOn:'✎ ペン',eraserOff:'消しゴム',eraserOn:'消しゴム',clear:'全消し'}});
let vkBound=false,history=[],best={},course=-1,items=[],index,answers,attempts,hints,locked,review,firstScore,view;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(id,text,cls='')=>'<button type="button" class="'+cls+'" data-action="'+id+'">'+text+'</button>';
const mainBtn=(a,t)=>btn(a,t,'primary');
const labels=['図の印から、重なる三角形を探そう。','底辺と高さに注目して、面積を比べよう。','等しい辺と向かい合う角を見つけよう。'];
const figures=[
'<path d="M32 144V31L159 144Z" fill="#9de1cf"/><path d="M310 31V144L183 31Z" fill="#ffd16a"/><path d="M32 124h20v20M310 51h-20V31M22 85h20M300 85h20M85 94l14-16M91 99l14-16M240 93l14-16M246 98l14-16"/>',
'<path d="M14 35H326M14 145H326" stroke-dasharray="7 8"/><path d="M52 145L94 35L226 145Z" fill="#86decb"/><path d="M52 145L292 35L226 145Z" fill="#ffcc56" fill-opacity=".72"/><path d="M94 35V145M94 128h17v17"/>',
'<path d="M24 146L169 20L169 146Z" fill="#92dfce"/><path d="M169 20L314 146H169Z" fill="#ffd16a"/><path d="M85 71l20 23M233 94l20-23M169 128h18v18M57 146a33 33 0 0 0-8-22M281 146a33 33 0 0 1 8-22"/>'
];
function storageError(){ $('#notice').textContent='この画面を閉じると、新しい記録は残りません。'; }
try {
 const data=JSON.parse(localStorage.getItem(key)||'{}');
 if(Array.isArray(data.history))history=data.history.filter(x=>x&&Number.isInteger(x.course)).slice(0,20);
 if(data.best && typeof data.best==='object'){
  for(let n=-1;n<5;n++)if(Number.isInteger(data.best[n])&&data.best[n]>=0&&data.best[n]<=5)best[n]=data.best[n];
 }
}catch{storageError()}
function save(){try{localStorage.setItem(key,JSON.stringify({history,best}))}catch{storageError()}}
function courseName(n){return n===-1?'総合５問':topics[n]}
function score(){return attempts.filter(x=>x.ok).length}
function record(interrupted=false){
 if(!attempts.length)return;
 if(!review&&!interrupted)best[course]=Math.max(best[course]||0,score());
 history.unshift({date:new Date().toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}),course,review,interrupted,score:score(),count:attempts.length,types:attempts.map(x=>x.q.type),hints:attempts.map(x=>x.hints)});
 history=history.slice(0,20);save();
}
function top(actions){return '<header><div class="brand"><span class="emoji-icon">👹</span> 中２数学 <span class="chapter">第５章　図形</span></div><nav>'+actions+'</nav></header>'}
function home(){
 view='home';hw.reset(false);
 app.innerHTML=top(btn('history','学習履歴')+'<a href="legal.html">このアプリについて</a>')+
 '<div class="split"><section class="hero"><div class="kicker">三角形と四角形　 /　練習 '+['01','02','03'][book]+'</div><h1>'+title+'</h1><p>'+labels[book]+'</p>'+
 '<svg aria-hidden="true" viewBox="0 0 340 170"><g fill="none" stroke="#153849" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">'+figures[book]+'</g></svg>'+
 '<div class="row"><strong>４問正解で合格</strong><span>最高 '+(best[-1]??'−')+' / 5</span></div>'+mainBtn('go:-1','総合５問を始める　→')+'</section>'+
 '<section class="panel courses"><h2>苦手なところを練習</h2><p>１つ選んで、同じタイプを５問。</p><div class="list">'+topics.map((t,i)=>btn('go:'+i,'<b>0'+(i+1)+'</b><span>'+t+'</span><small>'+(best[i]!=null?'最高 '+best[i]+'/5':'')+'</small>›','topic')).join('')+'</div></section></div>';
}
function logs(){
 view='logs';
 app.innerHTML=top(btn('home','ホームへ'))+'<section class="panel scroll"><div class="row"><h2>学習履歴</h2>'+btn('clear','この教材の履歴を消す')+'</div><p>この端末での直近20件</p>'+
 (history.map(h=>'<div class="entry"><time>'+esc(h.date)+'</time><b>'+esc(courseName(h.course))+'</b><span>'+(h.interrupted?'中断':h.review?'復習':h.score>=4?'初回・合格':'初回・未合格')+'</span><strong>'+esc(h.score)+' / '+esc(h.count)+'</strong></div>').join('')||'<p>まだ記録はありません。</p>')+'</section>';
}
function generate(n){
 const used=new Set(),start=Math.floor(Math.random()*100);
 return Array.from({length:5},(_,i)=>{
  const type=n<0?i:n;
  for(let j=0;j<100;j++){
   const seed=(start+17*i+j)%100;
   try{
    const q=bank.make(type,seed), id=type+'|'+(q.signature||q.prompt+q.svg);
    if(!q.groups.length||!q.svg||used.has(id))continue;
    used.add(id);return {...q,type,seed};
   }catch(err){console.warn('問題を再生成します',err)}
  }
  throw Error('出題候補不足 '+type);
 });
}
function start(n,retry){
 course=n;items=retry||generate(n);index=0;review=!!retry;attempts=[];question()
}
function question(){
 const q=items[index]; view='play';hw.reset(true);hints=0;locked=false;
 answers=q.groups.map(()=>[]);
 app.innerHTML=top('<strong id="points">'+score()+'問正解</strong>'+btn('home','ホームへ'))+
 '<div class="progress">'+items.map((_,i)=>'<i class="'+(i===index?'now':i<index?attempts[i].ok?'ok':'miss':'')+'"></i>').join('')+'</div>'+
 '<div class="split work"><section class="panel diagram"><div class="kicker">'+(review?'復習':'問題')+' '+(index+1)+' / '+items.length+'　'+topics[q.type]+'</div><div id="figure">'+q.svg+'</div><small>'+(q.svg.includes('data-v=')?'図をタップしても選べます。':'図の印を手がかりに考えよう。')+'</small></section>'+
 '<section class="panel exercise"><div id="body"><h2>'+q.prompt+'</h2><div id="fields">'+q.groups.map((g,i)=>'<fieldset><legend>'+g.label+'</legend>'+
 (g.options?(g.congruence?'<div id="formula"></div>':'')+'<div class="choices">'+g.options.map((v,j)=>btn('pick:'+i+':'+j,esc(v),'choice')).join('')+'</div>':
 '<div class="number"><input id="num" autocomplete="off" inputmode="decimal" aria-label="面積" maxlength="120"> cm²</div>')+'</fieldset>').join('')+'</div><div id="hintbox" aria-live="polite"></div><div role="status" id="message"></div></div>'+
 '<div id="actions">'+btn('hint','ヒント 1')+mainBtn('grade','判定する')+'</div></section></div>';
 if($('#num')){
  const input=$('#num');
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat&&!e.isComposing)grade(false)};
  customElements.whenDefined('math-field').then(()=>{
   if(!input.isConnected||input.value||input===document.activeElement)return;
   const mf=document.createElement('math-field');mf.id='num';mf.setAttribute('aria-label','面積');
   input.replaceWith(mf);
   const vk=window.mathVirtualKeyboard;
   if(vk&&!vkBound){
    vkBound=true;
    const fit=()=>{
     const height=Math.ceil(vk.boundingRect.height);
     document.body.classList.toggle('keyboard',height>0);
     document.body.style.setProperty('--keyboard',height+'px');
     if(height&&$('#num'))$('#num').scrollIntoView({block:'nearest'});
    };
    vk.addEventListener('geometrychange',fit);
   }
   GraderCore.setupMathField(mf,{onEnter:()=>{if(mf.isConnected)grade(false)}});
  });
 }
 sync();
}
function formula(arr){
 const letters=Array.from({length:6},(_,i)=>arr[i]||'□');
 return '△'+letters.slice(0,3).join('')+' ≡ △'+letters.slice(3).join('');
}
function sync(){
 const q=items[index];
 for(const el of app.querySelectorAll('.choice')){
  const [,i,j]=el.dataset.action.split(':');
  el.setAttribute('aria-pressed',String(answers[i].includes(q.groups[i].options[j])));
 }
 for(const el of app.querySelectorAll('#figure [data-v]')){
  const a=answers[el.dataset.g||0]||[];el.classList.toggle('is-selected',a.includes(el.dataset.v));
 }
 const k=q.groups.findIndex(g=>g.congruence);
 if(k>=0)$('#formula').textContent=formula(answers[k]);
}
function pick(i,v){
 if(locked||view!=='play')return;
 const g=items[index].groups[i],a=answers[i];
 if(!g?.options?.includes(v))return;
 if(a.includes(v))a.splice(a.indexOf(v),1);
 else if(g.max===1)a.splice(0,a.length,v);
 else if(a.length<(g.max||Infinity))a.push(v);
 else return warn('選び直すときは、選んだものをもう一度押してね。');
 $('#message').textContent='';sync();
}
function warn(t){$('#message').textContent=t;$('#body').scrollTop=$('#body').scrollHeight}

function matches(g,a){
 if(g.congruence){
  const b=g.answer,offset=b.indexOf(a[0])<3?0:3;
  return a.length===6&&new Set(a).size===6&&a.slice(0,3).every((x,i)=>{
   const j=b.indexOf(x)-offset;return j>=0&&j<3&&a[i+3]===b[3-offset+j];
  });
 }
 return [g.answer,...(g.alternatives||[])].some(sol=>sol.length===a.length&&sol.every(x=>a.includes(x)));
}
function areaText(value){
 if(!value)return '未回答';
 const raw=String(value).normalize('NFKC').replace(/\s/g,'');
 const frac=raw.match(/^([+-]?)\\(?:d|t)?frac\{([+-]?\d+)\}\{([+-]?\d+)\}$/)
        ||raw.match(/^([+-]?)(\d+)\/([+-]?\d+)$/);
 if(frac)return frac[1]+'<math><mfrac><mn>'+frac[2]+'</mn><mn>'+frac[3]+'</mn></mfrac></math> cm²';
 if(raw.includes('\\'))return '入力した式を確認しよう';
 return esc(value)+' cm²';
}
function display(q,a){
 return q.groups.map((g,i)=>!g.options?areaText(a[i][0]):esc(g.congruence?formula(a[i]):(a[i].join('、')||'未回答'))).join(' ／ ');
}
function grade(giveUp){
 if(view!=='play'||locked)return;
 const q=items[index], checks=[];
 let note='';
 for(const [i,g] of q.groups.entries()){
  const a=answers[i];
  if(!g.options){
   const val=$('#num').value.trim();
   answers[i]=val?[val]:[];
   if(giveUp)continue;
   if(!val||GraderCore.isBlank(val)||GraderCore.hasEmptySlot(val)||/[.+\-*/=]$/.test(val))return warn('面積を最後まで入力しよう。');
   const res=GraderCore.gradeNumber(val,Number(g.answer[0]));
   if(['empty','unreadable','negDenominator'].includes(res.status))return warn(res.status==='negDenominator'?'マイナスは分子か分数の前に書こう。':'入力した数を確認しよう。');
   if(res.status==='notReduced')note='分数は約分して、整数になるときは整数で答えよう。';
   checks.push(res.status==='correct');
  }else{
   if(!giveUp&&a.length<(g.congruence?6:g.max||1))return warn('「'+g.label+'」を選び終えてから判定しよう。');
   checks.push(matches(g,a));
  }
 }
 locked=true;
 const ok=!giveUp&&checks.every(Boolean);
 if(!giveUp&&!ok&&!note)note=checks[0]?'最初の選択は合っています。残りを見直そう。':'「'+q.groups[0].label+'」を見直そう。';
 window.mathVirtualKeyboard?.hide();
 const result={q,ok,hints,giveUp,mine:display(q,answers),correct:display(q,q.groups.map(g=>g.answer)),note};
 attempts.push(result);
 answers=q.groups.map(g=>g.answer);sync();
 $('#points').textContent=score()+'問正解';
 $('#body').innerHTML='<h2 class="'+(ok?'good':'bad')+'" role="status">'+(ok?'○ 正解！':giveUp?'答えを確認　０点':'× 不正解')+'</h2>'+feedback(result);
 $('#body').scrollTop=0;
 $('.diagram small').textContent='正しい答えと図を照らし合わせよう。';
 $('#actions').innerHTML=mainBtn('next',index===items.length-1?'結果を見る':'次へ　→');
 const next=$('[data-action="next"]');
 next.disabled=true;
 setTimeout(()=>{next.disabled=false},320);
}
function feedback(x){
 return '<p>あなたの答え　'+x.mine+'</p><strong class="solution">'+(x.q.groups.some(g=>g.congruence)?'正解例':'正しい答え')+'　'+x.correct+'</strong><p>'+x.note+'</p><div class="explain"><b>考え方</b><br>'+x.q.explanation+'</div>';
}
function results(){
 view='result';hw.reset(false);record();
 const total=score(),miss=items.length-total;
 if(!review)firstScore=total;
 app.innerHTML=top(btn('history','学習履歴')+btn('home','ホームへ'))+'<div class="split results"><section class="hero"><div class="kicker">'+courseName(course)+'　'+(review?'復習':'初回')+'</div><h1>'+(review?(miss?'もう一度挑戦':'復習クリア！'):total>=4?'合格！':'あと'+(4-total)+'問で合格')+'</h1><div class="big">'+total+' / '+items.length+'</div><p>'+(review?'初回 '+firstScore+' / 5　':'')+'ヒントなしで正解 '+attempts.filter(x=>x.ok&&!x.hints).length+'問</p>'+(miss?mainBtn('retry','まちがえた '+miss+' 問を復習する'):'')+btn('go:'+course,'新しい５問')+'</section>'+
 '<section class="panel scroll"><h2>振り返り</h2>'+attempts.map((x,i)=>'<details><summary><b class="'+(x.ok?'good':'bad')+'">'+(x.ok?'○':'×')+'</b>　'+(i+1)+'　'+topics[x.q.type]+'</summary><p>'+x.q.prompt+'</p>'+x.q.svg+feedback(x)+'</details>').join('')+'</section></div>';
 if(review?!miss:total>=4)celebrate();
}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 for(let i=0;i<44;i++){
  const particle=document.createElement('i');
  particle.className='confetti';particle.style.cssText='left:'+Math.random()*97+'%;background:'+['#13ad96','#ffc252','#ed8667','#357bcc'][i%4]+';animation-delay:'+Math.random()*.45+'s';
  particle.onanimationend=()=>particle.remove();app.append(particle);
 }
}
async function hint(){
 if(locked)return;
 if(hints<2){
  const step=document.createElement('div');
  const label=document.createElement('strong');
  label.textContent='ヒント '+(hints+1);
  step.append(label,items[index].hints[hints++]);
  $('#hintbox').append(step);
  $('[data-action="hint"]').textContent=hints===2?'答えを見る':'ヒント 2';
  $('#message').textContent=hints===2?'次は答えが表示されます。':'';
  $('#body').scrollTop=$('#body').scrollHeight;
 }else if(await AppModal.confirm('答えを見ると、この問題は不正解（０点）になります。',{title:'答えを見ますか？',okLabel:'答えを見る',cancelLabel:'やめる'}))grade(true);
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||view!=='play'||!locked||AppModal.isOpen()||e.isComposing||e.keyCode===229)return;
 const next=$('[data-action="next"]');
 if(!next||(e.target!==document.body&&e.target!==next))return;
 e.preventDefault();
 if(!e.repeat&&!next.disabled)next.click();
},true);
app.addEventListener('click',async e=>{
 if(AppModal.isOpen())return;
 const shape=e.target.closest('#figure [data-v]');
 if(shape){if(!hw.isOn())pick(Number(shape.dataset.g||0),shape.dataset.v);return}
 const target=e.target.closest('[data-action]');if(!target||target.disabled)return;
 const [action,x,y]=target.dataset.action.split(':');
 switch(action){
 case 'history':return logs();
 case 'home':
  if(view==='play'){
   if(!await AppModal.confirm('判定した問題だけを記録して練習を終了します。',{title:'ホームに戻りますか？',okLabel:'ホームに戻る',cancelLabel:'やめる'}))return;
   record(true);
  }
  return home();
 case 'clear':
  if(await AppModal.confirm(title+' の最高点と学習履歴を消します。',{title:'この教材の記録を消しますか？',okLabel:'記録を消す',cancelLabel:'やめる'})){history=[];best={};save();logs()}return;
 case 'go':return start(Number(x));
 case 'retry':return start(course,attempts.filter(a=>!a.ok).map(a=>a.q));
 case 'pick':return pick(+x,items[index].groups[x].options[y]);
 case 'grade':return grade(false);
 case 'hint':return hint();
 case 'next':if(locked){if(++index<items.length)question();else results()}return;
 }
});
home();
})();
