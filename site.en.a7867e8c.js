'use strict';
const TOPIC_EN={"Start":"Start","Business website":"Business website","Web platform or MVP":"Web platform or MVP","AI document processing":"AI document processing","DevOps infrastructure support":"DevOps infrastructure support","Consultation: Product development":"Consultation: Product development","Consultation: Infrastructure and DevOps":"Consultation: Infrastructure and DevOps","Consultation: AI for your business":"Consultation: AI for your business","Consultation: Training for people and teams":"Consultation: Training for people and teams","Monitoring, backups and recovery":"Monitoring, backups and recovery","AI agents and business process automation":"AI agents and business process automation","AI assistant for company knowledge":"AI assistant for company knowledge","Kubernetes and CI/CD setup":"Kubernetes and CI/CD setup","IT infrastructure audit":"IT infrastructure audit","DevOps training with a mentor":"DevOps training with a mentor","Corporate DevOps training":"Corporate DevOps training","Applications and API integrations":"Applications and API integrations","Business websites":"Business websites","Migrating servers and services to the cloud":"Migrating servers and services to the cloud","Audit":"Audit","General question":"General question","Platforms and internal systems":"Platforms and internal systems","Post-launch support":"Post-launch support","Business":"Business","Corporate":"Corporate"};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('[data-tilt]').forEach(card=>{
 let frame=0;const reset=()=>{cancelAnimationFrame(frame);card.style.removeProperty('--rx');card.style.removeProperty('--ry');};
 card.addEventListener('pointermove',e=>{if(reduced.matches||!fine.matches)return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{card.style.setProperty('--rx',`${(0.5-y)*5}deg`);card.style.setProperty('--ry',`${(x-0.5)*5}deg`);card.style.setProperty('--mx',`${x*100}%`);card.style.setProperty('--my',`${y*100}%`);});},{passive:true});
 card.addEventListener('pointerleave',reset);reduced.addEventListener('change',reset);
});
const form=document.querySelector('#contact-form'),status=document.querySelector('#contact-status'),dialog=document.querySelector('#brief-dialog');
const api=document.body.dataset.leadApi||'';
const openedAt=Date.now();
const MIN_FILL_MS=3000;
let directDelivery=false;

// One short label built from a fixed vocabulary, never the raw query string.
// utm_term is deliberately ignored: a search query can carry a person's name.
const SOURCES=['yandex','google','vk','telegram','max','direct','partner','email'];
const MEDIUMS=['cpc','cpm','organic','social','referral','email','banner'];
const clean=value=>String(value||'').toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^[-_]+|[-_]+$/g,'');
// Segments, not a truncated string: cutting the whole label at 24 characters
// turned support_migration_ru_search into ..._ru_sea and lost the campaign.
const segments=(value,max)=>clean(value).split(/[_-]+/).filter(Boolean).map(part=>part.slice(0,24)).slice(0,max);
function campaignLabel(search){
 const query=new URLSearchParams(search);
 const source=clean(query.get('utm_source'));
 if(!SOURCES.includes(source))return '';
 const parts=[source];
 const medium=clean(query.get('utm_medium'));
 if(MEDIUMS.includes(medium))parts.push(medium);
 parts.push(...segments(query.get('utm_campaign'),6-parts.length));
 const label=parts.join('_');
 return /^[a-z0-9]{1,24}(?:[_-][a-z0-9]{1,24}){0,5}$/.test(label)?label:'';
}
// Kept for this tab only, so the label survives a walk to the contacts page
// without becoming a durable identifier on the device.
function remember(key,fresh){
 try{const stored=sessionStorage.getItem(key);if(stored)return stored;if(fresh)sessionStorage.setItem(key,fresh);return fresh;}
 catch{return fresh;}
}
const query=new URLSearchParams(location.search);
const yclidParam=query.get('yclid')||'';
const source=remember('itndot-source',campaignLabel(location.search));
const yclid=remember('itndot-yclid',/^[0-9]{1,32}$/.test(yclidParam)?yclidParam:'');
// ATTRIBUTION-START
// First touch of the visit, RAW signals only. The server decides the channel and
// the platform (api/attribution.mjs); this block never classifies anything.
// Sent: utm_source / utm_medium / utm_campaign (cleaned, short), the referrer HOST
// (no path, no query) and a "gclid was present" flag. Never kept: the full
// referrer address, the gclid value, utm_term, utm_content, other parameters.
// Strict first touch: once a touch is stored for this tab it is never changed.
// A same-site referrer is not a new touch, tags on such a link are ignored.
const FIRST_PARTY=['itndot.ru','pilot.itndot.ru','api.itndot.ru'];
const cleanUtm=(value,max)=>{const v=String(value||'').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').replace(/^[-_.]+|[-_.]+$/g,'');return v.length<=max?v:v.slice(0,max).replace(/[-_.]+$/,'');};
const HOST_LABEL=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
function hostOf(value){
 try{
  const url=new URL(String(value||''));if(!/^https?:$/.test(url.protocol))return '';
  const host=url.hostname.toLowerCase().replace(/\.$/,'').replace(/^www\./,'');
  if(/^[0-9.]+$/.test(host)||host.includes(':'))return '';
  const labels=host.split('.');
  return host.length<=100&&labels.length>=2&&labels.length<=6&&labels.every(l=>HOST_LABEL.test(l))?host:'';
 }catch{return '';}
}
// Returns null for a same-site referrer, otherwise an object ({} is a direct start).
function rawTouch({search='',referrer='',own=''}={}){
 const host=hostOf(referrer);
 if(host&&(host===hostOf(`https://${own}/`)||FIRST_PARTY.includes(host)))return null;
 const query=new URLSearchParams(search);
 const out={};
 for(const [key,param,max] of [['utmSource','utm_source',40],['utmMedium','utm_medium',24],['utmCampaign','utm_campaign',60]]){const v=cleanUtm(query.get(param),max);if(v)out[key]=v;}
 if(host)out.refHost=host;
 if(/^[A-Za-z0-9_-]{1,100}$/.test(query.get('gclid')||''))out.gclid=true;
 return out;
}
// Only what rawTouch can produce survives a read from storage.
function touchPayload(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const out={};
 for(const [key,max] of [['utmSource',40],['utmMedium',24],['utmCampaign',60]])if(typeof value[key]==='string'&&value[key]&&cleanUtm(value[key],max)===value[key])out[key]=value[key];
 if(typeof value.refHost==='string'&&hostOf(`https://${value.refHost}/`)===value.refHost)out.refHost=value.refHost;
 if(value.gclid===true)out.gclid=true;
 return out;
}
// This tab only (sessionStorage), no cookie, no id. Gone when the tab closes.
function currentTouch(){
 try{const stored=sessionStorage.getItem('itndot-touch');if(stored)return touchPayload(JSON.parse(stored));}catch{}
 const found=rawTouch({search:location.search,referrer:document.referrer,own:location.hostname});
 if(!found)return null;
 try{sessionStorage.setItem('itndot-touch',JSON.stringify(found));}catch{}
 return found;
}
const touch=currentTouch();
// ATTRIBUTION-END
// ATTRIBUTION-END

// Waiting is bounded: a hung request must never hold the form hostage.
const CONFIG_TIMEOUT_MS=6000,SEND_TIMEOUT_MS=15000;
const newKey=()=>{
 try{if(crypto.randomUUID)return crypto.randomUUID();}catch{}
 const bytes=new Uint8Array(16);try{crypto.getRandomValues(bytes);}catch{for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);}
 return [...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
};
// One request for every lead form (page form and modal). Never throws.
//  {status:'saved',number,duplicate}   the server confirmed a number
//  {status:'refused',reason,started}   a DEFINITE refusal: either we never started the request
//                                      (offline before sending) or the API answered with a
//                                      machine-readable error code it is known to send before writing
//  {status:'unknown'}                  everything else once the request has begun (timeout, cut
//                                      connection, 5xx or HTML from an intermediary, unknown code):
//                                      the lead may or may not exist. navigator.onLine is NOT consulted
//                                      after the request began: it says nothing about what the server did.
const REFUSAL_REASON={rate_limited:'rate',idempotency_conflict:'conflict',contact_not_configured:'closed',storage_unavailable:'closed'};
const KNOWN_REFUSALS=new Set([...Object.keys(REFUSAL_REASON),'invalid_fields','invalid_json','json_required','too_large','origin_not_allowed']);
async function sendLead(data,key,attribution=null){
 if(navigator.onLine===false)return {status:'refused',reason:'offline',started:false};
 const control=new AbortController(),timer=setTimeout(()=>control.abort(),SEND_TIMEOUT_MS);
 try{
  const payload={name:data.name,contact:data.contact,direction:data.direction,topic:data.topic,message:data.message,
   consent:data.consent,consentVersion:data.consentVersion,website:data.website,page:location.pathname,siteVariant:'com',source,yclid,elapsed:Date.now()-openedAt};
  if(key)payload.idempotencyKey=key;
  if(attribution)payload.attribution=attribution;
  const response=await fetch(`${api}/leads`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:control.signal});
  const body=await response.json().catch(()=>null);
  if(response.ok&&body?.ok&&body.number)return {status:'saved',number:body.number,duplicate:Boolean(body.duplicate)};
  if(response.ok)return {status:'unknown'};
  const code=typeof body?.error==='string'&&KNOWN_REFUSALS.has(body.error)?body.error:'';
  if(!code)return {status:'unknown'};
  return {status:'refused',reason:REFUSAL_REASON[code]||'invalid',started:true};
 }catch{
  return {status:'unknown'};
 }finally{clearTimeout(timer);}
}
// Conversion: the FIRST confirmation of a lead number in this session counts,
// once, whether it arrived as 201 or as a 200 duplicate after a lost answer.
// The counter hears only the event: no number, key or field value. Locally we
// keep a short non-reversible-looking tag of the number (sessionStorage, this
// tab only) so a second confirmation of the same lead is not counted again.
const counted=new Set();
const tagOf=number=>{let h=0x811c9dc5;for(const ch of `itndot:${number}`){h^=ch.charCodeAt(0);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16);};
function countConversion(number){
 const tag=tagOf(number);
 try{for(const t of JSON.parse(sessionStorage.getItem('itndot-counted')||'[]'))counted.add(t);}catch{}
 if(counted.has(tag))return;
 counted.add(tag);
 try{sessionStorage.setItem('itndot-counted',JSON.stringify([...counted].slice(-20)));}catch{}
 document.dispatchEvent(new CustomEvent('itndot:lead-sent'));
}
const flag=field=>{const bad=field.type==='checkbox'?!field.checked:!field.value.trim();field.setAttribute('aria-invalid',bad?'true':'false');return !bad;};
// Marks required fields invalid on input/submit; returns a check() that flags all and reports validity.
function wireValidation(formEl){
 const fields=()=>[...formEl.querySelectorAll('[required]')];
 fields().forEach(field=>{const again=()=>{if(field.getAttribute('aria-invalid')==='true')flag(field);};field.addEventListener('input',again);field.addEventListener('change',again);});
 formEl.addEventListener('invalid',e=>flag(e.target),true);
 return ()=>{const ok=fields().map(flag).every(Boolean);if(!ok)formEl.querySelector('[aria-invalid="true"]')?.focus();return ok;};
}

const CONTACT_EMAIL=/^[^\s@]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})+$/i;
const CONTACT_HANDLE=/^@?[a-z0-9_]{5,32}$/i;
const CONTACT_TG=/^https:\/\/t\.me\/[a-z0-9_]{4,32}$/i;
const CONTACT_PHONE=/^[+()\d\s-]{10,25}$/;
const phoneDigits=value=>value.replace(/\D/g,'').length;
// Повторяем серверное правило, чтобы человек не получал отказ после отправки.
const contactOk=value=>CONTACT_EMAIL.test(value)||CONTACT_HANDLE.test(value)||CONTACT_TG.test(value)||(CONTACT_PHONE.test(value)&&phoneDigits(value)>=10&&phoneDigits(value)<=15);
const CONTACT_HINT='Enter a phone number (10–15 digits), an email, or a Telegram handle like @username — at least 5 characters.';
const checkContact=(formEl,statusEl)=>{const field=formEl.querySelector('[name=contact]');if(!field)return true;const value=String(field.value||'').trim();if(contactOk(value)){field.setAttribute('aria-invalid','false');return true;}field.setAttribute('aria-invalid','true');statusEl.textContent=CONTACT_HINT;field.focus();return false;};

if(form){
 const hiddenDirection=document.querySelector('#lead-direction'),hiddenTopic=document.querySelector('#lead-topic');
 const labels=JSON.parse(form.dataset.directions||'{}');
 const UNKNOWN='unknown';
 const labelOf=id=>labels[id]||'';
 // "Develop — Разработка" → "Разработка": the part a person recognises.
 const shortLabel=id=>id===UNKNOWN?'':String(labelOf(id)).split(' — ').pop();
 const consentFields=document.querySelector('#consent-fields');
 // What this page itself knows (direction page, service page). The page form
 // starts from it, a modal opened without a trigger starts from it too.
 const pageDefaults={direction:labels[hiddenDirection.value]?hiddenDirection.value:UNKNOWN,topic:hiddenTopic?hiddenTopic.value:''};
 // Delivery contract announced by the API. An older API announces nothing, and
 // then the page keeps to the old contract: no "unknown", no key, no retry.
 const features={unknownDirection:false,idempotency:false,attribution:false,ttlHours:24};
 // The two forms never share state: a topic chosen for the dialog must not
 // end up in the page form, and closing the dialog must not leave it behind.
 const pageState={...pageDefaults};
 const dialogState={...pageDefaults};

 function renderContext(box,state){
  if(!box)return;
  const parts=[shortLabel(state.direction),TOPIC_EN[state.topic]||state.topic].filter(Boolean);
  box.hidden=parts.length===0;
  const text=box.querySelector('[data-lead-context-text]');if(text)text.textContent=parts.join(' · ');
 }
 function bindReset(box,state,after){
  box?.querySelector('[data-lead-context-reset]')?.addEventListener('click',()=>{state.direction=UNKNOWN;state.topic='';after();});
 }
 // Direction and topic as the API will see them.
 function wire(state){
  if(state.direction===UNKNOWN&&!features.unknownDirection)return {direction:'develop',topic:state.topic||'General question'};
  return {direction:state.direction,topic:state.topic};
 }

const OLD_UNKNOWN='We did not get a confirmation from the server — your request may have been saved, so please do not resend it right away. Your data is still in the form. Contact us another way to check.';
 // A small notice outside the forms, for a result that belongs to a form nobody is looking at. It stays until
 // the person closes it: a result is never removed by a timer.
 function toast(text,onClose){
  let box=document.querySelector('.lead-toast');
  if(!box){box=document.createElement('div');box.className='lead-toast';box.setAttribute('role','status');document.body.append(box);}
  const item=document.createElement('p');item.className='lead-toast-item';
  const label=document.createElement('span');label.textContent=text;
  const close=document.createElement('button');close.type='button';close.className='lead-result-close';close.textContent='Close';
  item.append(label,close);box.append(item);box.hidden=false;
  const remove=()=>{item.remove();if(!box.querySelector('.lead-toast-item'))box.hidden=true;};
  close.addEventListener('click',()=>{remove();onClose?.();});
  return {remove,update:value=>{label.textContent=value;}};
 }
 const refreshers=[];
 const refreshAll=()=>refreshers.forEach(refresh=>refresh());

 // One submit pipeline for both forms. `state` is that form's own context.
 // Every send is an ATTEMPT bound to a snapshot of the draft (its signature) and numbered within the form:
 //  - same draft → same attempt → same key, so a retry cannot double a lead the server already holds;
 //  - changed draft → a new attempt with a new key (and no promise about duplicates if an earlier one may have landed);
 //  - the outcome of an attempt is always reported about THAT attempt (its number, time, topic and, when there
 //    is one, the lead number). Nothing is concluded about another attempt from the fact that the drafts differ;
 //  - an outcome that arrives when the form holds another draft is not applied to the form: it is counted as a
 //    conversion of its own lead (once per number) and kept in a list of results until the person closes it;
 //  - the retry offer and its "no duplicate" promise belong to ONE draft: edit the text, contact or topic and they
 //    go away (the attempt stays in the list, neutrally); return to the same draft and they come back.
 // While an attempt is waiting, sending the same draft again is blocked; a different draft is a separate attempt.
 // Nothing about a draft is written to localStorage, sessionStorage or IndexedDB.
 function leadSubmit({formEl,statusEl,button,state,done,isVisible=()=>true,place}){
  const attempts=new Map();let counter=0;
  const results=document.createElement('div');results.className='lead-echo';results.dataset.leadEcho='';results.setAttribute('role','status');results.hidden=true;
  (place||(box=>statusEl.after(box)))(results);
  const notes=new Map();// attempt → {item,label,toast}
  const hhmm=at=>new Date(at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  const tag=attempt=>`Attempt ${attempt.n} (${hhmm(attempt.startedAt)}${attempt.label?`, topic «${attempt.label}»`:''})`;
  function dropNote(attempt){
   const entry=notes.get(attempt);if(!entry)return;
   entry.item.remove();entry.toast?.remove();notes.delete(attempt);
   if(!notes.size)results.hidden=true;
  }
  // One line per attempt, kept until the person closes it.
  function note(attempt,text){
   let entry=notes.get(attempt);
   if(!entry){
    const item=document.createElement('p');item.className='lead-result';
    const label=document.createElement('span');
    const close=document.createElement('button');close.type='button';close.className='lead-result-close';close.textContent='Hide';
    close.setAttribute('aria-label',`Hide: attempt ${attempt.n}`);
    item.append(label,close);results.append(item);
    entry={item,label,toast:null};notes.set(attempt,entry);
    close.addEventListener('click',()=>dropNote(attempt));
   }
   entry.label.textContent=text;results.hidden=false;
   if(!isVisible()){if(entry.toast)entry.toast.update(text);else entry.toast=toast(text,()=>dropNote(attempt));}
  }
 const draft=()=>{const data={...Object.fromEntries(new FormData(formEl)),...wire(state)};return {data,sig:JSON.stringify(data)};};
  const contextLabel=()=>[shortLabel(state.direction),TOPIC_EN[state.topic]||state.topic].filter(Boolean).join(' · ');
  const ttlHours=()=>features.ttlHours;
  const arrow=' <span aria-hidden="true">↗</span>';
  // Touch the button only when its state really changes: rewriting it on every `change` event would
  // replace its content between mousedown and mouseup (focus moving off a text field fires `change`),
  // and Safari then drops the click.
  function refresh(){
   if(!directDelivery)return;
   syncHelp();
   const attempt=attempts.get(draft().sig);
   const want=attempt?.inFlight?'busy':attempt?.needsConfirm?'confirm':'idle';
   if(button.dataset.leadState===want)return;
   button.dataset.leadState=want;
   button.disabled=want==='busy';
   if(want==='busy')button.textContent='Sending…';
   else button.innerHTML=(want==='confirm'?'Send as a new request':'Send request')+arrow;
  }
  button.dataset.leadState='idle';
  refreshers.push(refresh);
  formEl.addEventListener('input',refresh);formEl.addEventListener('change',refresh);
  const fallback=formEl.querySelector('[data-lead-fallback]'),actions=formEl.querySelector('[data-lead-actions]'),resend=formEl.querySelector('[data-lead-resend]');
  const showHelp=({again})=>{
   if(fallback)fallback.hidden=false;
   const brief=formEl.querySelector('[data-lead-brief]');
   if(resend)resend.hidden=!again;
   if(brief)brief.hidden=false;
   if(actions)actions.hidden=false;
  };
  const clearHelp=()=>{shown=null;if(fallback)fallback.hidden=true;if(actions)actions.hidden=true;if(resend)resend.hidden=true;};
  resend?.addEventListener('click',()=>formEl.requestSubmit());
  // The help block (status text, the retry button and its promise) belongs to the ONE attempt in `shown`.
  // When the draft no longer matches it, the retry is hidden and the attempt is parked as a neutral line in the
  // results; when the draft matches it again, the line goes and the help returns (within the key's lifetime).
  let shown=null;
  const expired=attempt=>attempt.maybeSaved&&!attempt.needsConfirm&&features.idempotency&&Date.now()-attempt.startedAt>ttlHours()*3600000;
  const expiredText=()=>`More than ${ttlHours()} h have passed since the first attempt: if the request arrived then, sending it again may create a duplicate. If you still want to, press «Send as a new request» — or contact us another way.`;
  function park(){
   const attempt=shown;if(!attempt)return;
   shown=null;statusEl.textContent='';if(resend)resend.hidden=true;
   attempt.parked=true;
   note(attempt,`${tag(attempt)}: ${attempt.stale}`);
  }
  function unpark(attempt){
   dropNote(attempt);attempt.parked=false;shown=attempt;
   if(expired(attempt)){attempt.needsConfirm='expired';attempt.help={text:expiredText(),again:false};attempt.stale='more time has passed since the first attempt — the request may have arrived. Contact us to check.';}
   statusEl.textContent=attempt.help.text;showHelp({again:attempt.help.again});
  }
  function syncHelp(){
   const sig=draft().sig;
   if(shown&&shown.sig!==sig)park();
   if(!shown){const attempt=attempts.get(sig);if(attempt?.parked&&attempt.help&&!attempt.inFlight)unpark(attempt);}
  }
  // What to tell the person. `text` is for the form they are looking at, `stale` for the one-line note
  // about an attempt they have already moved away from. A "not saved" claim is made ONLY for a definite
  // refusal with no earlier attempt that could have landed.
  function explain(result,attempt){
   const hours=ttlHours(),idem=features.idempotency;
   const own=attempt.maybeSaved,earlier=attempt.prior&&!own;
   if(result.status==='unknown'){
    if(!idem)return {text:OLD_UNKNOWN,stale:'no confirmation received — the request may have arrived. Contact us to check.',again:false};
    return {text:`We did not get a confirmation from the server — the request may have been saved. Your data is still in the form. You can send it again with the same text: if the request already arrived, no duplicate will be created (within ${hours} h). Or contact us another way.`,
     stale:'no confirmation received — we are not sure the request arrived. Contact us to check.',again:true};
   }
   const reason=result.reason;
   if(reason==='conflict')return {text:'This data differs from what was already sent with the same key, so we will not retry it automatically. Contact us another way — or, if this is a separate request, press «Send as a new request».',
    stale:'the data differs from what was already sent — we are not sure the request arrived. Contact us.',again:false};
   if(own||earlier){
    const stale='we are not sure the request arrived — the previous attempt may have been saved. Contact us to check.';
    const tail=own&&idem?`You can send it again with the same text (no duplicate will be created within ${hours} h) or contact us another way.`:'Sending again may create a duplicate — if in doubt, contact us another way.';
    if(reason==='offline')return {text:`No internet connection — this attempt did not start, but the previous one may have gone through: we are not sure there is no request. Your data is still in the form. ${tail}`,stale,again:idem};
    return {text:`The server did not accept this attempt, but the previous one may have gone through — we are not sure there is no request. Your data is still in the form. ${tail}`,stale,again:idem};
   }
   if(reason==='rate')return {text:'Too many attempts. Please wait a moment or contact us another way.',stale:'too many attempts, the request was not saved.',again:false};
   if(reason==='closed')return {text:'Requests cannot be accepted right now — the request was not saved. Contact us another way.',stale:'requests cannot be accepted right now, the request was not saved.',again:false};
   if(reason==='offline')return {text:'No internet connection — the request was not sent. Your data is still in the form.',stale:'no connection, the request was not sent.',again:false,quiet:true};
   return {text:'Check your name, contact and consent checkbox — the request was not saved.',stale:'the request was not saved — check your details.',again:false,quiet:true};
  }
  // The outcome for the draft that is in the form now: text, retry offer, contacts.
  function present(attempt,say){
   statusEl.textContent=say.text;
   if(say.quiet){shown=null;return;}
   showHelp({again:say.again});
   shown=attempt;attempt.stale=say.stale;
   attempt.help=attempt.maybeSaved||attempt.needsConfirm?{text:say.text,again:say.again}:null;
  }
  async function run(){
   syncHelp();
   const {data,sig}=draft();
   let attempt=attempts.get(sig);
   if(attempt?.inFlight)return;
   const now=Date.now();
   clearHelp();
   if(attempt&&attempt.parked){dropNote(attempt);attempt.parked=false;}
   if(attempt&&expired(attempt)){
    attempt.needsConfirm='expired';attempt.stale='more time has passed since the first attempt — the request may have arrived. Contact us to check.';
    present(attempt,{text:expiredText(),stale:attempt.stale,again:false});
    refresh();return;
   }
   let earlier=[...attempts.values()].some(a=>a.maybeSaved);
   if(attempt?.needsConfirm){attempts.delete(sig);attempt=null;earlier=true;}
   if(!attempt){attempt={sig,n:++counter,key:newKey(),startedAt:now,maybeSaved:false,prior:earlier,label:contextLabel(),needsConfirm:'',inFlight:false,parked:false,help:null,stale:''};attempts.set(sig,attempt);}
   attempt.inFlight=true;statusEl.textContent='';refresh();
   const result=await sendLead(data,features.idempotency?attempt.key:null,features.attribution?touch:null);
   attempt.inFlight=false;
   const current=draft().sig===sig;
   if(result.status==='saved'){
    attempts.delete(sig);
    countConversion(result.number);
    if(current){done(result);if(!isVisible())toast(`${tag(attempt)}: request #${result.number} received — we will reply within one business day.`);}
    else note(attempt,`${tag(attempt)}: request #${result.number} received — we will reply within one business day.`);
    refresh();return;
   }
   if(result.status==='unknown')attempt.maybeSaved=true;
   if(result.reason==='conflict')attempt.needsConfirm='conflict';
   const say=explain(result,attempt);
   attempt.stale=say.stale;
   if(!current){
    attempt.help=attempt.maybeSaved||attempt.needsConfirm?{text:say.text,again:say.again}:null;
    attempt.parked=true;note(attempt,`${tag(attempt)}: ${say.stale}`);
   }
   else present(attempt,say);
   refresh();
  }
  run.refresh=refresh;run.helpShown=()=>Boolean(shown);
  return run;
 }

 // ---- page form ----
 const pageContext=form.querySelector('[data-lead-context]');
 const syncPage=()=>{if(hiddenDirection)hiddenDirection.value=pageState.direction;if(hiddenTopic)hiddenTopic.value=pageState.topic;renderContext(pageContext,pageState);refreshAll();};
 bindReset(pageContext,pageState,syncPage);syncPage();

 function prepareBrief(data){
  const lines=['Hello Yaroslav! I am writing from the it&. website','',`Name: ${data.name||'—'}`,`Area: ${labelOf(pageState.direction)}`];
  if(pageState.topic)lines.push(`Topic: ${TOPIC_EN[pageState.topic]||pageState.topic}`);
  if(data.contact)lines.push(`Contact: ${data.contact}`);
  lines.push('',`Task: ${String(data.message||'').trim()||'I would like to discuss the options and understand where to start.'}`);
  document.querySelector('#brief-text').value=lines.join('\n');
  document.querySelector('#copy-status').textContent='';
  dialog.showModal();
  window.itndotGoal?.('brief_prepared');
 }

 // ---- /config: bounded, and its failure is a visible state ----
 const notice=document.querySelector('#config-notice'),noticeText=document.querySelector('#config-notice-text'),noticeRetry=document.querySelector('#config-retry');
 const pageFallback=form.querySelector('[data-lead-fallback]');
 const submitButton=document.querySelector('#submit-contact');
 function enableDirect(config){
  const consent=document.querySelector('#consent');
  if(!consent||!consentFields)return false;
  features.unknownDirection=config.features?.unknownDirection===true;
  features.idempotency=config.features?.idempotency===true;
  features.attribution=config.features?.attribution===true;
  if(Number(config.idempotencyTtlHours)>0)features.ttlHours=Number(config.idempotencyTtlHours);
  directDelivery=true;
  consentFields.hidden=false;
  consent.required=true;
  if(config.consentVersion)document.querySelectorAll('[name="consentVersion"]').forEach(input=>{input.value=config.consentVersion;});
  submitButton.innerHTML='Send request <span aria-hidden="true">↗</span>';
  document.querySelector('#form-note').textContent='We will contact you using the details you gave within one business day.';
  if(notice)notice.hidden=true;
  if(pageFallback)pageFallback.hidden=true;
  return true;
 }
 function showCopyMode(why){
  directDelivery=false;
  if(!notice)return;
  noticeText.textContent=why==='closed'
   ?'Direct submission is currently turned off. You can prepare a message for Telegram or contact us another way.'
   :'Direct submission is currently unavailable: the request server did not respond. You can prepare a message for Telegram or contact us another way — or check again.';
  notice.hidden=false;
  if(pageFallback)pageFallback.hidden=false;
  if(noticeRetry){noticeRetry.disabled=false;noticeRetry.textContent='Check again';}
 }
 async function loadConfig(){
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),CONFIG_TIMEOUT_MS);
  try{
   const response=await fetch(`${api}/config`,{cache:'no-store',signal:control.signal});
   const config=response.ok?await response.json():null;
   if(!config)return showCopyMode('down');
   if(!config.enabled)return showCopyMode('closed');
   if(!enableDirect(config))showCopyMode('down');
  }catch{showCopyMode('down');}
  finally{clearTimeout(timer);}
 }
 if(api)loadConfig();
 noticeRetry?.addEventListener('click',()=>{noticeRetry.disabled=true;noticeRetry.textContent='Checking…';loadConfig();});

 const validate=wireValidation(form);
 const sendPage=leadSubmit({formEl:form,statusEl:status,button:submitButton,state:pageState,done:result=>{
  status.textContent=`Thank you! Request #${result.number} received — we will reply within one business day.`;
  form.reset();
  Object.assign(pageState,pageDefaults);syncPage();
  consentFields.hidden=false;
 }});
 form.addEventListener('submit',e=>{
  e.preventDefault();
  if(!validate()){status.textContent='Please fill in the required fields.';return;}
  if(!checkContact(form,status))return;
  const data=Object.fromEntries(new FormData(form));
  status.textContent='';
  if(Date.now()-openedAt<MIN_FILL_MS){status.textContent='The form was filled in too fast. Check the fields and press send again.';return;}
  if(!directDelivery)return prepareBrief(data);
  sendPage();
 });
 form.querySelector('[data-lead-brief]')?.addEventListener('click',()=>prepareBrief(Object.fromEntries(new FormData(form))));

 // Without the dialog (or before direct delivery is known) a button with a
 // direction or topic can only fill the page form it scrolls to.
 const leadDialog=document.querySelector('#lead-dialog'),leadForm=document.querySelector('#lead-form');
 document.addEventListener('click',event=>{
  if(directDelivery&&leadDialog&&leadForm)return;
  const trigger=event.target.closest('[data-direction],[data-topic]');
  if(!trigger)return;
  if(trigger.dataset.direction&&labels[trigger.dataset.direction])pageState.direction=trigger.dataset.direction;
  if(trigger.dataset.topic!==undefined)pageState.topic=trigger.dataset.topic;
  syncPage();
 });

 // ---- modal form ----
 let opener=null;
 if(leadDialog&&leadForm){
  const leadStatus=document.querySelector('#lead-status'),fieldsBox=document.querySelector('#lead-form-fields'),doneBox=document.querySelector('#lead-done');
  const dialogContext=leadForm.querySelector('[data-lead-context]');
  const syncDialog=()=>{leadForm.elements.direction.value=dialogState.direction;leadForm.elements.topic.value=dialogState.topic;renderContext(dialogContext,dialogState);refreshAll();};
  bindReset(dialogContext,dialogState,syncDialog);
  const leadValidate=wireValidation(leadForm);
  const sendDialog=leadSubmit({formEl:leadForm,statusEl:leadStatus,button:document.querySelector('#lead-submit'),state:dialogState,isVisible:()=>leadDialog.open,place:box=>fieldsBox.before(box),done:result=>{
   leadForm.reset();
   Object.assign(dialogState,pageDefaults);syncDialog();
   fieldsBox.hidden=true;doneBox.hidden=false;
   const title=leadDialog.querySelector('#lead-dialog-title'),desc=leadDialog.querySelector('#lead-dialog-desc');
   if(title)title.textContent='Thank you!';
   if(desc)desc.hidden=true;
   document.querySelector('#lead-done-text').textContent=`Your request #${result.number} has been sent. We will contact you within one business day to clarify the details.`;
   document.querySelector('#lead-done-close').focus();
  }});
  const openLead=trigger=>{
   opener=trigger;
   // Every opening starts from this trigger, or from what the page knows.
   const wanted=trigger.dataset.direction;
   dialogState.direction=wanted&&labels[wanted]?wanted:pageDefaults.direction;
   dialogState.topic=trigger.dataset.topic||pageDefaults.topic;
   syncDialog();
   // Help for an attempt stays only while the dialog holds that same draft (syncDialog above decides).
   if(!sendDialog.helpShown()){
    leadStatus.textContent='';
    leadForm.querySelector('[data-lead-fallback]')?.setAttribute('hidden','');
    leadForm.querySelector('[data-lead-actions]')?.setAttribute('hidden','');
   }
   done_reset();
   leadDialog.showModal();
   leadForm.elements.name.focus();
  };
  const done_reset=()=>{
   doneBox.hidden=true;fieldsBox.hidden=false;
   const title=leadDialog.querySelector('#lead-dialog-title'),desc=leadDialog.querySelector('#lead-dialog-desc');
   if(title)title.textContent='Leave a request';
   if(desc)desc.hidden=false;
  };
  // Modal lead form: every a[href="#contact"] and the floating button open it when direct delivery is on.
  document.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const trigger=event.target.closest('a[href="#contact"],a[data-lead-open]');
   if(!trigger)return;
   if(directDelivery){event.preventDefault();openLead(trigger);return;}
   if(trigger.id==='lead-fab'){
    event.preventDefault();
    document.querySelector('#contact')?.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
    document.querySelector('#lead-name').focus({preventScroll:true});
   }
  });
  leadForm.addEventListener('submit',e=>{
   e.preventDefault();
   if(!leadValidate()){leadStatus.textContent='Please fill in the required fields.';return;}
   if(!checkContact(leadForm,leadStatus))return;
   leadStatus.textContent='';
   if(Date.now()-openedAt<MIN_FILL_MS){leadStatus.textContent='The form was filled in too fast. Check the fields and press send again.';return;}
   sendDialog();
  });
  leadDialog.querySelector('.dialog-close').addEventListener('click',()=>leadDialog.close());
  document.querySelector('#lead-done-close').addEventListener('click',()=>leadDialog.close());
  leadDialog.addEventListener('click',e=>{if(e.target!==leadDialog)return;const r=leadDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leadDialog.close();});
  // The floating button is hidden while a dialog is open; unhide it so focus can return to it.
  leadDialog.addEventListener('close',()=>{if(opener&&opener.isConnected){opener.hidden=false;opener.focus();}opener=null;Object.assign(dialogState,pageDefaults);syncDialog();});
 }
 document.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
 document.querySelector('#copy-brief').addEventListener('click',async()=>{const t=document.querySelector('#brief-text');try{await navigator.clipboard.writeText(t.value);window.itndotGoal?.('brief_copied');document.querySelector('#copy-status').textContent='Text copied. Open the chat and send it.';}catch{t.focus();t.select();document.querySelector('#copy-status').textContent='Text selected. Copy it manually and send it to the chat.';}});
 const fab=document.querySelector('#lead-fab'),section=document.querySelector('#contact');
 if(fab&&section&&'IntersectionObserver' in window){
  let formVisible=false,footerVisible=false,typing=false;
  // Hidden while it could cover what it points at (first-screen buttons, tariffs) or sit on the on-screen keyboard.
  const covered=new Set();
  const sync=()=>{fab.hidden=formVisible||footerVisible||covered.size>0||typing||dialog?.open||document.querySelector('#lead-dialog')?.open;};
  const keyboardUp=()=>window.visualViewport&&window.visualViewport.height<window.innerHeight*0.75;
  const isField=el=>el&&el.matches&&el.matches('input,textarea,select,[contenteditable]');
  document.addEventListener('focusin',e=>{typing=isField(e.target);sync();});
  document.addEventListener('focusout',()=>{typing=false;sync();});
  window.visualViewport?.addEventListener('resize',()=>{typing=isField(document.activeElement)&&keyboardUp();sync();});
  const avoid=document.querySelectorAll('.hero-actions,.plans,[data-fab-avoid]');
  const avoidObserver=new IntersectionObserver(entries=>{entries.forEach(e=>e.isIntersecting?covered.add(e.target):covered.delete(e.target));sync();});
  avoid.forEach(el=>avoidObserver.observe(el));
  new IntersectionObserver(entries=>{formVisible=entries[entries.length-1].isIntersecting;sync();}).observe(section);
  const footer=document.querySelector('.footer');
  if(footer)new IntersectionObserver(entries=>{footerVisible=entries[entries.length-1].isIntersecting;sync();}).observe(footer);
  dialog?.addEventListener('close',sync);
  document.querySelector('#lead-dialog')?.addEventListener('close',sync);
  document.querySelectorAll('dialog').forEach(d=>new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']}));
  sync();
 }
}
