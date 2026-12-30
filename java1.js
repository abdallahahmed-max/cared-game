// الشكّبة التونسية | 40 ورقة (1-10) | هدف المباراة 11 نقطة | الأوراق: ♦ دنانير، ♥ كؤوس، ♠ سيوف، ♣ عصي
const GAME='chkobba',TARGET=11,SUITS=[['d','♦',1],['h','♥',1],['s','♠',0],['c','♣',0]];
let M,S;
const name=p=>M.mode==='bot'?(p?'الكمبيوتر':'أنت'):'اللاعب '+(p+1);
const mkDeck=()=>shuffle(SUITS.flatMap(([k,sym,red])=>Array.from({length:10},(_,i)=>{const v=i+1;return{id:k+v,v,s:k,sym,red,lbl:v<=7?v:['J','Q','K'][v-8],code:k+v};})));
const viewer=()=>M.mode==='bot'?0:S.turn;

function startMatch(){S={tot:[0,0],dealer:1,over:false};newRound();}
function newRound(){
 Object.assign(S,{deck:mkDeck(),piles:[[],[]],chk:[0,0],last:null,roundOver:false,hide:false});
 S.table=S.deck.splice(0,4);S.hands=[[],[]];deal();S.turn=1-S.dealer;
 render();if(M.mode==='bot'&&S.turn===1)setTimeout(()=>botPlay(1),800);else if(M.mode==='friend')handoff();}
function nextRound(){S.dealer^=1;newRound();}
function deal(){for(let i=0;i<3;i++)for(let p=0;p<2;p++)S.hands[p].push(S.deck.pop());}
function handoff(){S.hide=true;render();cgHandoff(name(S.turn),()=>{S.hide=false;render();});}

// خيارات الأخذ: ورقة بنفس القيمة إلزامية، وإلا مجموعة أوراق مجموعها يساوي قيمة الورقة
function options(card,table){
 const same=table.filter(t=>t.v===card.v);if(same.length)return same.map(t=>[t]);
 const out=[];for(let m=1;m<1<<table.length;m++){const g=table.filter((_,i)=>m>>i&1);if(g.length>1&&g.reduce((a,t)=>a+t.v,0)===card.v)out.push(g);}return out;}
const lastPlay=()=>!S.deck.length&&!S.hands[0].length&&!S.hands[1].length;

function render(){
 const v=viewer(),hide=S.hide,mine=!hide&&S.turn===v&&!S.roundOver;
 fill($('opp'),S.hands[1-v],{back:1,game:GAME});
 fill($('table'),S.table,{game:GAME});
 fill($('hand'),hide?S.hands[v]:S.hands[v],c=>hide?{back:1,game:GAME}:{game:GAME,click:mine?humanPlay:null});
 $('score').textContent=`${name(0)}: ${S.tot[0]} | ${name(1)}: ${S.tot[1]} (الهدف ${TARGET})`;
 $('info').textContent=`أوراق السحب المتبقية: ${S.deck.length} | مجموعة ${name(0)}: ${S.piles[0].length} | مجموعة ${name(1)}: ${S.piles[1].length}`;}

function humanPlay(card){
 const p=S.turn,opts=options(card,S.table);
 if(!opts.length)return play(p,card,null);
 if(opts.length===1)return play(p,card,opts[0]);
 const o=overlay('<h2>اختر ما تأخذه</h2><div class="row" id="ch"></div>');
 opts.forEach(g=>{const b=document.createElement('button');b.textContent=g.map(c=>c.lbl+c.sym).join(' + ');b.onclick=()=>{o.remove();play(p,card,g);};$('ch').appendChild(b);});}

function play(p,card,cap){
 S.hands[p]=S.hands[p].filter(c=>c!==card);
 if(cap){
  S.table=S.table.filter(t=>!cap.includes(t));S.piles[p].push(card,...cap);S.last=p;
  if(!S.table.length&&!lastPlay()){S.chk[p]++;msg(`🎉 شكّبة لـ ${name(p)}!`);}else msg(`${name(p)} أخذ ${cap.length+1} أوراق`);
 }else{S.table.push(card);msg(`${name(p)} وضع ${card.lbl}${card.sym} على الطاولة`);}
 pass();}
function pass(){
 if(!S.hands[0].length&&!S.hands[1].length){if(S.deck.length)deal();else return endRound();}
 S.turn^=1;
 if(M.mode==='bot'){render();if(S.turn===1)setTimeout(()=>botPlay(1),900);}else handoff();}

function botPlay(p){
 let best=null,bs=-1e9;const E=M.level==='easy';
 for(const c of S.hands[p]){
  const opts=options(c,S.table);
  if(!opts.length){ // وضع الورقة: تجنّب التفريط في 7 دنانير والسبعات، وتجنّب ترك مجموعاً صغيراً يتيح شكّبة للخصم
   let sc=-c.v*.3-(c.id==='d7'?20:0)-(c.v===7?4:0)-(c.s==='d'?2:0);
   if(!E&&S.table.reduce((a,t)=>a+t.v,0)+c.v<=10)sc-=6;
   if(sc>bs){bs=sc;best=[c,null];}
  }else for(const o of opts){
   const all=[c,...o];let sc=all.length*2+all.filter(x=>x.s==='d').length+all.filter(x=>x.v===7).length*2+(all.some(x=>x.id==='d7')?8:0);
   if(o.length===S.table.length&&!(S.deck.length===0&&S.hands[0].length+S.hands[1].length===1))sc+=10;
   if(E)sc+=Math.random()*6;if(sc>bs){bs=sc;best=[c,o];}
  }}
 play(p,best[0],best[1]);}

function endRound(){
 if(S.table.length&&S.last!==null){S.piles[S.last].push(...S.table);S.table=[];}
 const cnt=(p,f)=>S.piles[p].filter(f).length,pts=[0,0],rows=[];
 const award=(lab,a,b)=>{if(a!==b){const w=a>b?0:1;pts[w]++;rows.push([lab,name(w)]);}};
 award('الكارتة (الأكثر أوراقاً)',cnt(0,()=>1),cnt(1,()=>1));
 award('الدنانير (الأكثر ♦)',cnt(0,c=>c.s==='d'),cnt(1,c=>c.s==='d'));
 const s7=[0,1].map(p=>cnt(p,c=>c.v===7));
 if(s7[0]!==s7[1])award('البرمّيلة (الأكثر سبعات)',s7[0],s7[1]);else award('البرمّيلة (الأكثر ستات)',cnt(0,c=>c.v===6),cnt(1,c=>c.v===6));
 const h=S.piles[0].some(c=>c.id==='d7')?0:1;pts[h]++;rows.push(['الحاية (7 ♦)',name(h)]);
 [0,1].forEach(p=>{if(S.chk[p]){pts[p]+=S.chk[p];rows.push([`الشكّبة × ${S.chk[p]}`,name(p)]);}});
 S.tot[0]+=pts[0];S.tot[1]+=pts[1];S.roundOver=true;render();
 const end=(S.tot[0]>=TARGET||S.tot[1]>=TARGET)&&S.tot[0]!==S.tot[1];
 let h2=`<h2>نتيجة الجولة</h2><table>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p>${name(0)}: +${pts[0]} (المجموع ${S.tot[0]}) | ${name(1)}: +${pts[1]} (المجموع ${S.tot[1]})</p>`;
 if(end){S.over=true;const w=S.tot[0]>S.tot[1]?0:1;cgSave(GAME,w===0);h2=h2.replace('نتيجة الجولة',`🏆 ${name(w)} يفوز بالمباراة!`)+'<div class="row"><button id="again">لعبة جديدة</button></div>';}
 else h2+='<div class="row"><button id="again">الجولة التالية</button></div>';
 const o=overlay(h2);$('again').onclick=()=>{o.remove();end?startMatch():nextRound();};}

cgSetup(c=>{M=c;startMatch();});
