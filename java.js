// البوابة: الانتقال للألعاب + عرض السجلات المحفوظة في localStorage
const NAMES={chkobba:'الشكّبة التونسية',rami:'الرامي التونسي',uno:'Uno'};
document.querySelectorAll('.game').forEach(c=>c.querySelector('button').onclick=()=>location.href=c.dataset.href);
try{
 document.querySelectorAll('[data-b]').forEach(b=>{const s=JSON.parse(localStorage.getItem('cg_'+b.dataset.b))||{w:0,g:0};b.textContent=s.g?`🏆 انتصاراتك: ${s.w} من ${s.g} مباراة`:'لم تلعب بعد';});
 const l=localStorage.getItem('cg_last');document.getElementById('last').textContent=l?`آخر لعبة: ${NAMES[l]}`:'';
}catch(e){}
