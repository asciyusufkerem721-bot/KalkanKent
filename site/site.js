// Tanıtım sitesi: mobil menü aç/kapat (başka betik yok)
(function () {
  var b = document.getElementById('navToggle'), l = document.getElementById('navLinks');
  if (!b || !l) return;
  b.addEventListener('click', function () { var open = l.classList.toggle('open'); b.setAttribute('aria-expanded', String(open)); });
  l.addEventListener('click', function (e) { if (e.target.tagName === 'A') { l.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
})();
