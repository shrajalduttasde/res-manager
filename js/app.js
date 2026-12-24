const sb=supabase.createClient(CFG.url,CFG.key);
const $=s=>document.querySelector(s);
const money=n=>'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:Number.isInteger(+n)?0:2,maximumFractionDigits:2});
const guard=async()=>{const{data}=await sb.auth.getSession();if(!data.session)location.href='index.html'};
const logout=async()=>{await sb.auth.signOut();location.href='index.html'};
const ago=t=>Math.max(0,Math.floor((Date.now()-new Date(t))/60000))+' min';
// ---- Cafetra UI helpers: brand header and navigation ----
const ROLE='manager';
(function(){const H=document.querySelector('.top'),b=H&&H.querySelector(':scope > b');
 if(b){const t=b.textContent;b.outerHTML='<a class="brand" href="'+(ROLE=='kitchen'?'board.html':'dashboard.html')+'"><img src="img/icon.png" alt="" width="36" height="36"><span>Cafetra</span></a><span class="ptag">'+t+'</span>'}
 if(ROLE=='manager'&&H){const n=document.createElement('nav');n.className='mnav';n.innerHTML='<span class="sk skl" style="width:260px;margin:12px 6px"></span>';H.after(n);
  H.insertAdjacentHTML('afterbegin','<button type="button" class="burger" aria-label="Open menu" aria-expanded="false" aria-controls="drw"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>');
  const drawer=(L,P)=>{const bg=document.createElement('div');bg.className='drw-bg';const a=document.createElement('aside');a.className='drw';a.id='drw';a.setAttribute('aria-label','Main menu');a.setAttribute('aria-hidden','true');
   a.innerHTML='<div class="drw-h"><span class="brand"><img src="img/icon.png" alt="" width="34" height="34"><span>Cafetra</span></span><button type="button" class="drw-x" aria-label="Close menu">&times;</button></div><nav>'+L.map(([h,t])=>'<a href="'+h+'"'+(P==h?' class="on" aria-current="page"':'')+'>'+t+'</a>').join('')+'</nav><button type="button" class="drw-out">Log out</button>';
   document.body.append(bg,a);const btn=H.querySelector('.burger'),set=o=>{document.body.classList.toggle('drw-open',o);a.setAttribute('aria-hidden',String(!o));btn.setAttribute('aria-expanded',String(o));if(o)a.querySelector('a,button').focus();else btn.focus()};
   btn.onclick=()=>set(true);bg.onclick=()=>set(false);a.querySelector('.drw-x').onclick=()=>set(false);a.querySelector('.drw-out').onclick=()=>logout();document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('drw-open'))set(false)})};
  Promise.resolve().then(()=>window.whoami()).then(r=>{const P=location.pathname.split('/').pop()||'dashboard.html',L=TABS.filter(t=>t[2].includes(r));n.innerHTML=L.map(([h,t])=>'<a href="'+h+'"'+(P==h?' class="on"':'')+'>'+t+'</a>').join('');drawer(L,P)})}})();

const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const apiFail=s=>'the server answered with an error (HTTP '+s+'). '+(s==404?'The /api/send-bill function was not found. Check that the manager project contains the api folder and was redeployed.':s==401||s==403?'Vercel may be blocking the page. Use your production address and check Deployment Protection in the project settings.':'Check the function logs in the manager project on Vercel.');

// ---- skeleton placeholders shown while data loads ----
window.SK={
 menu:n=>Array.from({length:n||5},()=>`<div class="item"><div style="flex:1"><div class="sk skl w2"></div><div class="sk skl w1"></div><div class="sk skl w3"></div></div><div class="sk skimg"></div></div>`).join(""),
 card:n=>Array.from({length:n||3},()=>`<div class="skcard"><div class="sk skl w2"></div><div class="sk skl w1"></div><div class="sk skl w3"></div><div class="sk skb" style="margin-top:10px"></div></div>`).join(""),
 lines:n=>Array.from({length:n||4},()=>`<div class="line"><div class="sk skl w1" style="flex:1;margin:6px 0"></div><div class="sk skl" style="width:60px;margin:6px 0"></div></div>`).join(""),
 kpi:n=>Array.from({length:n||6},()=>`<div class="sk skkpi"></div>`).join("")};

const CC=[['India',91],['Nepal',977],['United States',1],['Canada',1],['United Kingdom',44],['United Arab Emirates',971],['Saudi Arabia',966],['Qatar',974],['Kuwait',965],['Oman',968],['Bahrain',973],['Singapore',65],['Malaysia',60],['Australia',61],['New Zealand',64],['Bangladesh',880],['Sri Lanka',94],['Bhutan',975],['Pakistan',92],['Germany',49],['France',33],['Italy',39],['Japan',81],['China',86],['South Korea',82],['Thailand',66],['Indonesia',62]];

// ---- roles: who is signed in, which pages they may open ----
let _who=null;
window.whoami=()=>_who||(_who=sb.rpc('my_role').then(r=>r.error?'owner':(r.data||null),()=>'owner'));
const OM=['owner','manager'],OMC=['owner','manager','cashier'];
const TABS=[['dashboard.html','Orders',OMC],['tables.html','Table map',OMC],['offers.html','Offers',OM],['new-order.html','New order',OMC],['bills.html','Bills',OMC],['menu.html','Menu',OM],['stock.html','Stock',OM],['customers.html','Customers',OM],['reports.html','Reports',OM],['analytics.html','Analytics',OM],['feedback.html','Feedback',OM],['qr.html','QR codes',OM],['activity.html','Activity',OM],['staff.html','Staff',['owner']],['settings.html','Settings',OM]];
window.requireRole=async allowed=>{const r=await whoami();if(allowed.includes(r))return r;
 if(r==='cashier'){sessionStorage.setItem('noaccess','1');location.replace('dashboard.html');return r}
 document.body.innerHTML='<main style="max-width:460px;margin:14vh auto;text-align:center;padding:0 20px"><h1>No access</h1><p>Your account ('+safe(r||'not set up as staff')+') cannot open this page.</p><a class="btn" href="index.html" onclick="sb.auth.signOut()">Sign out</a></main>';return r};


// ---- in-page confirmation and notice dialogs (instead of the browser's own boxes) ----
window.confirmBox=({title,message,ok,cancel,danger})=>new Promise(res=>{
 const o=document.createElement('div');o.className='mdl cbx';
 o.innerHTML='<div class="mdl-c cb" role="alertdialog" aria-modal="true" aria-labelledby="cbt" aria-describedby="cbm"><h3 id="cbt"></h3><p id="cbm"></p><div class="cb-a"><button type="button" class="btn ghost" data-v="0"></button><button type="button" class="btn" data-v="1"></button></div></div>';
 o.querySelector('#cbt').textContent=title||'Are you sure?';o.querySelector('#cbm').textContent=message||'';
 const no=o.querySelector('[data-v="0"]'),yes=o.querySelector('[data-v="1"]');yes.textContent=ok||'Confirm';if(danger)yes.classList.add('danger');if(cancel===null)no.remove();else no.textContent=cancel||'Cancel';
 const kd=e=>{if(e.key==='Escape')done(false)},done=v=>{document.removeEventListener('keydown',kd);o.classList.remove('in');setTimeout(()=>o.remove(),220);res(v)};
 document.addEventListener('keydown',kd);o.onclick=e=>{const b=e.target.closest('button');if(b)done(b.dataset.v==='1');else if(e.target===o&&cancel!==null)done(false)};
 document.body.append(o);requestAnimationFrame(()=>{o.classList.add('in');yes.focus()})});
window.notice=(title,message)=>confirmBox({title,message,ok:'OK',cancel:null});

// ---- pop-ups for new orders and requests when the manager is on any page except Orders ----
(async function(){
 if(ROLE!=='manager')return;const P=location.pathname.split('/').pop()||'index.html';if(P==='index.html'||P==='dashboard.html')return;
 try{const{data}=await sb.auth.getSession();if(!data.session)return;const r=await window.whoami();if(!OMC.includes(r))return;
  const box=document.createElement('div');box.id='alerts';box.setAttribute('role','alert');box.setAttribute('aria-live','assertive');document.body.append(box);
  const T0=document.title,LB={waiter:'Waiter call',cheque:'Cheque requested',pay:'Wants to pay'};
  const count=()=>{const n=box.children.length;document.title=(n?'('+n+') ':'')+T0};
  const beep=()=>{try{const a=new AudioContext(),o=a.createOscillator();o.connect(a.destination);o.frequency.value=880;o.start();o.stop(a.currentTime+.25)}catch{}};
  const show=(title,body,key)=>{if(box.querySelector('[data-key="'+key+'"]'))return;const c=document.createElement('div');c.className='alert-card';c.dataset.key=key;
   c.innerHTML='<b class="ac-t"></b><p class="ac-b"></p><div class="ac-a"><a class="btn" href="dashboard.html">Open orders</a><button type="button" class="btn ghost" data-d>Dismiss</button></div>';
   c.querySelector('.ac-t').textContent=title;const pb=c.querySelector('.ac-b');if(body)pb.textContent=body;else pb.remove();
   c.querySelector('[data-d]').onclick=()=>{c.remove();count()};box.prepend(c);while(box.children.length>4)box.lastChild.remove();count();beep()};
  sb.channel('mgr-alerts-'+Math.random().toString(36).slice(2))
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'orders'},p=>{const o=p.new;if(!o||o.status!=='placed')return;const it=(o.items||[]).map(i=>i.qty+' x '+i.name+(i.opts&&i.opts.length?' ('+i.opts.join(', ')+')':'')).join(', ');show('New order: Table '+o.table_no,it.slice(0,140)+(o.note?' | Note: '+String(o.note).slice(0,80):''),'o'+o.id)})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'requests'},p=>{const q=p.new;if(!q)return;show((LB[q.kind]||'Request')+': Table '+q.table_no,q.detail||'','r'+q.id)})
   .subscribe();
 }catch{}
})();

// ---- in-page form dialog. fields: [{name,label,type,value,options,hint,placeholder,required,min,max,step}]
// types: text, number, textarea, select, datetime-local, time, checks (several choices), dishes (a quantity for each dish)
// resolves {values} when saved, {extra:true} when the extra button is pressed, or null when cancelled
window.formBox=({title,message,fields,ok,extra,validate})=>new Promise(res=>{
 const o=document.createElement('div');o.className='mdl cbx fbx';
 const opt=x=>typeof x==='object'?x:{v:x,l:x},esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fld=f=>{const id='ff_'+f.name,v=f.value;let c;
  if(f.type==='textarea')c=`<textarea id="${id}" rows="3" maxlength="200" placeholder="${esc(f.placeholder||'')}">${esc(v||'')}</textarea>`;
  else if(f.type==='select')c=`<select id="${id}">${(f.options||[]).map(opt).map(x=>`<option value="${esc(x.v)}"${String(x.v)===String(v??'')?' selected':''}>${esc(x.l)}</option>`).join('')}</select>`;
  else if(f.type==='checks')c=`<div class="fck" id="${id}">${(f.options||[]).map(opt).map(x=>`<label><input type="checkbox" value="${esc(x.v)}"${(v||[]).map(String).includes(String(x.v))?' checked':''}><span>${esc(x.l)}</span></label>`).join('')}</div>`;
  else if(f.type==='dishes'){const q=Object.fromEntries((v||[]).map(d=>[d.id,d.qty]));c=`<div class="fdi" id="${id}">${(f.options||[]).map(d=>`<label><span>${esc(d.name)} <small>${esc(d.category||'')} | ₹${d.price}</small></span><input type="number" min="0" max="9" step="1" data-id="${d.id}" value="${q[d.id]||0}" aria-label="${esc(d.name)}"></label>`).join('')||'<p class="empty">No dishes yet.</p>'}</div>`}
  else c=`<input id="${id}" type="${f.type||'text'}" value="${esc(v??'')}" placeholder="${esc(f.placeholder||'')}"${f.min!=null?` min="${f.min}"`:''}${f.max!=null?` max="${f.max}"`:''}${f.step?` step="${f.step}"`:''}${f.type==='number'?' inputmode="decimal"':''} autocomplete="off">`;
  return `<div class="ff"><label for="${id}"><span>${esc(f.label)}${f.required?' *':''}</span></label>${c}${f.hint?`<small>${esc(f.hint)}</small>`:''}</div>`};
 o.innerHTML=`<form class="mdl-c fb" role="dialog" aria-modal="true" aria-labelledby="fbt" novalidate><h3 id="fbt"></h3><p class="fbm"></p>${(fields||[]).map(fld).join('')}<p class="msg ferr" role="alert"></p><div class="cb-a"><button type="button" class="btn ghost" data-a="x">Cancel</button>${extra?`<button type="button" class="btn ${extra.danger?'danger':'ghost'}" data-a="e"></button>`:''}<button type="submit" class="btn" data-a="ok"></button></div></form>`;
 o.querySelector('#fbt').textContent=title||'';const fm=o.querySelector('.fbm');if(message)fm.textContent=message;else fm.remove();
 o.querySelector('[data-a="ok"]').textContent=ok||'Save';if(extra)o.querySelector('[data-a="e"]').textContent=extra.label;
 const read=()=>{const v={};for(const f of fields||[]){const e=o.querySelector('#ff_'+f.name);
   if(f.type==='checks')v[f.name]=[...e.querySelectorAll('input:checked')].map(i=>i.value);
   else if(f.type==='dishes')v[f.name]=[...e.querySelectorAll('input')].map(i=>({id:+i.dataset.id,qty:Math.max(0,Math.min(9,Math.round(+i.value||0)))})).filter(d=>d.qty>0);
   else if(f.type==='number')v[f.name]=e.value.trim()===''?null:Number(e.value);
   else v[f.name]=e.value.trim()}return v};
 const check=v=>{for(const f of fields||[]){const x=v[f.name];
   if(f.required&&(x==null||x===''||(Array.isArray(x)&&!x.length)))return f.label+' is required.';
   if(f.type==='number'&&x!=null){if(Number.isNaN(x))return f.label+' must be a number.';if(f.min!=null&&x<f.min)return f.label+' must be at least '+f.min+'.';if(f.max!=null&&x>f.max)return f.label+' must be '+f.max+' or less.'}}
  return validate?validate(v):''};
 const kd=e=>{if(e.key==='Escape')done(null)},done=v=>{document.removeEventListener('keydown',kd);o.classList.remove('in');setTimeout(()=>o.remove(),220);res(v)};
 document.addEventListener('keydown',kd);
 o.querySelector('form').onsubmit=e=>{e.preventDefault();const v=read(),bad=check(v);if(bad){o.querySelector('.ferr').textContent=bad;return}done({values:v})};
 o.onclick=e=>{const b=e.target.closest('button[data-a]');if(b&&b.dataset.a==='x')done(null);else if(b&&b.dataset.a==='e')done({extra:true});else if(e.target===o)done(null)};
 document.body.append(o);requestAnimationFrame(()=>{o.classList.add('in');const f=o.querySelector('input,textarea,select');if(f)f.focus()})});

// ---- shared toast (pages that define their own toast keep using theirs) ----
window.toast=window.toast||(m=>{let t=document.getElementById('toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');t.style.cssText='position:fixed;left:50%;bottom:20px;translate:-50% 0;background:#2b1409;color:#fff;padding:12px 18px;border-radius:12px;z-index:130;max-width:90%';document.body.append(t)}t.textContent=m;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>{t.hidden=true},5000)});

// ---- low-stock alert on every manager page ----
(async function(){try{const{data}=await sb.auth.getSession();if(!data.session||!OM.includes(await whoami()))return;let last='';
 const check=async()=>{const r=await sb.from('menu_items').select('name,stock,low_at').not('stock','is',null);if(r.error)return;
  const low=r.data.filter(i=>i.stock<=i.low_at),key=low.map(i=>i.name+(i.stock<=0)).join();
  if(key&&key!==last&&key!==sessionStorage.getItem('lowseen')){toast('Low stock: '+low.map(i=>i.name+(i.stock<=0?' (sold out)':' ('+i.stock+')')).join(', '));sessionStorage.setItem('lowseen',key)}last=key};
 check();setInterval(check,60000)}catch{}})();
