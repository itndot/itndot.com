'use strict';
// Yandex Metrica, loaded only after the visitor chooses. No counter id in the
// markup means no banner and no script at all: a banner that controls nothing
// would be decoration. The choice is reversible from any [data-analytics] link.
(() => {
 const id=document.body.dataset.metrika;
 if(!id)return;
 const KEY='itndot-analytics';
 const read=()=>{try{return localStorage.getItem(KEY);}catch{return null;}};
 const write=value=>{try{localStorage.setItem(KEY,value);}catch{}};
 let loaded=false;

 function load(){
  if(loaded)return;loaded=true;
  window.ym=window.ym||function(){(window.ym.a=window.ym.a||[]).push(arguments);};
  window.ym.l=Number(new Date());
  // Webvisor and form-content recording stay off here, and must also stay off
  // in the counter's own settings — the flag below cannot override the panel.
  window.ym(id,'init',{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:false,trackHash:false,childIframe:false});
  const script=document.createElement('script');
  script.src='https://mc.yandex.ru/metrika/tag.js';
  script.async=true;
  document.head.appendChild(script);
  // Only the fixed event names from funnel.js are forwarded. No contact, no
  // free text, no full URL: the goal name and the counter's own page view.
  document.addEventListener('itndot:goal',event=>{
   const name=event.detail?.name;
   if(name)window.ym(id,'reachGoal',name);
  });
 }

 function banner(){
  const box=document.createElement('aside');
  box.className='consent-bar';
  box.setAttribute('role','dialog');
  box.setAttribute('aria-label','Visit analytics');
  box.innerHTML='<p>We would like to enable Yandex Metrica to see which pages are useful. Session recording and form contents are not used. The site works fully without it. <a href="https://itndot.ru/privacy/">Learn more</a>.</p>'
   +'<div><button type="button" class="button primary" data-consent="granted">Allow</button>'
   +'<button type="button" class="button secondary" data-consent="denied">Decline</button></div>';
  box.addEventListener('click',event=>{
   const choice=event.target.closest('[data-consent]')?.dataset.consent;
   if(!choice)return;
   write(choice);
   box.remove();
   if(choice==='granted')load();
  });
  document.body.appendChild(box);
  return box;
 }

 let open=null;
 function ask(){if(!open||!open.isConnected)open=banner();}
 document.addEventListener('click',event=>{
  const trigger=event.target.closest('[data-analytics]');
  if(!trigger)return;
  event.preventDefault();
  ask();
 });
 const choice=read();
 if(choice==='granted')load();
 else if(choice!=='denied')ask();
})();
