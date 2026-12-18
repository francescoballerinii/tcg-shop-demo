/* Pakkizo — piccoli comportamenti dell'interfaccia, senza librerie. */
(function () {
  'use strict';
  var demo = document.body.dataset.demo === '1';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  function normalizza(t) {
    return (t || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function numero(t) {
    if (t === null || t === undefined) return NaN;
    var s = String(t).replace(/[^\d,.\-]/g, '');
    if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) {
      s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (s.indexOf(',') >= 0) s = s.replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return parseFloat(s);
  }
  function euro(v, valuta) {
    if (isNaN(v)) return '—';
    var dec = valuta === 'JPY' ? 0 : 2;
    var t = v.toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return valuta && valuta !== 'EUR' ? t + ' ' + valuta : t + ' €';
  }
  function esc(t) {
    return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function icona(n, cls) { return '<svg class="i ' + (cls || '') + '"><use href="#i-' + n + '"/></svg>'; }
  function csrf() { var m = document.cookie.match(/csrftoken=([^;]+)/); return m ? m[1] : ''; }

  /* ---------- Toast ---------- */
  var toastT;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3800);
  }
  window.toast = toast;
  var MSG_DEMO = 'Nella demo non si salva nulla: questa funzione è attiva nella versione installata.';

  /* ---------- Fogli (menu dal basso / pop-up) ---------- */
  function chiudiFogli() { $$('.foglio').forEach(function (f) { f.hidden = true; }); }
  document.addEventListener('click', function (e) {
    var apri = e.target.closest('[data-apri]');
    if (apri) { var f = document.getElementById(apri.dataset.apri); if (f) { f.hidden = false; var a = $('a, button.voce', f); if (a) a.focus({ preventScroll: true }); } return; }
    if (e.target.closest('[data-chiudi-foglio]') || e.target.classList.contains('foglio')) { chiudiFogli(); return; }
    var ch = e.target.closest('[data-chiudi]');
    if (ch) { ch.closest('.avviso').remove(); return; }
    var off = e.target.closest('a[data-demo-off]');
    if (off) { e.preventDefault(); toast(MSG_DEMO); return; }
    var riga = e.target.closest('[data-href]');
    if (riga && !e.target.closest('a, button, input, select, label, textarea')) {
      if (e.metaKey || e.ctrlKey) window.open(riga.dataset.href); else window.location = riga.dataset.href;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') chiudiFogli();
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      var c = $('[data-filtro-testo]') || $('[data-cerca-globale]');
      if (c) { e.preventDefault(); c.focus(); c.select(); }
    }
  });

  /* Finestra «motivo» per annulli e prezzi sotto il minimo */
  function chiediMotivo(titolo, cb) {
    var d = document.createElement('dialog');
    d.className = 'dialogo';
    d.innerHTML = '<form method="dialog"><h2>' + esc(titolo) + '</h2><label class="etichetta" for="motivo-dlg">Motivo <span class="muted small">(obbligatorio)</span></label>' +
      '<input class="input" id="motivo-dlg" maxlength="200" autocomplete="off" required><div class="azioni-dlg"><button class="btn piatto" value="no">Indietro</button><button class="btn primario" value="ok">Conferma</button></div></form>';
    document.body.appendChild(d);
    var inp = $('input', d);
    d.addEventListener('close', function () { var v = inp.value.trim(); var ok = d.returnValue === 'ok' && v; d.remove(); if (ok) cb(v); });
    $('form', d).addEventListener('submit', function (e) { if (e.submitter && e.submitter.value === 'ok' && !inp.value.trim()) { e.preventDefault(); inp.focus(); } });
    d.showModal(); inp.focus();
  }
  window.chiediMotivo = chiediMotivo;

  /* Conferme, doppio invio e demo sui moduli */
  var inviando = false;
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.method === 'dialog') return;
    if (f.dataset.motivo !== undefined && f.elements.motivo && !f.elements.motivo.value) {
      e.preventDefault();
      if (demo) { toast(MSG_DEMO); return; }
      chiediMotivo(f.dataset.motivo, function (v) { f.elements.motivo.value = v; f.requestSubmit ? f.requestSubmit() : f.submit(); });
      return;
    }
    if (f.dataset.conferma && !window.confirm(f.dataset.conferma)) { e.preventDefault(); return; }
    if (demo && f.getAttribute('role') !== 'search') { e.preventDefault(); toast(MSG_DEMO); return; }
    if (f.dataset.inviato) { e.preventDefault(); return; }  // secondo clic mentre il primo è in viaggio
    if (!f.dataset.nonBloccare && f.method.toLowerCase() === 'post') {
      f.dataset.inviato = '1'; inviando = true;
      var b = e.submitter || f.querySelector('button[type=submit], button:not([type])');
      setTimeout(function () { $$('button', f).forEach(function (x) { if (!x.type || x.type === 'submit') x.disabled = true; }); if (b) b.setAttribute('aria-busy', 'true'); }, 0);
    }
  });
  // Tornando indietro con la cache del browser i pulsanti devono tornare attivi.
  window.addEventListener('pageshow', function () { inviando = false; $$('form[data-inviato]').forEach(function (f) { delete f.dataset.inviato; $$('button[aria-busy]', f).forEach(function (b) { b.removeAttribute('aria-busy'); }); $$('button', f).forEach(function (b) { b.disabled = false; }); }); });
  // Chiedi conferma all'uscita solo se il modulo è stato davvero modificato.
  $$('form[data-sporco]').forEach(function (f) {
    var iniziale = null;
    var stato = function () { return new URLSearchParams(new FormData(f)).toString(); };
    setTimeout(function () { iniziale = stato(); }, 0);
    window.addEventListener('beforeunload', function (e) {
      if (inviando || demo || iniziale === null || stato() === iniziale) return;
      e.preventDefault(); e.returnValue = '';
    });
  });
  // Nella demo la ricerca in alto filtra la lista dei prodotti statica.
  if (demo) {
    var fc = $('form.cerca');
    if (fc) fc.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = $('input', fc).value;
      var dest = (document.querySelector('.side a[href*="prodotti"]') || {}).getAttribute ? document.querySelector('.side a[href*="prodotti"]').getAttribute('href') : 'prodotti.html';
      window.location = dest + '?q=' + encodeURIComponent(q);
    });
  }

  /* ---------- Grafici larghi su telefono: si parte dai dati più recenti ---------- */
  $$('.tw > .chart').forEach(function (c) { var tw = c.parentNode; if (tw.scrollWidth > tw.clientWidth) tw.scrollLeft = tw.scrollWidth; });

  /* ---------- Avvisi che spariscono da soli ---------- */
  $$('.avviso.success').forEach(function (a) { setTimeout(function () { a.style.transition = 'opacity .4s'; a.style.opacity = '0'; setTimeout(function () { a.remove(); }, 400); }, 7000); });

  /* ---------- Lista prodotti: filtri istantanei, ordinamento, stato nell'indirizzo ---------- */
  var lista = $('[data-lista-prodotti]');
  if (lista) {
    var contenitore = $('.lista-p', lista);
    var elementi = $$('[data-p]', lista);
    var originale = elementi.slice();
    var testo = $('[data-filtro-testo]');
    var selGioco = $('[data-filtro-gioco]');
    var selLingua = $('[data-filtro-lingua]');
    var chips = $$('[data-filtro]');
    var conta = $('[data-conta]');
    var azzera = $('[data-azzera]');
    var vuoto = $('[data-vuoto]');
    var par = new URLSearchParams(location.search);
    var filtro = par.get('filtro') || (par.get('q') ? 'tutti' : 'attivi');
    var ord = par.get('ord') || '';   // es. "prezzo" (crescente) o "-prezzo" (decrescente)
    if (par.get('q') && testo) testo.value = par.get('q');
    if (par.get('gioco') && selGioco) selGioco.value = par.get('gioco');
    if (par.get('lingua') && selLingua) selLingua.value = par.get('lingua');
    var valore = function (el, k) {
      var v = el.dataset[k];
      if (k === 'nome') return v || '';
      return v === '' || v === undefined ? NaN : parseFloat(String(v).replace(',', '.'));
    };
    var ordina = function () {
      if (!contenitore) return;
      var k = ord.replace('-', ''), giu = ord.charAt(0) === '-';
      var arr = originale.slice();
      if (k) arr.sort(function (a, b) {
        var x = valore(a, k), y = valore(b, k);
        if (k !== 'nome') {   // i valori mancanti vanno sempre in fondo
          if (isNaN(x) && isNaN(y)) return 0;
          if (isNaN(x)) return 1;
          if (isNaN(y)) return -1;
          return giu ? y - x : x - y;
        }
        return giu ? y.localeCompare(x, 'it') : x.localeCompare(y, 'it');
      });
      arr.forEach(function (el) { contenitore.appendChild(el); });
      $$('[data-ordina]', lista).forEach(function (b) {
        var mia = b.dataset.ordina === k;
        b.parentNode.setAttribute('aria-sort', mia ? (giu ? 'descending' : 'ascending') : 'none');
      });
    };
    var statoFiltri = $('[data-filtri-attivi]');
    var applica = function () {
      var parole = normalizza(testo ? testo.value : '').split(/\s+/).filter(Boolean);
      var g = selGioco ? selGioco.value : '', l = selLingua ? selLingua.value : '';
      var n = 0;
      elementi.forEach(function (el) {
        var d = el.dataset, ok = true;
        if (filtro !== 'tutti' && (d.stati || '').split(' ').indexOf(filtro) < 0) ok = false;
        if (ok && g && d.gioco !== g) ok = false;
        if (ok && l && d.lingua !== l) ok = false;
        if (ok && parole.length) { var t = d.testo; ok = parole.every(function (p) { return t.indexOf(p) >= 0; }); }
        el.hidden = !ok;
        if (ok) n++;
      });
      if (conta) conta.textContent = (n === 1 ? '1 prodotto' : n + ' prodotti') + ' di ' + elementi.length;
      if (vuoto) vuoto.hidden = n > 0;
      var sporco = filtro !== 'attivi' || g || l || (testo && testo.value) || ord;
      if (azzera) azzera.hidden = !sporco;
      if (statoFiltri) {
        var scelto = chips.find(function (b) { return b.dataset.filtro === filtro; });
        var etichette = [scelto && scelto.firstChild.textContent.trim(),
          g && selGioco.selectedOptions[0].textContent, l && selLingua.selectedOptions[0].textContent];
        statoFiltri.textContent = ' · ' + etichette.filter(Boolean).join(' · ');
      }
      chips.forEach(function (c) {
        var on = c.dataset.filtro === filtro;
        c.classList.toggle('on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (history.replaceState) {   // i filtri restano se torni indietro dalla scheda prodotto
        var u = new URL(location.href);
        [['q', testo && testo.value], ['filtro', filtro !== 'attivi' && filtro], ['gioco', g], ['lingua', l], ['ord', ord]].forEach(function (kv) {
          if (kv[1]) u.searchParams.set(kv[0], kv[1]); else u.searchParams.delete(kv[0]);
        });
        history.replaceState(null, '', u);
      }
    };
    chips.forEach(function (c) { c.addEventListener('click', function () { filtro = c.dataset.filtro; applica(); }); });
    [testo, selGioco, selLingua].forEach(function (x) { if (x) x.addEventListener('input', applica); });
    $$('[data-ordina]', lista).forEach(function (b) {
      b.addEventListener('click', function () {
        // Primo clic: nome A→Z, numeri dal più alto. Secondo: al contrario. Terzo: ordine iniziale.
        var k = b.dataset.ordina;
        var primo = k === 'nome' ? k : '-' + k;
        var secondo = k === 'nome' ? '-' + k : k;
        ord = ord === primo ? secondo : (ord === secondo ? '' : primo);
        ordina(); applica();
      });
    });
    if (azzera) azzera.addEventListener('click', function () {
      filtro = 'attivi'; ord = '';
      if (testo) testo.value = '';
      if (selGioco) selGioco.value = '';
      if (selLingua) selLingua.value = '';
      ordina(); applica();
      if (testo) testo.focus();
    });
    var glob = $('[data-cerca-globale]');
    if (glob && testo) {
      glob.value = '';
      glob.closest('form').addEventListener('submit', function (e) { e.preventDefault(); testo.value = glob.value; filtro = 'tutti'; applica(); testo.focus(); });
    }
    ordina(); applica();
  }

  /* ---------- Impostazioni: una sezione alla volta, quella aperta si illumina ---------- */
  var impo = $('.impo');
  if (impo) {
    var voci = $$('.impo-menu a', impo);
    var sezioni = $$('section.blocco[id]', impo);
    var apri = function (id, scorri) {
      if (!sezioni.some(function (x) { return x.id === id; })) id = sezioni[0].id;
      sezioni.forEach(function (x) { x.hidden = x.id !== id; });
      voci.forEach(function (v) {
        var on = v.getAttribute('href') === '#' + id;
        v.classList.toggle('on', on);
        if (on) { v.setAttribute('aria-current', 'page'); if (v.scrollIntoView && v.parentNode.scrollWidth > v.parentNode.clientWidth) v.parentNode.scrollLeft = v.offsetLeft - 16; }
        else v.removeAttribute('aria-current');
      });
      if (scorri) window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    voci.forEach(function (v) {
      v.addEventListener('click', function (e) {
        e.preventDefault();
        var id = v.getAttribute('href').slice(1);
        history.replaceState(null, '', '#' + id);
        apri(id, true);
      });
    });
    var conErrore = $('.ha-errore', impo);
    var iniziale = conErrore ? conErrore.closest('section.blocco[id]').id : location.hash.slice(1);
    apri(iniziale, false);
    if (location.hash) { window.scrollTo(0, 0); window.addEventListener('load', function () { setTimeout(function () { window.scrollTo(0, 0); }, 0); }); }
    window.addEventListener('hashchange', function () { apri(location.hash.slice(1), true); });
  }

  /* ---------- Schede (tab) generiche ---------- */
  // Solo i filtri a chip (data-tabs="id-lista"); le schede accessibili role=tablist hanno il loro codice.
  $$('[data-tabs]:not([role=tablist])').forEach(function (gruppo) {
    var cont = document.getElementById(gruppo.dataset.tabs);
    var bottoni = $$('[data-tab]', gruppo);
    if (!cont || !bottoni.length) return;
    var vai = function (nome) {
      bottoni.forEach(function (b) { b.classList.toggle('on', b.dataset.tab === nome); });
      var visti = 0;
      $$('[data-gruppi]', cont).forEach(function (el) { var ok = nome === 'tutti' || el.dataset.gruppi.split(' ').indexOf(nome) >= 0; el.hidden = !ok; visti += ok; });
      var v = $('[data-vuoto]', cont); if (v) v.hidden = visti > 0;
    };
    bottoni.forEach(function (b) { b.addEventListener('click', function () { vai(b.dataset.tab); }); });
    vai((bottoni.filter(function (b) { return b.classList.contains('on'); })[0] || bottoni[0]).dataset.tab);
  });

  /* ---------- Selettore di prodotto con ricerca ---------- */
  var PRODOTTI = null;
  function prodotti() {
    if (!PRODOTTI) { var s = document.getElementById('dati-prodotti'); PRODOTTI = s ? JSON.parse(s.textContent) : []; PRODOTTI.forEach(function (p) { p._n = normalizza(p.t + ' ' + p.sku); }); }
    return PRODOTTI;
  }
  function Picker(contenitore, opzioni) {
    // contenitore: elemento vuoto; opzioni: {valore, onScelta, crea, placeholder}
    var self = this;
    this.el = contenitore;
    this.opz = opzioni || {};
    this.render = function (p) {
      self.scelto = p || null;
      if (p) {
        contenitore.innerHTML = '<div class="scelto"><div class="x">' + esc(p.t) + '<small>' + (p.sku ? 'SKU ' + esc(p.sku) + ' · ' : '') + (p.qta !== undefined ? p.qta + ' in magazzino' : '') + '</small></div><button type="button" class="btn piccolo piatto">Cambia</button></div>';
        $('button', contenitore).addEventListener('click', function () { self.render(null); var i = $('input', contenitore); if (i) i.focus(); if (self.opz.onScelta) self.opz.onScelta(null); });
      } else {
        contenitore.innerHTML = '<div class="picker"><input type="text" class="input" autocomplete="off" placeholder="' + esc(self.opz.placeholder || 'Scrivi per cercare il prodotto…') + '"><div class="picker-lista" hidden></div></div>';
        var inp = $('input', contenitore), box = $('.picker-lista', contenitore), att = -1, trovati = [];
        var mostra = function () {
          var parole = normalizza(inp.value).split(/\s+/).filter(Boolean);
          trovati = prodotti().filter(function (p) { return parole.every(function (w) { return p._n.indexOf(w) >= 0; }); }).slice(0, 40);
          var h = trovati.map(function (p, i) { return '<button type="button" data-i="' + i + '"><span class="x">' + esc(p.t) + '<br><small>' + (p.sku ? 'SKU ' + esc(p.sku) + ' · ' : '') + p.qta + ' in magazzino' + (p.attivo ? '' : ' · non in vendita') + '</small></span></button>'; }).join('');
          if (!trovati.length) h = '<div class="niente">' + (inp.value ? 'Nessun prodotto trovato.' : 'Nessun prodotto: creane uno.') + '</div>';
          if (self.opz.crea && inp.value.trim()) h += '<button type="button" class="nuovo" data-crea="1">' + icona('piu', 's') + ' Crea «' + esc(inp.value.trim()) + '» come nuovo prodotto</button>';
          box.innerHTML = h; box.hidden = false; att = -1;
        };
        var scegli = function (p) { box.hidden = true; self.render(p); if (self.opz.onScelta) self.opz.onScelta(p); };
        var crea = function () {
          var nome = inp.value.trim();
          if (demo) { toast(MSG_DEMO); return; }
          fetch(self.opz.crea, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf() }, credentials: 'same-origin', body: JSON.stringify(Object.assign({ nome: nome }, self.opz.predefiniti ? self.opz.predefiniti() : {})) })
            .then(function (r) { return r.json(); })
            .then(function (p) { if (p.errore) { toast(p.errore); return; } p._n = normalizza(p.t); prodotti().push(p); scegli(p); toast('Prodotto «' + nome + '» creato. Potrai completarlo dopo.'); });
        };
        inp.addEventListener('input', mostra);
        inp.addEventListener('focus', mostra);
        inp.addEventListener('blur', function () { setTimeout(function () { box.hidden = true; }, 180); });
        inp.addEventListener('keydown', function (e) {
          var bs = $$('button', box);
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); att = Math.max(0, Math.min(bs.length - 1, att + (e.key === 'ArrowDown' ? 1 : -1))); bs.forEach(function (b, i) { b.classList.toggle('att', i === att); }); if (bs[att]) bs[att].scrollIntoView({ block: 'nearest' }); }
          if (e.key === 'Enter') { e.preventDefault(); var b = bs[att >= 0 ? att : 0]; if (b) b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }
        });
        box.addEventListener('mousedown', function (e) {
          var b = e.target.closest('button'); if (!b) return; e.preventDefault();
          if (b.dataset.crea) crea(); else scegli(trovati[+b.dataset.i]);
        });
      }
    };
    var iniziale = this.opz.valore ? prodotti().filter(function (p) { return String(p.id) === String(self.opz.valore); })[0] : null;
    this.render(iniziale);
  }

  /* ---------- Modulo vendita: più carte, canale, spedizione e riepilogo ---------- */
  var mv = $('[data-modulo-vendita]');
  if (mv) {
    var dv = JSON.parse(document.getElementById('dati-vendita').textContent);
    PRODOTTI = dv.prodotti; PRODOTTI.forEach(function (p) { p._n = normalizza(p.t + ' ' + p.sku); });
    var contV = $('[data-righe]', mv);
    var valoreRadio = function (nome) { var r = $('input[name=' + nome + ']:checked', mv); return r ? r.value : ''; };
    var campo = function (nome) { return $('[name=' + nome + ']', mv); };
    var importo = function (nome) { var x = numero((campo(nome) || {}).value); return isNaN(x) ? 0 : x; };
    var costoDi = function (id) { var p = prodotti().filter(function (x) { return String(x.id) === String(id); })[0]; return p && p.costo !== '' && p.costo !== undefined ? numero(p.costo) : NaN; };
    var ricalcolaV = function () {
      var canaleV = valoreRadio('canale'), suTikTok = dv.tiktok.indexOf(canaleV) >= 0, spedisce = !suTikTok && valoreRadio('consegna') === 'spedizione';
      $$('[data-solo-tiktok]', mv).forEach(function (el) { el.hidden = !suTikTok; });
      $$('[data-no-tiktok]', mv).forEach(function (el) { el.hidden = suTikTok; });
      $$('[data-solo-spedizione]', mv).forEach(function (el) { el.hidden = !spedisce; });
      var merce = 0, costo = 0, costoNoto = true, righeOk = 0;
      // Stock: le righe con lo stesso prodotto si sommano (2 + 3 dello stesso SKU = 5).
      var chiesti = {};
      $$('.riga-o', contV).forEach(function (r) {
        var id = $('input[name=riga_prodotto]', r).value, q = parseInt($('.q input', r).value || '0', 10);
        if (id && q > 0) chiesti[id] = (chiesti[id] || 0) + q;
      });
      var problemi = [];
      $$('.riga-o', contV).forEach(function (r) {
        var id = $('input[name=riga_prodotto]', r).value, d = $('[data-disp]', r), qi = $('.q input', r);
        var p = id ? prodotti().filter(function (x) { return String(x.id) === String(id); })[0] : null;
        if (!p) { d.textContent = ''; d.className = 'disp'; qi.removeAttribute('aria-invalid'); return; }
        var disp = Math.max(0, (p.qta || 0) + ((dv.gia || {})[id] || 0)), tot = chiesti[id] || 0, troppi = tot > disp;
        d.textContent = (troppi ? 'Solo ' + disp + ' disponibil' + (disp === 1 ? 'e' : 'i') : disp + ' disponibil' + (disp === 1 ? 'e' : 'i')) +
          (troppi && tot !== parseInt(qi.value || '0', 10) ? ' (' + tot + ' su più righe)' : '');
        d.className = 'disp' + (troppi ? ' neg' : '');
        if (troppi) { qi.setAttribute('aria-invalid', 'true'); if (problemi.indexOf(p.t) < 0) problemi.push(p.t + ': chiedi ' + tot + ', disponibili ' + disp); }
        else qi.removeAttribute('aria-invalid');
      });
      var eb = $('[data-errore-stock]', mv);
      eb.hidden = !problemi.length;
      eb.textContent = problemi.length ? 'Non ci sono abbastanza pezzi. ' + problemi.join(' · ') + '. Correggi le quantità o il conteggio del magazzino.' : '';
      $$('.barra-salva button', mv).forEach(function (b) { b.disabled = problemi.length > 0; });
      $$('.riga-o', contV).forEach(function (r) {
        var q = parseInt($('.q input', r).value || '0', 10), p = numero($('.pr input', r).value), id = $('input[name=riga_prodotto]', r).value;
        var t = q && !isNaN(p) ? q * p : NaN;
        $('.tot', r).textContent = isNaN(t) ? '' : euro(t);
        if (!isNaN(t) && id) { merce += t; righeOk++; var c = costoDi(id); if (isNaN(c)) costoNoto = false; else costo += c * q; }
      });
      var pc = numero(dv.percentuali[canaleV]) || 0;
      var scritte = suTikTok ? NaN : numero(campo('commissioni_manuali').value);
      var comm = !isNaN(scritte) ? scritte : merce * pc / 100;
      var spIn = spedisce ? importo('spedizione_incassata') : 0, spOut = spedisce ? importo('spedizione_pagata') : 0, altre = suTikTok ? 0 : importo('altre_spese');
      var netto = merce + spIn - comm - spOut - altre;
      campo('commissioni_manuali').placeholder = pc ? 'Automatiche: ' + String(pc).replace('.', ',') + '%' : 'Nessuna';
      $('[data-t=merce]', mv).textContent = righeOk ? euro(merce) : '—';
      $('[data-t=comm-et]', mv).textContent = '− Commissioni' + (isNaN(scritte) && pc ? ' (circa ' + String(pc).replace('.', ',') + '%)' : '');
      $('[data-t=comm]', mv).textContent = righeOk ? euro(comm) : '—';
      [['sped-in', spIn], ['sped-out', spOut], ['altre', altre]].forEach(function (x) { $('[data-r=' + x[0] + ']', mv).hidden = !x[1]; $('[data-t=' + x[0] + ']', mv).textContent = euro(x[1]); });
      $('[data-t=netto]', mv).textContent = righeOk ? euro(netto) : '—';
      $('[data-t=costo]', mv).textContent = righeOk && costoNoto ? euro(costo) : (righeOk ? 'non noto per tutte' : '—');
      var mg = $('[data-t=margine]', mv);
      mg.textContent = righeOk && costoNoto ? euro(netto - costo) : '—';
      mg.className = righeOk && costoNoto ? (netto - costo >= 0 ? 'pos' : 'neg') : '';
    };
    var aggiungiV = function (r) {
      var d = document.createElement('div');
      d.className = 'riga-o';
      d.innerHTML = '<div class="scelto-wrap"></div><input type="hidden" name="riga_prodotto">' +
        '<div class="q"><input class="input" name="riga_quantita" inputmode="numeric" placeholder="Pezzi" aria-label="Pezzi" value="' + esc(r ? r.q : 1) + '"><small class="disp" data-disp aria-live="polite"></small></div>' +
        '<div class="pr con-unita"><input class="input" name="riga_prezzo" inputmode="decimal" placeholder="Prezzo" aria-label="Prezzo a pezzo" value="' + esc(r && r.prezzo ? String(r.prezzo).replace(/\.0+$/, '').replace('.', ',') : '') + '"><span class="u">€</span></div>' +
        '<div class="tot"></div><button type="button" class="btn icona piatto rimuovi" aria-label="Togli riga">' + icona('cestino') + '</button>';
      contV.appendChild(d);
      var h = $('input[name=riga_prodotto]', d), pr = $('.pr input', d);
      h.value = r ? r.id : '';
      if (r && !prodotti().some(function (p) { return String(p.id) === String(r.id); })) prodotti().push({ id: r.id, t: r.t, sku: '', qta: 0, _n: normalizza(r.t) });
      new Picker($('.scelto-wrap', d), {
        valore: r ? r.id : null, crea: mv.dataset.crea, placeholder: 'Cerca la carta o il prodotto…',
        onScelta: function (p) { h.value = p ? p.id : ''; if (p && p.prezzo && !pr.value) pr.value = String(p.prezzo).replace(/\.0+$/, '').replace('.', ','); ricalcolaV(); if (p) pr.focus(); }
      });
      $('.rimuovi', d).addEventListener('click', function () { d.remove(); if (!$('.riga-o', contV)) aggiungiV(); ricalcolaV(); });
      $$('input', d).forEach(function (i) { i.addEventListener('input', ricalcolaV); });
      ricalcolaV();
      return d;
    };
    if (!dv.righe.length) {
      // «Vendi» dalla scheda prodotto: nella demo statica la pagina non sa leggere la query, lo fa qui.
      var pid = new URLSearchParams(location.search).get('prodotto');
      var pp = pid ? prodotti().filter(function (x) { return String(x.id) === pid; })[0] : null;
      if (pp) dv.righe = [{ id: pp.id, t: pp.t, q: 1, prezzo: pp.prezzo }];
    }
    (dv.righe.length ? dv.righe : [null]).forEach(aggiungiV);
    $('[data-aggiungi-riga]', mv).addEventListener('click', function () { aggiungiV(); });
    $$('input, select', mv).forEach(function (i) { i.addEventListener('input', ricalcolaV); i.addEventListener('change', ricalcolaV); });
    ricalcolaV();
  }

  /* ---------- Modulo ordine: righe dinamiche e totali ---------- */
  var mo = $('[data-modulo-ordine]');
  if (mo) {
    var dati = JSON.parse(document.getElementById('dati-ordine').textContent);
    PRODOTTI = dati.prodotti; PRODOTTI.forEach(function (p) { p._n = normalizza(p.t + ' ' + p.sku); });
    var cont = $('[data-righe]', mo), selF = $('select[name=fornitore]', mo), cambio = $('input[name=cambio]', mo);
    var valuta = function () { var f = dati.fornitori[selF.value]; return f ? f.valuta : 'EUR'; };
    var spese = ['spedizione_eur', 'dogana_eur', 'iva_eur', 'altre_spese_eur'].map(function (n) { return $('input[name=' + n + ']', mo); });
    var ricalcola = function () {
      var v = valuta(), merce = 0, pezzi = 0;
      $$('.riga-o', cont).forEach(function (r) {
        var q = parseInt($('.q input', r).value || '0', 10), p = numero($('.pr input', r).value);
        var t = q && !isNaN(p) ? q * p : NaN;
        $('.tot', r).textContent = isNaN(t) ? '' : euro(t, v);
        if (!isNaN(t)) { merce += t; pezzi += q; }
        $('.pr .u', r).textContent = v === 'EUR' ? '€' : v;
      });
      var c = numero(cambio.value) || 1, merceEur = v === 'EUR' ? merce : merce / c;
      var sp = spese.reduce(function (a, i) { var x = numero(i.value); return a + (isNaN(x) ? 0 : x); }, 0);
      $('[data-t=pezzi]', mo).textContent = pezzi;
      $('[data-t=merce]', mo).textContent = v === 'EUR' ? euro(merce) : euro(merce, v) + ' = ' + euro(merceEur);
      $('[data-t=spese]', mo).textContent = euro(sp);
      $('[data-t=totale]', mo).textContent = euro(merceEur + sp);
      $('[data-t=medio]', mo).textContent = pezzi ? euro((merceEur + sp) / pezzi) : '—';
      $$('[data-solo-valuta]', mo).forEach(function (el) { el.hidden = v === 'EUR'; });
      $$('[data-valuta]', mo).forEach(function (el) { el.textContent = v; });
      var bce = $('[data-cambio-bce]', mo);
      if (bce) { var x = dati.cambi[v]; bce.hidden = !x; if (x) bce.querySelector('span').textContent = '1 € = ' + Number(x).toLocaleString('it-IT') + ' ' + v; bce.dataset.valore = x || ''; }
    };
    var aggiungi = function (r) {
      var d = document.createElement('div');
      d.className = 'riga-o';
      d.innerHTML = '<div class="scelto-wrap"></div><input type="hidden" name="riga_prodotto">' +
        '<div class="q"><input class="input" name="riga_quantita" inputmode="numeric" placeholder="Pezzi" aria-label="Pezzi" value="' + esc(r ? r.q : 1) + '"></div>' +
        '<div class="pr con-unita"><input class="input" name="riga_prezzo" inputmode="decimal" placeholder="Prezzo" aria-label="Prezzo a pezzo" value="' + esc(r ? String(r.prezzo).replace(/\.0+$/, '').replace('.', ',') : '') + '"><span class="u"></span></div>' +
        '<div class="tot"></div><button type="button" class="btn icona piatto rimuovi" aria-label="Togli riga">' + icona('cestino') + '</button>';
      cont.appendChild(d);
      var h = $('input[name=riga_prodotto]', d);
      h.value = r ? r.id : '';
      if (r && !prodotti().some(function (p) { return String(p.id) === String(r.id); })) prodotti().push({ id: r.id, t: r.t, sku: '', qta: 0, _n: normalizza(r.t) });
      new Picker($('.scelto-wrap', d), {
        valore: r ? r.id : null, crea: mo.dataset.crea, placeholder: 'Cerca o crea il prodotto…',
        predefiniti: function () { return { lingua: mo.dataset.lingua || '' }; },
        onScelta: function (p) { h.value = p ? p.id : ''; if (p) $('.q input', d).focus(); }
      });
      $('.rimuovi', d).addEventListener('click', function () { d.remove(); if (!$('.riga-o', cont)) aggiungi(); ricalcola(); });
      $$('input', d).forEach(function (i) { i.addEventListener('input', ricalcola); });
      ricalcola();
      return d;
    };
    (dati.righe.length ? dati.righe : [null]).forEach(aggiungi);
    $('[data-aggiungi-riga]', mo).addEventListener('click', function () { var d = aggiungi(); var i = $('input', d); if (i) i.focus(); });
    selF.addEventListener('change', function () {
      var f = dati.fornitori[selF.value];
      var cor = $('select[name=corriere]', mo);
      if (f && cor && !cor.value && f.corriere) cor.value = f.corriere;
      if (f && f.valuta === 'EUR') cambio.value = '1';
      else if (f && dati.cambi[f.valuta] && (!cambio.value || cambio.value === '1')) cambio.value = String(dati.cambi[f.valuta]).replace('.', ',');
      ricalcola();
    });
    var bce = $('[data-cambio-bce]', mo);
    if (bce) bce.addEventListener('click', function () { cambio.value = String(bce.dataset.valore).replace('.', ','); ricalcola(); });
    $$('input', mo).forEach(function (i) { i.addEventListener('input', ricalcola); });
    ricalcola();
  }

  /* ---------- Regola di esposizione: mostra "N" solo quando serve ---------- */
  var regole = $$('input[name=regola_esposizione]');
  if (regole.length) {
    var campoN = $('[data-campo=valore_regola]');
    var aggN = function () { var v = (regole.filter(function (r) { return r.checked; })[0] || {}).value; if (campoN) campoN.hidden = !(v === 'massimo' || v === 'tieni'); };
    regole.forEach(function (r) { r.addEventListener('change', aggN); });
    aggN();
  }

  /* ---------- Vendite: filtro per canale ---------- */
  var chipsCanale = $('[data-chips-canale]');
  if (chipsCanale) {
    chipsCanale.addEventListener('click', function (e) {
      var b = e.target.closest('[data-canale]');
      if (!b) return;
      $$('[data-canale]', chipsCanale).forEach(function (c) { c.classList.toggle('on', c === b); });
      var c = b.getAttribute('data-canale');
      $$('tr[data-canale]').forEach(function (r) { r.hidden = !!c && r.getAttribute('data-canale') !== c; });
    });
  }

  /* ---------- Spedizioni: mostra una sola colonna ---------- */
  var chipsCol = $('[data-chips-colonne]');
  if (chipsCol) {
    chipsCol.addEventListener('click', function (e) {
      var b = e.target.closest('[data-col]');
      if (!b) return;
      $$('[data-col]', chipsCol).forEach(function (c) { c.classList.toggle('on', c === b); });
      var c = b.getAttribute('data-col');
      $$('.kanban > [data-col]').forEach(function (col) { col.hidden = !!c && col.getAttribute('data-col') !== c; });
      var k = $('.kanban');
      if (k) k.classList.toggle('una', !!c);
    });
  }

  /* ---------- Modulo prodotto: campi in base al tipo ---------- */
  function mostraFonti() {
    var fonti = $('details#fonti');
    if (fonti && location.hash === '#fonti') fonti.open = true;
  }
  mostraFonti();
  window.addEventListener('hashchange', mostraFonti);
  var modProd = $('[data-modulo-prodotto]');
  if (modProd) {
    var segnaposto = { singola: 'Es. Pikachu, Charizard ex', sigillato: 'Es. Booster box 151, Booster bundle Prismatic', lotto: 'Es. Lotto 50 carte Pokémon giapponesi' };
    var ente = modProd.querySelector('[name=gradazione_ente]');
    var aggiornaTipo = function () {
      var t = (modProd.querySelector('[name=tipo]:checked') || {}).value || 'singola';
      modProd.querySelectorAll('[data-solo]').forEach(function (el) {
        el.hidden = el.getAttribute('data-solo').split(' ').indexOf(t) < 0;
      });
      var voto = modProd.querySelector('[data-campo=gradazione_voto]');
      if (voto && ente) voto.hidden = !ente.value;
      var nome = modProd.querySelector('[name=nome]');
      if (nome) nome.placeholder = segnaposto[t];
    };
    modProd.addEventListener('change', function (e) {
      if (e.target.name === 'tipo' || e.target.name === 'gradazione_ente') aggiornaTipo();
    });
    aggiornaTipo();
  }

  /* ---------- Ricerca nel catalogo Cardmarket ---------- */
  var cm = $('[data-cardmarket]');
  if (cm && $('input[type=search]', cm)) {
    var cmIn = $('input[type=search]', cm), cmRis = $('.cm-risultati', cm), cmId = $('input[name=cardmarket_id]'), cmSel = $('[data-cm-scelto]', cm);
    var timer;
    var cerca = function () {
      var q = cmIn.value.trim();
      if (q.length < 2) { cmRis.hidden = true; return; }
      if (demo) { cmRis.hidden = false; cmRis.innerHTML = '<div class="niente vuoto small">Nella demo la ricerca nel catalogo Cardmarket non è attiva.</div>'; return; }
      var gioco = ($('select[name=gioco]') || {}).value || '';
      fetch(cm.dataset.url + '?gioco=' + encodeURIComponent(gioco) + '&q=' + encodeURIComponent(q), { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          cmRis.hidden = false;
          if (!d.risultati.length) { cmRis.innerHTML = '<div class="vuoto small">Nessun risultato. Prova con meno parole o col nome inglese.</div>'; return; }
          cmRis.innerHTML = d.risultati.map(function (r, i) { return '<button type="button" data-i="' + i + '"><span class="x">' + esc(r.nome) + '<small>' + esc(r.espansione || r.categoria) + ' · ID ' + r.id + '</small></span><strong>' + (r.trend ? euro(+r.trend) : '') + '</strong></button>'; }).join('');
          $$('button', cmRis).forEach(function (b) {
            b.addEventListener('click', function () {
              var r = d.risultati[+b.dataset.i];
              cmId.value = r.id; cmRis.hidden = true; cmIn.value = '';
              cmSel.innerHTML = '<div class="scelto"><div class="x">' + esc(r.nome) + '<small>' + esc(r.espansione) + ' · ID ' + r.id + (r.trend ? ' · trend ' + euro(+r.trend) : '') + '</small></div></div>';
            });
          });
        });
    };
    cmIn.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(cerca, 250); });
    cmIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); cerca(); } });
  }

  /* ---------- Prezzi: selezione in blocco ---------- */
  var mp = $('[data-prezzi-blocco]');
  if (mp && $('[data-scelte]', mp)) {
    var tutte = $('[data-tutte]', mp), caselle = $$('input[name=scegli]', mp), cnt = $('[data-scelte]', mp), btn = $('[data-applica]', mp);
    var comm = numero(mp.dataset.comm) || 0, fisso = numero(mp.dataset.fisso) || 0;
    // Una riga: controlla il prezzo scritto (formato italiano), il minimo e calcola delta e margine.
    var controllaRiga = function (tr) {
      var inp = $('.prezzo-input', tr), mot = $('.motivo-input', tr), avv = $('.avviso-riga', tr), c = $('input[name=scegli]', tr);
      var v = numero(inp.value), min = numero(tr.dataset.minimo), att = numero(tr.dataset.attuale), costo = numero(tr.dataset.costo);
      var err = '', sotto = false;
      // Campo vuoto: nessun errore finché la riga non è spuntata (es. «tieni», senza proposta).
      if (inp.value.trim() === '') { if (c.checked) err = 'Scrivi il nuovo prezzo (es. 12,90)'; }
      else if (isNaN(v) || v <= 0) err = 'Prezzo non valido (es. 12,90)';
      else if (!isNaN(min) && v < min) { sotto = true; if (c.checked && !mot.value.trim()) err = 'Sotto il minimo di ' + euro(min) + ': scrivi il motivo'; }
      mot.hidden = !sotto;
      avv.textContent = err || (sotto ? 'Sotto il minimo di ' + euro(min) : '');
      avv.className = 'avviso-riga' + (err ? ' neg' : sotto ? ' warn' : '');
      inp.setAttribute('aria-invalid', err && c.checked ? 'true' : 'false');
      var d = $('[data-delta]', tr), m = $('[data-margine]', tr);
      d.textContent = !isNaN(v) && !isNaN(att) ? (v - att > 0 ? '+' : v - att < 0 ? '−' : '') + euro(Math.abs(v - att)) : '—';
      var netto = v * (1 - comm / 100) - fisso;
      m.textContent = !isNaN(v) && v > 0 && !isNaN(costo) ? String(((netto - costo) / v * 100).toFixed(1)).replace('.', ',') + '%' : '—';
      m.className = 'n mono' + (!isNaN(v) && !isNaN(costo) && netto - costo < 0 ? ' neg' : '');
      return { err: c.checked ? err : '', scelto: c.checked, sotto: sotto, v: v, att: att, nome: tr.dataset.nome };
    };
    var righeP = $$('[data-riga-prezzo]', mp);
    var agg = function () {
      var st = righeP.map(controllaRiga), scelti = st.filter(function (x) { return x.scelto; }), errati = st.filter(function (x) { return x.err; });
      var n = scelti.length;
      cnt.textContent = !n ? 'Nessun prezzo scelto' : (n === 1 ? '1 prezzo scelto' : n + ' prezzi scelti') + (errati.length ? ' · ' + errati.length + ' da correggere' : '');
      cnt.className = 'sx' + (errati.length ? ' neg' : '');
      btn.disabled = !n || errati.length > 0;
      if (tutte) tutte.checked = n === caselle.length;
      return scelti;
    };
    if (tutte) tutte.addEventListener('change', function () { caselle.forEach(function (c) { c.checked = tutte.checked; }); agg(); });
    caselle.forEach(function (c) { c.addEventListener('change', agg); });
    $$('.prezzo-input', mp).forEach(function (i) { i.addEventListener('input', function () { var c = $('input[name=scegli][value="' + i.dataset.pk + '"]', mp); if (c && !c.checked) c.checked = true; agg(); }); });
    $$('.motivo-input', mp).forEach(function (i) { i.addEventListener('input', agg); });
    // Anteprima prima di applicare in blocco.
    var dlg = $('[data-anteprima]'), confermato = false;
    mp.addEventListener('submit', function (e) {
      if (confermato || !dlg || demo) return;
      e.preventDefault();
      var scelti = agg();
      if (btn.disabled) return;
      $('[data-righe-anteprima]', dlg).innerHTML = scelti.map(function (x) {
        return '<tr><td>' + esc(x.nome) + (x.sotto ? ' <span class="badge b-bad">sotto minimo</span>' : '') + '</td><td class="n mono">' + euro(x.att) + '</td><td class="n mono">' + euro(x.v) + '</td><td class="n mono">' + (x.v - x.att > 0 ? '+' : x.v - x.att < 0 ? '−' : '') + euro(Math.abs(x.v - x.att)) + '</td></tr>';
      }).join('');
      $('[data-nota-anteprima]', dlg).textContent = scelti.length + (scelti.length === 1 ? ' prezzo' : ' prezzi') + ' da cambiare. Resta tutto scritto nel registro.';
      dlg.showModal();
    });
    if (dlg) dlg.addEventListener('close', function () { if (dlg.returnValue === 'ok') { confermato = true; mp.dataset.inviato = ''; btn.disabled = true; mp.submit(); } });
    agg();
  }

  /* Modulo prodotto: avviso se il prezzo scende sotto il minimo */
  var cm = $('[data-minimo][data-prezzo-campo]');
  if (cm) {
    var pin = document.getElementById(cm.dataset.prezzoCampo), minP = numero(cm.dataset.minimo), avm = $('[data-avviso-minimo]', cm);
    var chk = function () { var v = numero(pin.value), sotto = !isNaN(v) && v < minP; avm.textContent = sotto ? 'Sotto il minimo di ' + euro(minP) + ': scrivi il motivo per salvarlo.' : 'Serve solo se metti un prezzo più basso del minimo.'; avm.className = 'aiuto' + (sotto ? ' neg' : ''); };
    if (pin) { pin.addEventListener('input', chk); chk(); }
  }

  /* ---------- Schede (tab) accessibili, con #hash ---------- */
  $$('[data-tabs]').forEach(function (tl) {
    var tabs = $$('[role=tab]', tl);
    var mostra = function (t, fuoco) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; var p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      if (fuoco) t.focus();
      if (history.replaceState) history.replaceState(null, '', '#' + t.getAttribute('aria-controls'));
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { mostra(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (k) { e.preventDefault(); mostra(tabs[(i + k + tabs.length) % tabs.length], true); }
      });
    });
    var h = location.hash.slice(1), dalHash = tabs.filter(function (t) { return t.getAttribute('aria-controls') === h; })[0];
    if (dalHash) mostra(dalHash);
  });

  /* ---------- Controllo merce: contatori ---------- */
  $$('.contatore').forEach(function (c) {
    var inp = $('input', c), riga = c.closest('.ricevi'), atteso = +inp.dataset.atteso, et = riga.dataset.etichetta || 'Attesi';
    var agg = function () { var v = parseInt(inp.value || '0', 10); riga.classList.toggle('diverso', v !== atteso); var a = $('.atteso', riga); a.textContent = v === atteso ? et + ' ' + atteso + ' ✓' : et + ' ' + atteso + ' · differenza ' + (v - atteso > 0 ? '+' : '') + (v - atteso); };
    $$('button', c).forEach(function (b) { b.addEventListener('click', function () { inp.value = Math.max(0, (parseInt(inp.value || '0', 10)) + (+b.dataset.d)); agg(); }); });
    inp.addEventListener('input', agg);
    agg();
  });

  /* ---------- Aggiornamento in corso ---------- */
  var st = $('[data-stato-aggiornamento]');
  if (st && !demo) {
    var nomi = { cambi: 'Cambi BCE', catalogo: 'Catalogo Cardmarket', cardmarket: 'Prezzi Cardmarket', yuyutei: 'Prezzi Yuyu-tei', tracking: 'Tracking pacchi', report: 'Report Telegram' };
    var giaInCorso = st.dataset.inCorso === '1';
    var chiedi = function () {
      fetch(st.dataset.url, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (d) {
        if (d.in_corso) {
          giaInCorso = true;
          st.hidden = false;
          $('.progresso', st).innerHTML = d.passi.map(function (p) { return '<div>' + (p.fine ? icona(p.ok ? 'ok' : 'allarme', 's') : '<span class="gira"></span>') + '<span><strong>' + (nomi[p.tipo] || p.tipo) + '</strong> ' + (p.fine ? '· ' + esc(p.messaggio) : '· in corso…') + '</span></div>'; }).join('') || '<div><span class="gira"></span> Avvio…</div>';
          setTimeout(chiedi, 2500);
        } else if (giaInCorso) { location.reload(); }
      }).catch(function () { setTimeout(chiedi, 5000); });
    };
    if (giaInCorso) chiedi();
  }

  /* ---------- Mostra/nascondi password ---------- */
  $$('[data-mostra]').forEach(function (b) {
    b.addEventListener('click', function () { var i = document.getElementById(b.dataset.mostra); i.type = i.type === 'password' ? 'text' : 'password'; b.textContent = i.type === 'password' ? 'Mostra' : 'Nascondi'; });
  });

  /* ---------- App installabile (solo sul sito vero, serve HTTPS o localhost) ---------- */
  if (!demo && 'serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }

  /* ---------- Testi da copiare con un tocco ---------- */
  $$('[data-copia]').forEach(function (el) {
    el.title = 'Tocca per copiare';
    el.addEventListener('click', function () {
      var t = el.textContent.trim();
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(function () { toast('Copiato'); }); }
      else { var r = document.createRange(); r.selectNodeContents(el); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('Selezionato: ora copia'); }
    });
  });

  /* ---------- Tema chiaro / scuro / automatico ---------- */
  var radice = document.documentElement;
  function segnaTema() {
    var t = radice.dataset.tema || 'auto';
    $$('[data-tema-scegli]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.temaScegli === t ? 'true' : 'false'); });
  }
  function coloreBarra() {
    var t = radice.dataset.tema;
    var scuro = t ? t === 'scuro' : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    $$('meta[name=theme-color]').forEach(function (m) { m.removeAttribute('media'); m.content = scuro ? '#10100F' : '#F7F4EA'; });
  }
  $$('[data-tema-scegli]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.temaScegli;
      if (t === 'auto') { delete radice.dataset.tema; } else { radice.dataset.tema = t; }
      try { if (t === 'auto') { localStorage.removeItem('tema'); } else { localStorage.setItem('tema', t); } } catch (e) {}
      segnaTema(); coloreBarra();
    });
  });
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) { mq.addEventListener('change', coloreBarra); } else if (mq.addListener) { mq.addListener(coloreBarra); }
  }

  /* ---------- Live: tocca il prodotto, sconto, vendi ---------- */
  var lc = $('[data-live-cassa]');
  if (lc) {
    var c = function (n) { return $('[data-c="' + n + '"]', lc); };
    var commL = numero(lc.dataset.comm) || 0, fissoL = numero(lc.dataset.fisso) || 0, attivo = null;
    function importoLive(testo) {
      return /^(?:[0-9]{1,6}(?:[,.][0-9]{1,2})?|[0-9]{1,3}\.[0-9]{3}(?:,[0-9]{1,2})?)$/.test(testo.trim()) ? numero(testo) : NaN;
    }
    var calcolaL = function () {
      if (!attivo) return;
      var base = importoLive(c('prezzo').value), q = /^[0-9]{1,9}$/.test(c('q').value.trim()) ? Number(c('q').value) : NaN, sc = c('sconto').value.trim(), fin = base, err = '';
      if (sc) {
        if (/%$/.test(sc)) { var pc = importoLive(sc.slice(0, -1)); fin = !isNaN(pc) && pc >= 0 && pc < 100 ? Math.round(base * (100 - pc)) / 100 : NaN; }
        else { var e = importoLive(sc); fin = !isNaN(e) && e >= 0 && e < base ? Math.round((base - e) * 100) / 100 : NaN; }
      }
      var d = attivo.dataset, disp = parseInt(d.disp, 10), min = numero(d.minimo), costo = numero(d.costo);
      if (isNaN(base) || base <= 0) err = 'Prezzo non valido.';
      else if (fin <= 0) err = 'Il prezzo finale deve essere almeno 0,01 €.';
      else if (isNaN(fin)) err = 'Sconto non valido: usa 10% oppure 2,50.';
      else if (!(q >= 1)) err = 'Quantità non valida.';
      else if (q > disp) err = 'Solo ' + disp + ' disponibil' + (disp === 1 ? 'e' : 'i') + '.';
      var sotto = !err && !isNaN(min) && fin < min;
      c('motivo-campo').hidden = !sotto;
      if (sotto && !c('motivo').value.trim()) err = 'Sotto il minimo di ' + euro(min) + ': scrivi il motivo o riduci lo sconto.';
      c('totale').textContent = isNaN(fin) || !(q >= 1) ? '—' : euro(fin * q);
      var netto = fin * (1 - commL / 100) - fissoL;
      c('margine').textContent = q >= 1 && !isNaN(fin) && !isNaN(costo) && fin > 0 ? euro((netto - costo) * q) + ' · ' + String(((netto - costo) / fin * 100).toFixed(1)).replace('.', ',') + '%' : '—';
      c('errore').hidden = !err; c('errore').textContent = err;
      c('vendi').disabled = !!err;
      c('vendi').textContent = err ? 'Vendi' : 'Vendi a ' + euro(fin * q);
    };
    $$('[data-live-p]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-live-p]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        attivo = b;
        c('prodotto').value = b.dataset.liveP; c('nome').textContent = b.dataset.nome;
        c('info').textContent = b.dataset.disp + ' disponibili' + (b.dataset.minimo ? ' · minimo ' + euro(numero(b.dataset.minimo)) : '');
        c('prezzo').value = b.dataset.prezzo ? String(numero(b.dataset.prezzo).toFixed(2)).replace('.', ',') : '';
        c('q').value = 1; c('sconto').value = ''; c('motivo').value = '';
        $$('[data-sconto]', lc).forEach(function (x) { x.classList.toggle('on', x.dataset.sconto === ''); });
        c('vuoto').hidden = true; c('scelto').hidden = false;
        calcolaL();
        // Su telefono la cassa sale dal basso sopra la lista, senza perdere il punto in cui eri.
        if (matchMedia('(max-width: 720px)').matches) lc.classList.add('aperta');
        else if (matchMedia('(max-width: 1100px)').matches) lc.scrollIntoView({ behavior: 'smooth', block: 'start' });
        c('vendi').focus({ preventScroll: true });
      });
    });
    var chiudiCassa = function () {
      lc.classList.remove('aperta');
      if (attivo) { attivo.setAttribute('aria-pressed', 'false'); attivo.focus(); }
    };
    if (c('chiudi')) c('chiudi').addEventListener('click', chiudiCassa);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lc.classList.contains('aperta')) chiudiCassa(); });
    $$('[data-sconto]', lc).forEach(function (b) {
      b.addEventListener('click', function () { c('sconto').value = b.dataset.sconto; $$('[data-sconto]', lc).forEach(function (x) { x.classList.toggle('on', x === b); }); calcolaL(); });
    });
    ['prezzo', 'q', 'sconto', 'motivo'].forEach(function (n) { c(n).addEventListener('input', calcolaL); });
    var lf = $('[data-live-filtro]');
    if (lf) lf.addEventListener('input', function () { var t = normalizza(lf.value); $$('[data-live-p]').forEach(function (b) { b.hidden = !!t && normalizza(b.dataset.testo).indexOf(t) < 0; }); });
  }

  /* ---------- Spedizioni su telefono: schede al posto delle colonne ---------- */
  var kb = $('[data-schede]');
  if (kb) {
    var bott = $$('.tab-sped [role=tab]'), cols = $$('.colonna', kb);
    var vai = function (i) { bott.forEach(function (b, j) { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; }); cols.forEach(function (col, j) { col.classList.toggle('attiva', i === j); }); };
    bott.forEach(function (b, i) {
      b.addEventListener('click', function () { vai(i); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var j = (i + d + bott.length) % bott.length; vai(j); bott[j].focus();
      });
    });
    vai(0);
  }

  segnaTema();
  /* ---------- Analisi: periodo e canale si applicano subito ---------- */
  $$('form.periodo').forEach(function (f) {
    var date = $('.date-custom', f);
    $$('[data-invia]', f).forEach(function (el) {
      el.addEventListener('change', function () {
        var custom = f.elements.periodo && f.elements.periodo.value === 'custom';
        if (date) date.hidden = !custom;
        if (custom && el.name === 'periodo') { var d = $('input[type=date]', date); if (d) d.focus(); return; }
        if (typeof f.requestSubmit === 'function') f.requestSubmit(); else f.submit();
      });
    });
  });
})();
