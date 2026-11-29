/* Consistent course access across existing site templates, without changing journal data. */
(function(){
  function addCourseAccess(){
    document.querySelectorAll('.nav-links,.site-footer .foot-inner').forEach(function(nav){
      var scope=nav.closest('.site-footer')||nav;
      if(scope.querySelector('a[href="https://go.bojinfacetension.com/bojin-eye-method"]'))return;
      var a=document.createElement('a');a.href='https://go.bojinfacetension.com/bojin-eye-method';
      a.textContent='Course ($79)';a.style.color='var(--gold)';a.style.fontWeight='600';nav.appendChild(a);
    });
    // The journal's rendered free-video labels share this destination. Keep audio guides unchanged.
    document.querySelectorAll('a[href="landing.html#get"]').forEach(function(a){
      a.childNodes.forEach(function(n){if(n.nodeType===3)n.textContent=n.textContent.replace(/Free 3-Min Video Guide|Watch the free 3-min video/gi,'Free 1:18 Above-the-Brow Demo');});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addCourseAccess);else addCourseAccess();
})();
/* ── Analytics + Meta Pixel, gated to the real domain ──────────────────────
   Meta Pixel (Bojin Funnel Pixel-US 751313064707787) + GA4 (G-2VFEVY9Q1F),
   loaded site-wide here so they survive page rewrites / new articles.
   GUARD: only fire on *.bojinfacetension.com (apex, www, go subdomain). On
   localhost / 127.0.0.1 / file:// / any preview we install harmless no-op
   stubs and bail, so local development never pollutes the pixel or GA4.
   (Fires PageView on every real page. Lead/Purchase get added later.) */
(function(){
  /* Internal tester opt-out switch: visit ?notrack=1 once to silence GA4 & Meta Pixel
     on this browser permanently; visit ?notrack=0 to re-enable tracking. */
  var noTrack = false;
  try {
    var qs = new URLSearchParams(location.search);
    var trackSwitch = qs.get('no_track') || qs.get('notrack');
    if(trackSwitch === '1') localStorage.setItem('bojin-notrack', '1');
    else if(trackSwitch === '0') localStorage.removeItem('bojin-notrack');
    noTrack = localStorage.getItem('bojin-notrack') === '1';

    /* Cross-page attribution sticker: preserve first entry page + ?source/?src and ?pain/?from/?type across navigation */
    if(!sessionStorage.getItem('bojin_entry_page')){
      var slug = (location.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/i, '') || 'home');
      sessionStorage.setItem('bojin_entry_page', slug);
    }
    var srcParam = qs.get('source') || qs.get('src');
    var painParam = qs.get('pain') || qs.get('from') || qs.get('type');
    if(srcParam) sessionStorage.setItem('bojin_source', srcParam);
    if(painParam) sessionStorage.setItem('bojin_pain', painParam);

    /* Forward ?from= (pain or entry page) onto outbound go.bojinfacetension.com (Systeme) links */
    function decorateSystemeLinks(){
      var tag = sessionStorage.getItem('bojin_pain') || sessionStorage.getItem('bojin_entry_page') || '';
      if(!tag) return;
      document.querySelectorAll('a[href*="go.bojinfacetension.com"]').forEach(function(a){
        try {
          var u = new URL(a.href);
          if(!u.searchParams.has('from')){ u.searchParams.set('from', tag); a.href = u.toString(); }
        } catch(e) {}
      });
    }
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', decorateSystemeLinks);
    else decorateSystemeLinks();
  } catch(e) {}

  var PROD = /(^|\.)bojinfacetension\.com$/i.test(location.hostname) && !noTrack;
  window.dataLayer = window.dataLayer || [];
  if(!PROD){
    /* keep any fbq()/gtag() calls elsewhere from throwing off-production */
    window.fbq = window.fbq || function(){};
    window.gtag = window.gtag || function(){};
    return;
  }

  function loadTrackers(){
    /* Meta Pixel base code */
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '751313064707787');
    fbq('track', 'PageView');

    /* Microsoft Clarity */
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, 'clarity', 'script', 'zl42m5mb1l');

    /* Google Analytics 4 */
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-2VFEVY9Q1F';
    document.head.appendChild(s);
    window.gtag = function(){ dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', 'G-2VFEVY9Q1F');
  }

  /* The journal is image and content heavy. Keep its first paint clear while
     still recording visitors who interact; all other pages track immediately. */
  if(location.pathname === '/blog.html'){
    var started = false;
    function start(){
      if(started) return;
      started = true;
      loadTrackers();
    }
    document.addEventListener('pointerdown', start, {once:true, passive:true});
    document.addEventListener('keydown', start, {once:true});
    window.addEventListener('scroll', start, {once:true, passive:true});
    function queueStart(){ window.setTimeout(start, 4000); }
    if(document.readyState === 'complete') queueStart();
    else window.addEventListener('load', queueStart, {once:true});
  } else {
    loadTrackers();
  }
})();

/* Fire a Lead conversion once, to Meta Pixel + GA4, after an opt-in form has
   been confirmed by the Systeme.io success redirect. Call bojinLead('<source>')
   only from that confirmed path.
   - Deduped per source per page load (double-clicks won't double-count).
   - content_name / source carries which page produced the lead, so the
     three forms that share one systeme list ID can still be told apart in
     Events Manager / GA4.
   - eventID is sent for future server-side dedup if systeme ever mirrors it.
   - Off-production this is a harmless no-op: fbq/gtag are stubbed above. */
window.bojinLead = function(source){
  try { localStorage.setItem('bojin-guide-requested', '1'); } catch(e) {}
  try{
    source = source || 'form';
    window.__bojinLeadFired = window.__bojinLeadFired || {};
    if(window.__bojinLeadFired[source]) return;
    window.__bojinLeadFired[source] = true;
    var eid = 'lead-' + source + '-' + Date.now() + '-' + Math.round(Math.random()*1e6);
    var entryPage = '', savedSource = '', savedPain = '';
    try {
      entryPage = sessionStorage.getItem('bojin_entry_page') || '';
      savedSource = sessionStorage.getItem('bojin_source') || '';
      savedPain = sessionStorage.getItem('bojin_pain') || '';
    } catch(e) {}
    if(window.fbq) fbq('track','Lead',{content_name:source, entry_page:entryPage || undefined},{eventID:eid});
    if(window.gtag) gtag('event','generate_lead',{
      source: source,
      entry_page: entryPage || undefined,
      saved_source: savedSource || undefined,
      saved_pain: savedPain || undefined
    });
  }catch(e){}
};

/* Track conversion CTA clicks site-wide with entry-page attribution */
(function(){
  document.addEventListener('click', function(e){
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if(!a) return;
    var href = a.getAttribute('href') || '';
    if(!/(go\.bojinfacetension\.com|quiz\.html|landing\.html|guide\.html)/i.test(href)) return;
    try {
      var entryPage = sessionStorage.getItem('bojin_entry_page') || '';
      var savedPain = sessionStorage.getItem('bojin_pain') || '';
      if(window.gtag){
        gtag('event', 'bojin_cta_click', {
          source_page: location.pathname,
          target_url: a.href,
          entry_page: entryPage || undefined,
          saved_pain: savedPain || undefined
        });
      }
    } catch(err) {}
  }, {passive:true});
})();

/* Native Systeme.io form submission helper (form 42586344 -> Guide - Eye Area + A1-A7).
   Submits organic guide & quiz opt-ins directly with zero external server dependency. */
window.bojinSubmitSystemeForm = function(email, onDone){
  var done = false;
  function finish(){
    if(done) return;
    done = true;
    if(typeof onDone === 'function') onDone();
  }
  var iframe = document.querySelector('iframe[name="systeme-capture"]');
  if(!iframe){
    iframe = document.createElement('iframe');
    iframe.name = 'systeme-capture';
    iframe.title = 'subscription';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'display:none;width:0;height:0;border:0;position:absolute;';
    document.body.appendChild(iframe);
  }
  var timer = window.setTimeout(finish, 1200);
  var onLoad = function(){
    iframe.removeEventListener('load', onLoad);
    window.clearTimeout(timer);
    finish();
  };
  iframe.addEventListener('load', onLoad);

  var tempForm = document.createElement('form');
  tempForm.method = 'POST';
  tempForm.action = 'https://systeme.io/embedded/42586344/subscription';
  tempForm.target = 'systeme-capture';
  tempForm.style.display = 'none';
  var input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'email';
  input.value = email;
  tempForm.appendChild(input);
  document.body.appendChild(tempForm);
  tempForm.submit();
  window.setTimeout(function(){ if(tempForm.parentNode) tempForm.parentNode.removeChild(tempForm); }, 2000);
};

window.bojinWireOptin = function(form, source){
  if(!form || form.getAttribute('data-optin-wired')) return;
  form.setAttribute('data-optin-wired','1');
  var status = form.parentElement && form.parentElement.querySelector('.form-status');
  var button = form.querySelector('button[type="submit"]');
  var pending = false;
  function showStatus(message){
    if(!status) return;
    status.textContent = message || '';
    status.hidden = !message;
  }
  form.addEventListener('submit', function(event){
    event.preventDefault();
    if(pending) return;
    var email=form.querySelector('input[type="email"]');
    if(!email || !form.reportValidity()) return;
    pending=true;
    if(button) button.disabled=true;
    form.setAttribute('aria-busy','true');
    showStatus('Sending your guide…');
    window.bojinSubmitSystemeForm(email.value.trim(), function(){
      if(window.bojinLead) window.bojinLead(source || 'guide');
      window.location.assign('guide-ready.html');
    });
  });
};

/* Shared mobile navigation — hamburger toggle for the top nav.
   Included on every page via <script src="nav.js"></script>.
   Works off the existing .site-header / .nav-links markup. */
(function(){
  var toggle = document.querySelector('[data-nav-toggle]');
  var header = document.querySelector('.site-header');
  if(!toggle || !header) return;

  function close(){ header.classList.remove('nav-open'); toggle.setAttribute('aria-expanded','false'); toggle.setAttribute('aria-label','Open menu'); }
  function open(){ header.classList.add('nav-open'); toggle.setAttribute('aria-expanded','true'); toggle.setAttribute('aria-label','Close menu'); }

  toggle.addEventListener('click', function(e){
    e.stopPropagation();
    if(header.classList.contains('nav-open')) close(); else open();
  });

  /* close after tapping a menu link */
  header.querySelectorAll('.nav-links a').forEach(function(a){ a.addEventListener('click', close); });

  /* close when tapping outside, or on Escape */
  document.addEventListener('click', function(e){ if(header.classList.contains('nav-open') && !header.contains(e.target)) close(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });
})();

/* Journal pages use class-based theme buttons; preserve the same preference
   as core pages without adding a second listener to their existing controls. */
(function(){
  var buttons=document.querySelectorAll('.theme-toggle:not([data-theme-toggle])');
  if(!buttons.length) return;
  var root=document.documentElement;
  try{var saved=localStorage.getItem('bojin-theme');if(saved==='light'||saved==='dark')root.setAttribute('data-theme',saved);}catch(e){}
  buttons.forEach(function(button){
    button.setAttribute('data-theme-toggle','');
    button.addEventListener('click',function(){
      var next=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',next);
      try{localStorage.setItem('bojin-theme',next);}catch(e){}
    });
  });
})();

/* Legal links (Privacy · Terms) now live in the static footer markup
   (.foot-legal), so no JS injection is needed. */

/* Footer Student Login link — lets existing course buyers return to their
   unlocked portal from any page on bojinfacetension.com. */
(function(){
  /* Keep desktop navigation strictly on one crisp line from 1251px+ */
  if(!document.getElementById('bojin-desktop-nav-fix')){
    var st = document.createElement('style');
    st.id = 'bojin-desktop-nav-fix';
    st.textContent = '@media (min-width:1251px){' +
      '.site-header .nav{max-width:1400px !important;gap:.8rem !important;padding:.85rem 24px !important;}' +
      '.site-header .brand{white-space:nowrap !important;flex:none !important;font-size:1.25rem !important;}' +
      '.site-header .nav-links{gap:1rem !important;flex-wrap:nowrap !important;}' +
      '.site-header .nav-links a{white-space:nowrap !important;font-size:.8rem !important;letter-spacing:.055em !important;}' +
      '.site-header .nav-cta{gap:.55rem !important;flex:none !important;}' +
      '.site-header .v3-lang-link{padding:.3rem .65rem !important;font-size:.78rem !important;white-space:nowrap !important;}' +
      '.site-header .nav-cta .btn{padding:.62rem 1rem !important;font-size:.86rem !important;white-space:nowrap !important;}' +
      '}';
    document.head.appendChild(st);
  }
  var LOGIN_URL = 'https://melvinlin07.systeme.io/school/course/the-bojin-eye-method';
  function addStudentLogin(){
    var isEs = (document.documentElement.lang || '').toLowerCase().indexOf('es') === 0 || /-es\.html$/i.test(location.pathname);
    document.querySelectorAll('.site-footer').forEach(function(footer){
      if(footer.querySelector('a[href="' + LOGIN_URL + '"]')) return;
      var target = footer.querySelector('.foot-legal') || footer.querySelector('.foot-inner') || footer;
      if(target.classList && target.classList.contains('foot-legal')){
        target.style.flexWrap = 'wrap';
        target.style.justifyContent = 'center';
      }
      var a = document.createElement('a');
      a.href = LOGIN_URL;
      a.textContent = isEs ? 'Acceso alumnos' : 'Student Login';
      a.target = '_blank';
      a.rel = 'noopener';
      target.appendChild(a);
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addStudentLogin);
  else addStudentLogin();
})();

/* On article pages, upgrade the plain author line (.post-bio) into an
   author card with avatar + a link to About — builds trust and E-E-A-T.
   Only runs where .post-bio exists (i.e. blog articles), so other pages skip it. */
(function(){
  var bio = document.querySelector('.post-bio');
  if(!bio || bio.getAttribute('data-authorcard')) return;
  var card = document.createElement('div');
  card.className = 'author-card';
  card.setAttribute('data-authorcard','1');
  card.style.cssText = 'display:flex;gap:1rem;align-items:flex-start;margin-top:1.8rem;padding-top:1.4rem;border-top:1px solid var(--edge, rgba(120,90,60,.16))';
  var img = document.createElement('img');
  img.src = 'assets/yu-ting-lan-bojin-instructor.webp';
  img.alt = 'Yu-Ting Lan, bojin instructor';
  img.loading = 'lazy';
  img.style.cssText = 'width:66px;height:66px;border-radius:50%;object-fit:cover;object-position:50% 18%;flex:none;background:#F1EADB';
  var col = document.createElement('div');
  var p = document.createElement('p');
  p.className = 'foot-note';
  p.style.cssText = 'margin:0;font-size:.92rem;line-height:1.6';
  p.innerHTML = bio.innerHTML;
  var a = document.createElement('a');
  a.href = 'about.html';
  a.innerHTML = 'Read Yu-Ting&rsquo;s story &rarr;';
  a.style.cssText = 'display:inline-block;margin-top:.55rem;font-size:.9rem;font-weight:600';
  col.appendChild(p);
  col.appendChild(a);
  card.appendChild(img);
  card.appendChild(col);
  bio.parentNode.replaceChild(card, bio);
})();

/* On article pages, insert a compact "free guide" opt-in CTA before the
   Keep-reading / related block. Low-friction email capture for the blog
   lead magnet (the 5-zone face-tension PDF). Auto-covers all current and
   future articles; only runs where .post-bio exists (blog articles). */
(function(){
  if(document.querySelector('.guide-cta')) return;
  /* .post-bio is replaced by .author-card above, so anchor on either
     (or the related block). Only article pages have these, so this
     doubles as the "is this an article" guard. */
  var anchor = document.querySelector('.related') || document.querySelector('.author-card') || document.querySelector('.post-bio');
  if(!anchor) return;
  var box = document.createElement('div');
  box.className = 'guide-cta reveal in';
  box.style.cssText = 'display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between;margin:1.8rem 0;padding:1.1rem 1.3rem;background:var(--paper-2,#FDF8F2);border:1px solid var(--edge, rgba(120,90,60,.16));border-left:3px solid var(--jade);border-radius:14px';
  var txt = document.createElement('div');
  txt.style.cssText = 'flex:1 1 16rem;font-size:.98rem;line-height:1.5;color:var(--ink)';
  txt.innerHTML = '<strong>Not sure where your tension is?</strong> Take the free 2-minute 5-zone face check &mdash; find where your face holds tension, and feel it for yourself.';
  var a = document.createElement('a');
  a.className = 'btn';
  a.href = 'guide.html';
  a.style.cssText = 'flex:none';
  a.innerHTML = 'Get the free guide &rarr;';
  box.appendChild(txt);
  box.appendChild(a);
  anchor.parentNode.insertBefore(box, anchor);
})();

/* V8 Journal: preserve blog.html as the article archive, route Journal navigation to the dual entrance. */
(function(){document.querySelectorAll('.site-header .nav-links a').forEach(function(a){if(a.textContent.trim().toLowerCase()==='journal')a.setAttribute('href','blog.html');});})();


/* ── UX Tool 1 & Toast: Web Share API helper ────────────────────────────── */
window.bojinToast = function(msg){
  var t = document.getElementById('bojinToast');
  if(!t){
    t = document.createElement('div');
    t.id = 'bojinToast';
    t.className = 'bojin-toast';
    document.body.appendChild(t);
  }
  t.textContent = msg || 'Link copied to clipboard!';
  t.classList.add('is-shown');
  clearTimeout(t._timer);
  t._timer = setTimeout(function(){ t.classList.remove('is-shown'); }, 2600);
};

window.bojinShare = function(opts, btnEl){
  opts = opts || {};
  var shareData = {
    title: opts.title || document.title,
    text: opts.text || (document.querySelector('meta[name="description"]') ? document.querySelector('meta[name="description"]').getAttribute('content') : ''),
    url: opts.url || window.location.href
  };
  function promptCopy(){ window.prompt('Copy link:', shareData.url); }
  function copyLink(){
    if(navigator.clipboard && navigator.clipboard.writeText){
      return navigator.clipboard.writeText(shareData.url).then(function(){
        window.bojinToast('✓ Link copied to clipboard!');
        if(btnEl){
          var old = btnEl.textContent;
          btnEl.textContent = '✓ Copied!';
          setTimeout(function(){ btnEl.textContent = old; }, 2000);
        }
      }).catch(promptCopy);
    }
    promptCopy();
    return Promise.resolve();
  }
  if(navigator.share){
    try{
      return Promise.resolve(navigator.share(shareData)).catch(function(error){
        if(error && error.name === 'AbortError') return;
        return copyLink();
      });
    }catch(error){
      if(error && error.name === 'AbortError') return Promise.resolve();
      return copyLink();
    }
  }
  return copyLink();
};

/* ── UX Tool 2: Golden Reading Progress Bar ─────────────────────────────── */
(function(){
  var bar = document.getElementById('readingProgress');
  if(!bar){
    bar = document.createElement('div');
    bar.id = 'readingProgress';
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
  }
  var ticking = false;
  function updateProgress(){
    var scrollH = document.documentElement.scrollHeight - window.innerHeight;
    if(scrollH > 100){
      var pct = Math.min(100, Math.max(0, (window.scrollY / scrollH) * 100));
      bar.style.width = pct + '%';
    } else {
      bar.style.width = '0%';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function(){
    if(!ticking){
      window.requestAnimationFrame(updateProgress);
      ticking = true;
    }
  }, {passive:true});
})();

/* Gentle reminder: native dialog; no history interception or extra trackers. */
(function () {
  var path = location.pathname.split('/').pop() || 'index.html';
  if (!/^(index|blog|blog-.+|about|method|safety|faq|eye-area-guides|brow-guide)\.html$/.test(path)) return;
  var script = document.currentScript;
  var cssURL = new URL('exit-reminder.css?v=20261023-cover-1', script ? script.src : location.href).href;
  function init() {
    var shown = false, ready = false, engaged = false, lastInput = 0;
    var dialog, previousFocus, previousOverflow, css;
    var untilKey = 'bojin-reminder-until';
    function suppressed() {
      try {
        return !!localStorage.getItem('bojin-guide-requested') ||
          Number(localStorage.getItem(untilKey)) > Date.now() ||
          !!sessionStorage.getItem('bojin-exit-shown');
      } catch (e) { return false; }
    }
    if (suppressed() || typeof HTMLDialogElement === 'undefined') return;
    function busy() {
      var active = document.activeElement;
      return document.hidden || Date.now() - lastInput < 8000 ||
        (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) ||
        !!document.querySelector('dialog[open], [aria-modal="true"][aria-hidden="false"]') ||
        Array.prototype.some.call(document.querySelectorAll('video,audio'), function (v) { return !v.paused && !v.ended; });
    }
    function cooldown() {
      try { localStorage.setItem(untilKey, String(Date.now() + 7 * 86400000)); } catch (e) {}
    }
    function dismiss() { cooldown(); if (dialog.open) dialog.close(); }
    function build() {
      dialog = document.createElement('dialog');
      dialog.id = 'bojinExitReminder';
      dialog.setAttribute('aria-labelledby', 'bojinReminderTitle');
      dialog.setAttribute('aria-describedby', 'bojinReminderDescription');
      dialog.innerHTML = '<button type="button" class="ber-close" aria-label="Close reminder" autofocus>&times;</button>' +
        '<p class="ber-eyebrow">A little something before you go</p>' +
        '<div class="ber-cover" aria-hidden="true"><img src="/assets/guide-5-zone-cover.svg?v=20261023-cover-1" width="640" height="280" alt="" decoding="async"></div>' +
        '<h2 id="bojinReminderTitle">Does your face feel tense, even when you\u2019re trying to relax?</h2>' +
        '<p id="bojinReminderDescription">Start with our free <em>5-Zone Face Tension Self-Check</em> guide to facial tension and gentle Bojin self-care. Learn what to notice, where to begin, and when to pause.</p>' +
        '<a class="ber-primary" href="/guide.html">Send Me the Free Guide <span aria-hidden="true">&rarr;</span></a>' +
        '<p class="ber-note">Enter your email on the next page to receive the PDF.</p>' +
        '<a class="ber-secondary" href="/blog.html">I\u2019ll Explore the Articles First</a>' +
        '<button type="button" class="ber-dismiss">No thanks, I\u2019m just browsing.</button>';
      document.body.appendChild(dialog);
      dialog.querySelector('.ber-close').addEventListener('click', dismiss);
      dialog.querySelector('.ber-dismiss').addEventListener('click', dismiss);
      dialog.addEventListener('cancel', function () { cooldown(); });
      dialog.addEventListener('click', function (event) { if (event.target === dialog) {
        var rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dismiss();
      }});
      dialog.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', cooldown); });
      dialog.addEventListener('close', function () {
        document.body.style.overflow = previousOverflow;
        if (previousFocus && previousFocus.isConnected) previousFocus.focus({preventScroll:true});
      });
    }
    function show() {
      if (shown || !ready || !engaged || suppressed() || busy()) return;
      if (!css) {
        css = document.createElement('link'); css.rel = 'stylesheet'; css.href = cssURL;
        css.onload = show; document.head.appendChild(css); return;
      }
      if (!css.sheet) return;
      if (!dialog) build();
      shown = true;
      try { sessionStorage.setItem('bojin-exit-shown', '1'); } catch (e) {}
      previousFocus = document.activeElement; previousOverflow = document.body.style.overflow;
      dialog.showModal(); document.body.style.overflow = 'hidden';
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    }
    function mobile() { return matchMedia('(hover: none), (pointer: coarse), (max-width: 767px)').matches; }
    function onScroll() {
      var max = document.documentElement.scrollHeight - innerHeight;
      if (max > 200 && scrollY / max >= 0.45) engaged = true;
      if (mobile()) show();
    }
    function onLeave(event) { if (!mobile() && event.clientY <= 0) show(); }
    document.addEventListener('input', function () { lastInput = Date.now(); }, {passive:true});
    document.addEventListener('pointerdown', function () { lastInput = Date.now(); }, {passive:true});
    document.addEventListener('keydown', function () { lastInput = Date.now(); });
    document.documentElement.addEventListener('mouseleave', onLeave);
    window.addEventListener('scroll', onScroll, {passive:true});
    // Mobile uses reading engagement, not a claim to detect an actual exit.
    setTimeout(function () { ready = true; onScroll(); }, 25000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();

/* ── 2026 Pack 02, 03, 04: Dual-Track Mobile Sticky Bar + Inline Micro-Quiz + Video Swapper + Micro-Signals ── */
(function(){
  var path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var isBlog = /^blog-.+\.html$/.test(path) && path !== 'blog-glow-after-bad-sleep.html' && path !== 'blog-glow-before-event.html';
  var isCoreSticky = /^(what-is-bojin|start|about|results|brow-guide|eye-area-guides)\.html$/.test(path);

  /* 1. Micro-Signal Event Conditioning for Meta Pixel & GA4 */
  window.bojinSignal = function(eventName, params){
    try {
      params = params || {};
      params.page = path;
      if(window.fbq) fbq('trackCustom', eventName, params);
      if(window.gtag) gtag('event', eventName, params);
    } catch(e){}
  };

  if(isBlog || isCoreSticky){
    var scrolledHalf = false, timerDone = false, signalFired = false;
    function checkEngaged(){
      if(!signalFired && scrolledHalf && timerDone){
        signalFired = true;
        window.bojinSignal('BojinEngagedReader', {track: isBlog ? 'blog' : 'core'});
      }
    }
    setTimeout(function(){ timerDone = true; checkEngaged(); }, 30000);
    window.addEventListener('scroll', function(){
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if(max > 200 && (window.scrollY / max) >= 0.5){ scrolledHalf = true; checkEngaged(); }
    }, {passive: true});
  }

  /* 1b. GA4 Funnel Tracking: 10s visible engagement + 25/50/75/90% scroll milestones (all pages) */
  if(!window.__bojinGa4DepthInit){
    window.__bojinGa4DepthInit = true;
    var engaged10sFired = false;
    var visibleMs = 0, lastVisibleAt = (document.visibilityState === 'visible') ? Date.now() : 0;
    function tickVisible(){
      if(engaged10sFired) return;
      var now = Date.now();
      if(document.visibilityState === 'visible'){
        if(lastVisibleAt) visibleMs += (now - lastVisibleAt);
        lastVisibleAt = now;
      } else {
        lastVisibleAt = 0;
      }
      if(visibleMs >= 10000){
        engaged10sFired = true;
        if(window.gtag) gtag('event', 'page_engaged_10s', { page_path: location.pathname });
      }
    }
    var engTimer = setInterval(function(){
      tickVisible();
      if(engaged10sFired) clearInterval(engTimer);
    }, 1000);
    document.addEventListener('visibilitychange', tickVisible);

    var milestones = [25, 50, 75, 90], firedMilestones = {};
    function checkScrollMilestones(){
      var docH = document.documentElement.scrollHeight || 1;
      var pct = Math.min(100, Math.round(((window.scrollY + window.innerHeight) / docH) * 100));
      milestones.forEach(function(m){
        if(!firedMilestones[m] && pct >= m){
          firedMilestones[m] = true;
          if(window.gtag) gtag('event', 'scroll_depth_milestone', { percent: m, scroll_percent: m, page_path: location.pathname });
        }
      });
    }
    window.addEventListener('scroll', checkScrollMilestones, {passive: true});
    setTimeout(checkScrollMilestones, 600);
  }

  /* 2. Inline 10-Second Micro-Commitment Self-Check Handler (Pack 02) */
  document.querySelectorAll('.bojin-inline-quiz').forEach(function(card){
    if(card.getAttribute('data-biq-wired')) return;
    card.setAttribute('data-biq-wired', '1');
    var zone = card.getAttribute('data-biq-zone') || 'general';
    var opts = card.querySelectorAll('.biq-opt');
    var fb = card.querySelector('.biq-feedback');
    var fbTxt = card.querySelector('.biq-feedback-text');
    opts.forEach(function(btn){
      btn.addEventListener('click', function(){
        opts.forEach(function(b){ b.classList.remove('is-picked'); b.setAttribute('aria-pressed','false'); });
        btn.classList.add('is-picked');
        btn.setAttribute('aria-pressed','true');
        if(fb && fbTxt){
          fbTxt.textContent = btn.getAttribute('data-biq-msg') || '';
          fb.hidden = false;
        }
        window.bojinSignal('BojinMicroQuizClick', {zone: zone, choice: btn.getAttribute('data-biq-choice')});
      });
    });
  });

  /* 3. Video Play Signal & Future US YouTube Auto-Swapper (Pack 03) */
  document.querySelectorAll('[data-video-module]').forEach(function(mod){
    if(mod.getAttribute('data-bvm-wired')) return;
    mod.setAttribute('data-bvm-wired', '1');
    var ytId = (mod.getAttribute('data-youtube-id') || '').trim();
    var wrap = mod.querySelector('.bvm-player-wrap');
    if(ytId && wrap){
      wrap.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?rel=0" title="The Bojin Method Demonstration" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>';
    }
    var vid = mod.querySelector('video');
    if(vid){
      vid.addEventListener('play', function(){
        window.bojinSignal('BojinVideoPlay', {src: vid.getAttribute('src')});
      }, {once: true});
    }
  });

  /* 4. Inject Body-Level Mobile Sticky Dual-Button Bar (Pack 04) */
  if((isBlog || isCoreSticky) && !document.querySelector('.bojin-sticky-bar')){
    var eyebrowEl = document.querySelector('.eyebrow');
    var ebText = eyebrowEl ? eyebrowEl.textContent.toLowerCase() : '';
    var isEyeBrow = /eyes|brows|forehead|glasses|scalp/.test(ebText) || /eye|brow|forehead|crows-feet|tear-trough|glasses|scalp/.test(path);
    var isMethodTrack = /method|rituals|routines|myths/.test(ebText) && !/jaw-clenching|botox|dental|saggier|volume-loss|sleep-creases|hot-flashes|contraindications/.test(path);

    document.body.classList.add('has-bojin-sticky');
    var bar = document.createElement('nav');
    bar.className = 'bojin-sticky-bar';
    bar.setAttribute('aria-label', 'Quick actions');

    var leftHref = 'quiz.html?from=' + encodeURIComponent(path.replace('.html',''));
    var leftLabel = '60s Tension Quiz';
    var rightHref = 'landing.html#get';
    var rightLabel = 'Free 1:18 Demo →';

    if(isEyeBrow){
      leftHref = 'eye-start-quiz.html';
      leftLabel = '20s Eye & Brow Check';
    } else if(isMethodTrack){
      leftHref = 'guide.html';
      leftLabel = 'Free 5-Zone Guide';
      rightLabel = 'Watch Free 1:18 Demo →';
    } else {
      leftHref = 'map.html';
      leftLabel = '60s Face Tension Map';
    }

    bar.innerHTML =
      '<a class="bsb-secondary" href="' + leftHref + '" data-sticky-pos="left">' + leftLabel + '</a>' +
      '<a class="bsb-primary" href="' + rightHref + '" data-sticky-pos="right">' + rightLabel + '</a>';

    bar.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){
        window.bojinSignal('BojinStickyClick', {pos: a.getAttribute('data-sticky-pos'), target: a.getAttribute('href')});
      });
    });
    document.body.appendChild(bar);
  }
})();


/* === Black Tech 4 & 5: Audio Guide Spoken Overview + Pinterest Save Button === */
(function(){
  // 1. Audio Guide Bar Handler (Supports MP3 file if present, or instant natural US English Speech Synthesis)
  document.addEventListener('click', function(e){
    var btn = e.target.closest('[data-audio-guide-btn]');
    if (!btn) return;
    var bar = btn.closest('.bojin-audio-bar');
    var audioSrc = bar ? bar.getAttribute('data-audio-src') : '';
    if (audioSrc) {
      var aud = bar.querySelector('audio');
      if (!aud) {
        aud = document.createElement('audio');
        aud.src = audioSrc;
        bar.appendChild(aud);
      }
      if (aud.paused) {
        aud.play();
        btn.textContent = '⏸ Pause Audio Guide';
        if (window.bojinSignal) window.bojinSignal('BojinAudioGuidePlay', { page: location.pathname });
      } else {
        aud.pause();
        btn.textContent = '🎧 Listen to 3-Min Audio Guide';
      }
      return;
    }
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.cancel();
        btn.textContent = '🎧 Listen to 3-Min Audio Guide';
        return;
      }
      var art = document.querySelector('article.section') || document.querySelector('main');
      if (!art) return;
      var h1 = art.querySelector('h1') ? art.querySelector('h1').innerText : '';
      var qs = document.getElementById('quick-summary') ? document.getElementById('quick-summary').innerText : '';
      var paras = Array.from(art.querySelectorAll('p, h2, li')).slice(0, 18).map(function(el){ return el.innerText; }).join('. ');
      var utter = new SpeechSynthesisUtterance(h1 + '. ' + qs + '. ' + paras);
      utter.lang = 'en-US';
      utter.rate = 0.96;
      utter.onend = function(){ btn.textContent = '🎧 Listen to 3-Min Audio Guide'; };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
      btn.textContent = '⏹ Stop Audio Guide (Playing...)';
      if (window.bojinSignal) window.bojinSignal('BojinAudioGuidePlay', { page: location.pathname });
    }
  });

  
  // 3. Dedicated Part 03 Technique Explanation Audio
  document.addEventListener('click', function(e){
    var p3btn = e.target.closest('#part03-audio-btn');
    if (!p3btn) return;
    if ('speechSynthesis' in window) {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.cancel();
        p3btn.innerHTML = '🎧 Listen: Why Small Circles Matter (1-Min Audio)';
        return;
      }
      var msg = "Here is why the teacher draws a complete small circle instead of swaying side-to-side. When you sway back and forth across the brow, the tool drags and stretches the delicate skin over the brow bone. But when you anchor with your supporting finger and draw small, rhythmic circles in one spot before stepping outward, you gently release the corrugator tension beneath the skin without pulling the eye area. Notice how the supporting hand keeps the skin steady behind every stroke.";
      var utter = new SpeechSynthesisUtterance(msg);
      utter.lang = 'en-US';
      utter.rate = 0.95;
      utter.onend = function(){ p3btn.innerHTML = '🎧 Listen: Why Small Circles Matter (1-Min Audio)'; };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
      p3btn.innerHTML = '⏹ Stop Audio (Playing...)';
      if (window.bojinSignal) window.bojinSignal('BojinAudioPart03Play', { page: location.pathname });
    }
  });

  // 2. Pinterest Save Button Auto-Injector on Anatomy Figures (.bojin-figure, .portrait-card)
  function initPinButtons(){
    var figs = document.querySelectorAll('.bojin-figure, .portrait-card');
    var pageUrl = encodeURIComponent('https://bojinfacetension.com/' + (location.pathname.split('/').pop() || 'index.html'));
    figs.forEach(function(fig){
      if (fig.querySelector('.bojin-pin-btn')) return;
      var img = fig.querySelector('img');
      if (!img) return;
      var rawSrc = img.getAttribute('src') || '';
      var mediaUrl = encodeURIComponent('https://bojinfacetension.com/' + rawSrc.replace(/^\//, ''));
      var desc = encodeURIComponent((img.getAttribute('alt') || document.title) + ' — The Bojin Method by Yu-Ting Lan');
      var a = document.createElement('a');
      a.className = 'bojin-pin-btn';
      a.href = 'https://www.pinterest.com/pin/create/button/?url=' + pageUrl + '&media=' + mediaUrl + '&description=' + desc;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', 'Save anatomy diagram to Pinterest');
      a.innerHTML = '📌 Save';
      a.addEventListener('click', function(){
        if (window.bojinSignal) window.bojinSignal('BojinPinterestSave', { media: rawSrc });
      });
      fig.appendChild(a);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPinButtons);
  } else {
    initPinButtons();
  }

  // Dual-track blog CTA: add direct $79 Eye Method link below free demo button on English articles
  function initBlogCourseTrack(){
    if (/-es\.html$/i.test(location.pathname)) return;
    var cta = document.getElementById('watch-free-video');
    if (!cta || cta.querySelector('.bojin-blog-course-link')) return;
    var p = document.createElement('p');
    p.className = 'bojin-blog-course-link';
    p.style.cssText = 'margin:12px 0 0;font-size:14.5px;line-height:1.5;color:var(--muted,#5A4A42);';
    p.innerHTML = 'Ready for all 5 eye-area zones? <a href="https://go.bojinfacetension.com/bojin-eye-method" style="color:var(--wine,#351D2C);font-weight:700;text-decoration:underline;">Explore The Bojin Eye Method ($79) &rarr;</a>';
    cta.appendChild(p);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBlogCourseTrack);
  } else {
    initBlogCourseTrack();
  }
})();

/* Site-wide "Your Concern" dropdown click & Escape handler */
(function(){
  function wireDrops(){
    document.querySelectorAll('.nav-drop').forEach(function(d){
      if(d.getAttribute('data-navdrop-wired')) return;
      d.setAttribute('data-navdrop-wired','1');
      var b=d.querySelector('.nav-drop__btn');
      if(!b) return;
      b.addEventListener('click',function(e){ e.stopPropagation(); var o=d.classList.toggle('is-open'); b.setAttribute('aria-expanded',o?'true':'false'); });
      document.addEventListener('click',function(e){ if(!d.contains(e.target)){ d.classList.remove('is-open'); b.setAttribute('aria-expanded','false'); } });
      d.addEventListener('keydown',function(e){ if(e.key==='Escape'){ d.classList.remove('is-open'); b.setAttribute('aria-expanded','false'); b.focus(); } });
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wireDrops); else wireDrops();
})();
