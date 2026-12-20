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
  Promise.resolve().then(()=>window.whoami()).then(r=>{const P=location.pathname.split('/').pop();n.innerHTML=TABS.filter(t=>t[2].includes(r)).map(([h,t])=>'<a href="'+h+'"'+(P==h?' class="on"':'')+'>'+t+'</a>').join('')})}})();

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
const TABS=[['dashboard.html','Orders',OMC],['tables.html','Table map',OMC],['new-order.html','New order',OMC],['bills.html','Bills',OMC],['menu.html','Menu',OM],['reports.html','Reports',OM],['feedback.html','Feedback',OM],['qr.html','QR codes',OM],['activity.html','Activity',OM],['staff.html','Staff',['owner']],['settings.html','Settings',OM]];
window.requireRole=async allowed=>{const r=await whoami();if(allowed.includes(r))return r;
 if(r==='cashier'){sessionStorage.setItem('noaccess','1');location.replace('dashboard.html');return r}
 document.body.innerHTML='<main style="max-width:460px;margin:14vh auto;text-align:center;padding:0 20px"><h1>No access</h1><p>Your account ('+safe(r||'not set up as staff')+') cannot open this page.</p><a class="btn" href="index.html" onclick="sb.auth.signOut()">Sign out</a></main>';return r};
