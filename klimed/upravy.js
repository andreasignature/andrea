/* Režim úprav textů pro klienta – zapne se přidáním ?upravy do adresy.
   Klient píše přímo do textů na stránce, změny se ukládají v prohlížeči
   a na konci je stáhne / zkopíruje a pošle e-mailem. */
(function () {
  var params = new URLSearchParams(location.search);
  if (!params.has('upravy')) return;

  var PAGES = { '/': 'Úvod', '/klimed': 'Úvod', '/klimed/': 'Úvod', '/tym': 'Náš tým', '/ordinacni-doba': 'Ordinační doba', '/sluzby': 'Služby', '/cenik': 'Ceník', '/klimed/tym': 'Náš tým', '/klimed/ordinacni-doba': 'Ordinační doba', '/klimed/sluzby': 'Služby', '/klimed/cenik': 'Ceník' };
  var path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '');
  var pageName = PAGES[path] || path;
  var KEY = 'klimed-upravy';
  var store;
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { store = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  store[path] = store[path] || {};
  var mine = store[path];

  var css = document.createElement('style');
  css.textContent =
    '[data-ed]{outline:1px dashed rgba(162,96,127,.35);outline-offset:3px;cursor:text;border-radius:4px}' +
    '[data-ed]:hover{outline:2px dashed #A2607F;background:rgba(234,153,176,.10)}' +
    '[data-ed]:focus{outline:2px solid #A2607F;background:rgba(234,153,176,.16)}' +
    '[data-ed].ed-changed{outline:2px solid #3C7A52;background:rgba(60,122,82,.08)}' +
    '[data-ed].ed-deleted{text-decoration:line-through;opacity:.55}' +
    '#ed-bar{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#263B4C;color:#fff;font:15px/1.4 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 -6px 24px rgba(0,0,0,.25)}' +
    '#ed-bar .in{max-width:1240px;margin:0 auto;padding:12px 24px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between}' +
    '#ed-bar button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 16px;cursor:pointer}' +
    '#ed-bar .p{background:#A2607F;color:#fff}#ed-bar .s{background:#fff;color:#263B4C}#ed-bar .g{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5)}' +
    '#ed-modal{position:fixed;inset:0;z-index:10000;background:rgba(20,30,40,.55);display:none;align-items:center;justify-content:center;padding:20px}' +
    '#ed-modal .box{background:#fff;color:#263B4C;border-radius:16px;max-width:760px;width:100%;max-height:85vh;display:flex;flex-direction:column;font:15px/1.5 ui-sans-serif,system-ui,sans-serif}' +
    '#ed-modal textarea{flex:1;min-height:320px;margin:0 20px;border:1px solid #DDD;border-radius:10px;padding:12px;font:13px/1.5 ui-monospace,Menlo,monospace}' +
    '#ed-modal .hd,#ed-modal .ft{padding:16px 20px;display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;align-items:center}' +
    '#ed-modal button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 16px;cursor:pointer;background:#A2607F;color:#fff}' +
    'body{padding-bottom:90px}';
  document.head.appendChild(css);

  function clean(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
  function sectionOf(el) {
    var node = el, h;
    while (node && node !== document.body) {
      var prev = node.previousElementSibling;
      while (prev) {
        h = prev.matches && prev.matches('h1,h2,h3') ? prev : (prev.querySelector && prev.querySelector('h1,h2,h3'));
        if (h) return clean(h.textContent);
        prev = prev.previousElementSibling;
      }
      node = node.parentElement;
    }
    return '';
  }

  // vybereme textové prvky: nadpisy, odstavce a "listové" spany/odkazy jen s textem
  var cand = Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3,h4,p,figcaption,span,a,label,button,div'));
  var els = [];
  cand.forEach(function (el) { if (pick(el)) { el.setAttribute('data-ed', ''); els.push(el); } });
  function pick(el) {
    if (el.closest('#ed-bar,#ed-modal,script,style,svg,nav,[data-tabs]')) return false;
    if (el.closest('[data-ed]')) return false;
    var t = clean(el.textContent);
    if (t.length < 2) return false;
    var tag = el.tagName;
    if (/^H[1-4]$|^P$|^FIGCAPTION$/.test(tag)) return true;
    // jen prvky, které obsahují pouze text / inline formátování
    for (var i = 0; i < el.children.length; i++) {
      var c = el.children[i].tagName;
      if (!/^(BR|STRONG|EM|B|I|SPAN|A)$/.test(c)) return false;
      if (c === 'SPAN' || c === 'A') { if (el.children[i].children.length) return false; }
    }
    return tag !== 'DIV' || el.children.length === 0;
  }

  var count = 0;
  els.forEach(function (el, i) {
    var id = String(i);
    el.setAttribute('data-ed', id);
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('spellcheck', 'true');
    var orig = clean(el.innerText);
    el._orig = orig;
    var saved = mine[id];
    if (saved && saved.orig === orig) {
      el.innerText = saved.now;
      mark(el, saved.now);
    }
    el.addEventListener('click', function (e) { e.preventDefault(); });
    el.addEventListener('input', function () {
      var now = clean(el.innerText);
      if (now === el._orig) { delete mine[id]; }
      else { mine[id] = { orig: el._orig, now: now, sec: sectionOf(el) }; }
      mark(el, now); save(); refresh();
    });
  });
  function mark(el, now) {
    el.classList.toggle('ed-changed', now !== el._orig && now !== '');
    el.classList.toggle('ed-deleted', now === '');
  }

  // odkazy mezi stránkami nechají režim úprav zapnutý
  document.querySelectorAll('a[href^="/klimed"]').forEach(function (a) {
    if (a.hasAttribute('data-ed')) return;
    var u = new URL(a.href, location.origin);
    u.searchParams.set('upravy', '');
    a.href = u.pathname + '?upravy' + u.hash;
  });

  // poznámka k celé stránce
  store._notes = store._notes || {};

  var bar = document.createElement('div');
  bar.id = 'ed-bar';
  bar.innerHTML = '<div class="in"><span><strong>Režim úprav</strong> – klikněte do textu a pište přímo. Smažete-li celý text, bude označen k vyřazení. <span id="ed-n"></span></span>' +
    '<span style="display:flex;gap:8px;flex-wrap:wrap"><button class="g" id="ed-note">Poznámka ke stránce</button><button class="s" id="ed-show">Zobrazit a odeslat změny</button><button class="g" id="ed-reset">Zrušit vše</button></span></div>';
  document.body.appendChild(bar);

  var modal = document.createElement('div');
  modal.id = 'ed-modal';
  modal.innerHTML = '<div class="box"><div class="hd"><strong>Vaše změny ze všech stránek</strong><button id="ed-close">Zavřít</button></div>' +
    '<textarea id="ed-out" readonly></textarea>' +
    '<div class="ft"><span>Text zkopírujte a pošlete e-mailem, nebo si ho stáhněte jako soubor.</span><span style="display:flex;gap:8px"><button id="ed-copy">Zkopírovat</button><button id="ed-dl">Stáhnout .txt</button></span></div></div>';
  document.body.appendChild(modal);

  function total() {
    var n = 0;
    Object.keys(store).forEach(function (p) { if (p !== '_notes') n += Object.keys(store[p]).length; });
    Object.keys(store._notes).forEach(function (p) { if (store._notes[p]) n++; });
    return n;
  }
  function refresh() { document.getElementById('ed-n').textContent = total() ? '(změn celkem: ' + total() + ')' : ''; }
  refresh();

  function report() {
    var out = 'ÚPRAVY TEXTŮ – web KLIMED\n' + new Date().toLocaleString('cs-CZ') + '\n';
    Object.keys(store).forEach(function (p) {
      if (p === '_notes') return;
      var items = store[p], keys = Object.keys(items).sort(function (a, b) { return a - b; });
      var note = store._notes[p];
      if (!keys.length && !note) return;
      out += '\n==============================\nSTRÁNKA: ' + (PAGES[p] || p) + '\n==============================\n';
      if (note) out += '\nPOZNÁMKA KE STRÁNCE:\n' + note + '\n';
      keys.forEach(function (k) {
        var it = items[k];
        out += '\n' + (it.sec ? '[sekce: ' + it.sec + ']\n' : '') + 'PŮVODNĚ: ' + it.orig + '\n' + (it.now === '' ? 'NOVĚ:    >>> VYŘADIT <<<' : 'NOVĚ:    ' + it.now) + '\n';
      });
    });
    return out;
  }

  document.getElementById('ed-show').onclick = function () { document.getElementById('ed-out').value = report(); modal.style.display = 'flex'; };
  document.getElementById('ed-close').onclick = function () { modal.style.display = 'none'; };
  document.getElementById('ed-copy').onclick = function () {
    var t = document.getElementById('ed-out'); t.select();
    try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); }
    this.textContent = 'Zkopírováno ✓';
  };
  document.getElementById('ed-dl').onclick = function () {
    var b = new Blob([report()], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'KLIMED-upravy-textu.txt'; a.click();
  };
  document.getElementById('ed-note').onclick = function () {
    var cur = store._notes[path] || '';
    var t = prompt('Poznámka ke stránce „' + pageName + '“ (např. co doplnit, co přesunout):', cur);
    if (t !== null) { store._notes[path] = t.trim(); save(); refresh(); }
  };
  document.getElementById('ed-reset').onclick = function () {
    if (confirm('Opravdu smazat všechny vaše změny na všech stránkách?')) { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); }
  };
})();
