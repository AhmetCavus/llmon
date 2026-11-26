'use strict';
let eduSkillFilter = 'All skills';
let eduPlanTab = 'Week';
const eduDays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const eduLevels = ['New','Exploring','Practising','Independent','Advanced'];
const eduStates = ['Learning','Established','Needs review','Deferred'];
function eduText(value) { return esc(String(value ?? '')); }
function eduBtn(label, act, id = '', cls = 'btn') {
  return '<button type="button" class="'+cls+'" data-edu-act="'+act+'" data-edu-id="'+eduText(id)+'">'+eduText(label)+'</button>';
}
function eduTab(label, act, current) {
  return '<button class="chip '+(label===current?'on':'')+'" aria-pressed="'+(label===current)+'" data-edu-act="'+act+'" data-edu-id="'+eduText(label)+'">'+eduText(label)+'</button>';
}
function eduHead(title, sub, actions) {
  return '<div class="work-head"><div><h1>'+title+'</h1><p>'+sub+'</p></div><div class="actionsrow edu-actions">'+actions+'</div></div>';
}
function eduStatus(s) {
  const status = String(s.status || 'Learning');
  if (/review|suggest|gap|missing|unknown|unconfirmed/i.test(status)) return 'Needs review';
  if (/learn|active|progress|plan/i.test(status)) return 'Learning';
  if (/defer|skip/i.test(status)) return 'Deferred';
  return 'Established';
}
function eduTag(label, tone = '') {
  return '<span class="edu-tag '+tone+'">'+eduText(label)+'</span>';
}
function eduSurface(title,body,action='') {
  return '<section class="surface"><div class="part"><h2>'+title+'</h2>'+action+'</div>'+body+'</section>';
}
function eduOpts(arr, val) {
  return [...new Set([...(val ? [val] : []), ...arr])].map(x=>'<option'+(x===val?' selected':'')+'>'+eduText(x)+'</option>').join('');
}
function eduDuration(mins) {
  if (mins < 60) return mins+' min';
  return Math.floor(mins/60)+' h'+(mins%60?' '+mins%60+' min':'');
}
function eduOrderedSessions() {
  return db.sessions.slice().sort((a,b)=>(eduDays.indexOf(a.day)-eduDays.indexOf(b.day))||String(a.time).localeCompare(String(b.time)));
}
function eduLevel(s) { return s.level || 'Unassessed'; }
function eduGoal(s) { return s.target || 'Choose a goal'; }
function eduTone(status) { return status==='Learning'?'active':status==='Needs review'?'review':status==='Established'?'known':''; }
function eduSkillRows() {
  return db.skills.map((s,i)=>{
    const st=eduStatus(s);
    if(eduSkillFilter!=='All skills'&&st!==eduSkillFilter)return '';
    return '<tr><td><button class="tabletitle" data-edu-act="edit-skill" data-edu-id="'+i+'">'+eduText(s.name)+'</button><small>'+eduText(s.source || (st==='Needs review'?'Project requirement':'Learning profile'))+'</small></td><td>'+eduText(eduLevel(s))+'<small class="edu-mobile-goal">Goal: '+eduText(eduGoal(s))+'</small></td><td>'+eduText(eduGoal(s))+'</td><td>'+eduTag(st,eduTone(st))+'</td><td>'+eduBtn(st==='Needs review'?'Review':'Edit','edit-skill',i,'chip edu-small')+'</td></tr>';
  }).filter(Boolean).join('')||'<tr><td colspan="5" class="empty">No skills in this view.</td></tr>';
}
function renderSkills() {
  const review=db.skills.filter(s=>eduStatus(s)==='Needs review').length;
  return eduHead('Skills','Review your experience and choose what you want to learn next.',eduBtn('Import skills','import')+eduBtn('+ Add skill','add','','btn primary'))+
  '<div class="tabs edu-tabs">'+['All skills','Learning','Needs review','Established'].concat(db.skills.some(s=>eduStatus(s)==='Deferred')?['Deferred']:[]).map(x=>eduTab(x,'skill-filter',eduSkillFilter)).join('')+'</div>'+
  eduSurface('Skill profile','<div class="tablewrap"><table class="register edu-register"><thead><tr><th scope="col">Skill / source</th><th scope="col">Current level</th><th scope="col">Target level</th><th scope="col">Status</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>'+eduSkillRows()+'</tbody></table></div>', '<span class="meta">'+db.skills.length+' skills</span>')+
  (review ? '<div class="edu-review-line"><div><span class="edu-signal"></span><strong>'+review+' skill'+(review===1?' needs':'s need')+' your review</strong><p>Compare the project requirement with your experience before adding study time.</p></div>'+eduBtn('Review evidence','edit-skill',db.skills.findIndex(s=>eduStatus(s)==='Needs review'))+'</div>':'');
}
function eduSkillForm(i) {
  const s=db.skills[i]||{name:'',level:'New',target:'Independent',status:'Learning',evidence:'',source:'Manual entry'};
  const review=eduStatus(s)==='Needs review';
  openModal(i<0?'Add a skill':(review?'Review skill evidence':'Edit skill'),'<form class="form" data-edu-form="skill" data-edu-index="'+i+'">'+(review?'<div class="notice-line">A project mentions this skill. Confirm your level and decide whether to learn it, record experience, or defer it.</div>':'')+'<label>Skill<input name="name" required maxlength="90" value="'+eduText(s.name)+'" placeholder="e.g. Kotlin Multiplatform"></label><div class="dual"><label>Current level<select name="level">'+eduOpts(eduLevels,s.level)+'</select></label><label>Target level<select name="target">'+eduOpts(eduLevels,s.target)+'</select></label></div><label>Learning status<select name="status">'+eduOpts(eduStates,eduStatus(s))+'</select></label><label>Goal or outcome<input name="outcome" maxlength="200" value="'+eduText(s.outcome)+'" placeholder="What would you like to demonstrate?"></label><label>Evidence or source<textarea name="evidence" maxlength="900" rows="3" placeholder="Project requirement, experience or work sample">'+eduText(s.evidence)+'</textarea></label><footer><button class="btn primary" type="submit">Save skill</button>'+eduBtn('Cancel','cancel')+'</footer></form>');
}
function eduImport() {
  openModal('Import skills','<div class="edu-import"><p>Review suggested skills before adding them to your profile.</p><button class="edu-source" data-edu-act="import-assma"><strong>Sync from assma</strong><span>Preview skills from a sample project profile.</span></button><button class="edu-source" data-edu-act="import-cv"><strong>Paste CV text</strong><span>Preview matching skills in a CV excerpt.</span></button></div>');
}
function eduImportReview(skills,source) {
  const fresh=skills.filter(n=>!db.skills.some(s=>s.name.toLowerCase()===n.toLowerCase()));
  openModal('Review suggested skills',fresh.length?'<form class="form" data-edu-form="confirm-import" data-edu-source="'+eduText(source)+'"><p>Choose the entries to import from '+eduText(source)+'. Their levels will need your review.</p>'+fresh.map(v=>'<label class="checkrow"><input type="checkbox" name="skill" value="'+eduText(v)+'" checked> '+eduText(v)+'</label>').join('')+'<footer><button class="btn primary" type="submit">Import selected</button>'+eduBtn('Cancel','cancel')+'</footer></form>':'<p>No new skills matched this sample. You can add a skill manually.</p>'+eduBtn('Add skill','add','','btn primary'));
}
function eduDayButton(day) {
  const sessions=eduOrderedSessions().filter(s=>s.day===day);
  return '<div class="edu-day '+(day==='Thu'?'edu-today':'')+'"><div class="edu-day-head"><span>'+day+'</span><b>'+(23+eduDays.indexOf(day))+'</b></div><div class="edu-day-events">'+sessions.map(s=>'<button class="edu-event '+(s.done?'is-done':'')+'" data-edu-act="session" data-edu-id="'+eduText(s.id)+'" aria-label="'+eduText(s.title+', '+day+' '+s.time)+'"><b>'+eduText(s.time)+'</b><span>'+s.minutes+' min</span></button>').join('')+'</div></div>';
}
const eduPriorities = ['High','Normal','Low'];
function eduPriority(s) {
  return eduPriorities.find(p=>p.toLowerCase()===String(s.priority||'').toLowerCase())||'Normal';
}
function eduSessionRows(list, showPriority=false) {
  return list.map((s,i)=>'<div class="edu-session"><span class="edu-index" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><div class="edu-session-main"><button class="tabletitle" data-edu-act="session" data-edu-id="'+eduText(s.id)+'">'+eduText(s.title)+'</button><small>'+eduText(s.skill)+'</small>'+(showPriority?eduTag(eduPriority(s)+' priority',eduPriority(s)==='High'?'review':''):'')+'</div><div class="edu-time"><strong>'+eduText(s.day)+' · '+eduText(s.time)+'</strong><small>'+s.minutes+' min</small></div>'+(s.done?eduTag('Done','known'):eduBtn('View','session',s.id,'chip edu-small'))+'</div>').join('')||'<div class="empty">Choose a skill to build your first plan.</div>';
}
function eduResources() {
  return eduSurface('Learning resources','<article class="evidence"><span class="tiny">Kotlin Multiplatform · Documentation</span><h3>Use platform-specific APIs</h3><p>Read how a shared interface can call platform code. Apply the pattern to the camera contract in your demo.</p><a class="btn" href="https://kotlinlang.org/docs/multiplatform/multiplatform-connect-to-apis.html" target="_blank" rel="noopener">Open Kotlin docs ↗</a></article>')+
  eduSurface('Professional certification','<article class="evidence"><span class="tiny">FHIR R4 · Optional</span><h3>HL7 FHIR Foundational Implementer</h3><p>Consider this exam if health interoperability becomes a project priority. Your camera demo calls for a working prototype and has no credential requirement.</p><a class="btn" href="https://info.hl7.org/hubfs/Education/Brochures/HL7%20FHIR%20Foundational%20Implementer%20Exam%20Study%20Guide%20%281%29.pdf" target="_blank" rel="noopener">View HL7 exam guide ↗</a></article>');
}
function renderEducation() {
  const all=eduOrderedSessions();const mins=all.reduce((total,s)=>total+Number(s.minutes),0);
  const remaining=all.filter(s=>!s.done).length;
  const week=eduSurface('23–29 Nov 2026','<div class="edu-week" aria-label="Learning sessions this week">'+eduDays.map(eduDayButton).join('')+'</div>', '<span class="meta">'+eduDuration(mins)+' scheduled</span>');
  const schedule=eduSurface('Learning sessions',eduSessionRows(all),'<span class="meta">'+remaining+' remaining</span>');
  const priorityList=all.slice().sort((a,b)=>Number(a.done)-Number(b.done)||eduPriorities.indexOf(eduPriority(a))-eduPriorities.indexOf(eduPriority(b)));
  const priorities=eduSurface('Learning priorities',eduSessionRows(priorityList,true),'<span class="meta">Priority, then session time</span>');
  return eduHead('Education Plan','Schedule time for the skills your target projects need.',eduBtn('Build a plan','generate')+eduBtn(db.exported?'Review ellma export':'Send to ellma','export','','btn primary'))+
  '<div class="tabs edu-tabs">'+['Week','Priorities','Resources'].map(x=>eduTab(x,'plan-tab',eduPlanTab)).join('')+'</div>'+
  (eduPlanTab==='Week'?week+schedule:eduPlanTab==='Priorities'?priorities:eduResources());
}
function eduSession(id) {
  const s=db.sessions.find(s=>String(s.id)===String(id)); if(!s)return;
  openModal('Learning session','<form class="form" data-edu-form="session" data-edu-id="'+eduText(s.id)+'"><span class="tiny">'+eduText(s.skill)+'</span><h3>'+eduText(s.title)+'</h3><div class="dual"><label>Day<select name="day">'+eduOpts(eduDays,s.day)+'</select></label><label>Start time<input type="time" name="time" value="'+eduText(s.time)+'" required></label></div><label>Duration in minutes<input type="number" name="minutes" value="'+Number(s.minutes)+'" min="5" max="480" step="5" required></label><label>Learning priority<select name="priority">'+eduOpts(eduPriorities,eduPriority(s))+'</select></label><label class="checkrow"><input type="checkbox" name="done" '+(s.done?'checked':'')+'>Session complete</label><footer><button class="btn primary" type="submit">Save session</button>'+eduBtn('Cancel','cancel')+'</footer></form>');
}
function eduExport() {
  let sessions=eduOrderedSessions().filter(s=>!s.done);
  let current=Array.isArray(db.eduExportIds)?db.eduExportIds.map(String):sessions.map(s=>String(s.id));
  openModal('Send sessions to ellma','<form class="form" data-edu-form="export"><p>Choose the learning blocks to include in the demo export.</p>'+sessions.map(s=>'<label class="checkrow"><input type="checkbox" name="session" value="'+eduText(s.id)+'" '+(current.includes(String(s.id))?'checked':'')+'><span>'+eduText(s.title)+'<small class="edu-detail">'+eduText(s.day)+' · '+eduText(s.time)+' · '+s.minutes+' min</small></span></label>').join('')+(sessions.length?'<button type="submit" class="btn primary">Confirm demo export</button>':'<p>All sessions are complete.</p>')+'</form>');
}
function eduGenerate() {
  if(!db.skills.length){eduSkillForm(-1);return}
  openModal('Build a learning plan','<form class="form" data-edu-form="generate"><label>Skill goal<select name="skill">'+db.skills.map((s,i)=>'<option value="'+i+'">'+eduText(s.name)+' · '+eduText(eduGoal(s))+'</option>').join('')+'</select></label><label>Available learning time<select name="budget"><option value="60">1 hour</option><option value="120">2 hours</option><option value="180">3 hours</option></select></label><p>Preview two practice sessions to add to this week. You can change their times in the calendar.</p><footer><button class="btn primary" type="submit">Preview plan</button>'+eduBtn('Cancel','cancel')+'</footer></form>');
}
function eduFreeSlots(day,minutes,entries) {
  const occupied=entries.filter(s=>s.day===day).map(s=>{const [h,m]=s.time.split(':').map(Number);return [h*60+m,h*60+m+Number(s.minutes)]});
  for(let t=9*60;t+minutes<=21*60;t+=30){if(occupied.every(([start,end])=>t+minutes<=start||t>=end))return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
  return '';
}
let eduDraft=[];
function eduPreview(skill,budget) {
  const s=db.skills[skill]; if(!s)return;
  const a=budget/3,b=budget-a;
  eduDraft=[];
  for(const [n,title] of [[a,'Work through a '+s.name+' example'],[b,s.outcome||'Build a small '+s.name+' demo']]){
    const candidates=eduDraft.length?['Sat','Sun','Fri','Thu','Wed','Tue','Mon']:['Thu','Fri','Sat','Sun','Wed','Tue','Mon'];
    let slot=null;
    for(const day of candidates){let time=eduFreeSlots(day,n,[...db.sessions,...eduDraft]);if(time){slot={day,time};break}}
    if(!slot){eduDraft=[];openModal('Week is full','<p>There are no free slots for these sessions between 09:00 and 21:00. Try a smaller time budget.</p>'+eduBtn('Adjust plan','generate'));return}
    eduDraft.push({id:'learn-'+Date.now()+'-'+eduDraft.length,title,skill:s.name,minutes:n,...slot,priority:'Normal',done:false});
  }
  openModal('Review learning plan','<div class="stack"><p>'+eduText(s.name)+' · '+eduText(eduLevel(s))+' → '+eduText(eduGoal(s))+'</p>'+eduDraft.map(p=>'<div class="evidence"><h3>'+eduText(p.title)+'</h3><p>'+p.day+' · '+p.time+' · '+p.minutes+' min</p></div>').join('')+'<div class="actionsrow">'+eduBtn('Add to week','apply-plan','','btn primary')+eduBtn('Adjust plan','generate')+'</div></div>');
}
document.addEventListener('click', e=>{
  const el=e.target.closest('[data-edu-act]');if(!el)return;
  const a=el.dataset.eduAct, id=el.dataset.eduId;
  if(a==='skill-filter'){eduSkillFilter=id;render()}
  if(a==='plan-tab'){eduPlanTab=id;render()}
  if(a==='edit-skill')eduSkillForm(Number(id));
  if(a==='add')eduSkillForm(-1);
  if(a==='import')eduImport();
  if(a==='import-assma')eduImportReview(['Jetpack Compose','OAuth2 / OIDC'],'assma sample');
  if(a==='import-cv')openModal('Import from CV','<form class="form" data-edu-form="cv"><label>CV excerpt<textarea name="text" required rows="4" placeholder="I built Android applications with Jetpack Compose and Kotlin."></textarea></label><p>The offline preview matches a small set of example technologies.</p><footer><button type="submit" class="btn primary">Review matches</button>'+eduBtn('Cancel','cancel')+'</footer></form>');
  if(a==='cancel')closeModal();
  if(a==='session')eduSession(id);
  if(a==='export')eduExport();
  if(a==='generate')eduGenerate();
  if(a==='apply-plan'&&eduDraft.length){db.sessions.push(...eduDraft);eduDraft=[];eduPlanTab='Week';db.exported=false;delete db.eduExportIds;save();closeModal();render();toast('Sessions added to your week.')}
});
document.addEventListener('submit',e=>{
  const f=e.target.closest('[data-edu-form]');if(!f)return;e.preventDefault();
  const a=f.dataset.eduForm, fd=new FormData(f);const text=k=>String(fd.get(k)||'').trim();
  if(a==='skill'){
    const i=Number(f.dataset.eduIndex);const name=text('name');if(!name)return;
    if(db.skills.some((s,j)=>j!==i&&s.name.toLowerCase()===name.toLowerCase())){toast('This skill already exists.');return}
    const entry={...(db.skills[i]||{source:'Manual entry'}),name,level:text('level'),target:text('target'),status:text('status'),outcome:text('outcome'),evidence:text('evidence')};
    if(i<0)db.skills.push(entry);else db.skills[i]=entry;
    eduSkillFilter='All skills';save();closeModal();render();toast('Skill saved.');
  }
  if(a==='session'){
    const s=db.sessions.find(s=>String(s.id)===String(f.dataset.eduId));if(!s)return;
    Object.assign(s,{day:text('day'),time:text('time'),minutes:Number(text('minutes')),priority:text('priority'),done:fd.has('done')});db.exported=false;delete db.eduExportIds;save();closeModal();render();toast('Session updated.');
  }
  if(a==='cv'){
    const lookup=[['Kotlin Multiplatform',/\bKMP\b|Kotlin Multiplatform/i],['Jetpack Compose',/\bCompose\b/i],['Kotlin',/\bKotlin\b/i],['Android accessibility',/TalkBack|accessibility/i],['FHIR R4',/\bFHIR\b/i],['Python',/\bPython\b/i],['OAuth2 / OIDC',/OAuth|OIDC/i],['TypeScript',/TypeScript/i],['ROS 2',/ROS\s?2/i],['Android',/\bAndroid\b/i]];
    eduImportReview(lookup.filter(([,rx])=>rx.test(text('text'))).map(([name])=>name),'CV excerpt');
  }
  if(a==='confirm-import'){
    const picked=fd.getAll('skill');if(!picked.length){toast('Choose at least one skill.');return}
    for(const n of picked)if(!db.skills.some(s=>s.name===n))db.skills.push({name:n,level:'Unassessed',target:'Independent',source:f.dataset.eduSource,evidence:'Mentioned in '+f.dataset.eduSource+'. Confirm practical experience.',status:'Needs review'});
    eduSkillFilter='Needs review';save();closeModal();render();toast('Skills added for review.');
  }
  if(a==='export'){const ids=fd.getAll('session');if(!ids.length){toast('Select at least one session.');return}db.exported=true;db.eduExportIds=ids;save();closeModal();render();toast(ids.length+' session'+(ids.length===1?'':'s')+' included in the demo export.');}
  if(a==='generate')eduPreview(Number(text('skill')),Number(text('budget')));
});
