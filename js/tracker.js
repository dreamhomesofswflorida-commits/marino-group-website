/* Marino Group live deal tracker: the moving map, who we're waiting on, the 24-hour promise and family links.
   Used by the portal (customer card and agent Tracker tab) and by /track/ (family view). Bilingual on its own. */
(function(){
const H=36e5, DAY=864e5, E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CONTRACT=["Under Contract","Inspection","Financing & Appraisal","Clear to Close"];
const T={
 en:{buyer:["Offer sent","Accepted","Inspection","Appraisal and loan","Clear to close","Keys"],seller:["Offer in","Accepted","Inspection","Buyer's loan","Clear to close","Sold"],
  who:{seller:"The seller",buyer:"The buyer",lender:"The lender",title:"The title company",hoa:"The HOA",inspector:"The inspector",appraiser:"The appraiser",insurance:"The insurance company",county:"The county",agent:"Marino Group"},you:"You",
  wait:"Waiting on",next:"Next step",left:"left",by:"by",past:"The time is up. Your agent is following up.",none:"Your agent will post the next step here.",
  last:x=>`Last checked by your team ${x} ago`,now:"Checked by your team just now",never:"Your team hasn't posted a check yet",promise:"Our promise: we check your deal at least once every 24 hours.",late:"We promised 24 hours and missed it. Your agent gets an alert.",
  d:["day","days"],h:["hour","hours"],m:["minute","minutes"],close:"Closing",done:"You made it. Congratulations!",map:"Map of your deal"},
 es:{buyer:["Oferta enviada","Aceptada","Inspección","Avalúo y préstamo","Listo para cerrar","Llaves"],seller:["Oferta recibida","Aceptada","Inspección","Préstamo","Listo para cerrar","Vendida"],
  who:{seller:"El vendedor",buyer:"El comprador",lender:"El banco",title:"La compañía de título",hoa:"La asociación (HOA)",inspector:"El inspector",appraiser:"El tasador",insurance:"La compañía de seguro",county:"El condado",agent:"Marino Group"},you:"Usted",
  wait:"Esperando a",next:"Próximo paso",left:"restantes,",by:"antes del",past:"Se acabó el tiempo. Su agente está dando seguimiento.",none:"Su agente pondrá aquí el próximo paso.",
  last:x=>`Su equipo revisó hace ${x}`,now:"Su equipo acaba de revisar",never:"Su equipo aún no ha publicado una revisión",promise:"Nuestra promesa: revisamos su caso al menos una vez cada 24 horas.",late:"Prometimos 24 horas y no cumplimos. Su agente recibe una alerta.",
  d:["día","días"],h:["hora","horas"],m:["minuto","minutos"],close:"Cierre",done:"¡Lo logró! ¡Felicidades!",map:"Mapa de su caso"}};
const STEP_ES=[[/escrow|deposit/i,"Depósito en garantía"],[/inspection period|due diligence/i,"Fin del período de inspección"],[/inspection/i,"Inspección"],[/apprais/i,"Avalúo"],[/loan|financ/i,"Aprobación del préstamo"],[/title/i,"Compromiso de título"],[/insurance/i,"Seguro de la casa"],[/clear/i,"Listo para cerrar"],[/walk/i,"Recorrido final"],[/closing/i,"Cierre"]];
const party=(n,side)=>/apprais/i.test(n)?"appraiser":/loan|clear to close|financ/i.test(n)?"lender":/title|closing/i.test(n)?"title":/inspection|due diligence|escrow|deposit|insurance|walk|funds/i.test(n)?"buyer":/hoa|association/i.test(n)?"hoa":null;
const plural=(n,w)=>`${n} ${w[n===1?0:1]}`;
function span(ms,t,fine){ const m=Math.max(0,Math.floor(ms/6e4)), d=Math.floor(m/1440), h=Math.floor(m%1440/60); return d?plural(d,t.d)+(h&&fine?`, ${plural(h,t.h)}`:""):h?plural(h,t.h)+(fine&&m%60?`, ${plural(m%60,t.m)}`:""):plural(m,t.m); }

/* raw facts -> what the map needs */
function shape(r,o={}){ const L=o.lang==="es"?"es":"en", t=T[L], side=r.side==="seller"?"seller":"buyer"; let stops=t[side].slice(), loan=3, clear=4; if(r.cash){ stops.splice(loan,1); clear=3; }
  const last=stops.length-1, inC=CONTRACT.includes(r.stage); let at=0;
  if(r.stage==="Closed") at=last; else if(r.stage==="Clear to Close") at=clear; else if(r.stage==="Financing & Appraisal") at=2; else if(inC) at=r.insp_done?2:1;
  const pos=at===last?last:at+.5; let who=r.waiting_on, until=r.waiting_until?new Date(r.waiting_until):null, dateOnly=false, auto=false;
  if(!who&&!inC&&r.offer_live){ who="seller"; }
  if(!who&&r.next_name){ who=party(r.next_name,side); auto=true; }
  if(!until&&inC&&r.next_due&&(auto||!r.waiting_on)){ until=new Date(r.next_due+"T23:59:00"); dateOnly=true; }
  let step=r.next_name||""; if(L==="es"&&step){ const m=STEP_ES.find(x=>x[0].test(step)); step=m?m[1]:step; }
  return {L,t,side,stops,at,pos,last,who,until,dateOnly,step:inC&&(auto||!who)?step:"",note:o.family?"":(L==="es"?"":r.waiting_for||""),place:r.place,closing:r.stage==="Closed"?null:r.closing_date,closed:r.stage==="Closed",lastAt:r.last_at?new Date(r.last_at):null,family:!!o.family}; }

const CSS=`.trk{background:#fff;border:1px solid #dfe4ea;margin-bottom:20px;overflow:hidden;color:#17233a}.trk-map{background:linear-gradient(#eef6f7,#d9ecee);position:relative}.trk-map svg{display:block;width:100%;height:auto}
.trk-map text{font:500 15px Inter,system-ui,sans-serif;fill:#17233a}.trk-map text.o{fill:#5b6b80;font-weight:400}.trk-b{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:#dfe4ea}.trk-b>div{background:#fff;padding:18px 20px}
.trk-k{font-size:14px;color:#55617a;margin:0}.trk-w{font-size:22px;font-weight:600;margin:2px 0 4px;line-height:1.25}.trk-c{font-size:17px;margin:0;font-variant-numeric:tabular-nums}.trk-bar{height:6px;background:#e6ebf0;margin:10px 0}.trk-bar i{display:block;height:100%;background:#1f7f78}.trk-bar.l i{background:#a8642a}
.trk-late{color:#8a4f1d}.trk h2{padding:18px 20px 14px;margin:0}.trk-f{padding:16px 20px;border-top:1px solid #dfe4ea}.trk-f summary{cursor:pointer;font-weight:600;min-height:28px}
@media(max-width:640px){.trk-b{grid-template-columns:1fr}}`;
if(!document.getElementById("trk-css")){ const s=document.createElement("style"); s.id="trk-css"; s.textContent=CSS; document.head.appendChild(s); }

function road(n,wide){ const P=[...Array(n)].map((_,i)=>wide?[80+i*(840/(n-1)),i%2?72:118]:[i%2?78:46,44+i*74]);
  const seg=P.slice(1).map((b,i)=>{ const a=P[i]; return wide?[a,[a[0]+(b[0]-a[0])*.5,a[1]],[a[0]+(b[0]-a[0])*.5,b[1]],b]:[a,[a[0],a[1]+(b[1]-a[1])*.5],[b[0],a[1]+(b[1]-a[1])*.5],b]; });
  return {P,seg,w:wide?1000:340,h:wide?205:44+(n-1)*74+48}; }
const at=(s,t)=>[0,1].map(k=>{ const u=1-t; return u*u*u*s[0][k]+3*u*u*t*s[1][k]+3*u*t*t*s[2][k]+t*t*t*s[3][k]; });
const D=s=>`M${s[0]}C${s[1]} ${s[2]} ${s[3]}`;
function svg(m,wide){ const R=road(m.stops.length,wide), all=R.seg.map(D);
  const sea=wide?`<path d="M0 205V172C140 150 260 190 420 170S720 150 1000 176V205Z" fill="#9fd0d2" opacity=".55"/>`:`<path d="M340 0H306C286 120 330 220 300 340S318 480 296 ${R.h}H340Z" fill="#9fd0d2" opacity=".5"/>`;
  return `<svg viewBox="0 0 ${R.w} ${R.h}" role="img" aria-label="${E(m.t.map)}: ${E(m.stops[m.at])}">${sea}
  ${all.map(d=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/>`).join("")}${all.map(d=>`<path d="${d}" fill="none" stroke="#b9c6d2" stroke-width="2" stroke-dasharray="7 9"/>`).join("")}
  ${all.map((d,i)=>`<path data-go="${i}" d="${d}" fill="none" stroke="#1f7f78" stroke-width="8" stroke-linecap="butt" pathLength="1" stroke-dasharray="0 2"/>`).join("")}
  ${R.P.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="11" fill="${i<=m.at?"#1f7f78":"#fff"}" stroke="${i<=m.at?"#1f7f78":"#8fa1b3"}" stroke-width="2.5"/>${i<=m.at?`<path d="M${x-5} ${y}l3.5 4 6-8" fill="none" stroke="#fff" stroke-width="2.4"/>`:""}
    <text class="${i<=m.at+1?"":"o"}" x="${wide?x:118}" y="${wide?(i%2?y-26:y+38):y+5}" ${wide?'text-anchor="middle"':""}>${E(m.stops[i])}</text>`).join("")}
  <g data-house><circle r="22" fill="#17233a"/><path d="M-11 1L0-10 11 1M-7.5-1V9H7.5V-1" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></g></svg>`; }

function status(m){ const t=m.t; if(m.closed) return `<div style="grid-column:1/-1"><p class="trk-w">${t.done}</p></div>`;
  const mine=!m.family&&m.who===m.side, who=m.who?(mine?t.you:t.who[m.who]):"";
  const by=m.until?m.until.toLocaleString(m.L==="es"?"es-US":"en-US",m.dateOnly?{weekday:"short",month:"short",day:"numeric"}:{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"America/New_York"}):"";
  return `<div>${who?`<p class="trk-k">${t.wait}</p><p class="trk-w">${E(who)}</p>`:`<p class="trk-k">${t.next}</p>${m.step?"":`<p class="trk-c">${t.none}</p>`}`}${m.step?`<p class="trk-c">${E(m.step)}</p>`:""}${m.note?`<p class="trk-c">${E(m.note)}</p>`:""}
    ${m.until?`<p class="trk-c" style="margin-top:6px"><b data-until="${m.until.getTime()}" data-l="${m.L}"></b><span class="trk-k" data-by> ${t.by} ${E(by)}</span></p>`:""}${m.closing?`<p class="trk-k" style="margin-top:8px">${t.close}: ${new Date(m.closing+"T12:00:00").toLocaleDateString(m.L==="es"?"es-US":"en-US",{month:"long",day:"numeric",year:"numeric"})}</p>`:""}</div>
  <div><p class="trk-c" data-since="${m.lastAt?m.lastAt.getTime():""}" data-l="${m.L}"></p><div class="trk-bar"><i></i></div><p class="trk-k" data-prom></p></div>`; }

function tick(root){ root.querySelectorAll("[data-until]").forEach(b=>{ const t=T[b.dataset.l], ms=+b.dataset.until-Date.now(), by=b.parentElement.querySelector("[data-by]"); b.textContent=ms>0?`${span(ms,t,true)} ${t.left}`:t.past; if(by) by.hidden=ms<=0; });
  root.querySelectorAll("[data-since]").forEach(p=>{ const t=T[p.dataset.l], s=+p.dataset.since, ms=Date.now()-s, bar=p.parentElement.querySelector(".trk-bar"), pr=p.parentElement.querySelector("[data-prom]"), late=s&&ms>DAY;
    p.textContent=!s?t.never:ms<6e4?t.now:t.last(span(ms,t,false)); bar.classList.toggle("l",!!late); bar.firstChild.style.width=s?Math.max(3,Math.min(100,ms/DAY*100))+"%":"0"; pr.textContent=late?t.late:t.promise; pr.className="trk-k"+(late?" trk-late":""); }); }
setInterval(()=>tick(document),2e4);

function mount(box,m){ const map=box.querySelector(".trk-map"); let wide=null;
  const go=p=>{ const R=road(m.stops.length,wide), i=Math.min(Math.floor(p),R.seg.length-1), xy=at(R.seg[i],p-i); map.querySelector("[data-house]").setAttribute("transform",`translate(${xy[0]} ${xy[1]})`); map.querySelectorAll("[data-go]").forEach((e,k)=>e.setAttribute("stroke-dasharray",k<i||(k===i&&p-i>=1)?"1 0":k===i&&p>i?`${p-i} 2`:"0 2")); };
  const draw=first=>{ const w=map.clientWidth>=640; if(w===wide) return; wide=w; map.innerHTML=svg(m,w); if(!first||matchMedia("(prefers-reduced-motion:reduce)").matches||document.hidden) return go(m.pos); const t0=performance.now(), dur=1100+m.pos*350; (function f(n){ if(!map.isConnected) return; const k=Math.min(1,Math.max(0,(n-t0)/dur)); go(m.pos*(1-Math.pow(1-k,3))); if(k<1) requestAnimationFrame(f); })(t0); setTimeout(()=>map.isConnected&&go(m.pos),dur+400); };
  draw(true); new ResizeObserver(()=>draw(false)).observe(map); tick(box); }
const html=(m,title,extra="")=>`<div class="trk" data-noi18n><h2>${E(title)}</h2><div class="trk-map"></div><div class="trk-b">${status(m)}</div>${extra}</div>`;
window.MGTracker={shape,html,mount,tick};
if(!/^\/portal\b/.test(location.pathname)) return;   /* below: portal only */

const track=id=>(S.data.deal_track||[]).find(x=>x.deal_id===id)||{}, live=d=>offersOf(d.id).filter(o=>["Received","Countered"].includes(o.status));
const tracked=d=>d.stage!=="Closed"&&(CONTRACT.includes(d.stage)||live(d).length>0);
const contract=d=>CONTRACT.includes(d.stage)||d.stage==="Closed";
function raw(d){ const o=live(d)[0], all=offersOf(d.id), f=all.find(x=>x.status==="Accepted")||all[0]||{}, k=track(d.id), ms=msOf(d.id).filter(x=>x.client_visible!==false);
  const n=ms.filter(x=>!x.done).sort((a,b)=>String(a.due_date||"9999").localeCompare(String(b.due_date||"9999"))||(a.sort-b.sort))[0]||{};
  const at=[...lhOf(d.id).map(x=>x.created_at),...(S.data.shared_reports||[]).filter(x=>x.deal_id===d.id).map(x=>x.shared_at),...docsOf(d.id).filter(x=>x.client_visible).map(x=>x.uploaded_at),k.checked_at].filter(Boolean).map(x=>+new Date(x));
  return {side:d.side,stage:d.stage,place:String((!contract(d)&&o&&o.address)||d.address).split(",")[0],offer_live:!!o,cash:/cash/i.test(f.financing||""),insp_done:ms.some(x=>x.done&&/inspection|due diligence/i.test(x.name)),next_name:n.name,next_due:n.due_date,waiting_on:k.waiting_on,waiting_for:k.waiting_for,waiting_until:k.waiting_until,closing_date:d.closing_date,last_at:at.length?Math.max(...at):null}; }
const links=id=>(S.data.track_links||[]).filter(x=>x.deal_id===id&&new Date(x.expires_at)>new Date());
const url=x=>`${location.origin}/track/?t=${x.token}`;
function family(d,L){ const es=L==="es", ls=links(d.id); return `<details class="trk-f" data-fam="${d.id}" ${S.famOpen===d.id?"open":""}><summary>${es?"Compartir con la familia":"Share with family"}${ls.length?` (${ls.length})`:""}</summary>
  <p class="trk-k" style="margin:8px 0 12px">${es?"Verán este mapa y a quién esperamos. No verán precios, documentos ni mensajes. Usted puede quitar el acceso cuando quiera.":"They see this map and who we're waiting on. They don't see prices, documents or messages. You can stop sharing anytime."}</p>
  ${ls.map(x=>`<div class="row" style="margin-bottom:8px;flex-wrap:wrap"><b class="grow" style="font-weight:600">${E(x.name)}</b><button type="button" class="btn sm" data-fsend="${x.token}">${es?"Enviar enlace":"Send link"}</button><a class="btn sm" href="${url(x)}" target="_blank" rel="noopener">${es?"Ver":"View"}</a><button type="button" class="btn sm" data-fdel="${x.token}">${es?"Dejar de compartir":"Stop sharing"}</button></div>`).join("")}
  <form class="row" style="flex-wrap:wrap"><input name="n" maxlength="40" required placeholder="${es?"Nombre, por ejemplo: Mamá":"Name, for example: Mom"}" aria-label="${es?"Nombre":"Name"}" style="flex:1;min-width:170px"><button class="btn sm" style="min-height:44px">${es?"Crear enlace":"Create link"}</button></form></details>`; }
const lang=()=>document.documentElement.lang==="es"?"es":"en";
const TITLE={en:(d,r)=>`${r.place}, live`,es:(d,r)=>`${r.place}, en vivo`};
const on=()=>S.trackerOn||S.admin;

/* customer's portal card */
window.trackerCard=d=>{ if(!on()||!(tracked(d)||d.stage==="Closed")) return ""; setTimeout(()=>wire(document.getElementById("trk-"+d.id),d,lang()),0); return `<div id="trk-${d.id}" class="card" style="border:0;padding:0;background:none"></div>`; };
function wire(host,d,L){ if(!host) return; const r=raw(d), m=shape(r,{lang:L}); host.innerHTML=html(m,TITLE[L](d,r),m.closed?"":family(d,L)); mount(host.querySelector(".trk"),m); const es=L==="es", again=()=>{ S.famOpen=d.id; wire(host,d,L); };
  const f=host.querySelector("[data-fam]"); if(!f) return; f.ontoggle=()=>{ S.famOpen=f.open?d.id:null; };
  f.querySelector("form").onsubmit=async e=>{ e.preventDefault(); const name=e.target.n.value.trim(); if(!name) return; try{ let row={token:uid().replace(/-/g,""),deal_id:d.id,name,expires_at:new Date(Date.now()+180*DAY).toISOString()}; if(LIVE){ const q=await sb.from("track_links").insert({deal_id:d.id,name}).select().single(); if(q.error) throw q.error; row=q.data; } (S.data.track_links=S.data.track_links||[]).push(row); again(); send(row,d,es); }catch(err){ toast(err.message); } };
  f.querySelectorAll("[data-fsend]").forEach(b=>b.onclick=()=>send(links(d.id).find(x=>x.token===b.dataset.fsend),d,es));
  f.querySelectorAll("[data-fdel]").forEach(b=>b.onclick=async()=>{ if(!confirm(es?"¿Dejar de compartir? El enlace deja de funcionar.":"Stop sharing? The link will stop working.")) return; try{ if(LIVE){ const q=await sb.from("track_links").delete().eq("token",b.dataset.fdel); if(q.error) throw q.error; } S.data.track_links=S.data.track_links.filter(x=>x.token!==b.dataset.fdel); again(); }catch(err){ toast(err.message); } }); }
function send(x,d,es){ const text=es?"Siga nuestra casa en vivo:":"Follow our home live:"; if(navigator.share&&/iPhone|iPad|Android/i.test(navigator.userAgent)) navigator.share({title:"Marino Group",text,url:url(x)}).catch(()=>{}); else navigator.clipboard.writeText(`${text} ${url(x)}`).then(()=>toast(es?"Enlace copiado":"Link copied"),()=>prompt(es?"Copie el enlace:":"Copy the link:",url(x))); }

/* agent's Tracker tab */
const mineD=()=>S.data.deals.filter(tracked).map(d=>({d,r:raw(d)})).sort((a,b)=>(a.r.last_at||0)-(b.r.last_at||0));
window.trackerTabOn=on; window.trackerLate=()=>mineD().filter(x=>!x.r.last_at||Date.now()-x.r.last_at>20*H).length;
window.trackerTab=()=>{ setTimeout(drawTab,0); return `<div id="trktab" data-noi18n></div>`; };
const local=x=>{ if(!x) return ""; const d=new Date(x); return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16); };
function drawTab(){ const el=document.getElementById("trktab"); if(!el) return; const L=mineD(), W=T.en.who;
  el.innerHTML=`<h1 class="big">Live tracker</h1>${S.admin?`<div class="card" style="margin:14px 0 20px;background:#f8f7f3"><div class="row" style="flex-wrap:wrap"><span class="grow" style="min-width:220px"><b>${S.trackerOn?"Customers can see the tracker":"Only you can see the tracker"}</b><br><span class="small muted">${S.trackerOn?"Agents get an email when a customer is close to 24 hours without a check.":"Try it first. When you turn it on, customers with an offer or a contract see it, and agents get this tab and the 24-hour alerts."}</span></span><button class="btn ${S.trackerOn?"":"gold"}" id="trkOn" style="min-height:44px;${S.trackerOn?"":"color:#fff"}">${S.trackerOn?"Turn off":"Show to customers"}</button></div></div>`:""}
  ${L.length?L.map(({d,r})=>{ const k=track(d.id), age=r.last_at?Date.now()-r.last_at:null, late=age===null||age>DAY, m=shape(r,{lang:"en"}); return `<div class="card" style="margin-bottom:16px" data-t="${d.id}"><div class="row" style="flex-wrap:wrap;align-items:start"><span class="grow" style="min-width:220px"><b style="font-size:18px;font-weight:600">${E(r.place)}</b><br><span class="small muted">${E(d.client_name||"Customer")} (${d.side}), ${E(m.stops[m.at])}${S.admin?`, ${E(agentOf(d.agent_email).full_name)}`:""}</span></span>
    <span class="small ${late||age>20*H?"late":""}"><b>${age===null?"No check yet":age<6e4?"Checked just now":`${span(age,T.en,false)} since the last check`}</b></span></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:4px 14px;margin-top:8px"><div><label>Waiting on</label><select data-f="waiting_on"><option value="">${m.who&&!k.waiting_on?`Automatic: ${W[m.who]}`:"Automatic"}</option>${Object.entries(W).map(([v,l])=>`<option value="${v}" ${v===k.waiting_on?"selected":""}>${l}</option>`).join("")}</select></div>
    <div><label>For what? (customer sees it)</label><input data-f="waiting_for" maxlength="140" value="${E(k.waiting_for||"")}" placeholder="${E(r.next_name||"Answer to the offer")}"></div><div><label>Until</label><input type="datetime-local" data-f="waiting_until" value="${local(k.waiting_until)}"></div></div>
    <div class="row" style="flex-wrap:wrap;margin-top:12px"><button class="btn gold" style="color:#fff;min-height:44px" data-chk1>I checked, nothing new</button><button class="btn" style="min-height:44px" data-upd1>Write an update</button><button class="btn" style="min-height:44px" data-save1>Save changes</button><button class="btn" style="min-height:44px" data-prev>See what the customer sees</button></div></div>`; }).join(""):`<p class="muted">No deals with an offer or a contract right now.</p>`}`;
  const sw=document.getElementById("trkOn"); if(sw) sw.onclick=async()=>{ const v=!S.trackerOn; if(!confirm(v?"Show the live tracker to all customers with an offer or a contract, and start the 24-hour alerts for agents?":"Hide the tracker from customers and stop the alerts?")) return; try{ if(LIVE){ const q=await sb.rpc("set_tracker",{p_on:v}); if(q.error) throw q.error; } S.trackerOn=v; drawTab(); toast(v?"The tracker is on":"The tracker is off"); }catch(e){ toast(e.message); } };
  el.querySelectorAll("[data-t]").forEach(c=>{ const d=S.data.deals.find(x=>x.id===c.dataset.t), get=()=>Object.fromEntries([...c.querySelectorAll("[data-f]")].map(i=>[i.dataset.f,i.value?(i.type==="datetime-local"?new Date(i.value).toISOString():i.value.trim()):null]));
    const save=async(x,msg)=>{ const row={deal_id:d.id,...get(),...x,updated_at:new Date().toISOString()}; try{ if(LIVE){ const q=await sb.from("deal_track").upsert(row).select().single(); if(q.error) throw q.error; Object.assign(row,q.data); } S.data.deal_track=[...(S.data.deal_track||[]).filter(y=>y.deal_id!==d.id),{...track(d.id),...row}]; drawTab(); toast(msg); }catch(e){ toast(e.message); } };
    c.querySelector("[data-save1]").onclick=()=>save({},"Saved"); c.querySelector("[data-chk1]").onclick=()=>save({checked_at:new Date().toISOString(),checked_by:S.user},"Check posted. The 24-hour clock starts again.");
    c.querySelector("[data-upd1]").onclick=()=>agentReports.start("progress",d.id); c.querySelector("[data-prev]").onclick=()=>preview(d); }); }
function preview(d){ let L=d.language==="es"?"es":"en"; const w=document.createElement("div"); w.style.cssText="position:fixed;inset:0;background:rgba(15,25,45,.55);z-index:60;overflow:auto;padding:16px"; w.innerHTML=`<div role="dialog" aria-label="What the customer sees" style="max-width:900px;margin:20px auto;background:#fff;padding:16px" data-noi18n><div class="row" style="margin-bottom:12px"><b class="grow">What ${E(String(d.client_name||"the customer").split(" ")[0])} sees</b><button class="btn sm" data-l style="min-height:44px"></button><button class="btn sm" data-x style="min-height:44px">Close</button></div><div data-h></div></div>`; document.body.appendChild(w);
  const go=()=>{ w.querySelector("[data-l]").textContent=L==="es"?"English":"Español"; wire(w.querySelector("[data-h]"),d,L); }; w.querySelector("[data-l]").onclick=()=>{ L=L==="es"?"en":"es"; go(); }; const x=()=>{ w.remove(); removeEventListener("keydown",esc1); }, esc1=e=>e.key==="Escape"&&x(); addEventListener("keydown",esc1); w.querySelector("[data-x]").onclick=x; w.onclick=e=>{ if(e.target===w) x(); }; go(); w.querySelector("[data-x]").focus(); }
window.trackerPreview=preview;
})();
