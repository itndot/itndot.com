'use strict';
// First-party event hooks only. No external requests, identifiers or storage.
// A reviewed analytics adapter may subscribe later; never forward field values.
(() => {
 const allowed=new Set(['lead_submit','audit_click','tg_click','phone_click','email_click','consultation_click','brief_prepared','brief_copied']);
 const canonical=document.querySelector('link[rel="canonical"]')?.href;
 const page=canonical?new URL(canonical).pathname:'/';
 const direction=/^\/(develop|support|academy|ai)\//.exec(page)?.[1]||'general';
 window.itndotGoal=name=>{if(allowed.has(name))document.dispatchEvent(new CustomEvent('itndot:goal',{detail:{name,page,direction}}));};
 document.addEventListener('click',event=>{
  const tagged=event.target.closest('[data-goal]');
  if(tagged)window.itndotGoal(tagged.dataset.goal);
  const link=event.target.closest('a[href]');if(!link)return;
  const href=link.getAttribute('href')||'';
  if(href==='#contact')window.itndotGoal('consultation_click');
  if(href.startsWith('tel:'))window.itndotGoal('phone_click');
  if(href.startsWith('mailto:'))window.itndotGoal('email_click');
  if(link.href.startsWith('https://t.me/'))window.itndotGoal('tg_click');
 });
 document.addEventListener('itndot:lead-sent',()=>window.itndotGoal('lead_submit'));
})();
