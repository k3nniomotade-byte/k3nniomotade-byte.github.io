/* K3ni guided enquiry: a few quick questions, turned into a message the client sends on WhatsApp or by email. */
{
const PHONE = document.body.dataset.whatsapp || "+234 708 960 9891";
const WHATSAPP = PHONE.replace(/\D/g, "");
const EMAIL = document.body.dataset.email || "k3nnyj3ns@gmail.com";

const mount = document.getElementById('enquiry');
if (mount) {

const NEEDS = [
  { id: 'launch', title: 'A website for a launch', text: 'A new brand, a product drop, a business or an online shop.', label: 'A website for a launch',
    qs: [
      { key: 'for', q: 'What is the site for?', short: 'Site for', multi: false, opts: ['A product launch', 'A new brand or business', 'An online shop', 'A personal brand or portfolio', 'An event or campaign'] },
      { key: 'have', q: 'What do you already have?', hint: 'Pick all that apply.', short: 'Already have', multi: true, opts: ['Logo and brand colours', 'Written copy', 'Photos or product shots', 'A domain name', 'Nothing yet'] }
    ], ph: 'e.g. We are launching a skincare line in March and need a site that explains the range and takes pre-orders.' },
  { id: 'product', title: 'Design for an app or software', text: 'Screens and flows for a web or mobile product people understand.', label: 'Design for an app or software',
    qs: [
      { key: 'stage', q: 'Where is the product right now?', short: 'Stage', multi: false, opts: ['Just an idea', 'Sketches or wireframes', 'A live product that needs a redesign'] },
      { key: 'where', q: 'Where will it live?', short: 'Platform', multi: false, opts: ['Web app', 'Mobile app', 'Both'] }
    ], ph: 'e.g. A booking app for barbers. Customers pick a time and pay a deposit, and barbers manage their day.' },
  { id: 'build', title: 'Design and build it for me', text: 'A finished, working website, designed and coded end to end.', label: 'Design and build',
    qs: [
      { key: 'include', q: 'What should it include?', hint: 'Pick all that apply.', short: 'Should include', multi: true, opts: ['Online shop', 'Bookings or forms', 'Blog or news', 'Content I can edit myself', 'Animations and motion', 'Not sure yet'] },
      { key: 'design', q: 'Do you have a design already?', short: 'Existing design', multi: false, opts: ['No, design it too', 'Yes, I have a design', 'Partly'] }
    ], ph: 'e.g. A site for my restaurant with the menu, photos, and table bookings that come to WhatsApp.' },
  { id: 'unsure', title: "I'm not sure yet", text: 'Tell me what is going on and I will help you work out what you need.', label: 'Working out what I need',
    qs: [
      { key: 'issue', q: "What's going on?", hint: 'Pick all that apply.', short: 'Situation', multi: true, opts: ['I have an idea but no plan', "My current site isn't working", 'I need to look more professional', 'I want more customers or sales', 'Something else'] },
      { key: 'site', q: 'Do you have a website now?', short: 'Current website', multi: false, opts: ['Yes', 'No'] }
    ], ph: "e.g. I run a fashion brand on Instagram. People ask where to buy and I don't know if I need a site or something else." }
];
const BUDGETS = ['Not sure yet', 'Under ₦500k', '₦500k to ₦1.5m', '₦1.5m to ₦3m', '₦3m+', 'USD budget'];
const TIMES = ['As soon as possible', 'Within a month', 'In 1 to 3 months', 'Just exploring'];
const STEPS = [0, 1, 2, 3, 4];

const st = { step: 0, need: null, ans: {}, about: '', budget: '', time: '', name: '', brand: '', via: 'wa', edited: null };
/* answers survive a refresh */
const KEY = 'k3ni-enquiry';
try { Object.assign(st, JSON.parse(sessionStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const need = () => NEEDS.find(n => n.id === st.need);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const buzz = () => { try { matchMedia('(max-width:720px)').matches && navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
let uid = 0;

const chips = (name, label, opts, multi, chosen) => `<div class="pick" role="${multi ? 'group' : 'radiogroup'}" aria-label="${esc(label)}">${opts.map(o => {
  const id = 'eq' + (++uid); const on = multi ? (chosen || []).includes(o) : chosen === o;
  return `<input type="${multi ? 'checkbox' : 'radio'}" name="${name}" id="${id}" value="${esc(o)}"${on ? ' checked' : ''}><label for="${id}">${esc(o)}</label>`;
}).join('')}</div>`;

const message = () => {
  const n = need(); if (!n) return '';
  const lines = [`Hi K3ni, I'm ${st.name.trim()}${st.brand.trim() ? ` from ${st.brand.trim()}` : ''}.`, '', `I'd like help with: ${n.label}`];
  n.qs.forEach(q => { const a = st.ans[q.key]; const v = Array.isArray(a) ? a.join(', ') : a; if (v) lines.push(`${q.short}: ${v}`); });
  lines.push('', 'About the project:', st.about.trim(), '', `Budget: ${st.budget}`, `Timeline: ${st.time}`, '', 'Sent from your portfolio enquiry.');
  return lines.join('\n');
};
const subject = () => `Project enquiry: ${need() ? need().label : ''} (${st.name.trim()})`;

const valid = () => {
  if (st.step === 0) return !!st.need;
  if (st.step === 1) return need().qs.every(q => { const a = st.ans[q.key]; return Array.isArray(a) ? a.length : !!a; });
  if (st.step === 2) return st.about.trim().length >= 10 && st.budget && st.time;
  if (st.step === 3) return st.name.trim().length >= 2;
  return true;
};
const why = () => ['Choose one option to continue.', 'Answer both questions to continue.', 'Add a sentence about the project, a budget and a timeline.', 'Add your name so I know who I am talking to.', ''][st.step];

const body = () => {
  const n = need();
  if (st.step === 0) return `<h3 class="eq-q" tabindex="-1">What can I help you with?</h3>
    <div class="eq-cards" role="radiogroup" aria-label="What can I help you with?">${NEEDS.map(x => `<button type="button" class="eq-card${st.need === x.id ? ' on' : ''}" role="radio" aria-checked="${st.need === x.id}" data-need="${x.id}"><span><b>${x.title}</b><small>${x.text}</small></span></button>`).join('')}</div>`;
  if (st.step === 1) return `<h3 class="eq-q" tabindex="-1">A little more about it</h3>${n.qs.map(q => `<div class="eq-f"><span class="lab">${q.q}${q.hint ? ` <em>${q.hint}</em>` : ''}</span>${chips('q-' + q.key, q.q, q.opts, q.multi, st.ans[q.key])}</div>`).join('')}`;
  if (st.step === 2) return `<h3 class="eq-q" tabindex="-1">Tell me about the project</h3>
    <div class="eq-f"><label for="eq-about">In a sentence or two, what are you building and who is it for?</label><textarea id="eq-about" placeholder="${esc(n.ph)}">${esc(st.about)}</textarea></div>
    <div class="eq-f"><span class="lab">Budget range</span>${chips('budget', 'Budget range', BUDGETS, false, st.budget)}</div>
    <div class="eq-f"><span class="lab">When would you like to start?</span>${chips('time', 'When would you like to start?', TIMES, false, st.time)}</div>`;
  if (st.step === 3) return `<h3 class="eq-q" tabindex="-1">Who should I reply to?</h3>
    <div class="eq-f"><label for="eq-name">Your name</label><input id="eq-name" autocomplete="name" value="${esc(st.name)}" placeholder="First name is fine"></div>
    <div class="eq-f"><label for="eq-brand">Brand or business name <em>Optional</em></label><input id="eq-brand" autocomplete="organization" value="${esc(st.brand)}"></div>`;
  return `<h3 class="eq-q" tabindex="-1">Your message is ready</h3>
    <p class="note">Check it, change anything you like, then choose how to send it.</p>
    <textarea id="eq-msg" class="eq-msg" aria-label="Your message">${esc((st.edited != null ? st.edited : message()))}</textarea>
    <div class="eq-f"><span class="lab">Send it with</span>
      <div class="eq-via" role="radiogroup" aria-label="Send it with">
        <button type="button" class="eq-card sm${st.via === 'wa' ? ' on' : ''}" role="radio" aria-checked="${st.via === 'wa'}" data-via="wa"><span><b>WhatsApp</b><small>Opens a chat with your message filled in.</small></span></button>
        <button type="button" class="eq-card sm${st.via === 'mail' ? ' on' : ''}" role="radio" aria-checked="${st.via === 'mail'}" data-via="mail"><span><b>Email</b><small>Opens your email app with it ready to send.</small></span></button>
      </div>
    </div>`;
};

const link = () => {
  const text = (st.edited != null ? st.edited : message());
  return st.via === 'wa' ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
    : `mailto:${EMAIL}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(text)}`;
};

const render = (dir = 0) => {
  save();
  const last = st.step === STEPS.length - 1;
  mount.innerHTML = `
    <div class="eq-top">
      <span>Step ${st.step + 1} of ${STEPS.length}</span>
      <ol class="eq-dots" aria-hidden="true">${STEPS.map((s, i) => `<li class="${i <= st.step ? 'on' : ''}"></li>`).join('')}</ol>
    </div>
    <div class="eq-body${dir ? (dir > 0 ? ' fwd' : ' back') : ''}">${body()}</div>
    <p class="err" id="eq-err" role="alert"></p>
    <div class="eq-nav">
      ${st.step ? '<button type="button" class="eq-back" data-go="-1">Back</button>' : '<span></span>'}
      ${last ? `<a class="eq-go" id="eq-send" href="${esc(link())}" target="_blank" rel="noopener">${st.via === 'wa' ? 'Open WhatsApp' : 'Open email'}</a>`
             : `<button type="button" class="eq-go${valid() ? '' : ' off'}" data-go="1" aria-disabled="${!valid()}">Continue</button>`}
    </div>
    ${last ? `<div class="eq-after"><button type="button" class="eq-link" id="eq-copy">Copy message</button><button type="button" class="eq-link" id="eq-reset">Start over</button><span class="note">Or write to <a href="mailto:${EMAIL}">${EMAIL}</a> / <a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">${PHONE}</a></span></div>` : ''}`;
  if (dir) { const h = mount.querySelector('.eq-q'); h && h.focus({ preventScroll: true }); }
};
const refreshNav = () => {
  const b = mount.querySelector('[data-go="1"]');
  if (b) { b.classList.toggle('off', !valid()); b.setAttribute('aria-disabled', !valid()); }
  const s = mount.querySelector('#eq-send'); if (s) s.href = link();
  const e = mount.querySelector('#eq-err'); if (e && valid()) e.textContent = '';
};
const go = d => {
  if (d > 0 && !valid()) { mount.querySelector('#eq-err').textContent = why(); return; }
  st.step = Math.max(0, Math.min(STEPS.length - 1, st.step + d));
  if (d > 0 && st.step === STEPS.length - 1) st.edited = null;
  buzz(); render(d);
  const top = mount.getBoundingClientRect().top;
  if (top < 70) scrollTo({ top: scrollY + top - 90, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};

mount.addEventListener('click', e => {
  const t = e.target.closest('[data-need],[data-via],[data-go],#eq-copy,#eq-send,#eq-reset');
  if (!t) return;
  if (t.dataset.need) { if (st.need !== t.dataset.need) st.ans = {}; st.need = t.dataset.need; buzz(); render(); setTimeout(() => go(1), 180); }
  else if (t.dataset.via) { st.via = t.dataset.via; buzz(); render(); }
  else if (t.dataset.go) go(+t.dataset.go);
  else if (t.id === 'eq-copy') {
    const text = (st.edited != null ? st.edited : message());
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => t.textContent = 'Copied', () => { const m = mount.querySelector('#eq-msg'); m.select(); t.textContent = 'Press copy on your keyboard'; });
  } else if (t.id === 'eq-reset') { Object.assign(st, { step: 0, need: null, ans: {}, about: '', budget: '', time: '', name: '', brand: '', via: 'wa', edited: null }); render(-1); }
  else if (t.id === 'eq-send') buzz();
});
mount.addEventListener('change', e => {
  const t = e.target; if (!t.name) return;
  if (t.name === 'budget') st.budget = t.value;
  else if (t.name === 'time') st.time = t.value;
  else if (t.name.startsWith('q-')) {
    const q = need().qs.find(x => 'q-' + x.key === t.name);
    st.ans[q.key] = q.multi ? [...mount.querySelectorAll(`input[name="${t.name}"]:checked`)].map(i => i.value) : t.value;
  }
  buzz(); save(); refreshNav();
});
mount.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'eq-about') st.about = e.target.value;
  else if (id === 'eq-name') st.name = e.target.value;
  else if (id === 'eq-brand') st.brand = e.target.value;
  else if (id === 'eq-msg') st.edited = e.target.value;
  save(); refreshNav();
});
mount.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); go(1); }
});
render();
}

}
