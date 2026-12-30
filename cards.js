// أدوات مشتركة لألعاب الورق: خلط، رسم الأوراق (مع دعم الصور)، الإعداد، تسليم الجهاز، حفظ النتائج
const $=id=>document.getElementById(id);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const pickRnd=a=>a[Math.random()*a.length|0];
const msg=t=>{const m=$('msg');if(m)m.textContent=t;};
// رسم ورقة: o.game = مجلد الصور (images/<game>/<code>.png)، وتظهر الصورة فقط إن وُجدت وإلا يبقى التصميم المولَّد
function cardEl(c,o={}){
 const e=document.createElement('div');
 e.className='pc'+(o.back?' back':'')+(c&&c.red?' red':'')+(c&&c.cls?' '+c.cls:'')+(o.cls?' '+o.cls:'');
 if(!o.back)e.innerHTML=`<span class="r">${c.lbl}</span><span class="s">${c.sym||''}</span>`;
 if(o.game){const im=new Image();im.alt='';im.src=`images/${o.game}/${o.back?'back':c.code}.png`;im.onload=()=>e.prepend(im);}
 if(o.click){e.classList.add('pick');e.onclick=()=>o.click(c,e);}
 return e;}
function fill(el,cards,o){el.innerHTML='';cards.forEach(c=>el.appendChild(cardEl(c,typeof o==='function'?o(c):o)));}
function overlay(html){const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="box">${html}</div>`;document.body.appendChild(o);return o;}
// نمط اللعب: ضد الكمبيوتر أو مع صديق على نفس الجهاز، ثم مستوى الكمبيوتر
function cgSetup(cb){
 const o=overlay('<h2>اختر نمط اللعب</h2><div class="row"><button data-m="bot">ضد الكمبيوتر</button><button data-m="friend">مع صديق (جهاز واحد)</button></div>');let mode;
 o.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.m){mode=b.dataset.m;if(mode==='friend'){o.remove();return cb({mode,level:'easy'});}
   o.querySelector('.box').innerHTML='<h2>مستوى الكمبيوتر</h2><div class="row"><button data-l="easy">سهل</button><button data-l="hard">صعب</button></div>';}
  else{o.remove();cb({mode,level:b.dataset.l});}};}
// في وضع الصديق: شاشة تخفي الأوراق بين الدورين
function cgHandoff(name,cb){const o=overlay(`<h2>دور ${name}</h2><p style="margin-bottom:12px">سلّم الجهاز لـ ${name} ثم اضغط للمتابعة</p><button id="go">أنا جاهز</button>`);$('go').onclick=()=>{o.remove();cb();};}
// سجلات محفوظة في المتصفح: عدد الانتصارات والمباريات وآخر لعبة
function cgSave(game,won){try{const k='cg_'+game,s=JSON.parse(localStorage.getItem(k))||{w:0,g:0};s.g++;if(won)s.w++;localStorage.setItem(k,JSON.stringify(s));localStorage.setItem('cg_last',game);}catch(e){}}
document.addEventListener('DOMContentLoaded',()=>document.body.insertAdjacentHTML('beforeend','<a class="home" href="index.html">العودة للرئيسية</a><footer>إعداد : <b>Abdallah ahmed</b></footer>'));
