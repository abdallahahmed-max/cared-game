// الدومينو الكلاسيكي (Double-Six): 28 قطعة | 7 قطع لكل لاعب | الباقي في «البئر»
// المباراة حتى 100 نقطة | ضد الكمبيوتر أو 1 ضد 1 على جهاز واحد
const GAME='domino',TARGET=100;
let M,S;
const name=p=>M.mode==='bot'?(p?'الكمبيوتر':'أنت'):'اللاعب '+(p+1);
const mkSet=()=>{const t=[];let id=0;for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)t.push({id:id++,a,b});return shuffle(t);};
const pips=t=>t.a+t.b,sum=h=>h.reduce((a,t)=>a+pips(t),0);
const PIP={0:[],1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
const half=v=>`<span class="half"><span class="pips">${[1,2,3,4,5,6,7,8,9].map(i=>`<i class="${PIP[v].includes(i)?'on':''}"></i>`).join('')}</span></span>`;
function tileEl(a,b,o={}){
 const e=document.createElement('div');e.className='dt'+(o.v?' v':'')+(o.cls?' '+o.cls:'');
 e.innerHTML=half(a)+'<span class="bar"></span>'+half(b);if(o.click)e.onclick=o.click;return e;}

/* ---------- المباراة والجولة ---------- */
const st={get cur(){return +localStorage.getItem('cg_domino_streak')||0},get best(){return +localStorage.getItem('cg_domino_best')||0}};
function showStreak(){try{$('streak').textContent=M.mode==='bot'?`سلسلة انتصاراتك: ${st.cur} | أفضل سلسلة: ${st.best}`:'';}catch(e){}}
function startMatch(){S={score:[0,0],over:false};showStreak();newRound();}
function newRound(){
 const t=mkSet();
 Object.assign(S,{hands:[t.splice(0,7),t.splice(0,7)],yard:t,chain:[],L:null,R:null,passes:0,lack:[new Set(),new Set()],roundOver:false,hide:false});
 // يبدأ صاحب أعلى دبل، وإلا صاحب أعلى مجموع نقاط
 const key=x=>(x.a===x.b?100:0)+pips(x)+Math.max(x.a,x.b)/10;
 let bp=0,bt=null;[0,1].forEach(p=>S.hands[p].forEach(x=>{if(!bt||key(x)>key(bt)){bt=x;bp=p;}}));
 S.turn=bp;place(bp,bt);msg(`${name(bp)} بدأ بالقطعة [${bt.a}|${bt.b}]`);advance();}
function nextRound(){newRound();}

/* ---------- الطاولة ---------- */
function opts(t){ // الجهات الممكنة لوضع القطعة: L يسار، R يمين
 if(!S.chain.length)return['R'];
 const s=[];if(t.a===S.L||t.b===S.L)s.push('L');if(t.a===S.R||t.b===S.R)s.push('R');
 return S.L===S.R&&s.length===2?['R']:s;}
const hasMove=p=>S.hands[p].some(t=>opts(t).length);
function place(p,t,side='R'){ // تدوير القطعة ليطابق الطرف المطلوب (مثلاً [3|5] تصبح 5-3)
 S.hands[p]=S.hands[p].filter(x=>x!==t);
 if(!S.chain.length){S.chain=[{a:t.a,b:t.b}];S.L=t.a;S.R=t.b;return;}
 if(side==='R'){const x=t.a===S.R?{a:t.a,b:t.b}:{a:t.b,b:t.a};S.chain.push(x);S.R=x.b;}
 else{const x=t.b===S.L?{a:t.a,b:t.b}:{a:t.b,b:t.a};S.chain.unshift(x);S.L=x.a;}}
function advance(){ // انتقال الدور بعد لعب أو تمرير
 S.turn=1-S.turn;
 if(M.mode==='friend'){S.hide=true;render();cgHandoff(name(S.turn),()=>{S.hide=false;render();});}
 else{render();if(S.turn===1)setTimeout(()=>botTurn(1),950);}}

function render(){
 const v=M.mode==='bot'?0:S.turn,mine=!S.hide&&S.turn===v&&!S.roundOver;
 $('opp').innerHTML='';S.hands[1-v].forEach(()=>$('opp').appendChild(tileEl(0,0,{cls:'back'})));
 $('chain').innerHTML='<div class="inner"></div>';const inn=$('chain').firstChild;
 S.chain.forEach(t=>inn.appendChild(tileEl(t.a,t.b,{v:t.a===t.b})));
 $('chain').scrollLeft=($('chain').scrollWidth-$('chain').clientWidth)/2;
 $('hand').innerHTML='';
 S.hands[v].forEach(t=>{const ok=mine&&opts(t).length;
  $('hand').appendChild(S.hide?tileEl(0,0,{cls:'back'}):tileEl(t.a,t.b,{cls:mine?(ok?'ok':'no'):'',click:ok?()=>humanPlay(t):null}));});
 const stuck=mine&&!hasMove(v);
 $('draw').disabled=!(stuck&&S.yard.length);$('pass').disabled=!(stuck&&!S.yard.length);
 $('score').textContent=`${name(0)}: ${S.score[0]} | ${name(1)}: ${S.score[1]} (الهدف ${TARGET})`;
 $('info').textContent=S.chain.length?`البئر: ${S.yard.length} قطعة | الطرفان: ${S.L} (يسار) و${S.R} (يمين) | الدور: ${name(S.turn)}`:'';}

/* ---------- حركات اللاعب ---------- */
function humanPlay(t){
 const p=S.turn,s=opts(t);if(!s.length)return;
 if(s.length===1)return doPlay(p,t,s[0]);
 const o=overlay(`<h2>أين تضع القطعة [${t.a}|${t.b}]؟</h2><div class="row sides"><button data-s="L">يسار (${S.L})</button><button data-s="R">يمين (${S.R})</button></div>`);
 o.onclick=e=>{const b=e.target.closest('button');if(b){o.remove();doPlay(p,t,b.dataset.s);}};}
function doPlay(p,t,side){
 place(p,t,side);msg(`${name(p)} لعب [${t.a}|${t.b}]`);
 if(!S.hands[p].length)return endRound(p,'domino');
 S.passes=0;advance();}
$('draw').onclick=()=>{
 const p=S.turn;if(hasMove(p)||!S.yard.length)return;
 S.hands[p].push(S.yard.pop());S.lack[p].add(S.L);S.lack[p].add(S.R);
 msg(hasMove(p)?'سحبت قطعة تصلح للعب':'سحبت قطعة');render();};
$('pass').onclick=()=>{const p=S.turn;if(hasMove(p)||S.yard.length)return;doPass(p);};
function doPass(p){S.lack[p].add(S.L);S.lack[p].add(S.R);msg(`${name(p)} مرّر الدور`);S.passes++;if(S.passes>=2)return endRound(null,'block');advance();}

/* ---------- الكمبيوتر ---------- */
function botTurn(p){
 const E=M.level==='easy';
 while(!hasMove(p)&&S.yard.length){S.hands[p].push(S.yard.pop());S.lack[p].add(S.L);S.lack[p].add(S.R);}
 if(!hasMove(p))return doPass(p);
 let best=null,bs=-1e9;
 S.hands[p].forEach(t=>opts(t).forEach(side=>{
  // الأفضلية للقطعة الأعلى نقاطاً (لتخفيف الخسارة عند الانسداد) والدبل
  let sc=pips(t)+(t.a===t.b?2:0);
  if(E)sc+=Math.random()*7;
  else{ // صعب: اترك أطرافاً لا يملكها الخصم، وأطرافاً عندك منها قطع
   const nl=side==='L'?(t.b===S.L?t.a:t.b):S.L,nr=side==='R'?(t.a===S.R?t.b:t.a):S.R,rest=S.hands[p].filter(x=>x!==t);
   [nl,nr].forEach(v=>{if(S.lack[1-p].has(v))sc+=6;sc+=rest.filter(x=>x.a===v||x.b===v).length*1.5;});}
  if(sc>bs){bs=sc;best={t,side};}}));
 doPlay(p,best.t,best.side);}

/* ---------- نهاية الجولة والمباراة ---------- */
function endRound(w,type){
 S.roundOver=true;let pts=0,rows=[];const s0=sum(S.hands[0]),s1=sum(S.hands[1]);
 if(type==='domino'){pts=sum(S.hands[1-w]);rows.push(`🏆 ${name(w)} أنهى قطعه!`,`قطع ${name(1-w)} المتبقية: ${pts} نقطة`);}
 else{rows.push('🔒 انسدت اللعبة');rows.push(`${name(0)}: ${s0} نقطة متبقية | ${name(1)}: ${s1} نقطة متبقية`);
  if(s0===s1)rows.push('تعادل — لا نقاط');else{w=s0<s1?0:1;pts=Math.abs(s0-s1);rows.push(`🏆 ${name(w)} يربح الفارق: ${pts}`);}}
 if(w!==null&&pts)S.score[w]+=pts;
 render();
 const ended=S.score[0]>=TARGET||S.score[1]>=TARGET;let title=ended?'نهاية المباراة':'نهاية الجولة';
 if(ended){S.over=true;const mw=S.score[0]>=S.score[1]?0:1;cgSave(GAME,mw===0);
  if(M.mode==='bot'){try{if(mw===0){const c=st.cur+1;localStorage.setItem('cg_domino_streak',c);if(c>st.best)localStorage.setItem('cg_domino_best',c);}else localStorage.setItem('cg_domino_streak',0);}catch(e){}showStreak();}
  title=`🏆 ${name(mw)} يفوز بالمباراة!`;}
 const o=overlay(`<h2>${title}</h2><div class="rules">${rows.map(r=>`<div>${r}</div>`).join('')}</div><p>${name(0)}: ${S.score[0]} | ${name(1)}: ${S.score[1]}</p><div class="row"><button id="again">${ended?'مباراة جديدة':'الجولة التالية'}</button></div>`);
 $('again').onclick=()=>{o.remove();ended?startMatch():nextRound();};}
$('rules').onclick=()=>overlay(`<h2>قواعد الدومينو</h2><div class="rules">• 28 قطعة من [0|0] إلى [6|6]، ولكل لاعب 7 قطع، والباقي في البئر.<br>• يبدأ صاحب أعلى دبل (وإلا أعلى مجموع) ويضع قطعته تلقائياً.<br>• تطابق أحد طرفي السلسلة بقطعة فيها الرقم نفسه (تُدار القطعة تلقائياً). إن صلحت للطرفين تختار أحدهما.<br>• إن لم تملك قطعة مناسبة اسحب من البئر حتى تجد قطعة، فإن فرغ البئر مرّر الدور.<br>• يفوز بالجولة من يفرّغ يده أولاً ويربح مجموع نقاط قطع خصمه.<br>• إذا انسدت اللعبة (مرّر اللاعبان متتاليين) يربح صاحب النقاط المتبقية الأقل، ويأخذ الفارق بين المجموعين.<br>• المباراة حتى ${TARGET} نقطة.</div><div class="row"><button onclick="this.closest('.overlay').remove()">حسناً</button></div>`);

cgSetup(c=>{M=c;startMatch();});
