// Dish options picker, shared by the customer, waiter and manager sites (each site has its own copy of this file).
// A selection is a list of "group.choice" ids, e.g. ["spice.hot","addon.cheese"]. The server prices and validates everything again.
(function(){
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const gs=d=>Array.isArray(d&&d.option_groups)?d.option_groups:[];
const D={
 has:d=>gs(d).length>0,
 // keeps only choices that still exist on the dish
 clean(d,sel){const ok=new Set();gs(d).forEach(g=>(g.choices||[]).forEach(c=>ok.add(g.id+'.'+c.id)));return(sel||[]).filter(x=>ok.has(x))},
 // the first problem with a selection, or ''
 problem(d,sel){for(const g of gs(d)){const n=(g.choices||[]).filter(c=>sel.includes(g.id+'.'+c.id)).length;if(!n&&g.required)return 'Choose '+String(g.name).toLowerCase();if(g.type==='single'&&n>1)return 'Choose only one '+String(g.name).toLowerCase()}return ''},
 unit(d,sel){let p=+d.price||0;gs(d).forEach(g=>(g.choices||[]).forEach(c=>{if(sel.includes(g.id+'.'+c.id))p+=+c.price||0}));return Math.max(0,p)},
 names(d,sel){const o=[];gs(d).forEach(g=>(g.choices||[]).forEach(c=>{if(sel.includes(g.id+'.'+c.id))o.push(c.name)}));return o},
 // one line of an order as safe HTML: "2 x Paneer tikka (Hot, Extra cheese)" plus the guest's note
 line(i,note){return E(i.qty+' x '+i.name)+(i.opts&&i.opts.length?' <small>('+E(i.opts.join(', '))+')</small>':'')+(note!==false&&i.note?' <small class="onote">“'+E(i.note)+'”</small>':'')},
 // opens the sheet; resolves {sel,note,qty} or null when closed. init = {sel,note,qty,cta}
 pick(d,init){init=init||{};return new Promise(res=>{
  let sel=D.clean(d,init.sel),qty=init.qty||1;const o=document.createElement('div');o.className='mdl';
  const grp=g=>`<div class="dg"><div class="dgh"><b>${E(g.name)}</b><small>${g.type==='single'?'Choose one':'Choose any'}${g.required?' · required':''}</small></div>`+(g.choices||[]).map(c=>{const id=g.id+'.'+c.id;return `<label class="dc"><input type="${g.type==='single'?'radio':'checkbox'}" name="g_${E(g.id)}" data-id="${E(id)}" data-g="${E(g.id)}"${sel.includes(id)?' checked':''}><span>${E(c.name)}</span><em>${+c.price?(c.price>0?'+':'')+M(c.price):''}</em></label>`}).join('')+'</div>';
  o.innerHTML=`<div class="mdl-c do" role="dialog" aria-modal="true"><h3>${E(d.name)}</h3><p>${M(d.price)}${d.description?' · '+E(d.description):''}</p>${gs(d).map(grp).join('')}<textarea class="dn" rows="2" maxlength="80" placeholder="Special request (optional), e.g. less oil"></textarea><div class="dsq"><button type="button" data-q="-1" aria-label="One less">−</button><b class="dqn"></b><button type="button" data-q="1" aria-label="One more">+</button></div><p class="msg dm"></p><button class="btn dgo" type="button"></button><button class="btn ghost" type="button" data-x>Cancel</button></div>`;
  const note=o.querySelector('.dn');note.value=init.note||'';
  const paint=()=>{const bad=D.problem(d,sel),b=o.querySelector('.dgo');o.querySelector('.dqn').textContent=qty;o.querySelector('.dm').textContent=bad;b.disabled=!!bad;b.textContent=bad||((init.cta||'Add')+' · '+M(D.unit(d,sel)*qty))};
  const close=v=>{o.classList.remove('in');setTimeout(()=>o.remove(),250);res(v)};
  o.onchange=e=>{const i=e.target.closest('input[data-id]');if(!i)return;const g=gs(d).find(x=>x.id===i.dataset.g);
   if(g&&g.type==='single')sel=sel.filter(x=>!x.startsWith(g.id+'.'));sel=sel.filter(x=>x!==i.dataset.id);if(i.checked)sel.push(i.dataset.id);paint()};
  o.onclick=e=>{if(e.target===o)return close(null);const b=e.target.closest('button');if(!b)return;
   if(b.dataset.x!==undefined)return close(null);if(b.dataset.q){qty=Math.max(1,Math.min(20,qty+ +b.dataset.q));return paint()}
   if(b.classList.contains('dgo')&&!D.problem(d,sel))close({sel:[...sel].sort(),note:note.value.trim(),qty})};
  document.body.append(o);requestAnimationFrame(()=>o.classList.add('in'));paint()})}
};
window.DishOpts=D;
})();
