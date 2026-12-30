// Uno | 108 ورقة | 7 أوراق لكل لاعب | ?ضد الكمبيوتر أو مع صديق
const GAME='uno',CN={r:'الأحمر',y:'الأصفر',g:'الأخضر',b:'الأزرق'},CC={r:'#d63b3b',y:'#f0c11e',g:'#2e9e5b',b:'#2f6fd6'};
let M,S;
const name=p=>M.mode==='bot'?(p?'الكمبيوتر':'أنت'):'اللاعب '+(p+1);
const viewer=()=>M.mode==='bot'?0:S.turn;
function mkDeck(){
 const d=[],L={skip:'⦸',rev:'⇄',d2:'+2'};let id=0;
 const add=(k,c,n,lbl)=>d.push({id:id++,k,c,n,lbl,cls:'u-'+(c||'w'),code:(c||'')+(k==='n'?n:k)});
 ['r','y','g','b'].forEach(c=>{add('n',c,0,0);for(let n=1;n<=9;n++){add('n',c,n,n);add('n',c,n,n);}
  ['skip','rev','d2'].forEach(k=>{add(k,c,null,L[k]);add(k,c,null,L[k]);});});
 for(let i=0;i<4;i++){add('w',null,null,'W');add('w4',null,null,'+4');}
 return shuffle(d);}
const wild=c=>c.k==='w'||c.k==='w4';
const topCard=()=>S.disc[S.disc.length-1];
const playable=c=>wild(c)||c.c===S.color||(c.k==='n'?topCard().k==='n'&&c.n===topCard().n:c.k===topCard().k);

function startMatch(){
 S={deck:mkDeck(),disc:[],hands:[[],[]],turn:0,color:null,over:false,unoFor:null,hide:false,drew:false,lock:false};
 for(let i=0;i<7;i++)for(let p=0;p<2;p++)S.hands[p].push(S.deck.pop());
 let c;do{c=S.deck.pop();if(c.k!=='n')S.deck.unshift(c);}while(c.k!=='n');
 S.disc.push(c);S.color=c.c;msg('ابدأ اللعب!');render();
 if(M.mode==='bot'&&S.turn===1)setTimeout(()=>botPlay(1),900);}
function draw(p){
 if(!S.deck.length){const t=S.disc.pop();S.deck=shuffle(S.disc);S.disc=[t];}
 if(!S.deck.length)return null;const c=S.deck.pop();S.hands[p].push(c);return c;}
function render(){
 const v=viewer(),mine=!S.hide&&S.turn===v&&!S.over&&!S.lock;
 fill($('opp'),S.hands[1-v],{back:1,game:GAME});
 $('deckBox').innerHTML='';$('deckBox').appendChild(cardEl(null,{back:1,game:GAME,click:mine&&!S.drew&&!S.hands[v].some(playable)?()=>humanDraw():null}));
 $('top').innerHTML='';$('top').appendChild(cardEl(topCard(),{game:GAME}));
 $('colorDot').style.background=CC[S.color];$('colorDot').title='اللون الحالي: '+CN[S.color];
 fill($('hand'),S.hands[v],c=>S.hide?{back:1,game:GAME}:{game:GAME,cls:mine&&!playable(c)?'no':'',click:mine&&playable(c)?humanPlay:null});
 $('score').textContent=`${name(1-v)}: ${S.hands[1-v].length} أوراق | ${name(v)}: ${S.hands[v].length} أوراق`;
 $('info').textContent=S.over?'':`الدور: ${name(S.turn)} | اللون: ${CN[S.color]}`;
 $('skip').hidden=!(mine&&S.drew);$('uno').hidden=S.unoFor===null||S.unoFor!==v;}

function humanPlay(c){
 if(wild(c)){const o=overlay('<h2>اختر اللون</h2><div class="cc">'+Object.keys(CC).map(k=>`<button data-c="${k}" style="background:${CC[k]}" title="${CN[k]}"></button>`).join('')+'</div>');
  o.onclick=e=>{const b=e.target.closest('button');if(b){o.remove();playCard(S.turn,c,b.dataset.c);}};}
 else playCard(S.turn,c,c.c);}
function humanDraw(){const p=S.turn,c=draw(p);S.drew=true;msg(c?`سحبت ${c.lbl}`:'لا توجد أوراق');render();if(!c||!playable(c))endTurn(p);}
$('skip').onclick=()=>endTurn(S.turn);

function playCard(p,c,color){
 S.hands[p]=S.hands[p].filter(x=>x!==c);S.disc.push(c);S.color=color;S.drew=false;const o=1-p;let again=false;
 if(c.k==='skip'||c.k==='rev'){again=true;msg(`${name(p)} لعب ${c.k==='skip'?'تخطي':'عكس'} — يلعب مجدداً`);}
 else if(c.k==='d2'){draw(o);draw(o);again=true;msg(`${name(o)} يسحب ورقتين`);}
 else if(c.k==='w4'){for(let i=0;i<4;i++)draw(o);again=true;msg(`${name(o)} يسحب 4 أوراق واللون ${CN[color]}`);}
 else msg(wild(c)?`${name(p)} اختار اللون ${CN[color]}`:`${name(p)} لعب ${c.lbl}`);
 if(!S.hands[p].length)return win(p);
 S.unoFor=null;
 if(S.hands[p].length===1){
  if(M.mode==='bot'&&p===1){msg(`الكمبيوتر: UNO!`);}
  else{S.unoFor=p;S.unoTimer=setTimeout(()=>{if(S.unoFor===p){S.unoFor=null;draw(p);draw(p);msg(`نسيت UNO! — سحبت ورقتين`);render();}},3500);}}
 endTurn(p,again);}
$('uno').onclick=()=>{S.unoFor=null;msg('UNO! 🔔');render();};
function endTurn(p,again){
 S.drew=false;if(!again)S.turn=1-p;
 if(M.mode==='bot'){render();if(S.turn===1)setTimeout(()=>botPlay(1),950);return;}
 if(S.turn!==p){S.hide=true;render();cgHandoff(name(S.turn),()=>{S.hide=false;render();});}else render();}

function botPlay(p){
 const h=S.hands[p],opp=S.hands[1-p].length,pl=h.filter(playable);
 if(!pl.length){const c=draw(p);if(c&&playable(c))return botMove(p,c);msg(`${name(p)} سحب ورقة وتمرّر`);return endTurn(p);}
 let c;const nonW=pl.filter(x=>!wild(x));
 if(M.level==='easy')c=pickRnd(pl);
 else if(opp<=2)c=pl.find(x=>x.k==='d2')||pl.find(x=>x.k==='w4')||pl.find(x=>x.k==='skip'||x.k==='rev')||nonW[0]||pl[0];
 else{const cnt=k=>h.filter(x=>x.c===k).length;c=(nonW.length?nonW.sort((a,b)=>cnt(b.c)-cnt(a.c)||(b.n||9)-(a.n||9))[0]:pl[0]);}
 botMove(p,c);}
function botMove(p,c){
 let color=c.c;if(wild(c)){const cnt={r:0,y:0,g:0,b:0};S.hands[p].forEach(x=>{if(x!==c&&x.c)cnt[x.c]++;});color=M.level==='easy'?pickRnd(Object.keys(CC)):Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];}
 playCard(p,c,color);}

function win(p){
 S.over=true;S.unoFor=null;render();const pts=S.hands[1-p].reduce((a,c)=>a+(c.k==='n'?c.n:wild(c)?50:20),0);
 cgSave(GAME,p===0);
 const o=overlay(`<h2>🏆 ${name(p)} يفوز!</h2><p>نقاط الفوز من أوراق الخصم: ${pts}</p><div class="row"><button id="again">لعبة جديدة</button></div>`);
 $('again').onclick=()=>{o.remove();startMatch();};}

cgSetup(c=>{M=c;startMatch();});
