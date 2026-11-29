
/* =========================================================
   PORTFOLIO — Firebase version for VS Code Live Server
   Required HTML IDs: #cfg, #app, #adm, #pd, #prog
   Load Firebase compat SDKs before this file (instructions below).
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const U = s => {
  s = String(s || '').trim();
  if (!s) return '';
  if (/^(https?:\/\/|mailto:)/i.test(s)) return s;
  return /^[\w-]+(\.[\w-]+)+/.test(s) ? 'https://' + s : '';
};
const clone = o => JSON.parse(JSON.stringify(o));
const tryLS = fn => { try { return fn(); } catch { return null; } };
const root = document.documentElement;

/* Firebase configuration */
const firebaseConfig = {
  apiKey: "AIzaSyDQLcJF7afNZTHVY31COEaWfEcFwzzdzeY",
  authDomain: "arpit-portfolio-web.firebaseapp.com",
  projectId: "arpit-portfolio-web",
  storageBucket: "arpit-portfolio-web.firebasestorage.app",
  messagingSenderId: "709451130267",
  appId: "1:709451130267:web:155321b4a09056ef1a6d3e"
};

const cfgEl = $('#cfg');
if (!cfgEl) throw new Error('Missing <script id="cfg" type="application/json"> in your HTML.');
const BASE = JSON.parse(cfgEl.textContent);
let C = clone(BASE), flt = 'All', dirty = false, tab = 'general';
let db = null, auth = null, currentUser = null, firebaseReady = false;
let io = null, spy = null, fails = 0, lockUntil = 0;

const SEC = [
  ['home', 'Home'], ['about', 'About'], ['skills', 'Skills'],
  ['experience', 'Experience'], ['achievements', 'Achievements'],
  ['projects', 'Projects'], ['contact', 'Contact']
];

const FLD = {
  skills: [['i', 'Icon text (2 letters)'], ['n', 'Skill name']],
  experience: [['when', 'Dates'], ['role', 'Role'], ['org', 'Organisation'], ['text', 'Details', 'area']],
  achievements: [['date', 'Date'], ['title', 'Title'], ['text', 'Details', 'area']],
  projects: [['title', 'Title'], ['cat', 'Category'], ['desc', 'Description', 'area'],
    ['tags', 'Tags (comma separated)', 'tags'], ['link', 'Link (optional)'], ['img', 'Cover image', 'img']]
};

const NEW = {
  skills: { i: '', n: '' },
  experience: { when: '', role: '', org: '', text: '' },
  achievements: { date: '', title: '', text: '' },
  projects: { title: 'New project', cat: 'Web', desc: '', tags: [], link: '', img: '' }
};

const TABS = [
  ['general', '⚙️ General'], ['about', '👤 About'], ['skills', '⚡ Skills'],
  ['experience', '💼 Experience'], ['achievements', '🏆 Achievements'],
  ['projects', '🚀 Projects'], ['contact', '✉️ Contact'],
  ['inbox', '📥 Inbox'], ['flow', '🧭 Flowchart'], ['security', '🔑 Security']
];

const HINT = {
  general: 'Changes appear on this page as you edit. Press “Publish to everyone” when you are ready.',
  about: 'This text appears in the About section next to your ID card.',
  skills: 'Each skill shows as a box. Use two letters for the icon, for example “Py”.',
  experience: 'Add jobs, internships or courses. Arrange them in the order you want.',
  achievements: 'Add awards, certificates or wins.',
  projects: 'Add a cover image, tags and a link. Visitors can click a project to see its details.',
  contact: 'Your email receives collaboration requests if the shared inbox is unavailable.',
  inbox: 'Collaboration requests submitted through the contact form appear here.',
  flow: 'This diagram shows how visitors and you use the site.',
  security: 'Your admin login is managed securely by Firebase Authentication.'
};

/* Firebase setup */
function initFirebase() {
  if (!window.firebase) {
    console.error('Firebase SDK not found. Add the three Firebase compat script tags before script.js.');
    return false;
  }
  if (String(firebaseConfig.apiKey).startsWith('PASTE_') ||
      String(firebaseConfig.projectId).startsWith('PASTE_')) {
    console.warn('Add your Firebase web config at the top of script.js.');
    return false;
  }
  try {
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    firebaseReady = true;
    auth.onAuthStateChanged(user => {
      currentUser = user || null;
      const pill = $('#editpill');
      if (pill) pill.remove();
      if (user && $('#adm')?.classList.contains('open') && $('#adm').dataset.login === 'pending') {
        $('#adm').dataset.login = '';
        drawAdmin();
      }
    });
    return true;
  } catch (err) {
    console.error('Firebase initialization failed:', err);
    return false;
  }
}
const publishedRef = () => db.collection('site').doc('portfolio');
const collabsRef = () => db.collection('collabs');

/* ---------- render public site ---------- */
function render() {
  root.style.setProperty('--ac0', C.accent || '#3730a3');
  const sv = tryLS(() => localStorage.getItem('theme'));
  const dk = sv || (C.theme === 'dark' ? 'dark' : C.theme === 'auto' ? '' : 'light');
  if (dk) root.dataset.theme = dk; else root.removeAttribute('data-theme');

  const S = C.show || {};
  const ph = C.photo ? `<img src="${E(C.photo)}" alt="${E(C.name)}">` : '';
  const cats = ['All', ...new Set((C.projects || []).map(p => p.cat).filter(Boolean))];
  if (!cats.includes(flt)) flt = 'All';
  const pr = (C.projects || []).map((p, i) => ({ p, i })).filter(x => flt === 'All' || x.p.cat === flt);

  $('#app').innerHTML = `
<nav><div class="wrap bar"><a href="#home" class="logo">${E(C.brand)}</a>
<ul id="links">${SEC.filter(([k]) => k === 'home' || S[k]).map(([k,l]) => `<li><a href="#${k}">${l}</a></li>`).join('')}</ul>
<button class="ib" id="theme" aria-label="Toggle theme">◐</button>
<button class="ib" id="burger" aria-label="Open menu" aria-expanded="false">☰</button></div></nav>
<main>
<section id="home" style="padding:0"><div class="wrap hero"><div class="rv">
<span class="hello"><i></i>${E(C.status)}</span><h1>${E(C.title)}</h1><p class="mu">${E(C.sub)}</p>
<div class="btns"><a class="btn pr" href="#projects">View Projects</a><a class="btn" href="#contact">Contact Me</a></div>
<div class="soc">${U(C.github) ? `<a href="${E(U(C.github))}" target="_blank" rel="noopener">GitHub</a>` : ''}
${U(C.linkedin) ? `<a href="${E(U(C.linkedin))}" target="_blank" rel="noopener">LinkedIn</a>` : ''}</div></div>
<div class="frame rv"><span class="blob"></span><div class="ph" id="tilt">${E((C.name || 'A')[0])}${ph}</div>
${(C.skills || []).slice(0,3).map(s => `<span class="fl">${E(s.n)}</span>`).join('')}</div></div></section>

${S.about ? `<section id="about"><div class="wrap ab2"><div class="rv"><div class="card" tabindex="0" role="button" aria-label="ID card, press to flip"><div class="inner">
<div class="face"><div class="cp">${E((C.name || 'A')[0])}${ph}</div><h3>${E(C.name)}</h3>
<p class="mu" style="margin:0">${E(C.role)}</p><p style="margin:.5rem 0 0;font-size:.93rem">${E(C.sub)}</p><p class="hint">Tap to flip</p></div>
<div class="face back"><h3>Let's Connect</h3><a href="mailto:${E(C.email)}?subject=Portfolio%20Contact">${E(C.email)}</a>
${U(C.github) ? `<a href="${E(U(C.github))}" target="_blank" rel="noopener">GitHub</a>` : ''}
${U(C.linkedin) ? `<a href="${E(U(C.linkedin))}" target="_blank" rel="noopener">LinkedIn</a>` : ''}</div>
</div></div></div><div class="rv"><h2 class="st">About me</h2><p>${E(C.about?.intro)}</p>
<h3>Education</h3><p class="mu">${E(C.about?.education)}</p><h3>Technical interests</h3><p class="mu">${E(C.about?.interests)}</p>
<h3>Goals</h3><p class="mu">${E(C.about?.goals)}</p></div></div></section>` : ''}

${S.skills ? `<section id="skills"><div class="wrap"><h2 class="st">Skills</h2><div class="grid">
${(C.skills || []).map(s => `<div class="bx sk rv"><span class="ic">${E(s.i)}</span>${E(s.n)}</div>`).join('')}</div></div></section>` : ''}

${S.experience ? `<section id="experience"><div class="wrap"><h2 class="st">Experience</h2>
${C.experience?.length ? `<div class="tl">${C.experience.map(x => `<div class="it rv"><time>${E(x.when)}</time><h3>${E(x.role)}${x.org ? ', ' + E(x.org) : ''}</h3><p class="mu">${E(x.text)}</p></div>`).join('')}</div>` : '<p class="empty">Nothing here yet.</p>'}</div></section>` : ''}

${S.achievements ? `<section id="achievements"><div class="wrap"><h2 class="st">Achievements</h2>
${C.achievements?.length ? `<div class="grid">${C.achievements.map(x => `<div class="bx ach rv"><time class="mu">${E(x.date)}</time><h3>${E(x.title)}</h3><p class="mu" style="margin:0">${E(x.text)}</p></div>`).join('')}</div>` : '<p class="empty">Nothing here yet.</p>'}</div></section>` : ''}

${S.projects ? `<section id="projects"><div class="wrap"><h2 class="st">Projects</h2><div class="fb-row">
${cats.length > 2 ? cats.map(c => `<button class="fb" type="button" data-f="${E(c)}" aria-pressed="${c === flt}">${E(c)}</button>`).join('') : ''}</div>
<div class="grid">${pr.map(({p,i}) => `<button type="button" class="bx pj rv" data-p="${i}"><div class="pw">
<div class="pi" ${p.img ? `style="background-image:url('${E(p.img)}')"` : ''}></div></div><div class="pb">
<p class="mu" style="margin:0">${E(p.cat)}</p><h3>${E(p.title)}</h3><p class="mu">${E(p.desc)}</p>
<div class="chips">${(p.tags || []).map(t => `<span class="chip">${E(t)}</span>`).join('')}</div></div></button>`).join('') || '<p class="empty">No projects yet.</p>'}</div></div></section>` : ''}

${S.contact ? `<section id="contact"><div class="wrap ctg"><div class="rv"><h2 class="st">Get in touch</h2><p class="mu">${E(C.contactText)}</p>
<div class="btns"><a class="btn pr" href="mailto:${E(C.email)}?subject=Portfolio%20Contact">Email me</a>
${U(C.github) ? `<a class="btn" href="${E(U(C.github))}" target="_blank" rel="noopener">GitHub</a>` : ''}
${U(C.linkedin) ? `<a class="btn" href="${E(U(C.linkedin))}" target="_blank" rel="noopener">LinkedIn</a>` : ''}</div></div>
<form class="fm rv" id="collab" novalidate><h3>Collaborate with me</h3><p class="mu" style="margin:0">${E(C.collabText)}</p>
<div class="r2"><label>Your name<input name="n" autocomplete="name" placeholder="Jane Doe" required></label>
<label>Your email<input name="e" type="email" autocomplete="email" placeholder="jane@company.com" required></label></div>
<label>I’d like to<select name="t"><option>Collaborate on a project</option><option>Hire you / offer an opportunity</option><option>Ask a question</option><option>Something else</option></select></label>
<label>Link (optional)<input name="l" placeholder="Portfolio, repo or idea doc"></label>
<label>Message<textarea name="m" rows="4" placeholder="Tell me about your idea" required></textarea></label>
<input class="hp" name="w" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="btn pr" type="submit">Send collaboration request</button><p class="msg" role="status" aria-live="polite"></p></form></div></section>` : ''}
</main><footer><p>© ${new Date().getFullYear()} ${E(C.name)}</p></footer><dialog id="pd"></dialog>`;
  bind();
}

function bind() {
  io?.disconnect(); spy?.disconnect();
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12 });
    $$('.rv').forEach(el => io.observe(el));
    const links = $$('#links a');
    spy = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main section').forEach(s => spy.observe(s));
  } else $$('.rv').forEach(el => el.classList.add('in'));

  const t = $('#tilt');
  if (t && matchMedia('(hover:hover)').matches) {
    t.parentElement.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect(), x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5;
      t.style.transform = `rotateY(${x*12}deg) rotateX(${-y*12}deg)`;
    });
    t.parentElement.addEventListener('pointerleave', () => t.style.transform = '');
  }
}

function openProj(i) {
  const p = C.projects[i]; if (!p) return;
  const d = $('#pd'), l = U(p.link);
  d.innerHTML = `<form method="dialog"><div class="pi" ${p.img ? `style="background-image:url('${E(p.img)}')"` : ''}></div>
  <div class="pb"><p class="mu" style="margin:0">${E(p.cat)}</p><h3>${E(p.title)}</h3>
  <p class="mu" style="margin:.5rem 0 1rem">${E(p.desc)}</p><div class="chips">${(p.tags||[]).map(t=>`<span class="chip">${E(t)}</span>`).join('')}</div>
  <div class="btns">${l ? `<a class="btn pr" href="${E(l)}" target="_blank" rel="noopener">Open project</a>` : ''}<button class="btn">Close</button></div></div></form>`;
  d.showModal();
}

/* Delegated site controls — registered only once */
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('#theme')) {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    tryLS(() => localStorage.setItem('theme', root.dataset.theme));
  }
  const burger = t.closest('#burger');
  if (burger) { const open = $('#links').classList.toggle('open'); burger.setAttribute('aria-expanded', open); }
  if (t.closest('#links a')) $('#links')?.classList.remove('open');
  const card = t.closest('.card');
  if (card) card.classList.toggle('flip');
  const filter = t.closest('[data-f]');
  if (filter) { flt = filter.dataset.f; render(); $$('.rv').forEach(x => x.classList.add('in')); }
  const project = t.closest('[data-p]');
  if (project) openProj(Number(project.dataset.p));
  const dialog = $('#pd');
  if (dialog?.open && t === dialog) dialog.close();
});

document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('card')) {
    e.preventDefault(); e.target.classList.toggle('flip');
  }
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault(); openAdmin();
  }
  if (e.key === 'Escape' && $('#adm')?.classList.contains('open')) closeAdmin();
});
window.addEventListener('scroll', () => {
  const bar = $('#prog');
  if (!bar) return;
  const h = root.scrollHeight - innerHeight;
  bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
}, { passive: true });
window.addEventListener('hashchange', () => { if (location.hash === '#admin') openAdmin(); });

/* ---------- Collaboration form: public create-only Firestore request ---------- */
document.addEventListener('submit', async e => {
  if (e.target.id !== 'collab') return;
  e.preventDefault();
  const f = e.target, msg = $('.msg', f), v = n => f.elements[n].value.trim();
  const set = (text, cls) => { msg.textContent = text; msg.className = 'msg ' + (cls || ''); };
  if (f.elements.w.value) return;
  if (!v('n') || !v('m')) return set('Please add your name and a message.', 'er');
  if (!/^\S+@\S+\.\S+$/.test(v('e'))) return set('Enter a valid email so I can reply.', 'er');
  if (!firebaseReady) return set('The contact form is not connected yet. Please email ' + C.email, 'er');

  const rec = { name:v('n'), email:v('e'), type:v('t'), link:v('l'), msg:v('m'), ts:Date.now() };
  set('Sending…', '');
  try {
    await collabsRef().add(rec);
    f.reset(); set('Thanks! Your request was sent. I’ll reply soon.', 'ok');
  } catch (err) {
    console.error(err);
    const body = `${rec.msg}\n\n${rec.name} (${rec.email})${rec.link ? '\n'+rec.link : ''}`;
    location.href = `mailto:${C.email}?subject=${encodeURIComponent('Collaboration: '+rec.type)}&body=${encodeURIComponent(body)}`;
    set('Opening your email app to send it. If nothing opens, write to ' + C.email, 'ok');
  }
});

/* ---------- Admin authentication ---------- */
function shell(body) {
  $('#adm').innerHTML = `<div class="ov" data-x></div><div class="ad" role="dialog" aria-modal="true" aria-label="Admin">
  <header><b>🔐 Admin</b><button class="ib" data-x aria-label="Close">✕</button></header><div class="pane">${body}</div></div>`;
}
async function openAdmin() {
  const a = $('#adm');
  a.classList.add('open'); a.setAttribute('aria-hidden','false'); document.body.classList.add('lock');
  if (!firebaseReady) {
    shell(`<div class="lg"><h3>Admin setup required</h3><p class="mu">Firebase is not connected yet. Add your Firebase web config at the top of script.js and include the Firebase SDK scripts in your HTML.</p></div>`);
    return;
  }
  if (currentUser) { drawAdmin(); return; }
  shell(`<div class="lg"><div class="lk">🔐</div><h3>Admin sign in</h3>
  <p class="mu">Sign in with the owner email and password created in Firebase Authentication.</p>
  <form id="lgf"><label>Admin email<input name="email" type="email" autocomplete="username" required></label>
  <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
  <button class="btn pr" type="submit">Sign in</button><p class="msg" id="lgm" role="alert"></p></form></div>`);
  $('#lgf').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, m = $('#lgm');
    if (Date.now() < lockUntil) { m.textContent = 'Too many attempts. Wait 30 seconds.'; return; }
    const email = form.elements.email.value.trim(), password = form.elements.password.value;
    m.className = 'msg'; m.textContent = 'Signing in…';
    try {
      await auth.signInWithEmailAndPassword(email, password);
      currentUser = auth.currentUser;
      fails = 0; drawAdmin();
    } catch (err) {
      console.error(err);
      if (++fails >= 5) { fails = 0; lockUntil = Date.now()+30000; }
      m.className = 'msg er'; m.textContent = 'Sign-in failed. Check your email and password.';
    }
  });
}
function closeAdmin() {
  const a = $('#adm');
  a.classList.remove('open'); a.setAttribute('aria-hidden','true');
  document.body.classList.remove('lock');
  if (location.hash === '#admin') history.replaceState(null,'',location.pathname+location.search);
}
const get = (o,p) => p.split('.').reduce((x,k)=>x?.[k],o);
const put = (o,p,v) => { const keys=p.split('.'), last=keys.pop(); keys.reduce((x,k)=>x[k],o)[last]=v; };
const inp = (path,label,type,val) => type === 'area'
  ? `<label>${label}<textarea rows="3" data-path="${path}">${E(val)}</textarea></label>`
  : `<label>${label}<input data-path="${path}" value="${E(val)}"></label>`;

function listUI(key) {
  return `<h4>${TABS.find(t=>t[0]===key)[1]}</h4>` +
    C[key].map((it,i)=>`<div class="li">${FLD[key].map(([k,l,t]) =>
      t==='img' ? `<label>${l}<input type="file" accept="image/*" data-img="${key}.${i}.${k}">${it[k]?`<button type="button" class="btn" data-clr="${key}.${i}.${k}">Remove image</button>`:''}</label>` :
      t==='tags' ? `<label>${l}<input data-list="${key}" data-i="${i}" data-k="${k}" data-tags value="${E((it[k]||[]).join(', '))}"></label>` :
      t==='area' ? `<label>${l}<textarea rows="2" data-list="${key}" data-i="${i}" data-k="${k}">${E(it[k])}</textarea></label>` :
      `<label>${l}<input data-list="${key}" data-i="${i}" data-k="${k}" value="${E(it[k])}"></label>`
    ).join('')}<div class="row"><button type="button" data-mv="${key}.${i}.-1" aria-label="Move up">↑</button>
    <button type="button" data-mv="${key}.${i}.1" aria-label="Move down">↓</button>
    <button type="button" data-del="${key}.${i}">Delete</button></div></div>`).join('')+
    `<button type="button" class="btn" data-add="${key}">+ Add</button>`;
}
function pane() { return `<p class="hint-admin">${HINT[tab]||''}</p>`+pane0(); }
function pane0() {
  const g=(p,l,t)=>inp(p,l,t,get(C,p));
  if(tab==='general') return `<h4>Brand &amp; hero</h4>${g('brand','Logo text')}${g('name','Your name')}${g('role','Role / headline')}${g('status','Greeting')}${g('title','Hero title')}${g('sub','Hero text','area')}
  <label>Profile photo<input type="file" accept="image/*" data-img="photo">${C.photo?`<button type="button" class="btn" data-clr="photo">Remove photo</button>`:''}</label>
  <h4>Look</h4><label>Accent colour<input type="color" data-path="accent" value="${E(C.accent)}" style="height:44px;padding:.2rem"></label>
  <label>Theme<select data-path="theme">${['auto','light','dark'].map(o=>`<option ${C.theme===o?'selected':''}>${o}</option>`).join('')}</select></label>
  <h4>Sections</h4>${Object.keys(C.show).map(k=>`<label class="sw"><input type="checkbox" data-show="${k}" ${C.show[k]?'checked':''}> Show ${E(k)}</label>`).join('')}`;
  if(tab==='about') return `<h4>About me</h4>${g('about.intro','Introduction','area')}${g('about.education','Education','area')}${g('about.interests','Technical interests','area')}${g('about.goals','Goals','area')}`;
  if(tab==='contact') return `<h4>Contact</h4>${g('email','Email')}${g('github','GitHub URL')}${g('linkedin','LinkedIn URL')}${g('contactText','Contact text','area')}${g('collabText','Collaboration form text','area')}`;
  if(tab==='inbox') return `<h4>Collaboration requests</h4><div id="inb" class="mu">Loading…</div>`;
  if(tab==='security') return `<h4>🔑 Admin account</h4><p class="mu">Change your password through Firebase Console → Authentication → Users. This avoids storing passwords in your portfolio database.</p><button type="button" class="btn" data-resetpass>Send password reset email</button>`;
  if(tab==='flow') return flow();
  return listUI(tab);
}
function drawAdmin() {
  if (!currentUser) return openAdmin();
  $('#adm').innerHTML = `<div class="ov" data-x></div><div class="ad" role="dialog" aria-modal="true" aria-label="Admin panel">
  <header><b>🛠️ Admin panel</b><span><button class="btn so" data-logout>Sign out</button><button class="ib" data-x aria-label="Close">✕</button></span></header>
  <div class="tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" data-t="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div>
  <div class="pane">${pane()}</div>
  <div class="foot"><button class="btn pr" data-pub>Publish to everyone</button><button class="btn" data-save>Save draft</button>
  <button class="btn" data-exp>Export</button><label class="btn" style="cursor:pointer">Import<input type="file" accept=".json" data-imp hidden></label>
  <button class="btn" data-rst>Reset</button><span class="msg" id="am" role="status" style="flex-basis:100%"></span></div></div>`;
  if(tab==='inbox') loadInbox();
}
const am=(t,c)=>{const x=$('#am');if(x){x.textContent=t;x.className='msg '+(c||'');}};
function compressImage(file, max=560) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=reject;
    reader.onload=()=>{
      const image=new Image();
      image.onerror=reject;
      image.onload=()=>{
        const scale=Math.min(1,max/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.round(image.width*scale); canvas.height=Math.round(image.height*scale);
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL('image/jpeg',.62));
      };
      image.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function saveDraft() {
  dirty=true;
  tryLS(()=>localStorage.setItem('arpit_draft',JSON.stringify(C)));
}
function refreshAdminAfterEdit() {
  saveDraft();
  render();
  if ($('#adm')?.classList.contains('open')) {
    const paneEl=$('#adm .pane');
    if (paneEl) paneEl.innerHTML=pane();
    if(tab==='inbox') loadInbox();
  }
}

/* Live form edits. Avoid rerendering the entire admin form on each keystroke. */
document.addEventListener('input', e=>{
  const t=e.target;
  if(!t.closest('#adm')) return;
  if(t.dataset.path){put(C,t.dataset.path,t.value);saveDraft();}
  else if(t.dataset.list){
    const item=C[t.dataset.list][Number(t.dataset.i)];
    item[t.dataset.k]='tags' in t.dataset?t.value.split(',').map(s=>s.trim()).filter(Boolean):t.value;
    saveDraft();
  }
});
document.addEventListener('change', async e=>{
  const t=e.target;
  if(!t.closest('#adm')) return;
  if(t.dataset.show){C.show[t.dataset.show]=t.checked;refreshAdminAfterEdit();}
  if(t.dataset.img && t.files?.[0]){
    try{
      const data=await compressImage(t.files[0]);
      const p=t.dataset.img.split('.');
      if(p.length>1) C[p[0]][Number(p[1])][p[2]]=data; else C[p[0]]=data;
      refreshAdminAfterEdit(); am('Image added. Remember to publish.','ok');
    }catch(err){am('Could not read that image.','er');}
  }
  if(t.dataset.imp && t.files?.[0]){
    try{
      const imported=JSON.parse(await t.files[0].text());
      C=Object.assign(clone(BASE),imported);
      render(); saveDraft(); drawAdmin(); am('Imported.','ok');
    }catch(err){am('That file is not valid site data.','er');}
  }
});

document.addEventListener('click', async e=>{
  const t=e.target;
  if(!t.closest('#adm')) return;
  if(t.hasAttribute('data-x')||t.closest('[data-x]')){closeAdmin();return;}
  const d=t.dataset;
  if(d.t){tab=d.t;drawAdmin();}
  if(d.add){C[d.add].push(clone(NEW[d.add]));refreshAdminAfterEdit();drawAdmin();}
  if(d.del){const [k,i]=d.del.split('.');C[k].splice(Number(i),1);refreshAdminAfterEdit();drawAdmin();}
  if(d.mv){const [k,i,step]=d.mv.split('.'),a=C[k],j=Number(i)+Number(step);if(j>=0&&j<a.length){[a[i],a[j]]=[a[j],a[i]];refreshAdminAfterEdit();drawAdmin();}}
  if(d.clr){const p=d.clr.split('.');if(p.length>1)C[p[0]][Number(p[1])][p[2]]='';else C[p[0]]='';refreshAdminAfterEdit();drawAdmin();}
  if('save' in d){saveDraft();am('Draft saved on this device. Publish to share it with visitors.','ok');}
  if('exp' in d){
    const blob=new Blob([JSON.stringify(C,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='portfolio-data.json';a.click();URL.revokeObjectURL(url);
  }
  if('rst' in d && confirm('Reset to the original portfolio data in this HTML file?')){
    C=clone(BASE);tryLS(()=>localStorage.removeItem('arpit_draft'));dirty=false;render();drawAdmin();am('Reset to original data. Publish if you want this version online.','ok');
  }
  if('pub' in d) await publish();
  if('logout' in d){await auth.signOut();currentUser=null;closeAdmin();}
  if('resetpass' in d){
    const email=currentUser?.email;
    if(!email){am('No signed-in email found.','er');return;}
    try{await auth.sendPasswordResetEmail(email);am('Password reset email sent to '+email+'.','ok');}
    catch(err){am('Could not send reset email: '+err.message,'er');}
  }
});

async function publish(){
  if(!currentUser){am('Please sign in first.','er');return;}
  am('Publishing…');
  try{
    const json=JSON.stringify(C);
    // Firestore documents have a 1 MiB limit. Compressed images help avoid exceeding it.
    if(new Blob([json]).size>850000) throw new Error('Portfolio data is too large. Remove or resize some images before publishing.');
    await publishedRef().set({
      data:C,
      updatedAt:firebase.firestore.FieldValue.serverTimestamp(),
      updatedBy:currentUser.uid
    });
    dirty=false;tryLS(()=>localStorage.removeItem('arpit_draft'));
    am('Published successfully. Visitors on every browser will see the updated portfolio.','ok');
  }catch(err){
    console.error(err);saveDraft();am('Could not publish: '+(err.message||'check Firebase Firestore rules and connection')+'. Your draft remains saved on this device.','er');
  }
}
async function loadInbox(){
  const box=$('#inb');if(!box)return;
  try{
    const snap=await collabsRef().orderBy('ts','desc').limit(100).get();
    const all=snap.docs.map(d=>({id:d.id,...d.data()}));
    box.innerHTML=all.length?all.map(r=>`<div class="ib2"><b>${E(r.name)} · ${E(r.type)}</b>
    <span class="mu">${E(new Date(r.ts).toLocaleString())}</span><p style="margin:.4rem 0">${E(r.msg)}</p>
    ${r.link?`<p class="mu" style="margin:0">${E(r.link)}</p>`:''}<a href="mailto:${E(r.email)}">${E(r.email)}</a>
    <button type="button" class="btn" data-inbox-delete="${E(r.id)}">Delete</button></div>`).join(''):'No requests yet.';
  }catch(err){console.error(err);box.textContent='Inbox unavailable. Check Firestore security rules and sign-in status.';}
}

/* Flowchart */
function flow(){
  const N=[['a',20,16,'Visitor opens the site'],['b',20,92,'Browses sections'],['c',20,168,'Fills collaboration form'],['d',20,244,'Request saved to cloud inbox'],['e',300,16,'Owner opens admin'],['f',300,92,'Firebase login succeeds?'],['g',300,168,'Edits portfolio content'],['h',300,244,'Saves draft, then publishes'],['i',300,320,'Live for every visitor']];
  const A=[['a','b'],['b','c'],['c','d'],['e','f'],['f','g'],['g','h'],['h','i']],pos=Object.fromEntries(N.map(n=>[n[0],n]));
  const arrows=A.map(([x,y])=>{const p=pos[x],q=pos[y];return `<path d="M${p[1]+130} ${p[2]+44}V${q[2]}" stroke="var(--ac)" stroke-width="1.6" fill="none" marker-end="url(#ar)"/>`;}).join('');
  const boxes=N.map(([k,x,y,l])=>`<rect x="${x}" y="${y}" width="260" height="44" rx="${k==='f'?22:10}" fill="var(--sf)" stroke="${k==='f'?'var(--ac)':'var(--ln)'}" stroke-width="1.5"/><text x="${x+130}" y="${y+26}" text-anchor="middle">${l}</text>`).join('');
  return `<h4>How the site works</h4><div class="fc"><svg viewBox="0 0 580 380" role="img" aria-label="Flowchart">
  <defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ac)"/></marker></defs>
  <text class="sm" x="150" y="12" text-anchor="middle">VISITOR</text><text class="sm" x="430" y="12" text-anchor="middle">OWNER</text>${arrows}${boxes}
  <text class="sm" x="430" y="84" text-anchor="middle">No → admin stays locked</text><text class="sm" x="430" y="156" text-anchor="middle">Yes → panel unlocks</text></svg></div>
  <p class="mu">Open admin with <b>#admin</b> at the end of the address, or press Ctrl+Shift+A.</p>`;
}

/* Load public published data from Firestore; local draft is only for this browser. */
async function loadPublishedPortfolio(){
  if(!firebaseReady)return;
  try{
    const snap=await publishedRef().get();
    if(snap.exists && snap.data()?.data){
      C=Object.assign(clone(BASE),snap.data().data);
      render();
    }
  }catch(err){console.warn('Could not load published portfolio:',err);}
}

/* ---------- Boot ---------- */
render();
initFirebase();
(async()=>{
  if(firebaseReady){
    await loadPublishedPortfolio();
    const draft=tryLS(()=>localStorage.getItem('arpit_draft'));
    // A local draft is never silently shown to visitors on another device.
    if(draft){
      try{
        const parsed=JSON.parse(draft);
        // Keep local draft available to owner; don't override the published public view.
        window.__portfolioLocalDraft=parsed;
      }catch{}
    }
  }
  if(location.hash==='#admin') openAdmin();
})();
