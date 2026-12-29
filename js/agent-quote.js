/* Agent Portal > CMA & net sheet: a price report for a seller who has no portal yet.
   The agent types the sold homes and the numbers; the report opens as its own page to print or save as PDF.
   Nothing is sent to the customer and nothing goes to the database. A draft stays in this browser tab only. */
(function(){
const KEY="mg_quote", N=5, num=v=>v===""||v==null?null:+String(v).replace(/[^0-9.]/g,"");
let Q={}; try{ Q=JSON.parse(sessionStorage.getItem(KEY)||"{}"); }catch(e){}
const keep=()=>{ try{ sessionStorage.setItem(KEY,JSON.stringify(Q)); }catch(e){} };
const css=`<style>.qg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:4px 14px}.qg .w{grid-column:1/-1}.qg .w2{grid-column:span 2}
.qc{display:grid;grid-template-columns:2.4fr 1.2fr 1.3fr .7fr .7fr .9fr;gap:6px;margin-top:6px}.qh{font-size:13px;color:var(--muted)}
@media(max-width:760px){.qc{grid-template-columns:1fr 1fr 1fr;border-bottom:1px solid var(--line);padding-bottom:10px;margin-top:10px}.qc>:first-child{grid-column:1/-1}.qh{display:none}.qg .w2{grid-column:1/-1}}
.qs h3{font-size:18px;margin:26px 0 6px}.qa{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}.qa .btn{min-height:44px}.btn.gold.qgo{color:#fff}</style>`;
const inp=(k,l,o={})=>`<div class="${o.w||""}"><label for="q-${k}">${l}</label><input id="q-${k}" data-q="${k}" ${o.n?'inputmode="decimal"':""} placeholder="${o.p||""}" value="${esc(Q[k]??"")}"></div>`;
const C=[["a","Address"],["p","Sold price"],["d","Sold date"],["bd","Beds"],["ba","Baths"],["sf","Sq ft"]];
const comps=()=>(Q.comps||[]).filter(c=>c&&c.a&&num(c.p));
const perFt=()=>{ const v=comps().filter(c=>num(c.sf)).map(c=>num(c.p)/num(c.sf)); return v.length?v.reduce((a,b)=>a+b,0)/v.length:null; };
const hint=()=>{ const f=perFt(), s=num(Q.sf); return f&&s?`These homes sold for about ${money(Math.round(f))} per sq ft on average. For ${s.toLocaleString()} sq ft that is about <b>${money(Math.round(f*s/1000)*1000)}</b>, before adjusting for condition, pool, garage, lot and age.`:"Add the size of this home and of the sold homes to see the average price per sq ft."; };

window.quoteTab=function(){ setTimeout(bind,0);
  return css+`<div class="card qs"><h2 style="font-size:22px">CMA and net sheet</h2>
  <p class="small muted" style="margin:4px 0 0">For a seller who has no portal yet. Fill this in, then create a report to print, save as PDF or text. Nothing is sent to the customer. Your draft clears when you close this window, so save the PDF.</p>
  <h3>The home</h3><div class="qg">${inp("name","Customer name")}${inp("addr","Property address, with city",{w:"w2",p:"123 Main St, Lehigh Acres, FL 33974"})}${inp("bd","Beds",{n:1})}${inp("ba","Baths",{n:1})}${inp("sf","Living area, sq ft",{n:1})}${inp("yr","Year built",{n:1})}</div>
  <h3>Similar homes that sold</h3><p class="small muted" style="margin:0">From the MLS: close by, similar size and age, sold in the last 6 months.</p>
  <div class="qc qh" aria-hidden="true">${C.map(c=>`<span>${c[1]}</span>`).join("")}</div>
  ${Array.from({length:N},(_,i)=>{ const c=(Q.comps||[])[i]||{}; return `<div class="qc">${C.map(([k,l])=>`<input data-c="${i}" data-k="${k}" aria-label="Sold home ${i+1}: ${l}" placeholder="${l}" ${k==="d"?'type="date"':k==="a"?"":'inputmode="decimal"'} value="${esc(c[k]??"")}">`).join("")}</div>`; }).join("")}
  <p class="small" id="q-hint" style="margin-top:10px">${hint()}</p>
  <h3>Your price</h3><div class="qg">${inp("lo","Low",{n:1})}${inp("hi","High",{n:1})}${inp("rec","Recommended price",{n:1})}
    <div class="w"><label for="q-note">Why this price, in simple words</label><textarea id="q-note" data-q="note" rows="3">${esc(Q.note||"")}</textarea></div></div>
  <h3>Net sheet</h3><div class="qg">${inp("pct","Listing commission %",{n:1})}${inp("bpct","Buyer's agent pay %, if the seller pays",{n:1})}${inp("pay","Mortgage payoff, 0 if none",{n:1})}${inp("tax","Annual property tax",{n:1})}${inp("due","Unpaid tax bill due at closing",{n:1})}${inp("other","HOA, repairs, other",{n:1})}${inp("cred","Credits to the buyer",{n:1})}
    <div><label for="q-close">Expected closing date</label><input id="q-close" data-q="close" type="date" value="${esc(Q.close||"")}"></div>
    <div><label for="q-title">Who pays the owner's title policy?</label><select id="q-title" data-q="title"><option value="">Usual for the county</option><option value="seller" ${Q.title==="seller"?"selected":""}>Seller pays</option><option value="buyer" ${Q.title==="buyer"?"selected":""}>Buyer pays</option></select></div></div>
  <div class="qa"><button type="button" class="btn gold qgo" id="q-go">Create the report</button><button type="button" class="btn" id="q-clear">Clear the form</button></div>
  <p class="small late" id="q-msg" role="alert"></p></div>`; };

function bind(){ const go=$("#q-go"); if(!go) return;
  document.querySelectorAll("[data-q]").forEach(e=>e.oninput=()=>{ Q[e.dataset.q]=e.value.trim(); keep(); $("#q-hint").innerHTML=hint(); });
  document.querySelectorAll("[data-c]").forEach(e=>e.oninput=()=>{ Q.comps=Q.comps||[]; const i=+e.dataset.c; Q.comps[i]=Q.comps[i]||{}; Q.comps[i][e.dataset.k]=e.value.trim(); keep(); $("#q-hint").innerHTML=hint(); });
  $("#q-clear").onclick=()=>{ Q={}; keep(); render(); };
  go.onclick=()=>{ const miss=[]; if(!Q.addr) miss.push("the property address"); if(!num(Q.rec)) miss.push("your recommended price");
    ["pct","pay","tax"].forEach((k,i)=>{ if(num(Q[k])==null) miss.push(["the listing commission","the mortgage payoff (0 if none)","the annual property tax"][i]); });
    if(num(Q.lo)&&num(Q.hi)&&num(Q.lo)>num(Q.hi)) return $("#q-msg").textContent="The low price is higher than the high price. Please check them.";
    if(miss.length) return $("#q-msg").textContent="Please add "+miss.join(", ")+"."; $("#q-msg").textContent="";
    const w=window.open("","_blank"); if(!w) return $("#q-msg").textContent="Your browser blocked the report. Allow pop-ups for this page and try again.";
    w.document.open(); w.document.write(report()); w.document.close(); }; }

function report(){ const a=agentOf(S.user)||{}, rec=num(Q.rec), lo=num(Q.lo), hi=num(Q.hi), cs=comps();
  const buyerT=Q.title?Q.title==="buyer":isCollier(Q.addr);
  const d={address:buyerT?"Naples":"Other",commission_pct:num(Q.pct),buyer_broker_pct:num(Q.bpct),payoff:num(Q.pay),annual_tax:num(Q.tax),taxes_due:num(Q.due),other_costs:num(Q.other),seller_credit:num(Q.cred)};
  const cols=[["Recommended",rec]]; if(lo&&lo!==rec) cols.unshift(["Low",lo]); if(hi&&hi!==rec) cols.push(["High",hi]);
  const ns=cols.map(c=>netSheet(d,c[1],Q.close||null,null)), rows=ns[0].L.map((r,i)=>i).filter(i=>ns.some(n=>n.L[i][1]));
  const day=x=>x?new Date(x+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"", today=new Date().toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"America/New_York"});
  const facts=[Q.bd&&`${esc(Q.bd)} beds`,Q.ba&&`${esc(Q.ba)} baths`,num(Q.sf)&&`${num(Q.sf).toLocaleString()} sq ft`,Q.yr&&`built in ${esc(Q.yr)}`].filter(Boolean).join(", ");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Price and net sheet - ${esc(Q.addr.split(",")[0])}</title><style>
  *{box-sizing:border-box}body{margin:0;font:15px/1.5 Inter,Arial,sans-serif;color:#17233a;background:#fff}main{max-width:760px;margin:0 auto;padding:28px 22px}
  .no{background:#14264a;padding:12px 22px;text-align:center}.no button{font:inherit;font-weight:600;padding:12px 22px;border:0;background:#fff;color:#14264a;cursor:pointer;min-height:44px}
  header{display:flex;justify-content:space-between;gap:16px;border-bottom:2px solid #23649c;padding-bottom:12px}header b{font-size:19px}h1{font-size:25px;font-weight:600;margin:20px 0 2px;line-height:1.25}h2{font-size:18px;margin:24px 0 6px;color:#23649c}
  .mu{color:#55617a;font-size:13px}table{width:100%;border-collapse:collapse}td,th{padding:6px 4px;border-bottom:1px solid #dfe4ea;text-align:left;vertical-align:top}.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}th{font-size:13px;color:#55617a;font-weight:600}
  .big{font-size:27px;font-weight:600}.net td{font-weight:700;font-size:17px;border-bottom:0;border-top:2px solid #17233a}.box{background:#eef3f8;padding:14px 16px;margin-top:10px}
  @media print{.no{display:none}main{padding:0;max-width:none}body{font-size:12.5px}h2{margin-top:16px;break-after:avoid}tr,.box{break-inside:avoid}.box{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{margin:14mm}}
  @media(max-width:560px){td,th{padding:6px 3px;font-size:13px}.net td{font-size:14px}}</style></head><body>
  <div class="no"><button onclick="print()">Print or save as PDF</button></div><main>
  <header><div><b>Marino Group</b><div class="mu">Brokered by Waterfront Realty Group, Inc.</div></div><div class="mu" style="text-align:right">${esc(a.full_name||"")}${a.phone?`<br>${esc(a.phone)}`:""}<br>${esc(S.user||"")}</div></header>
  <h1>${esc(Q.addr)}</h1><div class="mu">${facts?facts+"<br>":""}Prepared ${Q.name?`for ${esc(Q.name)}, `:""}${today}</div>
  <h2>What your home could sell for</h2><div class="box"><span class="mu">Recommended price</span><div class="big">${money(rec)}</div>${lo&&hi?`<div>Value range: ${money(lo)} to ${money(hi)}</div>`:""}</div>${Q.note?`<p>${esc(Q.note).replace(/\n/g,"<br>")}</p>`:""}
  ${cs.length?`<h2>Similar homes that sold</h2><table><tr><th>Home</th><th>Sold</th><th class="r">Size</th><th class="r">Price</th></tr>${cs.map(c=>`<tr><td>${esc(c.a)}${c.bd||c.ba?`<div class="mu">${[c.bd&&esc(c.bd)+" beds",c.ba&&esc(c.ba)+" baths"].filter(Boolean).join(", ")}</div>`:""}</td><td>${day(c.d)}</td><td class="r">${num(c.sf)?num(c.sf).toLocaleString()+" sq ft":""}</td><td class="r">${money(num(c.p))}</td></tr>`).join("")}</table>`:""}
  <h2>What you'd walk away with</h2><table><tr><th></th>${cols.map(c=>`<th class="r">${c[0]}</th>`).join("")}</tr><tr><td>Sale price</td>${cols.map(c=>`<td class="r">${money(c[1])}</td>`).join("")}</tr>
  ${rows.map(i=>`<tr><td>${ns[0].L[i][0]}${ns[0].L[i][2]?`<div class="mu">${esc(ns[0].L[i][2])}</div>`:""}</td>${ns.map(n=>`<td class="r">${n.L[i][1]?"−"+money(n.L[i][1]):money(0)}</td>`).join("")}</tr>`).join("")}
  <tr class="net"><td>You walk away with about</td>${ns.map(n=>`<td class="r">${money(n.net)}</td>`).join("")}</tr></table>
  <p class="mu" style="margin-top:16px">This is an estimate for planning, not an appraisal or legal, tax or financial advice. ${buyerT?"It assumes the buyer pays for the owner's title policy.":"It assumes the seller pays for the owner's title policy."} The contract you accept sets the final terms, and the final numbers come from the title company's closing statement. Commissions are negotiable. If your home is already listed with another broker, this is not a solicitation of that listing. Equal Housing Opportunity.</p></main></body></html>`; }
})();
