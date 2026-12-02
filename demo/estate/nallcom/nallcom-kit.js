/* Nallcom theme: Dark / Light. Default Dark, choice remembered in this browser. */
(function () {
  var KEY = 'nallcom-theme', root = document.documentElement;
  function read() { try { var t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; } }
  function apply(t) { t = 'light'; root.setAttribute('data-theme', t); root.style.colorScheme = t; }
  var cur = 'light'; /* Nallcom: vetëm tema e bardhë */
  apply(cur);
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
  var api = {
    get: function () { return cur; },
    set: function (t) {
      cur = 'light'; apply(cur);
      try { localStorage.setItem(KEY, cur); } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('nallcom-theme', { detail: cur })); } catch (e) {}
    },
    toggle: function () { api.set(cur === 'dark' ? 'light' : 'dark'); },
    button: function (extra) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'nc-theme-toggle' + (extra ? ' ' + extra : '');
      b.setAttribute('aria-label', 'Ndrysho temën: Dark ose Light'); b.title = 'Dark / Light';
      b.innerHTML = '<span class="nc-t-d">' + MOON + '<b>Dark</b></span><span class="nc-t-l">' + SUN + '<b>Light</b></span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); api.toggle(); });
      return b;
    }
  };
  window.NallcomTheme = api;
  // Keep a toggle inside the first visible target from window.NC_TOGGLE (list of {sel, where, cls}).
  // Falls back to a floating pill when no target is on screen.
  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  var floatBtn = null, busy = false;
  function ensure() {
    if (busy || !document.body) return; busy = true;
    try {
      var targets = window.NC_TOGGLE || [], placed = false;
      for (var i = 0; i < targets.length && !placed; i++) {
        var t = targets[i], els = document.querySelectorAll(t.sel);
        for (var j = 0; j < els.length; j++) {
          var el = els[j];
          if (!visible(el)) continue;
          if (!(el.__ncT && el.__ncT.isConnected)) {
            var b = api.button(t.cls || ''); el.__ncT = b;
            if (t.where === 'prepend') el.insertBefore(b, el.firstChild);
            else if (t.where === 'before') el.parentNode.insertBefore(b, el);
            else if (t.where === 'after') el.parentNode.insertBefore(b, el.nextSibling);
            else el.appendChild(b);
          }
          placed = true; break;
        }
      }
      var anyInline = document.querySelector('.nc-theme-toggle:not(.nc-float)');
      if (anyInline && !visible(anyInline)) anyInline = null;
      if (!placed && !anyInline && window.NC_TOGGLE_FLOAT !== false) {
        if (!floatBtn) floatBtn = api.button('nc-float');
        if (!floatBtn.isConnected) document.body.appendChild(floatBtn);
      } else if (floatBtn && floatBtn.isConnected) floatBtn.remove();
    } finally { busy = false; }
  }
  var pend = 0;
  function schedule() { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; ensure(); }); }
  function start() { ensure(); new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] }); window.addEventListener('resize', schedule); }
  /* butoni i temës është çaktivizuar: vetëm Light */
  
})();
