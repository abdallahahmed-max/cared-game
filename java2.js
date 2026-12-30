// الرامي التونسي | 108 ورقة (رزمتان + 4 جوكر) | من 2 إلى 4 لاعبين | 14 ورقة لكل لاعب و15 للأول الذي يبدأ بالرمي
// القواعد من الصور المرفقة: المنعة الأولى 71 ثم أعلى بنقطة | الغلطة +50 أو +100 | حد الخسارة 701 | لا فرش للورقة الأخيرة
const GAME='rami',SUITS=[['s','♠',0],['h','♥',1],['d','♦',1],['c','♣',0]];
const C={OPEN:71,JOKER:20,JPREF:100,LIMIT:701,FIXED:100,MINLIM:50}; // إعدادات الطاولة: منعة 71 | جوكر مفضّل +100 | حد الخسارة 701
let M,R,MISTAKE=50;
const BOT=p=>M.mode==='bot'&&p!==0;
const NM={duel:['أنت','الكمبيوتر'],ffa:['أنت','كمبيوتر 1','كمبيوتر 2','كمبيوتر 3'],team:['أنت','خصم 1','شريكك','خصم 2'],friend:['اللاعب 1','اللاعب 2']};
const name=p=>NM[M.mode==='friend'?'friend':M.layout][p];
const unit=p=>R.team?p%2:p;                       // وحدة الاحتساب: لاعب أو فريق (المقعدان 0 و2 مقابل 1 و3)
const val=r=>(r===1||r>=10)?10:r;                  // A/J/Q/K = 10
const cpts=c=>c.joker?C.JOKER:val(c.r);
const LBL=r=>r===1?'A':r===11?'J':r===12?'Q':r===13?'K':r;
const active=()=>[...Array(R.n).keys()].filter(p=>!R.out.has(p));
const nextSeat=p=>{let q=p;do{q=(q+1)%R.n;}while(R.out.has(q));return q;};
const need=()=>Math.max(C.OPEN,R.high+1);          // كل لاعب جديد يجب أن يتجاوز أعلى منعة
const sortHand=(h,m)=>h.sort(m==='rank'?(a,b)=>a.r-b.r||(a.s>b.s?1:-1):(a,b)=>(a.s>b.s?1:a.s<b.s?-1:0)||a.r-b.r);

function mkDeck(){
 const d=[];let id=0;
 for(let k=0;k<2;k++)SUITS.forEach(([s,sym,red])=>{for(let r=1;r<=13;r++)d.push({id:id++,r,s,sym,red,lbl:LBL(r),code:s+r});});
 for(let i=0;i<4;i++)d.push({id:id++,joker:1,r:0,s:'j',sym:'',red:0,lbl:'🃏',code:'joker'});
 return shuffle(d);}

// مجموعة (3-4 بنفس الرقم وأشكال مختلفة) أو متتالية (3+ من شكل واحد: A-2-3 وQ-K-A مقبولتان وK-A-2 مرفوضة) مع الجوكر
function meldInfo(cs){
 const N=cs.filter(c=>!c.joker),n=cs.length;if(n<3)return null;
 if(!N.length)return{t:'set',pts:C.JOKER*n};
 if(N.every(c=>c.r===N[0].r)&&n<=4&&new Set(N.map(c=>c.s)).size===N.length)return{t:'set',pts:val(N[0].r)*n};
 if(!N.every(c=>c.s===N[0].s))return null;
 let best=null;
 for(const hi of[false,true]){
  const rs=N.map(c=>c.r===1&&hi?14:c.r).sort((a,b)=>a-b);if(new Set(rs).size!==rs.length)continue;
  const span=rs[rs.length-1]-rs[0]+1;if(span>n)continue;
  const top=hi?14:13,extra=n-span,e=Math.min(extra,top-rs[rs.length-1]),start=rs[0]-(extra-e),end=rs[rs.length-1]+e;
  if(start<1)continue;let pts=0;const jr=[];
  for(let r=start;r<=end;r++){pts+=r===1?1:val(r);if(!rs.includes(r))jr.push(r);}
  if(!best||pts>best.pts)best={t:'run',pts,jr,hi};}
 return best;}
function bestMelds(h){ // أفضل توزيع للأوراق على مجموعات (للكمبيوتر)
 const ms=[],n=h.length;
 (function rec(st,cur){if(cur.length>=3){const m=meldInfo(cur.map(i=>h[i]));if(m)ms.push({idx:[...cur],pts:m.pts,mask:cur.reduce((a,i)=>a|1<<i,0)});}
  if(cur.length===5)return;for(let i=st;i<n;i++){cur.push(i);rec(i+1,cur);cur.pop();}})(0,[]);
 let best={pts:0,list:[]},nodes=0;
 (function dfs(i,used,pts,list){if(pts>best.pts)best={pts,list:[...list]};if(++nodes>30000)return;
  for(let k=i;k<ms.length;k++){if(ms[k].mask&used)continue;list.push(ms[k]);dfs(k+1,used|ms[k].mask,pts+ms[k].pts,list);list.pop();}})(0,0,0,[]);
 return best;}
const pot=h=>h.filter(c=>c.joker||h.some(x=>x!==c&&(x.r===c.r||(x.s===c.s&&Math.abs(x.r-c.r)<=2)))).length;
// التفضيل: بعد الفرش، إن بقي في اليد جوكر وحده أو جوكر مع ورقة واحدة فاز صاحبها فوراً
const prefHand=p=>{const h=R.hands[p],J=h.filter(c=>c.joker).length;return R.opened[p]&&J>=1&&h.length-J<=1;};  // جوكر واحد أو أكثر + ورقة واحدة على الأكثر
const addable=c=>R.melds.some(m=>!m.pend&&meldInfo([...m.cards,c]));

/* ---------- المباراة ---------- */
// إعادة التوزيع: 3 أزواج متطابقة (نفس الرقم ونفس الشكل) أو زوجان + جوكر
function needRedeal(h){const m={};h.filter(c=>!c.joker).forEach(c=>{const k=c.r+c.s;m[k]=(m[k]||0)+1;});
 const pairs=Object.values(m).filter(v=>v>=2).length,j=h.filter(c=>c.joker).length;return pairs>=3||(pairs===2&&j>=1);}
function startMatch(){
 const team=M.mode==='bot'&&M.layout==='team',n=M.mode==='friend'||M.layout==='duel'?2:4;
 R={n,team,sc:Array(team?2:n).fill(0),limit:C.LIMIT,out:new Set(),dealer:0,over:false,redeals:0,sort:'suit'};newRound();}
function newRound(){
 const n=R.n;
 Object.assign(R,{stock:mkDeck(),disc:[],hands:Array.from({length:n},()=>[]),melds:[],opened:Array(n).fill(false),high:C.OPEN-1,pend:[],pendPts:0,took:null,turns:Array(n).fill(0),noDisc:new Set(),sel:new Set(),roundOver:false,hide:false,lone:null,log:[]});
 active().forEach(p=>{for(let i=0;i<14;i++)R.hands[p].push(R.stock.pop());});
 R.hands[R.dealer].push(R.stock.pop());R.turn=R.dealer;R.phase='play';R.newId=null;
 if(active().some(p=>needRedeal(R.hands[p]))&&(R.reshuffle=(R.reshuffle||0)+1)<30)return newRound();   // إعادة الخلط والتوزيع
 R.redealt=R.reshuffle||0;R.reshuffle=0;startChoice();}
function nextRound(){R.dealer=nextSeat(R.dealer);newRound();}
function handoff(){R.hide=true;render();cgHandoff(name(R.turn),()=>{R.hide=false;render();});}
function drawCard(){
 if(!R.stock.length){const t=R.disc.pop();R.stock=shuffle(R.disc);R.disc=t?[t]:[];}
 return R.stock.pop()||null;}

// اختيار البداية: فريش (إعادة التوزيع إن اختار الجميع فريش) أو ألعب
function botChoice(p){return M.level==='hard'&&pot(R.hands[p])<6?'fresh':'play';}
function startChoice(){
 R.choice={};active().forEach(p=>{R.choice[p]=BOT(p)?botChoice(p):(M.mode==='friend'?'play':null);});
 if(M.mode!=='bot'||R.out.has(0))return resolveChoices();
 render();
 const o=overlay('<h2>بداية الجولة</h2><div id="chHand"></div><p>اختر: ألعب أم فريش (إعادة التوزيع إن اختارها الجميع)؟</p><div class="row"><button data-c="fresh">فريش</button><button data-c="play">ألعب</button></div>');
 fill($('chHand'),sortHand([...R.hands[0]]),{game:GAME});
 o.onclick=e=>{const b=e.target.closest('button[data-c]');if(!b)return;R.choice[0]=b.dataset.c;o.remove();resolveChoices();};}
function resolveChoices(){
 const a=active(),fr=a.filter(p=>R.choice[p]==='fresh'),pl=a.filter(p=>R.choice[p]==='play');
 if(!pl.length&&R.redeals++<5){msg('الجميع اختار فريش — إعادة التوزيع');return newRound();}
 R.redeals=0;R.lone=pl.length===1&&fr.length>=1?pl[0]:null;
 msg(`${R.redealt?`أُعيد التوزيع ${R.redealt} مرة (أزواج متطابقة) — `:''}${name(R.turn)} يبدأ بالرمي${R.lone!==null?` — ${name(R.lone)} اختار ألعب وحده`:''}`);
 if(BOT(R.turn)){render();setTimeout(()=>botTurn(R.turn),900);}else if(M.mode==='friend')handoff();else render();}

/* ---------- العرض ---------- */
function scoreLine(){
 if(R.team)return `فريقك: ${R.sc[0]} | الخصم: ${R.sc[1]} (حد الخسارة ${R.limit})`;
 return R.sc.map((s,p)=>`${name(p)}: ${s}${R.out.has(p)?' (خرج)':''}`).join(' | ')+` (حد الخسارة ${R.limit})`;}
function render(){
 const v=M.mode==='bot'?0:R.turn,mine=!R.hide&&R.turn===v&&!R.roundOver&&!R.out.has(v);
 $('opp').innerHTML=[...Array(R.n).keys()].filter(p=>p!==v).map(p=>`<span class="oppbox${R.out.has(p)?' gone':''}${R.turn===p&&!R.roundOver?' cur':''}"><b>${name(p)}</b> · ${R.hands[p].length} ورقة · ${R.opened[p]?'فرش ✔':'لم يفرش'}</span>`).join('');
 $('stockBox').innerHTML='';$('stockBox').appendChild(cardEl(null,{back:1,game:GAME,click:mine&&R.phase==='draw'?()=>take(0):null}));
 $('discBox').innerHTML='';const top=R.disc[R.disc.length-1];
 $('discBox').appendChild(top?cardEl(top,{game:GAME,click:mine&&R.phase==='draw'?()=>take(1):null}):Object.assign(document.createElement('div'),{className:'pc back',style:'opacity:.25'}));
 fill($('hand'),sortHand(R.hands[v],R.sort),c=>R.hide?{back:1,game:GAME}:{game:GAME,cls:(R.sel.has(c.id)?'sel ':'')+(R.newId===c.id?'new':''),click:mine&&R.phase==='play'?c=>{R.sel.has(c.id)?R.sel.delete(c.id):R.sel.add(c.id);render();}:null});
 $('melds').innerHTML=R.melds.length?'':'<small>لا توجد مجموعات منزَّلة بعد</small>';
 R.melds.forEach(m=>{const d=document.createElement('div');d.className='meld'+(m.pend?' pend':'');
  [...m.cards].sort((a,b)=>(a.joker?99:a.r)-(b.joker?99:b.r)).forEach(c=>d.appendChild(cardEl(c,{game:GAME})));
  d.title=`مجموعة ${name(m.owner)}`+(m.pend?' (معلّقة حتى تبلغ المنعة)':'');d.onclick=()=>layoff(m);$('melds').appendChild(d);});
 $('score').textContent=scoreLine();
 $('info').textContent=R.roundOver?'':`الدور: ${name(R.turn)} — ${R.phase==='draw'?'اسحب من الكومة أو الرمية':'افرش أو أضف أو ارمِ'} | المنعة المطلوبة: ${need()} | الغلطة: +${MISTAKE} | الكومة: ${R.stock.length}${!R.opened[v]&&R.turns[v]<3?` | الفرش ممنوع في أول 3 أدوار (دورك ${R.turns[v]+1})`:''}`;
 $('lay').disabled=!mine||R.phase!=='play';$('drop').disabled=!mine||R.phase!=='play';}

/* ---------- حركات اللاعب ---------- */
function take(fromDisc){
 const p=R.turn,c=fromDisc?R.disc.pop():drawCard();
 if(!c){msg('انتهت الأوراق — جولة بلا فائز');return endRound(null);}
 if(fromDisc&&!R.opened[p]){R.took=c;msg('أخذت من الرمية: يجب استعمالها في المنعة هذا الدور وإلا تُحسب غلطة');}
 R.hands[p].push(c);R.newId=c.id;R.phase='play';
 if(!(fromDisc&&!R.opened[p]))msg(`سحبت: ${c.lbl}${c.sym}`);render();}
const selCards=()=>R.hands[R.turn].filter(c=>R.sel.has(c.id));
function lay(p,cards){ // فرش مجموعة: 'ok' | 'bad' | 'last' | 'early'
 if(!R.opened[p]&&R.turns[p]<3)return'early';   // لا فرش في أول 3 أدوار
 const info=meldInfo(cards);if(!info)return'bad';
 if(cards.length>=R.hands[p].length)return'last';  // يجب إبقاء ورقة للرمي
 R.hands[p]=R.hands[p].filter(c=>!cards.includes(c));
 const m={cards:[...cards],owner:p,pend:!R.opened[p]};R.melds.push(m);
 if(!R.opened[p]){R.pend.push(m);R.pendPts+=info.pts;
  const usedTook=!R.took||R.pend.some(x=>x.cards.includes(R.took));
  // المنعة: بلوغ المطلوب، أو (استثناءً) فرش كل اليد عدا ورقة الرمي
  if(usedTook&&(R.pendPts>=need()||R.hands[p].length===1)){R.opened[p]=true;R.high=Math.max(R.high,R.pendPts);R.pend.forEach(x=>x.pend=false);R.pend=[];R.pendPts=0;R.took=null;}}
 return'ok';}
function revertPending(p){R.pend.forEach(m=>{R.hands[p].push(...m.cards);R.melds.splice(R.melds.indexOf(m),1);});R.pend=[];R.pendPts=0;}
function addPts(p,n,reason){R.sc[unit(p)]+=n;if(reason){R.log.push(reason);msg(reason);}}
function returnTaken(p){ // أخذ من الرمية ولم يفرش: ترجع الورقة ويسحب من الكومة وتُحسب غلطة
 const c=R.took;R.hands[p]=R.hands[p].filter(x=>x!==c);R.disc.push(c);R.took=null;
 const d=drawCard();if(d)R.hands[p].push(d);addPts(p,MISTAKE,`${name(p)}: غلطة +${MISTAKE} (أخذ من الرمية دون أن يفرش)`);}
$('lay').onclick=()=>{
 const p=R.turn,r=lay(p,selCards());
 if(r==='early')return msg(`لا يمكن الفرش في أول 3 أدوار — هذا دورك رقم ${R.turns[p]+1}، يمكنك الفرش من الدور الرابع`);
 if(r==='bad')return msg('هذه الأوراق لا تكوّن مجموعة أو متتالية صحيحة');
 if(r==='last')return msg('يجب أن تُبقي ورقة أخيرة للرمي');
 R.sel.clear();
 if(prefHand(p))return endRound(p,true);
 if(R.opened[p])msg('تم الفرش');
 else if(R.pendPts>=need()&&R.took)msg('استعمل الورقة المأخوذة من الرمية ضمن المنعة');
 else msg(`معلّقة: ${R.pendPts} من ${need()} نقطة لتفتح`);
 render();};
function trySwap(m,c,p){ // تبديل جوكر المتتالية بالورقة الطبيعية المناسبة تماماً
 if(c.joker||!m.cards.some(x=>x.joker))return false;const info=meldInfo(m.cards);if(!info)return false;
 if(info.t==='set'){ // مجموعة مكتملة (4): الورقة الناقصة تحلّ محل الجوكر (مثل K♦ مع K♥ K♠ K♣ + جوكر)
  const N=m.cards.filter(x=>!x.joker);
  if(m.cards.length!==4||!N.length||c.r!==N[0].r||N.some(x=>x.s===c.s))return false;}
 else{
  if(m.cards.some(x=>!x.joker&&x.s!==c.s))return false;       // متتالية: الورقة المطابقة لمكان الجوكر بالضبط
  if(!info.jr.includes(c.r===1&&info.hi?14:c.r))return false;}
 const j=m.cards.find(x=>x.joker);m.cards[m.cards.indexOf(j)]=c;R.hands[p]=R.hands[p].filter(x=>x!==c);R.hands[p].push(j);return true;}
function layoff(m){
 const p=R.turn;if(R.phase!=='play'||R.hide||BOT(p))return;const cs=selCards();
 if(cs.length!==1)return msg('حدّد ورقة واحدة ثم اضغط على المجموعة');
 if(!R.opened[p])return msg('لا يمكن الإضافة قبل المنعة');
 if(R.hands[p].length<=1)return msg('يجب أن تُبقي ورقة أخيرة للرمي');
 const c=cs[0];
 if(trySwap(m,c,p)){R.sel.clear();if(prefHand(p))return endRound(p,true);msg('🔄 استبدلت الجوكر — صار في يدك');return render();}
 if(!meldInfo([...m.cards,c]))return msg('لا تصلح هذه الورقة لهذه المجموعة');
 m.cards.push(c);R.hands[p]=R.hands[p].filter(x=>x!==c);R.sel.clear();
 if(prefHand(p))return endRound(p,true);msg('تمت الإضافة');render();}
$('drop').onclick=()=>{
 const p=R.turn,cs=selCards();if(cs.length!==1)return msg('حدّد ورقة واحدة لرميها');const c=cs[0];
 if(R.noDisc.has(c.id))return msg('لا يمكنك رمي هذه الورقة مجدداً في هذا الدور');
 if(!R.opened[p]){
  if(R.pend.length){revertPending(p);R.sel.clear();msg(`لم تبلغ المنعة (${need()}) — أُعيدت أوراقك`);return render();}
  if(R.took){returnTaken(p);R.sel.clear();return render();}}
 else if(R.hands[p].length>1&&addable(c)){ // غلطة: ورقة يمكن إضافتها إلى مجموعة على الطاولة
  addPts(p,MISTAKE,`${name(p)}: غلطة +${MISTAKE} (الورقة تصلح لمجموعة على الطاولة)`);R.noDisc.add(c.id);R.sel.clear();return render();}
 discard(p,c);};
function discard(p,c){
 R.turns[p]++;
 R.hands[p]=R.hands[p].filter(x=>x!==c);R.disc.push(c);R.sel.clear();R.newId=null;
 if(!R.hands[p].length)return endRound(p);
 if(prefHand(p))return endRound(p,true);
 R.turn=nextSeat(p);R.phase='draw';R.took=null;R.noDisc.clear();msg(`${name(p)} رمى ${c.lbl}${c.sym}`);
 if(BOT(R.turn)){render();setTimeout(()=>botTurn(R.turn),900);}else if(M.mode==='friend')handoff();else render();}
$('sortS').onclick=()=>{R.sort='suit';render();};$('sortR').onclick=()=>{R.sort='rank';render();};

/* ---------- الكمبيوتر ---------- */
function botTurn(p){
 const hard=M.level==='hard';
 if(R.phase==='draw'){
  const h=R.hands[p],top=R.disc[R.disc.length-1];let use=false;
  if(top){const cur=bestMelds(h),nw=bestMelds([...h,top]);
   use=R.opened[p]?nw.pts>cur.pts:(R.turns[p]>=3&&nw.pts>=need()&&nw.list.some(m=>m.idx.includes(h.length)));}
  if(use){if(!R.opened[p])R.took=top;R.hands[p].push(R.disc.pop());}
  else{const c=drawCard();if(!c)return endRound(null);R.hands[p].push(c);}
  R.phase='play';}
 const P=bestMelds(R.hands[p]);let list=P.list,pts=P.pts;
 if(list.reduce((a,m)=>a+m.idx.length,0)>=R.hands[p].length){list=[...list].sort((a,b)=>a.pts-b.pts).slice(1);pts=list.reduce((a,m)=>a+m.pts,0);}
 const groups=list.map(m=>m.idx.map(i=>R.hands[p][i])),left=R.hands[p].length-groups.reduce((a,g)=>a+g.length,0);
 if(groups.length&&(R.opened[p]||(R.turns[p]>=3&&(pts>=need()||left===1)))&&(R.opened[p]||!R.took||groups.some(g=>g.includes(R.took))))groups.forEach(g=>lay(p,g));
 if(R.opened[p]){let moved=true;
  while(moved&&R.hands[p].length>1){moved=false;
   for(const c of [...R.hands[p]]){if(R.hands[p].length<=1)break;
    const m=R.melds.find(m=>!m.pend&&meldInfo([...m.cards,c]));
    if(m){m.cards.push(c);R.hands[p]=R.hands[p].filter(x=>x!==c);moved=true;}}}}
 if(prefHand(p))return endRound(p,true);
 if(!R.opened[p]&&R.took)returnTaken(p);
 const rest=R.hands[p],ok=rest.filter(c=>rest.length===1||!R.opened[p]||!addable(c)),pool=ok.length?ok:rest;
 const keep=c=>rest.filter(x=>x!==c&&!x.joker&&(x.r===c.r||(x.s===c.s&&Math.abs(x.r-c.r)<=2))).length;
 let d=null,ds=-1e9;pool.forEach(c=>{const sc=c.joker?-99:cpts(c)*(hard?1:1.5)-(hard?keep(c)*6:Math.random()*8);if(sc>ds){ds=sc;d=c;}});
 discard(p,d);}

/* ---------- نهاية الجولة والمباراة ---------- */
function checkEnd(rows){
 if(R.team){const l=R.sc.map((s,u)=>s>=R.limit?u:-1).filter(u=>u>=0);if(!l.length)return false;
  R.winner=l.length===2?(R.sc[0]<R.sc[1]?0:1):1-l[0];return R.over=true;}
 const act=active(),lost=act.filter(p=>R.sc[p]>=R.limit).sort((a,b)=>R.sc[b]-R.sc[a]);
 if(!lost.length)return false;
 if(lost.length>=act.length){R.winner=act.reduce((a,b)=>R.sc[a]<=R.sc[b]?a:b);return R.over=true;}
 lost.forEach(p=>{R.out.add(p);rows.push(`🚪 ${name(p)} خرج من المباراة (بلغ ${R.limit})`);if(R.n>2)R.limit=Math.max(C.MINLIM,R.limit-100);});
 if(active().length<=1){R.winner=active()[0];return R.over=true;}
 return false;}
function endRound(w,pref){
 R.roundOver=true;const rows=[...R.log];
 const J=w!==null?R.hands[w].filter(c=>c.joker).length:0,nonJ=w!==null?R.hands[w].length-J:0;
 const loses=p=>w===null||(R.team?unit(p)!==unit(w):p!==w);
 if(w!==null)rows.unshift(pref?`🏆 ${name(w)} فاز بالتفضيل (${J} جوكر${nonJ?' مع ورقة':''})`:`🏆 ${name(w)} أنهى الجولة (0 نقطة)`);
 active().forEach(p=>{if(!loses(p))return;
  const pen=R.opened[p]?R.hands[p].reduce((a,c)=>a+cpts(c),0):C.FIXED;addPts(p,pen);
  rows.push(`${name(p)}: ${R.opened[p]?`أوراق متبقية +${pen}`:`لم يفرش +${pen} (ثابتة)`}`);});
 if(pref){const done=new Set();active().forEach(p=>{if(!loses(p))return;const u=unit(p);if(R.team&&done.has(u))return;done.add(u);addPts(p,C.JPREF*J);rows.push(`${name(p)}: +${C.JPREF*J} (${J} جوكر مفضّل لدى ${name(w)})`);});}
 if(R.lone!==null&&w!==null&&w!==R.lone&&!R.opened[R.lone]&&loses(R.lone)){addPts(R.lone,50);rows.push(`${name(R.lone)}: +50 (اختار ألعب وحده ولم يفرش)`);}
 const ended=checkEnd(rows);render();
 let h=`<h2>${ended?'نهاية المباراة':'نهاية الجولة'}</h2><div class="rules">${rows.map(r=>`<div>${r}</div>`).join('')}</div><p>${scoreLine()}</p>`;
 if(ended){const hw=R.team?R.winner===0:R.winner===0;cgSave(GAME,hw);
  h=h.replace('نهاية المباراة',`🏆 ${R.team?(R.winner===0?'فريقك':'الفريق الخصم'):name(R.winner)} يفوز بالمباراة!`);}
 const o=overlay(h+`<div class="row"><button id="again">${ended?'مباراة جديدة':'الجولة التالية'}</button></div>`);
 $('again').onclick=()=>{o.remove();ended?startMatch():nextRound();};}
$('rules').onclick=()=>overlay(`<h2>قواعد الرامي</h2><div class="rules">• اللعب من 2 إلى 4 لاعبين، 14 ورقة لكل لاعب و15 للأول، برزمتين و4 جوكر.<br>• الدور: اسحب من الكومة أو الرمية، العب ما تستطيع، ثم ارمِ ورقة.<br>• <b>المجموعة</b>: 3-4 أوراق بنفس الرقم وأشكال مختلفة. <b>المتتالية</b>: 3+ أوراق متتابعة من شكل واحد (A-2-3 وQ-K-A مقبولتان، K-A-2 مرفوضة).<br>• يجوز أكثر من جوكر في المجموعة ما دامت صحيحة. في المتتالية يمكن استبدال الجوكر بالورقة المناسبة تماماً.<br>• <b>المنعة الأولى ${C.OPEN}</b> نقطة، ثم يجب على من لم يفرش أن يتجاوز أعلى منعة بنقطة على الأقل. لا إضافة إلى المجموعات قبل المنعة.<br>• <b>لا يمكن الفرش (المنعة) في أول 3 أدوار</b> لكل لاعب، ويبدأ الفرش من دورك الرابع.<br>• قيمة الآس في المتتالية A-2-3 تساوي 1 (فتكون 1+2+3=6)، وفي Q-K-A وفي المجموعات 10.<br>• استثناءً: يُقبل فرش أقل إذا أمكن فرش كل اليد عدا ورقة الرمي.<br>• إن أخذت من الرمية قبل المنعة فيجب استعمالها في المنعة نفسها وإلا ترجع وتسحب من الكومة وتُحسب غلطة.<br>• <b>غلطة (+${MISTAKE})</b>: رمي ورقة تصلح لمجموعة على الطاولة (تعود إليك ولا ترميها في الدور نفسه).<br>• لا يمكنك إنهاء اليد بالفرش؛ يجب أن تبقي ورقة أخيرة للرمي.<br>• <b>التفضيل</b>: عند الفرش وفي يدك 15 ورقة تُبقي ورقة أخيرة للرمي؛ فإن بقي معها جوكر واحد أو اثنان أو أكثر (ولا ورقة غيرها) فتفوز فوراً، ويُضاف على كل خصم +${C.JPREF} عن كل جوكر.<br>• في المجموعة المكتملة (4 أوراق) تستبدل الجوكر بالورقة الناقصة (مثل K♦ مع K♥ K♠ K♣ + جوكر) فيعود الجوكر إلى يدك.<br>• تُعاد القسمة إن ظهر للاعب 3 أزواج متطابقة (نفس الرقم والشكل) أو زوجان مع جوكر.<br>• عند السحب من الكومة تُظهر اللعبة الورقة التي دخلت يدك بإطار أزرق.<br>• قيم الأوراق: A/J/Q/K = 10، الأرقام بقيمتها، الجوكر ${C.JOKER}. الفائز 0، من فرش يُحسب عليه ما بقي في يده، ومن لم يفرش 100 ثابتة.<br>• من يبلغ ${C.LIMIT} يخرج (وينخفض الحد 100 بعد كل خروج في 3-4 لاعبين حتى ${C.MINLIM}).<br>• فريش/ألعب: إن اختار الجميع فريش تُعاد القسمة، وإن اختار لاعب واحد ألعب وبقي بلا منعة حتى أنهى غيره اليد يُحسب عليه +50.</div><div class="row"><button onclick="this.closest('.overlay').remove()">حسناً</button></div>`);

/* ---------- الإعداد ---------- */
function setupRami(){
 const o=overlay('');const box=o.querySelector('.box');
 const ask=(h,fn)=>{box.innerHTML=h;box.onclick=e=>{const b=e.target.closest('button');if(b)fn(b.dataset);};};
 const mistake=()=>ask('<h2>قيمة الغلطة</h2><div class="row"><button data-v="50">+50</button><button data-v="100">+100</button></div>',d=>{MISTAKE=+d.v;o.remove();startMatch();});
 const level=()=>ask('<h2>مستوى الكمبيوتر</h2><div class="row"><button data-v="easy">سهل</button><button data-v="hard">صعب</button></div>',d=>{M.level=d.v;mistake();});
 const layout=()=>ask('<h2>كيف تريد اللعب؟</h2><div class="row"><button data-v="duel">1 ضد 1<br><small>أنت ضد كمبيوتر</small></button><button data-v="team">2 ضد 2<br><small>أنت وكمبيوتر ضد كمبيوترين</small></button><button data-v="ffa">كل واحد وحده<br><small>أنت ضد 3 كمبيوتر</small></button></div>',d=>{M.layout=d.v;level();});
 ask('<h2>اختر نمط اللعب</h2><div class="row"><button data-m="bot">فردي (ضد الكمبيوتر)</button><button data-m="friend">مع صديق (جهاز واحد)</button></div>',d=>{
  M={mode:d.m,layout:'duel',level:'easy'};d.m==='bot'?layout():mistake();});}
setupRami();
