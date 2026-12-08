/* Pás s logy pojišťoven – každé logo se posouvá samostatně (spolehlivé i na iPhonu/iPadu). */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SPEED = 45; // px za sekundu

  function setup(box) {
    var ul = box.querySelector('ul');
    if (!ul) return;
    if (!box._src) {
      box._src = [].slice.call(ul.children).filter(function (li) { return !li.hasAttribute('aria-hidden'); })
        .map(function (li) { return li.cloneNode(true); });
    }
    if (box._raf) cancelAnimationFrame(box._raf);
    ul.className = '';
    ul.removeAttribute('style');
    ul.innerHTML = '';
    ul.style.cssText = 'position:relative;display:block;margin:0;padding:0;width:100%;list-style:none;animation:none;transform:none';
    box._src.forEach(function (li) { ul.appendChild(li.cloneNode(true)); });

    var items = [].slice.call(ul.children);
    var h = 0, setW = 0, maxW = 0;
    items.forEach(function (li) {
      li.style.cssText += ';display:inline-block;vertical-align:middle';
      h = Math.max(h, li.offsetHeight);
      setW += li.offsetWidth;
      maxW = Math.max(maxW, li.offsetWidth);
    });
    if (!setW) return;
    var boxW = box.clientWidth || window.innerWidth;
    var copies = Math.max(2, Math.ceil((boxW + maxW) / setW) + 1);
    for (var c = 1; c < copies; c++) {
      box._src.forEach(function (li) {
        var k = li.cloneNode(true);
        k.setAttribute('aria-hidden', 'true');
        k.style.cssText += ';display:inline-block;vertical-align:middle';
        ul.appendChild(k);
      });
    }
    items = [].slice.call(ul.children);
    var x = 0, pos = [], ws = [];
    items.forEach(function (li) {
      var w = li.offsetWidth;
      ws.push(w); pos.push(x); x += w;
    });
    var total = x;
    ul.style.height = h + 'px';
    items.forEach(function (li, i) {
      li.style.position = 'absolute';
      li.style.left = '0';
      li.style.top = '0';
      li.style.height = h + 'px';
      li.style.display = 'flex';
      li.style.alignItems = 'center';
      li.style.willChange = 'transform';
      li.style.transform = 'translate3d(' + pos[i] + 'px,0,0)';
    });

    var paused = false, last = null;
    box.onmouseenter = function () { paused = true; };
    box.onmouseleave = function () { paused = false; };
    function tick(t) {
      if (last === null) last = t;
      var dt = Math.min((t - last) / 1000, 0.1);
      last = t;
      if (!paused) {
        for (var i = 0; i < items.length; i++) {
          pos[i] -= SPEED * dt;
          if (pos[i] + ws[i] < 0) pos[i] += total;
          items[i].style.transform = 'translate3d(' + pos[i].toFixed(2) + 'px,0,0)';
        }
      }
      box._raf = requestAnimationFrame(tick);
    }
    box._raf = requestAnimationFrame(tick);
  }

  function all() { [].forEach.call(document.querySelectorAll('[data-marq]'), setup); }
  if (document.readyState === 'complete') all(); else window.addEventListener('load', all);
  var rt, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt); rt = setTimeout(all, 250);
  });
})();
