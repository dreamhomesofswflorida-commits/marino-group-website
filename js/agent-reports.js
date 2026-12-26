/* Agent Portal > Reports: quick forms agents fill after every open house, showing or tour.
   AI fills the form from notes and writes the report; the agent always reviews before saving or sharing. */
(function(){
const P=["","Too high","About right","A good value"];
const T=(k,l,o={})=>({k,l,t:"area",...o}), N=(k,l)=>({k,l,t:"num"}), C=(k,l,opts)=>({k,l,t:"sel",opts});
const TAIL=[T("comments","Comments, in their words"),T("next_steps","Next steps"),T("private_notes","Private notes (only you and Jorge see these)")];
const KINDS={
  open_house:{l:"Open house",side:"seller",hint:"Example: 12 people came, 7 groups, 3 without an agent. Two were very interested. They loved the kitchen and the lake view, most said the price is a little high. One asked about the roof age.",
    f:[N("visitors","How many visitors?"),N("groups","How many groups?"),N("no_agent","Without an agent"),N("interested","Seriously interested"),C("price","What did they think of the price?",P),{k:"source",l:"How did they hear about it?",t:"text"},T("liked","What they liked"),T("concerns","Concerns"),...TAIL],guests:true},
  showing:{l:"Showing feedback",side:"seller",hint:"Example: The buyer liked the lot and the pool. The bedrooms felt small. Interest 3 out of 5. Price about right. They will see two more homes and call back.",
    f:[{k:"buyer_agent",l:"Buyer's agent (stays private)",t:"text"},C("interest","Interest, 1 to 5",["","1","2","3","4","5"]),C("price","What did they think of the price?",P),T("liked","What they liked"),T("concerns","Concerns"),...TAIL]},
  buyer_tour:{l:"Buyer tour",side:"buyer",hint:"Example: We saw 4 homes today. Their favorite was the one with the big yard. The second one needs a new roof. They want a bigger garage.",
    f:[N("homes_seen","How many homes?"),{k:"favorite",l:"Favorite home",t:"text"},T("homes","Homes you visited, one per line"),T("liked","What they liked"),T("concerns","What didn't work"),...TAIL]},
  progress:{l:"Deal update",side:null,hint:"Example: The inspection is done and the appraisal was ordered. We need the insurance quote by Friday. Next step is loan approval on January 13.",
    f:[T("done","What got done"),T("needed","What we need from the customer"),T("dates","Important dates"),...TAIL]},
  weekly:{l:"Weekly update",side:"seller",hint:"Example: 5 showings this week, one open house with 9 visitors, 3 calls. New photos went up and we posted on Facebook. Buyers love the location but ask about the kitchen.",
    f:[N("showings","Showings this week"),N("visitors","Open house visitors"),N("calls","Calls and messages"),T("marketing","Marketing done"),T("liked","What buyers liked"),T("concerns","Concerns"),...TAIL]}
};
const R={kind:"open_house",cur:null,rows:null};
const css=`<style>.rk{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.rk .btn.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.rf{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:4px 14px}.rf .w{grid-column:1/-1}.rf textarea{min-height:64px;resize:vertical}
.rai{background:var(--sunk);padding:16px;margin:14px 0}.rai textarea{min-height:104px;background:#fff}.rbtn{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}
.rg{display:grid;grid-template-columns:1.2fr 1fr 1.3fr auto auto;gap:6px;margin-bottom:6px;align-items:center}@media(max-width:700px){.rg{grid-template-columns:1fr 1fr;border-bottom:1px solid var(--line);padding-bottom:8px}}
.rbtn .btn,.rk .btn{min-height:44px}.btn.gold.rgo{color:#fff}.rec{border-color:#b3261e!important;color:#b3261e}.rtext{min-height:210px!important;line-height:1.55}</style>`;
const deals=()=>S.data.deals; // the database already limits this to the agent's own and co-listed deals
const short=a=>String(a||"").split(",")[0];
const blank=k=>({id:null,kind:k,deal_id:"",address:"",report_date:new Date().toLocaleDateString("en-CA",{timeZone:"America/New_York"}),data:{},report_text:"",shared_at:null});

async function load(){ if(!LIVE){ R.rows=R.rows||[]; return; }
  const {data,error}=await sb.from("agent_reports").select("*").order("report_date",{ascending:false}).order("created_at",{ascending:false}).limit(300);
  if(error) throw error; R.rows=data||[]; }

window.reportsTab=function(){ if(!R.cur) R.cur=blank(R.kind); setTimeout(async()=>{ if(!R.rows){ try{ await load(); }catch(e){ R.rows=[]; toast("Could not load reports: "+e.message); } } draw(); },0);
  return css+`<div id="rep"><p class="muted">Loading…</p></div>`; };

function field(f,v){ const id="rf-"+f.k, val=v??"";
  const inp=f.t==="num"?`<input id="${id}" type="number" min="0" inputmode="numeric" value="${esc(val)}">`:f.t==="sel"?`<select id="${id}">${f.opts.map(o=>`<option value="${esc(o)}" ${String(val)===o?"selected":""}>${esc(o||"Not asked")}</option>`).join("")}</select>`
    :f.t==="text"?`<input id="${id}" value="${esc(val)}">`:`<textarea id="${id}">${esc(val)}</textarea>`;
  return `<div class="${f.t==="area"?"w":""}"><label for="${id}">${f.l}</label>${inp}</div>`; }
const guestRow=g=>`<div class="rg" ${g.done?'data-done="1"':""}><input data-g="name" placeholder="Name" aria-label="Visitor name" value="${esc(g.name||"")}"><input data-g="phone" placeholder="Phone" aria-label="Visitor phone" inputmode="tel" value="${esc(g.phone||"")}"><input data-g="email" placeholder="Email" aria-label="Visitor email" inputmode="email" value="${esc(g.email||"")}"><label style="margin:0;display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" data-g="agent" style="width:18px;height:18px" ${g.agent?"checked":""}> Has agent</label><button type="button" class="btn sm" data-gx aria-label="Remove visitor">Remove</button></div>`;

function read(){ const c=R.cur, K=KINDS[c.kind]; if(!$("#rf-next_steps")) return;
  const sel=$("#r-deal").value; c.deal_id=sel==="other"?"":sel; c.other=sel==="other";
  const d=S.data.deals.find(x=>x.id===c.deal_id); c.address=d?d.address:($("#r-addr")?.value.trim()||""); c.report_date=$("#r-date").value;
  K.f.forEach(f=>{ const v=$("#rf-"+f.k).value.trim(); if(v==="") delete c.data[f.k]; else c.data[f.k]=f.t==="num"?Math.max(0,Math.round(+v)||0):v; });
  if(K.guests){ const g=[...document.querySelectorAll("#r-guests .rg")].map(r=>({name:r.querySelector('[data-g=name]').value.trim(),phone:r.querySelector('[data-g=phone]').value.trim(),email:r.querySelector('[data-g=email]').value.trim(),agent:r.querySelector('[data-g=agent]').checked,...(r.dataset.done?{done:true}:{})})).filter(x=>x.name||x.phone||x.email); if(g.length) c.data.guests=g; else delete c.data.guests; }
  c.report_text=$("#r-text").value.trim(); c.notes=$("#r-notes").value; }

function draw(){ const el=$("#rep"); if(!el) return; const c=R.cur, K=KINDS[c.kind], ds=deals().filter(d=>(!K.side||d.side===K.side)&&d.stage!=="Closed"||d.id===c.deal_id);
  const m=new Date().toLocaleDateString("en-CA",{timeZone:"America/New_York"}).slice(0,7), mine=R.rows.filter(r=>String(r.report_date).startsWith(m)), oh=mine.filter(r=>r.kind==="open_house");
  el.innerHTML=`<div class="stats"><div class="stat"><b>${mine.length}</b><span class="small muted">Reports this month</span></div><div class="stat"><b>${oh.length}</b><span class="small muted">Open houses this month</span></div>
    <div class="stat"><b>${oh.reduce((a,r)=>a+(+r.visitors||0),0)}</b><span class="small muted">Open house visitors</span></div><div class="stat"><b>${mine.filter(r=>r.shared_at).length}</b><span class="small muted">Shared with customers</span></div></div>
  <div class="card"><h2 style="font-size:22px;margin-bottom:12px">${c.id?"Edit report":"New report"}</h2>
    ${c.id?`<p class="muted">${K.l}</p>`:`<div class="rk">${Object.entries(KINDS).map(([k,x])=>`<button type="button" class="btn ${k===c.kind?"on":""}" data-rk="${k}" aria-pressed="${k===c.kind}">${x.l}</button>`).join("")}</div>`}
    <div class="rf"><div style="grid-column:span 2"><label for="r-deal">${K.side==="seller"?"Which home?":"Which customer?"}</label><select id="r-deal"><option value="">Choose…</option>${ds.map(d=>`<option value="${d.id}" ${d.id===c.deal_id?"selected":""}>${esc(K.side!=="seller"?`${d.client_name||(d.side==="buyer"?"Buyer":"Seller")} · ${short(d.address)}`:short(d.address))}</option>`).join("")}<option value="other" ${c.other||(c.id&&!c.deal_id)?"selected":""}>Another address</option></select></div>
      <div><label for="r-date">Date</label><input id="r-date" type="date" value="${esc(c.report_date)}"></div>
      <div class="w" id="r-addrbox" ${c.other||(c.id&&!c.deal_id)?"":"hidden"}><label for="r-addr">Address or name</label><input id="r-addr" value="${esc(c.deal_id?"":c.address)}"></div></div>
    <div class="rai"><b>Tell the AI what happened</b><p class="small muted" style="margin:4px 0 8px">Type or talk, in English or Spanish. The AI fills in the form for you.</p>
      <textarea id="r-notes" aria-label="Your notes" placeholder="${esc(K.hint)}">${esc(c.notes||"")}</textarea>
      <div class="rbtn">${(window.SpeechRecognition||window.webkitSpeechRecognition)?`<button type="button" class="btn" id="r-mic">Talk</button><select id="r-mlang" aria-label="Language you speak" style="width:auto"><option value="en-US">English</option><option value="es-US">Español</option></select>`:""}<button type="button" class="btn gold rgo" id="r-fill">Fill in the form</button><span class="small muted" id="r-st1" role="status"></span></div></div>
    <div class="rf">${K.f.map(f=>field(f,c.data[f.k])).join("")}</div>
    ${K.guests?`<h3 style="font-size:16px;margin:18px 0 8px">Visitor list (private)</h3><div id="r-guests">${(c.data.guests||[]).map(guestRow).join("")}</div><button type="button" class="btn sm" id="r-gadd">Add a visitor</button>`:""}
    <h3 style="font-size:16px;margin:22px 0 4px">Report for the customer</h3><p class="small muted" style="margin:0 0 8px">Read it and change anything before you share it. Names, phones and private notes are left out.</p>
    <div class="rbtn" style="margin:0 0 10px"><button type="button" class="btn gold rgo" id="r-write">Write the report</button><select id="r-lang" aria-label="Report language" style="width:auto"><option value="en">In English</option><option value="es" ${(S.data.deals.find(d=>d.id===c.deal_id)||{}).language==="es"?"selected":""}>In Spanish</option></select><span class="small muted" id="r-st2" role="status"></span></div>
    <textarea id="r-text" class="rtext" maxlength="5000" aria-label="Report for the customer">${esc(c.report_text)}</textarea>
    <div class="rbtn"><button type="button" class="btn" id="r-save">Save</button><button type="button" class="btn gold rgo" id="r-share">${c.shared_at?"Update in the Customer Portal":"Share in the Customer Portal"}</button><button type="button" class="btn" id="r-copy">Copy text</button>${c.id?`<button type="button" class="btn" id="r-new">New report</button>`:""}</div>
    <p class="small muted" style="margin:8px 0 0">Sharing puts the report in that customer's portal. It doesn't send an email.</p></div>
  <div class="card" style="margin-top:20px"><h2 style="font-size:22px">Saved reports</h2>${R.rows.length?`<div style="overflow-x:auto"><table><tr><th>Date</th><th>Home</th><th>Type</th><th>Visitors</th>${S.admin?"<th>Agent</th>":""}<th>Status</th><th></th></tr>
    ${R.rows.map(r=>`<tr><td style="white-space:nowrap">${fmt(r.report_date)}</td><td>${esc(short(r.address)||"No address")}</td><td>${KINDS[r.kind].l}</td><td>${r.visitors??""}</td>${S.admin?`<td>${esc(agentOf(r.agent_email).full_name)}</td>`:""}<td>${r.shared_at?"Shared":"Private"}</td><td style="white-space:nowrap"><button type="button" class="btn sm" data-ropen="${r.id}">Open</button> <button type="button" class="btn sm" data-rdel="${r.id}">Delete</button></td></tr>`).join("")}</table></div>`:`<p class="muted">No reports yet. Fill in the form after your next open house or showing.</p>`}</div>`;
  bind(); }

async function ai(body){ if(!LIVE) return demo(body);
  const {data,error}=await sb.functions.invoke("agent-ai",{body}); if(data&&!data.error) return data;
  let msg=data&&data.error; if(!msg&&error){ try{ msg=(await error.context.json()).error; }catch(e){} } throw new Error(msg||"The AI helper isn't available right now."); }
const demo=b=>b.mode==="message"?{text:"Hi! This is a sample message in the preview."}:b.mode==="fill"?{fields:{visitors:12,groups:7,no_agent:3,interested:2,price:"Too high",liked:"Kitchen and lake view",concerns:"Age of the roof"}}:{text:"Thank you for having the home ready. This is a sample report in the preview."};

function bind(){ const c=R.cur, K=KINDS[c.kind]; const busy=(b,on,t)=>{ b.disabled=on; if(on){ b.dataset.t=b.textContent; b.textContent=t; } else b.textContent=b.dataset.t; };
  document.querySelectorAll("[data-rk]").forEach(b=>b.onclick=()=>{ read(); const o=R.cur, n=blank(b.dataset.rk); n.notes=o.notes; n.report_date=o.report_date; if(!KINDS[n.kind].side||KINDS[n.kind].side===K.side||KINDS[n.kind].side===(S.data.deals.find(d=>d.id===o.deal_id)||{}).side){ n.deal_id=o.deal_id; n.address=o.address; n.other=o.other; } R.kind=n.kind; R.cur=n; draw(); });
  $("#r-deal").onchange=e=>{ $("#r-addrbox").hidden=e.target.value!=="other"; const d=S.data.deals.find(x=>x.id===e.target.value); if(d&&d.language==="es") $("#r-lang").value="es"; prefill(); };
  if($("#r-gadd")) $("#r-gadd").onclick=()=>{ $("#r-guests").insertAdjacentHTML("beforeend",guestRow({})); rm(); $("#r-guests .rg:last-child input").focus(); };
  const rm=()=>document.querySelectorAll("[data-gx]").forEach(b=>b.onclick=()=>b.closest(".rg").remove()); rm();
  const mic=$("#r-mic"); if(mic) mic.onclick=()=>{ if(R.rec){ R.rec.stop(); return; }
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition, r=new SR(), box=$("#r-notes"), base=box.value?box.value.trim()+" ":""; r.lang=$("#r-mlang").value; r.continuous=true; r.interimResults=true;
    r.onresult=e=>{ box.value=base+[...e.results].map(x=>x[0].transcript).join(" ").replace(/\s+/g," "); };
    r.onend=()=>{ R.rec=null; mic.textContent="Talk"; mic.classList.remove("rec"); $("#r-st1").textContent=""; }; r.onerror=e=>{ if(e.error==="not-allowed") toast("Allow the microphone to use Talk."); };
    R.rec=r; r.start(); mic.textContent="Stop"; mic.classList.add("rec"); $("#r-st1").textContent="Listening…"; };
  $("#r-fill").onclick=async e=>{ if(R.rec) R.rec.stop(); read(); const b=e.currentTarget; if((c.notes||"").trim().length<5){ toast("Type or say a few notes first."); $("#r-notes").focus(); return; }
    busy(b,true,"Reading your notes…"); try{ const {fields}=await ai({mode:"fill",kind:c.kind,notes:c.notes}); read(); let n=0;
      K.f.forEach(f=>{ let v=fields[f.k]; if(v==null||v==="") return; if(Array.isArray(v)) v=v.join("\n"); if(f.t==="num"){ v=parseInt(v,10); if(!(v>=0)) return; } if(f.t==="sel"&&!f.opts.includes(String(v))) return; if(typeof v==="object") return; c.data[f.k]=f.t==="num"?v:String(v); n++; });
      if(K.guests&&Array.isArray(fields.guests)&&fields.guests.length){ const have=(c.data.guests||[]).map(g=>(g.name+g.phone).toLowerCase()); c.data.guests=[...(c.data.guests||[]),...fields.guests.filter(g=>g&&typeof g==="object").map(g=>({name:String(g.name||""),phone:String(g.phone||""),email:String(g.email||""),agent:!!g.agent})).filter(g=>!have.includes((g.name+g.phone).toLowerCase()))]; }
      draw(); toast(`Filled in ${n} field${n===1?"":"s"}. Please check them.`); }catch(err){ busy(b,false); $("#r-st1").textContent=err.message; } };
  $("#r-write").onclick=async e=>{ read(); const b=e.currentTarget; if(!K.f.some(f=>f.k!=="private_notes"&&f.k!=="buyer_agent"&&c.data[f.k]!=null)){ toast("Fill in the form first."); return; }
    if(c.report_text&&!confirm("Replace the report text with a new one?")) return;
    busy(b,true,"Writing…"); try{ const {text}=await ai({mode:"write",kind:c.kind,address:short(c.address),date:c.report_date,side:(S.data.deals.find(d=>d.id===c.deal_id)||{}).side,lang:$("#r-lang").value,data:c.data}); $("#r-text").value=text; c.report_text=text; $("#r-st2").textContent="Read it before you share."; }catch(err){ $("#r-st2").textContent=err.message; } busy(b,false); };
  $("#r-save").onclick=async()=>{ if(await save()){ draw(); toast("Report saved"); } };
  $("#r-share").onclick=share;
  $("#r-copy").onclick=()=>{ const t=$("#r-text").value.trim(); if(!t) return toast("There's no report text yet."); navigator.clipboard.writeText(t).then(()=>toast("Copied"),()=>toast("Couldn't copy. Select the text and copy it.")); };
  if($("#r-new")) $("#r-new").onclick=()=>{ R.cur=blank(R.kind); draw(); };
  document.querySelectorAll("[data-ropen]").forEach(b=>b.onclick=()=>{ const r=R.rows.find(x=>x.id===b.dataset.ropen); R.cur={...r,deal_id:r.deal_id||"",data:JSON.parse(JSON.stringify(r.data||{}))}; draw(); $("#rep").scrollIntoView({behavior:"smooth"}); });
  document.querySelectorAll("[data-rdel]").forEach(b=>b.onclick=async()=>{ const r=R.rows.find(x=>x.id===b.dataset.rdel); if(!confirm(r.shared_at?"Delete this report? It will also disappear from the Customer Portal.":"Delete this report?")) return;
    try{ if(LIVE){ const {error}=await sb.from("agent_reports").delete().eq("id",r.id); if(error) throw error; } R.rows=R.rows.filter(x=>x.id!==r.id); S.data.shared_reports=(S.data.shared_reports||[]).filter(x=>x.id!==r.id); if(R.cur.id===r.id) R.cur=blank(R.kind); draw(); toast("Report deleted"); }catch(e){ toast(e.message); } }); }

/* Weekly update: start from the numbers the portal already has. */
function prefill(){ const c=R.cur; if(c.kind!=="weekly"||!$("#r-deal")) return; const id=$("#r-deal").value; if(!id||id==="other") return; const wk=Date.now()-7*864e5, past=x=>+new Date(x)>wk&&+new Date(x)<Date.now();
  const s=showsOf(id).filter(x=>x.status==="Confirmed"&&past(x.start_at)).length, oh=ohOf(id).filter(o=>past(o.start_at)&&o.visitors!=null); if(!$("#rf-showings").value) $("#rf-showings").value=s; if(oh.length&&!$("#rf-visitors").value) $("#rf-visitors").value=oh.reduce((a,o)=>a+ +o.visitors,0); }

async function save(extra={}){ read(); const c=R.cur; if(!c.deal_id&&!c.address){ toast("Choose the home first."); $("#r-deal").focus(); return false; } if(!c.report_date){ toast("Choose the date."); return false; }
  const row={kind:c.kind,deal_id:c.deal_id||null,address:c.address,report_date:c.report_date,visitors:c.data.visitors??null,data:c.data,report_text:c.report_text,updated_at:new Date().toISOString(),...extra};
  try{ if(!LIVE){ if(c.id) Object.assign(R.rows.find(r=>r.id===c.id),row); else { c.id=uid(); R.rows.unshift({id:c.id,agent_email:S.user,shared_at:null,...row}); } }
    else { const q=c.id?sb.from("agent_reports").update(row).eq("id",c.id):sb.from("agent_reports").insert({...row,agent_email:S.user}); const {data,error}=await q.select().single(); if(error) throw error; c.id=data.id; const i=R.rows.findIndex(r=>r.id===data.id); if(i<0) R.rows.unshift(data); else R.rows[i]=data; }
    Object.assign(c,extra); return true; }catch(e){ toast("Not saved: "+e.message); return false; } }

async function share(){ read(); const c=R.cur, d=S.data.deals.find(x=>x.id===c.deal_id);
  if(!d) return toast("Choose a home from your deals to share it."); if(!c.report_text) return toast("Write the report first.");
  const bad=c.report_text.match(/[\w.+-]+@[\w-]+\.\w+|\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}/); if(bad&&!confirm(`The report includes "${bad[0]}". Share it with that contact information?`)) return;
  const named=(c.data.guests||[]).map(g=>g.name).find(n=>n&&n.length>3&&c.report_text.toLowerCase().includes(n.toLowerCase())); if(named&&!confirm(`The report names a visitor (${named}). Share it anyway?`)) return;
  if(!confirm(`Share this report with ${d.client_name||"the customer"} in the Customer Portal?`)) return; const b=$("#r-share"); b.disabled=true;
  if(!await save()){ b.disabled=false; return; }
  try{ if(LIVE){ const {error}=await sb.from("shared_reports").upsert({id:c.id,deal_id:c.deal_id,kind:c.kind,report_date:c.report_date,visitors:c.data.visitors??null,body:c.report_text,shared_at:new Date().toISOString()}); if(error) throw error; }
    if(c.kind==="open_house"){ const o=ohOf(d.id).find(x=>new Date(x.start_at).toLocaleDateString("en-CA",{timeZone:"America/New_York"})===c.report_date); if(o&&c.data.visitors!=null&&o.visitors==null){ await db.update("open_houses",o.id,{visitors:c.data.visitors}); o.visitors=c.data.visitors; } }
    const now=new Date().toISOString(); S.data.shared_reports=[...(S.data.shared_reports||[]).filter(x=>x.id!==c.id),{id:c.id,deal_id:c.deal_id,kind:c.kind,report_date:c.report_date,visitors:c.data.visitors??null,body:c.report_text,shared_at:now}];
    await save({shared_at:now}); draw(); toast("Shared in the Customer Portal"); }catch(e){ b.disabled=false; toast("Not shared: "+e.message); } }

/* Used by the Today page */
window.agentReports={ ai, rows:async()=>{ if(!R.rows) await load(); return R.rows; },
  start(kind,dealId,date){ R.kind=kind; R.cur=blank(kind); R.cur.deal_id=dealId||""; const d=S.data.deals.find(x=>x.id===dealId); if(d) R.cur.address=d.address; if(date) R.cur.report_date=date; S.tab="reports"; render(); setTimeout(()=>{ prefill(); window.scrollTo({top:0}); },400); },
  async guestDone(id,i){ const r=R.rows.find(x=>x.id===id), data=JSON.parse(JSON.stringify(r.data)); data.guests[i].done=true; if(LIVE){ const {error}=await sb.from("agent_reports").update({data}).eq("id",id); if(error) throw error; } r.data=data; } };

/* Customer Portal card */
window.sharedReportsCard=function(d){ const rs=(S.data.shared_reports||[]).filter(r=>r.deal_id===d.id).sort((a,b)=>String(b.report_date).localeCompare(String(a.report_date))); if(!rs.length) return "";
  const L={open_house:"Open house",showing:"Showing feedback",buyer_tour:"Home tour",weekly:"Weekly update",progress:"Deal update"};
  return `<div class="card clear" style="margin-bottom:20px"><h2>Reports from your agent</h2>${rs.slice(0,12).map((r,i)=>`<details ${i?"":"open"} style="border-top:1px solid var(--line);padding:12px 0"><summary style="cursor:pointer;font-weight:600">${L[r.kind]||"Report"} · ${fmt(r.report_date)}${r.visitors!=null&&r.kind==="open_house"?` · ${r.visitors} visitor${r.visitors===1?"":"s"}`:""}</summary><div style="white-space:pre-wrap;margin-top:10px">${esc(r.body)}</div></details>`).join("")}</div>`; };
})();
