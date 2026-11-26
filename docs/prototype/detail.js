/* Progress. Rendered inside the shared workspace. */
const detailWeekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const detailFilters = { unit: "week", offset: 0 };
const detailDayMs = 86400000;
const detailBase = Date.UTC(2026, 10, 23);
const detailDateLabel = (ms, options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone:"UTC" }).format(ms);
function detailSessionDay(session) {
  const supplied = String(session.date || session.day || "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(supplied)) return Date.parse(supplied + "T00:00:00Z");
  const weekday = detailWeekdays.findIndex(day => supplied.slice(0, 3).toLowerCase() === day.toLowerCase());
  return weekday < 0 ? NaN : detailBase + detailDayMs * weekday;
}
function detailPeriod() {
  const { unit, offset } = detailFilters;
  const month = unit === "month";
  const from = month ? Date.UTC(2026,10 + offset,1) : detailBase + 7*offset*detailDayMs;
  const end = month ? Date.UTC(2026,11 + offset,1) : from + 7*detailDayMs;
  const last = end - detailDayMs;
  const label = month ? detailDateLabel(from,{month:"long",year:"numeric"}) : detailDateLabel(from,{day:"numeric",month:"short"})+" – "+detailDateLabel(last,{day:"numeric",month:"short",year:"numeric"});
  const sessions = db.sessions.filter(s => detailSessionDay(s) >= from && detailSessionDay(s) < end);
  const ticks = [];
  const step = month ? 7 : 1;
  for(let t=from;t<end;t+=step*detailDayMs){
    const until=Math.min(end, t + step*detailDayMs);
    const here=sessions.filter(s=>detailSessionDay(s)>=t && detailSessionDay(s)<until);
    ticks.push({ label: month ? new Date(t).getUTCDate()+"–"+new Date(until-detailDayMs).getUTCDate() : detailDateLabel(t,{weekday:"short"}), minutes: detailMinutes(here.filter(s=>s.done)), planned:detailMinutes(here) });
  }
  return { from, end, label, sessions, ticks, month };
}
function detailMinutes(sessions){return sessions.reduce((t,s)=>t+(Number(s.minutes)||0),0);}
function detailTime(n){const h=Math.floor(n/60),m=Math.round(n%60);return h ? h+"h"+(m?" "+m+"m":"") : m+"m";}
function detailPanel(title,body){return '<section class="surface det-panel"><div class="part"><h2>'+esc(title)+'</h2></div>'+body+'</section>';}
function detailStat(label,value,note){return '<div class="stat"><span>'+esc(label)+'</span><strong>'+esc(String(value))+'</strong><small>'+esc(note)+'</small></div>';}
function renderProgress(){
  const p=detailPeriod(),done=p.sessions.filter(s=>s.done),minutes=detailMinutes(done),total=detailMinutes(p.sessions);
  const skills=Array.from(new Set(done.map(s=>s.skill).filter(Boolean)));
  const ranked=Array.from(new Set(p.sessions.map(s=>s.skill).filter(Boolean))).map(name=>({name,minutes:detailMinutes(done.filter(s=>s.skill===name))})).sort((a,b)=>b.minutes-a.minutes);
  const max=Math.max(1,...p.ticks.map(b=>b.planned));
  const notes=db.learningEvidence||{};
  const history=[...p.sessions].sort((a,b)=>(Number(b.done)-Number(a.done)) || detailSessionDay(a)-detailSessionDay(b) || String(a.time).localeCompare(String(b.time)));
  const periodBtn=(u,label)=>'<button class="chip" data-detail-unit="'+u+'" aria-pressed="'+(detailFilters.unit===u)+'">'+label+'</button>';
  const chart='<div class="det-chart" role="list" aria-label="Learning minutes by period">'+p.ticks.map(t=>'<div class="det-bin" role="listitem" aria-label="'+esc(t.label)+', '+t.minutes+' minutes completed of '+t.planned+' planned"><div aria-hidden="true" class="det-track"><i class="det-planned" style="height:'+100*t.planned/max+'%"></i><i class="det-completed" style="height:'+100*t.minutes/max+'%"></i></div><strong aria-hidden="true">'+t.minutes+'m</strong><small aria-hidden="true">'+t.label+'</small></div>').join("")+'</div><div class="det-legend"><span><i></i>Completed</span><span><i></i>Planned</span></div>';
  const focus=ranked.length?'<ul class="det-focus">'+ranked.map(x=>'<li><div><strong>'+esc(x.name)+'</strong><span>'+detailTime(x.minutes)+'</span></div><div class="det-line"><i style="width:'+(minutes?100*x.minutes/minutes:0)+'%"></i></div></li>').join("")+'</ul>':'<p class="empty">No learning time recorded.</p>';
  const entries=history.length?history.map(s=>{
    const id=esc(String(s.id)), evidence=notes[s.id]||"";
    return '<details class="det-session"><summary><span class="det-row-title"><b>'+esc(s.title)+'</b><small>'+esc(s.skill)+' · '+detailDateLabel(detailSessionDay(s),{weekday:"short",day:"numeric",month:"short"})+' · '+esc(s.time)+'</small></span><span class="det-state '+(s.done?'complete':'')+'">'+(s.done?'Completed':'Scheduled')+'</span><strong class="det-length">'+detailTime(+s.minutes)+'</strong><span class="det-down" aria-hidden="true"></span></summary><div class="det-session-inner">'+(s.done?'<label class="det-note">Learning evidence<textarea maxlength="1000" rows="2" placeholder="What can you demonstrate? Add a note or a link." data-detail-evidence="'+id+'">'+esc(evidence)+'</textarea></label><button class="btn" data-detail-save="'+id+'">Save evidence</button>':'<p>Review this learning session and its timing in your Education Plan.</p><button class="btn" data-detail-plan>Open Education Plan</button>')+'</div></details>';
  }).join(""):'<p class="empty">No sessions in this period. Choose another week or month.</p>';
  return '<div class="work-head"><div><h1>Progress</h1><p>Track your learning time, completed sessions and evidence.</p></div></div>'+
    '<div class="det-control"><div class="det-buttons" role="group" aria-label="Time range">'+periodBtn("week","Week")+periodBtn("month","Month")+'</div><div class="det-nav"><button class="icon-btn" data-detail-shift="-1" aria-label="Previous '+detailFilters.unit+'"><i class="det-chevron prev"></i></button><span aria-live="polite">'+esc(p.label)+'</span><button class="icon-btn" data-detail-shift="1" '+(detailFilters.offset>=0?'disabled':'')+' aria-label="Next '+detailFilters.unit+'"><i class="det-chevron"></i></button></div></div>'+
    '<div class="stats det-stats">'+detailStat("Learning time",detailTime(minutes),"of "+detailTime(total)+" planned")+detailStat("Sessions completed",done.length+" / "+p.sessions.length,"in this "+detailFilters.unit)+detailStat("Skills practised",skills.length,"with a completed session")+'</div>'+
    '<div class="split det-summary">'+detailPanel(p.month?"Learning time by week":"Learning time by day",chart)+detailPanel("Time by skill",focus)+'</div>'+
    detailPanel("Session history",entries);
}

document.addEventListener("click",e=>{
  const b=e.target.closest("[data-detail-unit],[data-detail-shift],[data-detail-save],[data-detail-plan]");
  if(!b)return;
  if(b.hasAttribute("data-detail-unit")){detailFilters.unit=b.dataset.detailUnit==="month"?"month":"week";detailFilters.offset=0;render();document.querySelector('[data-detail-unit="'+detailFilters.unit+'"]')?.focus({preventScroll:true});}
  else if(b.hasAttribute("data-detail-shift")){detailFilters.offset=Math.min(0,detailFilters.offset+Number(b.dataset.detailShift));render();document.querySelector('[data-detail-shift="'+b.dataset.detailShift+'"]:not(:disabled)')?.focus({preventScroll:true});}
  else if(b.hasAttribute("data-detail-plan"))go("education");
  else if(b.hasAttribute("data-detail-save")){const id=b.dataset.detailSave, val=b.closest(".det-session-inner").querySelector("textarea").value.trim(); db.learningEvidence||={};if(val)db.learningEvidence[id]=val;else delete db.learningEvidence[id];save();toast(val?"Learning evidence saved":"Evidence cleared");}
});
