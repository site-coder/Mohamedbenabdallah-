/* ==========================================================================
   morph-calc-ui.js — واجهة «حسابات مقياس مورفولوجيا» والحاسبة التفاعلية
   تعتمد حصرياً على window.MORPH_CALC_DATA المستخرجة من 3.pdf
   ========================================================================== */
(function () {
  'use strict';

  if (window.PRACTICE_DATA && window.MORPH_PRACTICE_3_11) {
    window.PRACTICE_DATA['3-11'] = window.MORPH_PRACTICE_3_11;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function data() {
    return window.MORPH_CALC_DATA || { laws: [], compute: function () { return { ok: false, error: 'البيانات غير متاحة' }; } };
  }

  function formatGiven(law, given) {
    var parts = [];
    law.inputs.forEach(function (f) {
      if (f.showIf) {
        var vis = Object.keys(f.showIf).every(function (k) { return String(given[k]) === String(f.showIf[k]); });
        if (!vis) return;
      }
      var v = given[f.id];
      if (v === undefined || v === '') return;
      if (f.type === 'select' && f.options) {
        var opt = f.options.find(function (o) { return String(o.v) === String(v); });
        if (opt) v = opt.t;
      }
      parts.push(f.label + ': ' + v + (f.unit ? ' ' + f.unit : ''));
    });
    return parts.join(' · ');
  }

  function mount(host, onBack) {
    var D = data();
    var laws = D.laws || [];
    if (!laws.length) {
      host.innerHTML = '<button class="back" type="button" id="mcBack">→ العودة للمحاضرات</button>' +
        '<p class="tl-empty">تعذّر تحميل بيانات الحسابات، حاول تحديث الصفحة.</p>';
      var b0 = host.querySelector('#mcBack');
      if (b0 && onBack) b0.onclick = onBack;
      return;
    }

    var activeLawId = laws[0].id;
    var activeCat = 'الكل';

    var cats = ['الكل'];
    laws.forEach(function (l) {
      if (cats.indexOf(l.category) === -1) cats.push(l.category);
    });

    host.innerHTML =
      '<button class="back" type="button" id="mcBack">→ العودة للمحاضرات</button>' +
      '<h2 class="ptitle">حسابات مقياس مورفولوجيا</h2>' +
      '<p class="mc-lead">جميع القوانين والمعادلات الحسابية المستخرجة من الملف الشامل لمقياس المورفولوجيا الرياضية بنفس ترتيب ورودها، مع الشرح والرموز و3 أمثلة محلولة وحاسبة تفاعلية لكل قانون.</p>' +
      '<section class="tl-box mc-calc" id="mcCalcBox" aria-labelledby="mcCalcH">' +
      '  <h3 id="mcCalcH">الحاسبة التفاعلية للقوانين المورفولوجية</h3>' +
      '  <div class="mc-sel-wrap">' +
      '    <label class="tl-lbl" for="mcLawSelect">1) اختر القانون المطلوب حسابه (' + laws.length + ' قانوناً):</label>' +
      '    <select class="tl-sel" id="mcLawSelect">' +
             laws.map(function (l) {
               return '<option value="' + esc(l.id) + '">' + l.order + '. ' + esc(l.title) + ' (' + esc(l.bookPage) + ')</option>';
             }).join('') +
      '    </select>' +
      '  </div>' +
      '  <div class="mc-formula mc-formula-top" id="mcTopFormula" dir="auto"></div>' +
      '  <form id="mcForm" novalidate>' +
      '    <div class="mc-grid" id="mcInputs"></div>' +
      '    <div class="tl-btns">' +
      '      <button type="submit" class="tl-btn pri" id="mcComputeBtn">احسب النتيجة</button>' +
      '      <button type="button" class="tl-btn" id="mcSampleBtn">تعبئة مثال تجريبي</button>' +
      '      <button type="button" class="tl-btn" id="mcClearBtn">مسح الخانات</button>' +
      '    </div>' +
      '  </form>' +
      '  <div class="tl-msg bad" id="mcErr" role="alert" hidden></div>' +
      '  <div class="tc-res mc-res" id="mcRes" hidden></div>' +
      '</section>' +
      '<section class="mc-ref-head">' +
      '  <h3 class="tl-h">القوانين والحسابات كاملةً بترتيب الملف (' + laws.length + ' قانوناً)</h3>' +
      '  <div class="tl-chips mc-cats" id="mcCats" role="group" aria-label="تصفية حسب المحور">' +
           cats.map(function (c) {
             return '<button type="button" class="tl-chip" data-cat="' + esc(c) + '" aria-pressed="' + (c === activeCat ? 'true' : 'false') + '">' + esc(c) + '</button>';
           }).join('') +
      '  </div>' +
      '</section>' +
      '<div class="mc-list" id="mcList"></div>';

    var backBtn = host.querySelector('#mcBack');
    var lawSel = host.querySelector('#mcLawSelect');
    var topFormula = host.querySelector('#mcTopFormula');
    var inputsEl = host.querySelector('#mcInputs');
    var formEl = host.querySelector('#mcForm');
    var errEl = host.querySelector('#mcErr');
    var resEl = host.querySelector('#mcRes');
    var sampleBtn = host.querySelector('#mcSampleBtn');
    var clearBtn = host.querySelector('#mcClearBtn');
    var catsEl = host.querySelector('#mcCats');
    var listEl = host.querySelector('#mcList');

    if (backBtn && onBack) backBtn.onclick = onBack;

    function getLaw(id) {
      return laws.find(function (l) { return l.id === id; }) || laws[0];
    }

    function readValues(law) {
      var vals = {};
      law.inputs.forEach(function (f) {
        var el = inputsEl.querySelector('[data-fid="' + f.id + '"]');
        if (el) vals[f.id] = el.value.trim();
      });
      return vals;
    }

    function syncVisibility(law) {
      var vals = readValues(law);
      law.inputs.forEach(function (f) {
        if (!f.showIf) return;
        var wrap = inputsEl.querySelector('[data-fwrap="' + f.id + '"]');
        if (!wrap) return;
        var vis = Object.keys(f.showIf).every(function (k) {
          return String(vals[k]) === String(f.showIf[k]);
        });
        wrap.hidden = !vis;
      });
    }

    function hideOutputs() {
      errEl.hidden = true;
      errEl.textContent = '';
      resEl.hidden = true;
      resEl.innerHTML = '';
      inputsEl.querySelectorAll('.tl-in.bad').forEach(function (el) { el.classList.remove('bad'); });
    }

    function renderCalculator(prefill) {
      var law = getLaw(activeLawId);
      lawSel.value = law.id;
      topFormula.innerHTML = '<span>الصيغة:</span> <code>' + esc(law.formula) + '</code>';

      inputsEl.innerHTML = law.inputs.map(function (f) {
        var val = prefill && prefill[f.id] !== undefined ? prefill[f.id] : '';
        var uTxt = f.unit ? ' <span class="tc-u">(' + esc(f.unit) + ')</span>' : '';
        if (f.type === 'select') {
          var selVal = val !== '' ? String(val) : (f.options && f.options[0] ? String(f.options[0].v) : '');
          return '<div class="tl-fld" data-fwrap="' + esc(f.id) + '">' +
            '<label class="tl-lbl" for="mcin-' + esc(f.id) + '">' + esc(f.label) + uTxt + '</label>' +
            '<select class="tl-sel" id="mcin-' + esc(f.id) + '" data-fid="' + esc(f.id) + '">' +
              f.options.map(function (o) {
                return '<option value="' + esc(o.v) + '"' + (String(o.v) === selVal ? ' selected' : '') + '>' + esc(o.t) + '</option>';
              }).join('') +
            '</select></div>';
        }
        return '<div class="tl-fld" data-fwrap="' + esc(f.id) + '">' +
          '<label class="tl-lbl" for="mcin-' + esc(f.id) + '">' + esc(f.label) + uTxt + '</label>' +
          '<input class="tl-in num" id="mcin-' + esc(f.id) + '" data-fid="' + esc(f.id) + '" type="number" step="' + esc(f.step || 'any') + '" placeholder="' + esc(f.placeholder || '') + '" value="' + esc(val) + '">' +
          '</div>';
      }).join('');

      inputsEl.querySelectorAll('select').forEach(function (s) {
        s.onchange = function () { syncVisibility(law); hideOutputs(); };
      });
      inputsEl.querySelectorAll('input').forEach(function (inp) {
        inp.oninput = function () { inp.classList.remove('bad'); errEl.hidden = true; };
      });
      syncVisibility(law);
      hideOutputs();
    }

    function runCompute() {
      var law = getLaw(activeLawId);
      hideOutputs();
      var vals = readValues(law);

      // Highlight missing visible inputs before calling compute
      var firstBad = null;
      law.inputs.forEach(function (f) {
        var wrap = inputsEl.querySelector('[data-fwrap="' + f.id + '"]');
        if (wrap && wrap.hidden) return;
        var el = inputsEl.querySelector('[data-fid="' + f.id + '"]');
        if (el && f.type !== 'select' && (el.value === '' || isNaN(Number(el.value)))) {
          el.classList.add('bad');
          if (!firstBad) firstBad = el;
        }
      });

      var out = D.compute(law.id, vals);
      if (!out.ok) {
        errEl.textContent = out.error || 'يرجى التحقق من القيم المدخلة';
        errEl.hidden = false;
        if (firstBad) firstBad.focus();
        return;
      }

      var extrasHtml = (out.extras && out.extras.length)
        ? '<div class="tc-rows">' + out.extras.map(function (e) {
            return '<div><span>' + esc(e.k) + '</span><b dir="auto">' + esc(e.v) + '</b></div>';
          }).join('') + '</div>'
        : '';

      var badgeHtml = out.badge
        ? '<div class="tl-msg ' + esc(out.badge.cls || 'ok') + '">' + esc(out.badge.text) + '</div>'
        : '';

      var stepsHtml = (out.steps && out.steps.length)
        ? '<div class="tc-det"><small>خطوات التعويض والحل:</small>' +
          out.steps.map(function (st) { return '<span dir="auto">' + esc(st) + '</span>'; }).join('') +
          '</div>'
        : '';

      resEl.innerHTML =
        '<div class="tc-main">' +
        '  <small>' + esc(out.primary.label) + '</small>' +
        '  <b dir="ltr">' + esc(out.primary.val) + (out.primary.unit ? ' <i>' + esc(out.primary.unit) + '</i>' : '') + '</b>' +
        '</div>' +
        badgeHtml +
        extrasHtml +
        stepsHtml;
      resEl.hidden = false;
    }

    function renderLawsList() {
      var shown = activeCat === 'الكل' ? laws : laws.filter(function (l) { return l.category === activeCat; });
      listEl.innerHTML = shown.map(function (law) {
        var symRows = law.symbols.map(function (s) {
          return '<li><strong dir="ltr">' + esc(s.sym) + '</strong>: ' + esc(s.name) +
            (s.unit ? ' <span class="mc-unit">(' + esc(s.unit) + ')</span>' : '') + '</li>';
        }).join('');

        var exHtml = law.examples.map(function (ex) {
          var badge = ex.badge ? '<div class="mc-ex-badge ' + esc(ex.badge.cls || 'ok') + '">' + esc(ex.badge.text) + '</div>' : '';
          var extras = (ex.extras && ex.extras.length)
            ? '<div class="mc-ex-ext">' + ex.extras.map(function (e) { return '<span><b>' + esc(e.k) + ':</b> ' + esc(e.v) + '</span>'; }).join('') + '</div>'
            : '';
          return '<div class="mc-ex">' +
            '<div class="mc-ex-t">' + esc(ex.title) + '</div>' +
            '<div class="mc-ex-g"><b>المعطيات:</b> ' + esc(formatGiven(law, ex.given)) + '</div>' +
            '<div class="mc-ex-s"><b>خطوات الحل:</b><ol>' +
            ex.steps.map(function (st) { return '<li dir="auto">' + esc(st) + '</li>'; }).join('') +
            '</ol></div>' +
            extras +
            '<div class="mc-ex-r"><b>النتيجة النهائية:</b> <span dir="auto">' + esc(ex.resultText) + '</span></div>' +
            badge +
            '</div>';
        }).join('');

        return '<article class="tl-box mc-law-card" id="mclaw-' + esc(law.id) + '">' +
          '<div class="mc-law-top">' +
          '  <span class="mc-num">' + law.order + '</span>' +
          '  <div class="mc-law-meta">' +
          '    <span class="mc-cat-tag">' + esc(law.category) + '</span>' +
          '    <span class="mc-pg">' + esc(law.bookPage) + '</span>' +
          '  </div>' +
          '</div>' +
          '<h4 class="mc-law-title">' + esc(law.title) + '</h4>' +
          '<div class="mc-formula" dir="auto"><code>' + esc(law.formula) + '</code></div>' +
          '<p class="mc-exp">' + esc(law.explain) + '</p>' +
          '<div class="mc-subblk"><h5>معاني الرموز والوحدات:</h5><ul class="mc-syms">' + symRows + '</ul></div>' +
          (law.notes ? '<div class="mc-note"><b>ملاحظة:</b> ' + esc(law.notes) + '</div>' : '') +
          '<details class="mc-ex-det">' +
          '  <summary>عرض 3 أمثلة محلولة بالتفصيل</summary>' +
          '  <div class="mc-exs">' + exHtml + '</div>' +
          '</details>' +
          '<div class="mc-law-act">' +
          '  <button type="button" class="tl-btn sm pri mc-use-btn" data-law="' + esc(law.id) + '">احسب بهذا القانون في الحاسبة ↑</button>' +
          '</div>' +
          '</article>';
      }).join('');

      listEl.querySelectorAll('.mc-use-btn').forEach(function (btn) {
        btn.onclick = function () {
          activeLawId = btn.dataset.law;
          var law = getLaw(activeLawId);
          renderCalculator(law.sample);
          runCompute();
          var box = host.querySelector('#mcCalcBox');
          if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      });
    }

    lawSel.onchange = function () {
      activeLawId = lawSel.value;
      renderCalculator();
    };
    formEl.onsubmit = function (e) {
      e.preventDefault();
      runCompute();
    };
    sampleBtn.onclick = function () {
      var law = getLaw(activeLawId);
      renderCalculator(law.sample);
      runCompute();
    };
    clearBtn.onclick = function () {
      renderCalculator();
    };
    catsEl.onclick = function (e) {
      var b = e.target.closest('.tl-chip');
      if (!b) return;
      activeCat = b.dataset.cat;
      catsEl.querySelectorAll('.tl-chip').forEach(function (c) {
        c.setAttribute('aria-pressed', c.dataset.cat === activeCat ? 'true' : 'false');
      });
      renderLawsList();
    };

    renderCalculator(laws[0].sample);
    renderLawsList();
  }

  window.MorphCalc = { mount: mount };
})();
