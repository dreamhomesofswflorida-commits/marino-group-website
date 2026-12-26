/* Agent Portal > Today: what needs the agent now, from the data the portal already has. */
(function(){
const DAY=864e5, day=x=>x?String(x).slice(0,10):"", ny=x=>new Date(x).toLocaleDateString("en-CA",{timeZone:"America/New_York"});
const short=a=>String(a||"").split(",")[0], T={msg:null,rows:null};
const who=d=>S.admin&&S.data.team.length>1?` · ${esc(agentOf(d.agent_email).full_name)}`:"";
function lastUpdate(id){ const now=Date.now(), a=[...(S.data.shared_reports||[]).filter(r=>r.deal_id===id).map(r=>r.shared_at),...(S.data.listing_history||[]).filter(r=>r.deal_id===id).map(r=>r.created_at),...S.data.documents.filter(r=>r.deal_id===id&&r.client_visible).map(r=>r.uploaded_at)]
  .filter(Boolean).map(x=>+new Date(String(x).length===10?x+"T12:00:00":x)).filter(x=>x<=now+DAY/2); return a.length?Math.max(...a):null; }
const li=(main,sub,btn)=>`<li style="align-items:center;flex-wrap:wrap"><span class="grow" style="min-width:190px"><b style="font-weight:600">${main}</b><br><span class="small muted">${sub}</span></span>${btn||""}</li>`;
const card=(t,items,empty,note)=>{ const n=items.length; return `<div class="card tday"><h2 style="font-size:20px">${t}${n?` (${n})`:""}</h2>${note?`<p class="small muted" style="margin:4px 0 0">${note}</p>`:""}<ul class="list">${items.slice(0,6).join("")||`<li class="muted">${empty}</li>`}</ul>${n>6?`<details><summary class="small" style="cursor:pointer">Show ${n-6} more</summary><ul class="list">${items.slice(6).join("")}</ul></details>`:""}</div>`; };

window.todayTab=function(){ setTimeout(async()=>{ try{ T.rows=await agentReports.rows(); }catch(e){ T.rows=[]; } draw(); },0); return `<div id="tdy"><p class="muted">Loading…</p></div>`; };

function draw(){ const el=$("#tdy"); if(!el) return; const t=ny(Date.now()), D=id=>S.data.deals.find(d=>d.id===id), open=S.data.deals.filter(d=>d.stage!=="Closed");
  const stale=open.filter(d=>d.client_email&&d.stage!=="Lead").map(d=>({d,u:lastUpdate(d.id)})).filter(x=>!x.u||Date.now()-x.u>7*DAY).sort((a,b)=>(a.u||0)-(b.u||0))
    .map(({d,u})=>li(`${esc(d.client_name||"Customer")}`,`${esc(short(d.address))} · ${u?`last update ${Math.floor((Date.now()-u)/DAY)} days ago`:"no update yet"}${who(d)}`,`<button class="btn sm" data-upd="${d.id}">Write update</button>`));
  const req=S.data.showings.filter(s=>s.status==="Requested"&&new Date(s.start_at)>new Date()&&D(s.deal_id)).sort((a,b)=>String(a.start_at).localeCompare(String(b.start_at)));
  const up=S.data.showings.filter(s=>s.status==="Confirmed"&&new Date(s.start_at)>new Date()&&new Date(s.start_at)<new Date(Date.now()+2*DAY)&&D(s.deal_id)).sort((a,b)=>String(a.start_at).localeCompare(String(b.start_at)));
  const shows=[...req.map(s=>li(`Answer a request: ${esc(short(D(s.deal_id).address))}`,`${dt(s.start_at)} · ${esc(s.agent_name)}`,`<button class="btn sm gold" style="color:#fff" data-tok="${s.id}">Confirm</button><button class="btn sm" data-tno="${s.id}">Decline</button>`)),
    ...up.map(s=>li(esc(short(D(s.deal_id).address)),`${dt(s.start_at)} · ${esc(s.agent_name)}`))];
  const soon=addDays(t,7), old=addDays(t,-14);
  const dueAll=[...S.data.tasks.filter(x=>!x.done&&x.owner==="agent"&&x.due_date&&x.due_date<=soon).map(x=>({n:x.title,on:day(x.due_date),id:x.deal_id,task:x.id})),...S.data.milestones.filter(x=>!x.done&&x.due_date&&x.due_date<=soon).map(x=>({n:x.name,on:day(x.due_date),id:x.deal_id}))].filter(x=>D(x.id)&&D(x.id).stage!=="Closed").sort((a,b)=>a.on.localeCompare(b.on));
  const due=dueAll.filter(x=>x.on>=old), older=dueAll.length-due.length;
  const dues=due.map(x=>li(esc(x.n),`${esc(short(D(x.id).address))} · <span class="${x.on<t?"late":""}">${x.on<t?"was due":x.on===t?"due today,":"due"} ${fmt(x.on)}</span>${who(D(x.id))}`,`<button class="btn sm" data-tdeal="${x.id}">Open deal</button>`));
  const oh=(S.data.open_houses||[]).filter(o=>{ const e=+new Date(o.end_at||o.start_at); return e<Date.now()&&e>Date.now()-30*DAY&&D(o.deal_id)&&o.visitors==null&&!T.rows.some(r=>r.kind==="open_house"&&r.deal_id===o.deal_id&&r.report_date===ny(o.start_at)); })
    .map(o=>li(`Report: ${esc(short(D(o.deal_id).address))}`,`Open house ${dt(o.start_at)}${who(D(o.deal_id))}`,`<button class="btn sm" data-toh="${o.id}">Fill in report</button>`));
  const mineLead=l=>S.admin||String(l.agent_email||"").toLowerCase()===S.user;
  const leads=S.data.leads.filter(l=>l.status==="New"&&mineLead(l)).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).map(l=>li(esc(l.name||l.email||"New lead"),`New lead · ${dt(l.created_at)}${l.address?` · ${esc(short(l.address))}`:""}`,`${l.phone?`<a class="btn sm" href="tel:${esc(l.phone.replace(/[^\d+]/g,""))}">Call</a>`:""}<button class="btn sm" data-tlead="${l.id}">Write message</button>`));
  const guests=[]; T.rows.forEach(r=>(r.data&&r.data.guests||[]).forEach((g,i)=>{ if(!g.done&&!g.agent&&(g.phone||g.email)&&Date.now()-new Date(r.report_date+"T12:00:00")<45*DAY) guests.push(li(esc(g.name||g.phone||g.email),`Visited ${esc(short(r.address))}, ${fmt(r.report_date)}`,`${g.phone?`<a class="btn sm" href="tel:${esc(g.phone.replace(/[^\d+]/g,""))}">Call</a>`:""}<button class="btn sm" data-tguest="${r.id}|${i}">Write message</button><button class="btn sm" data-gdone="${r.id}|${i}">Done</button>`)); }));
  const opps=myOpps().filter(o=>o.status==="New").length, oppRow=opps?[li(`${opps} new opportunit${opps===1?"y":"ies"}`,"From the weekly report",`<button class="btn sm" data-tab2="leads">Open leads</button>`)]:[];
  const n=stale.length+req.length+oh.length+leads.length+guests.length+due.filter(x=>x.on<=t).length, m=T.msg||{};
  el.innerHTML=`<style>.tgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}@media(max-width:860px){.tgrid{grid-template-columns:minmax(0,1fr)}}.tday .btn{min-height:40px}.tq{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 22px}.tq .btn{min-height:44px}.btn.on{background:var(--ink);color:#fff;border-color:var(--ink)}</style>
  <h1 class="big">${n?`${n} thing${n===1?"":"s"} need${n===1?"s":""} you`:"You're all caught up"}</h1>
  <div class="tq"><button class="btn on" data-q="open_house">Open house report</button><button class="btn" data-q="showing">Showing feedback</button><button class="btn" data-q="buyer_tour">Buyer tour</button><button class="btn" data-q="progress">Deal update</button><button class="btn" data-tab2="new">New deal</button></div>
  <div class="tgrid">
  ${card("Customers waiting for an update",stale,"Every customer has something new in their portal from the last 7 days.","No new report, document or listing update in their portal for 7 days.")}
  ${card("Due now and in the next 7 days",dues,"Nothing due this week.",older?`Plus ${older} older open item${older===1?"":"s"} in your deals.`:"")}
  ${card("Leads and visitors to contact",[...leads,...guests,...oppRow],"No one is waiting for a call.")}
  ${card("Showings and open houses",[...oh,...shows],"No requests or reports waiting.","Next 2 days, requests to answer and open houses that still need a report.")}
  </div>
  <div class="card" style="margin-top:20px" id="tmsg"><h2 style="font-size:20px">Write a message with AI</h2><p class="small muted" style="margin:4px 0 8px">The AI drafts it. You check it and send it from your own phone or email.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:4px 14px"><div><label for="tm-to">Name</label><input id="tm-to" value="${esc(m.to||"")}"></div><div><label for="tm-ph">Phone</label><input id="tm-ph" inputmode="tel" value="${esc(m.phone||"")}"></div><div><label for="tm-em">Email</label><input id="tm-em" inputmode="email" value="${esc(m.email||"")}"></div><div><label for="tm-lang">Language</label><select id="tm-lang"><option value="en">English</option><option value="es" ${m.lang==="es"?"selected":""}>Español</option></select></div></div>
    <label for="tm-about">What is it about?</label><textarea id="tm-about" rows="3" placeholder="Example: thank her for visiting the open house on Oak Lane and ask if she wants to see it again this week">${esc(m.about||"")}</textarea>
    <div class="tq" style="margin:10px 0"><button class="btn on" id="tm-t">Write a text</button><button class="btn" id="tm-e">Write an email</button><span class="small muted" id="tm-st" role="status" style="align-self:center"></span></div>
    <textarea id="tm-out" rows="6" aria-label="Your message">${esc(m.out||"")}</textarea>
    <div class="tq" style="margin:10px 0 0"><button class="btn" id="tm-copy">Copy</button><button class="btn" id="tm-sms">Open in texts</button><button class="btn" id="tm-mail">Open in email</button></div></div>`;
  bind(); }

function message(o){ T.msg=o; draw(); $("#tmsg").scrollIntoView({behavior:"smooth"}); }
function bind(){ const on=(sel,f)=>document.querySelectorAll("#tdy "+sel).forEach(b=>b.onclick=()=>f(b.dataset,b)), D=id=>S.data.deals.find(d=>d.id===id);
  on("[data-q]",x=>agentReports.start(x.q)); on("[data-tab2]",x=>{ S.tab=x.tab2; render(); }); on("[data-tdeal]",x=>openDeal(x.tdeal));
  on("[data-upd]",x=>{ const d=D(x.upd); agentReports.start(d.side==="seller"&&!d.contract_date&&d.list_date?"weekly":"progress",d.id); });
  on("[data-toh]",x=>{ const o=S.data.open_houses.find(y=>y.id===x.toh); agentReports.start("open_house",o.deal_id,ny(o.start_at)); });
  on("[data-tok]",x=>setShowing(S.data.showings.find(s=>s.id===x.tok),"Confirmed")); on("[data-tno]",x=>setShowing(S.data.showings.find(s=>s.id===x.tno),"Declined"));
  on("[data-tlead]",x=>{ const l=S.data.leads.find(y=>y.id===x.tlead); message({to:l.name,phone:l.phone,email:l.email,lang:/^(es|spa)/i.test(l.language||"")?"es":"en",about:`They contacted Marino Group${l.address?` about ${l.address}`:""}. Thank them, introduce myself and ask when is a good time to talk.`}); });
  on("[data-tguest]",x=>{ const [id,i]=x.tguest.split("|"), r=T.rows.find(y=>y.id===id), g=r.data.guests[+i]; message({to:g.name,phone:g.phone,email:g.email,about:`They visited the ${r.kind==="open_house"?"open house at":"home at"} ${short(r.address)}. Thank them for coming and ask if they have questions or want to see it again.`}); });
  on("[data-gdone]",async x=>{ const [id,i]=x.gdone.split("|"); try{ await agentReports.guestDone(id,+i); draw(); toast("Marked as done"); }catch(e){ toast(e.message); } });
  const write=async(channel,b)=>{ const st=$("#tm-st"), about=$("#tm-about").value.trim(); if(about.length<5){ st.textContent="Say what it's about first."; return; } b.disabled=true; st.textContent="Writing…";
    try{ const r=await agentReports.ai({mode:"message",channel,to:$("#tm-to").value.trim(),lang:$("#tm-lang").value,notes:about,agent:agentOf(S.user).full_name}); $("#tm-out").value=r.text; st.textContent="Read it before you send it."; }catch(e){ st.textContent=e.message; } b.disabled=false; };
  $("#tm-t").onclick=e=>write("text",e.currentTarget); $("#tm-e").onclick=e=>write("email",e.currentTarget);
  const out=()=>{ const v=$("#tm-out").value.trim(); if(!v) toast("Write the message first."); return v; };
  $("#tm-copy").onclick=()=>{ const v=out(); if(v) navigator.clipboard.writeText(v).then(()=>toast("Copied"),()=>toast("Select the text and copy it.")); };
  $("#tm-sms").onclick=()=>{ const v=out(); if(!v) return; const p=$("#tm-ph").value.trim(); if(!p) return toast("Add their phone number."); location.href=smsLink(p,v); };
  $("#tm-mail").onclick=()=>{ const v=out(); if(!v) return; const m=$("#tm-em").value.trim(); if(!m) return toast("Add their email."); location.href=`mailto:${encodeURIComponent(m)}?subject=${encodeURIComponent("Marino Group")}&body=${encodeURIComponent(v)}`; }; }
})();
