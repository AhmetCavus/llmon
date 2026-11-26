/* Landing demo state belongs to the design walkthrough. */
const landingDemos = [
  {
    id: 'match', tab: 'Match skills', label: 'Skill review', title: 'Mobile engineer · KMP',
    context: 'Project brief imported from assma', question: 'Which skill should I focus on?',
    answer: 'Your Android experience covers the mobile work. Confirm camera sharing in KMP as a learning goal.',
    alt: 'An imported project brief is matched against existing Android experience. KMP camera sharing is confirmed as a learning goal.',
    action: 'Review skills', route: 'skills'
  },
  {
    id: 'plan', tab: 'Plan a week', label: 'Education Plan', title: 'A camera feature in KMP',
    context: 'Weekly learning budget · 3 hours', question: 'Can I fit this into my week?',
    answer: 'Three sessions take you from a shared camera interface to an Android demo you can show.',
    alt: 'Three learning sessions are scheduled to design a camera interface, build an Android demo and collect evidence.',
    action: 'Explore the plan', route: 'education'
  },
  {
    id: 'export', tab: 'Send to ellma', label: 'Calendar export', title: 'Learning sessions for ellma',
    context: 'Education Plan · selected sessions', question: 'What gets sent to ellma?',
    answer: 'Choose the sessions to send. ellma receives their goals, times and durations for your calendar.',
    alt: 'Three planned learning sessions are selected and sent to the ellma calendar in a simulated export.',
    action: 'View sessions', route: 'education'
  }
];
let landingSelection = 0;
let landingPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function landingGlyph(name, size = 16) {
  const paths = {
    pause: '<path d="M8 5v14m8-14v14"/>', play: '<path d="m7 4 12 8-12 8z"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    moon: '<path d="M20.2 15.5A9 9 0 0 1 8.5 3.8a9 9 0 1 0 11.7 11.7Z"/>',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 10h1m3 0h1m3 0h1m3 0h.1M8 14h8"/>'
  };
  return '<svg class="llm-landing-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
function landingScene() {
  const scene = landingDemos[landingSelection];
  const themeSuffix = document.documentElement.dataset.theme === 'light' ? '-light' : '';
  return `<div class="llm-stage-card project-preview">
    <div class="llm-stage-head"><div class="llm-stage-mark">${brandMark(57)}</div><div>
      <span class="tag accent"><i class="dot"></i>${scene.label}</span><h2>${scene.title}</h2>
      <p class="meta">${scene.context}</p>
    </div></div>
    <div class="llm-stage-media"><img width="740" height="260" src="assets/demo-${scene.id}${themeSuffix}.${landingPaused ? 'png' : 'gif'}" alt="${scene.alt}"></div>
    </div>
    <div class="dialogue llm-dialogue"><span class="orb">${brandMark(35)}</span><div><p class="said"><b>YOU</b> ${scene.question}</p>
      <p class="reply">${scene.answer}</p>
      <a class="llm-text-action" href="#${scene.route}">${scene.action} ${landingGlyph('arrow',14)}</a>
    </div></div>
    <div class="llm-demo-controls"><div class="chip-list" role="group" aria-label="Choose a product demo">
    ${landingDemos.map((item,i)=>`<button class="chip" type="button" data-landing-scene="${i}" aria-pressed="${i===landingSelection}">${item.tab}</button>`).join('')}
    </div><button type="button" class="icon-btn llm-play" data-landing-play title="${landingPaused?'Play':'Pause'} animation" aria-label="${landingPaused?'Play':'Pause'} animation">${landingGlyph(landingPaused?'play':'pause',15)}</button></div>`;
}
function renderLanding() {
  const dark = document.documentElement.dataset.theme !== 'light';
  const steps = [
    ['Find a skill gap','Compare a project brief with your profile. Confirm what you know and choose a skill to practise.'],
    ['Schedule practice','Choose a learning goal, a resource and the time you have. Make room for each session on your calendar.'],
    ['Keep the evidence','Save a demo, a work sample or a certificate alongside the skill it demonstrates.']
  ];
  return `<div class="llm-landing"><header class="site-head outer">${wordmark()}<div class="tools">${githubLink()}
    <button type="button" class="pill llm-head-link" data-landing-how>How it works</button>
    <button class="icon-btn" type="button" title="Switch to ${dark?'light':'dark'} mode" aria-label="Switch to ${dark?'light':'dark'} mode" data-landing-theme>${landingGlyph(dark?'moon':'sun',17)}</button>
    <a class="pill" href="#dashboard">Open demo ${landingGlyph('arrow',14)}</a></div></header>
    <main id="main" tabindex="-1"><section class="hero outer"><div class="hero-copy">
    <p class="kicker">Your personal learning planner</p>
    <h1><span>Your projects.</span><span>Your next <em>skill.</em></span></h1>
    <p class="lead">Turn the skills in a project brief into a learning plan that fits your week. Build on what you know and keep the evidence as you go.</p>
    <p class="llmon-foundation">Open source · Built on Yappio</p>
    <div class="acts"><a href="#dashboard" class="btn primary large">Open workspace ${landingGlyph('arrow',17)}</a><button type="button" class="btn large" data-landing-how>How it works</button></div>
    </div><section class="showcase" id="landing-demo" aria-label="Animated product demos">${landingScene()}</section></section>
    <section class="outer how" id="llm-how" tabindex="-1"><h2 class="section-title">How your plan comes together</h2>
    <ol class="phases">${steps.map((s,i)=>`<li><div class="phase-fruit llm-fruit-${i}">${brandMark(56)}</div><h3><b>${i+1}.</b> ${s[0]}</h3><p>${s[1]}</p></li>`).join('')}</ol></section>
    <section class="outer seed"><h2>What will you <em>learn next?</em></h2><p>Try the sample workspace with a mobile project and three hours to learn.</p><a class="btn primary large" href="#education">Explore the Education Plan ${landingGlyph('arrow',16)}</a></section>
    </main><footer class="foot"><p><strong>llmon</strong> · personal learning planner</p>
    <div class="footnav">${githubLink("linkbtn")}<span>Open source · Built on Yappio</span><a href="https://ellma.yappai.de/" target="_blank" rel="noopener">ellma</a><a href="https://yappai.de/" target="_blank" rel="noopener">Powered by <strong>yappai</strong></a></div></footer></div>`;
}
function redrawLandingScene(focusSelector) {
 const scene = document.getElementById('landing-demo');
 if (!scene) return;
 scene.innerHTML = landingScene();
 if (focusSelector) scene.querySelector(focusSelector)?.focus({preventScroll:true});
}
document.addEventListener('click', event => {
 const el = event.target.closest('[data-landing-scene],[data-landing-play],[data-landing-how],[data-landing-theme]');
 if (!el) return;
 if (el.hasAttribute('data-landing-scene')) {
   landingSelection = Number(el.dataset.landingScene);
   redrawLandingScene('[data-landing-scene="'+landingSelection+'"]');
 } else if (el.hasAttribute('data-landing-play')) {
   landingPaused = !landingPaused;
   redrawLandingScene('[data-landing-play]');
 } else if (el.hasAttribute('data-landing-how')) {
   const how = document.getElementById('llm-how');
   how?.focus({preventScroll:true}); how?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 } else if (el.hasAttribute('data-landing-theme')) toggleTheme();
});
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
 if (event.matches) { landingPaused = true; redrawLandingScene(); }
});
