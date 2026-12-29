/* Marino Group agent portal: deadlines from every deal in one list (Deadlines tab, strip on the board and Today, and the next date on each deal card).
   Reads what the portal already loaded; agents only get their own deals. */
(function(){
const DAY=864e5, day=x=>new Date(x).toLocaleDateString("en-CA",{timeZone:"America/New_York"}), now=()=>day(Date.now());
const left=d=>Math.round((new Date(d+"T12:00:00Z")-new Date(now()+"T12:00:00Z"))/DAY);
const nice=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"});
const when=n=>n<-1?`${-n} days late`:n===-1?"1 day late":n===0?"Today":n===1?"Tomorrow":`In ${n} days`;
const who={seller:"the seller",buyer:"the buyer",lender:"the lender",title:"the title company",hoa:"the HOA",inspector:"the inspector",appraiser:"the appraiser",insurance:"the insurance company",county:"the county",agent:"Marino Group"};
function all(dealId){ const out=[], T=S.data;
  T.deals.filter(d=>d.stage!=="Closed"&&(!dealId||d.id===dealId)).forEach(d=>{
    const add=(date,what,kind,sort,time)=>{ if(date) out.push({d,date,what,kind,time:time||"",n:left(date),sort:sort||0}); };
    const ms=T.milestones.filter(m=>m.deal_id===d.id&&!m.done&&m.due_date); ms.forEach(m=>add(m.due_date,m.name,"step",m.sort));
    (T.deal_track||[]).filter(t=>t.deal_id===d.id&&t.waiting_until).forEach(t=>{ const dt=day(t.waiting_until); if(ms.some(m=>m.due_date===dt)) return;
      const hm=new Date(t.waiting_until).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/New_York"});
      add(dt,`Waiting on ${who[t.waiting_on]||"an answer"}: ${t.waiting_for||""}`,"step",0,hm==="11:59 PM"?"":hm); });
    T.tasks.filter(x=>x.deal_id===d.id&&!x.done&&x.due_date).forEach(x=>add(x.due_date,(x.owner==="client"?"Customer: ":"")+x.title,/^price review/i.test(x.title)?"price":"task",50));
    (T.checklist||[]).filter(c=>c.deal_id===d.id&&c.due_date&&c.status!=="Signed"&&c.status!=="Received"&&c.status!=="Done").forEach(c=>add(c.due_date,"Document: "+c.name,"task",60));
    if(d.side==="buyer"&&d.preapp_expires&&left(d.preapp_expires)<=30) add(d.preapp_expires,"Pre-approval expires","task",70);
  });
  return out.sort((a,b)=>a.date.localeCompare(b.date)||a.sort-b.sort); }
const soon=x=>x.kind!=="price"&&x.n<=3;
const agent=d=>{ const a=(S.data.team||[]).find(t=>String(t.email||"").toLowerCase()===String(d.agent_email||"").toLowerCase()); return a?a.full_name:""; };
const row=x=>`<li data-deal="${x.d.id}" tabindex="0" style="cursor:pointer"><span class="dl-w ${x.n<=1?"late":""}"><b>${when(x.n)}</b><br><span class="small">${nice(x.date)}${x.time?`, ${x.time}`:""}</span></span>
  <span class="grow">${esc(x.what)}<br><span class="small muted">${esc(x.d.address.split(",")[0])}${x.d.client_name?`, ${esc(x.d.client_name)} (${x.d.side})`:""}${S.admin&&agent(x.d)?`, agent ${esc(agent(x.d))}`:""}</span></span></li>`;
const css=document.createElement("style"); css.textContent=`.dl-w{width:112px;flex:none}.dl li{align-items:flex-start}.dl h3{font-size:17px;margin:20px 0 2px}.dl li:hover,.dl li:focus{background:var(--sunk)}.dl-next{font-size:13px;margin-top:4px}`; document.head.appendChild(css);

document.addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target.matches&&e.target.matches(".dl li[data-deal]")) openDeal(e.target.dataset.deal); });

window.deadlineCount=()=>all().filter(soon).length;
window.deadlineNext=d=>{ const x=all(d.id).find(y=>y.kind==="step"); return x?`<div class="dl-next ${x.n<=2?"late":"muted"}">Next: ${esc(x.what)}, ${nice(x.date)} (${when(x.n).toLowerCase()})</div>`:""; };
window.deadlineStrip=()=>{ const L=all().filter(x=>x.kind==="step"||(x.kind==="task"&&x.n<=7)).slice(0,5); if(!L.length) return "";
  return `<div class="card dl" style="margin-bottom:20px"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><h2 style="font-size:20px">Next deadlines</h2><button class="btn sm" data-tab="deadlines">See all deadlines</button></div><ul class="list">${L.map(row).join("")}</ul></div>`; };
window.deadlinesTab=()=>{ const L=all(), P=L.filter(x=>x.kind==="price"), R=L.filter(x=>x.kind!=="price");
  const G=[["Late",x=>x.n<0],["Today",x=>x.n===0],["Next 3 days",x=>x.n>0&&x.n<=3],["Next 2 weeks",x=>x.n>3&&x.n<=14],["Later",x=>x.n>14]];
  return `<div class="card dl"><h2 style="font-size:22px">Deadlines</h2><p class="small muted" style="margin:4px 0 0">${S.admin?"Every deal on the team":"All your deals"}, the closest date first. Tap a line to open the deal. To add or change a date, or to mark a step done, use Timeline inside the deal. Your customer sees the Timeline too.</p>
    ${G.map(([t,f])=>{ const g=R.filter(f); return g.length?`<h3>${t} (${g.length})</h3><ul class="list">${g.map(row).join("")}</ul>`:""; }).join("")||"<p class='muted'>No deadlines right now.</p>"}
    ${P.length?`<details style="margin-top:22px"><summary style="cursor:pointer">Price reviews to do (${P.length})</summary><ul class="list">${P.map(row).join("")}</ul></details>`:""}</div>`; };
})();
