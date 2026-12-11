/* ==========================================================================
   practice-ui.js — محرك الأدوات التفاعلية الأربع:
   1) صح أم خطأ (tf)   2) أكمل الفراغ (fill)
   3) ترتيب العناصر (order)   4) المطابقة (match)
   تستعمل نفس غلاف slider / .quiz / .opt / .qbtn / .sum الموجود في الموقع.
   ========================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* تطبيع النص العربي لمطابقة مرنة في أداة «أكمل الفراغ» دون إجحاف بسبب الهمزات أو التاء المربوطة */
  function normAr(s) {
    return String(s == null ? '' : s)
      .trim()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[.,،؛:!؟()«»"'\[\]{}\-_/\\]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchBlank(input, expected, altList) {
    var u = normAr(input);
    if (!u) return false;
    var candidates = [expected].concat(Array.isArray(altList) ? altList : []);
    for (var i = 0; i < candidates.length; i++) {
      var c = normAr(candidates[i]);
      if (!c) continue;
      if (u === c) return true;
      /* تسامح بسيط في «ال» التعريف عند الإجابات المفردة الطويلة نسبياً */
      var uNoAl = u.replace(/(^|\s)ال/g, '$1').trim();
      var cNoAl = c.replace(/(^|\s)ال/g, '$1').trim();
      if (cNoAl.length >= 4 && uNoAl === cNoAl) return true;
    }
    return false;
  }

  function shuffledIndices(n, avoidIdentity) {
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    if (n < 2) return arr;
    var tries = 0;
    do {
      for (var j = n - 1; j > 0; j--) {
        var r = Math.floor(Math.random() * (j + 1));
        var t = arr[j]; arr[j] = arr[r]; arr[r] = t;
      }
      tries++;
    } while (
      avoidIdentity &&
      tries < 12 &&
      arr.every(function (v, idx) { return v === idx; })
    );
    if (avoidIdentity && arr.every(function (v, idx) { return v === idx; })) {
      var tmp = arr[0]; arr[0] = arr[1]; arr[1] = tmp;
    }
    return arr;
  }

  function shuffleCopy(list) {
    var idxs = shuffledIndices(list.length, false);
    return idxs.map(function (idx) { return list[idx]; });
  }

  function buildSummary(right, done, total, act, zeroWrong) {
    var pc = total ? (right / total) * 100 : 0;
    var msg = pc >= 80 ? 'ممتاز! أداء رائع' : pc >= 50 ? 'جيد، واصل المراجعة' : 'راجع الدرس وأعد المحاولة';
    var wrong = Math.max(0, done - right);
    var skipped = Math.max(0, total - done);
    var el = document.createElement('div');
    el.className = 'sum';
    el.innerHTML =
      '<div class="big">' + right + ' / ' + total + '</div>' +
      '<div>' + msg + '</div>' +
      '<div class="st">' +
      '<span>صحيحة: ' + right + '</span>' +
      '<span>' + (zeroWrong ? 'بأخطاء: ' : 'خاطئة: ') + wrong + '</span>' +
      '<span>دون إجابة: ' + skipped + '</span>' +
      '</div>' +
      '<div class="acts">' +
      '<button class="qbtn" type="button" data-a="review">مراجعة الإجابات</button>' +
      '<button class="qbtn pri" type="button" data-a="restart">إعادة المحاولة</button>' +
      '</div>';
    el.querySelector('[data-a="review"]').onclick = act.review;
    el.querySelector('[data-a="restart"]').onclick = act.restart;
    return el;
  }

  /* --------------------- 1) صح أم خطأ --------------------- */
  function renderTF(host, list, slider) {
    var ans, sl;
    function clear() { ans = list.map(function () { return null; }); }
    clear();
    function right() { return ans.filter(function (a, i) { return a === list[i].a; }).length; }
    function done() { return ans.filter(function (a) { return a !== null; }).length; }

    sl = slider(host, {
      noun: 'عبارة',
      count: list.length,
      lastLabel: 'إنهاء التمرين',
      reset: clear,
      extra: function () { return done() ? 'الصحيحة: ' + right() : ''; },
      render: function (i) {
        var x = list[i], el = document.createElement('div');
        el.innerHTML =
          '<div class="mq-q">' + esc(x.q) + '</div>' +
          '<div class="pr-tf">' +
          '<button class="opt pr-tf-btn" type="button" data-v="1"><span>✓ صح</span></button>' +
          '<button class="opt pr-tf-btn" type="button" data-v="0"><span>✗ خطأ</span></button>' +
          '</div>' +
          '<div class="pr-fb" hidden></div>';
        var btns = el.querySelectorAll('.pr-tf-btn');
        var fb = el.querySelector('.pr-fb');
        function mark() {
          var a = ans[i];
          if (a === null) return;
          var okBtn = x.a ? btns[0] : btns[1];
          var chosenBtn = a ? btns[0] : btns[1];
          btns.forEach(function (b) { b.disabled = true; });
          okBtn.classList.add('ok');
          if (a !== x.a) chosenBtn.classList.add('no');
          fb.hidden = false;
          fb.className = 'pr-fb ' + (a === x.a ? 'ok' : 'no');
          fb.innerHTML =
            '<b>' + (a === x.a ? 'إجابة صحيحة' : 'إجابة غير صحيحة — الصحيح: ' + (x.a ? 'صح' : 'خطأ')) + '</b>' +
            (x.e ? '<div>' + esc(x.e) + '</div>' : '');
        }
        btns.forEach(function (b) {
          b.onclick = function () {
            ans[i] = b.dataset.v === '1';
            mark();
            sl.refresh();
          };
        });
        mark();
        return el;
      },
      summary: function (act) { return buildSummary(right(), done(), list.length, act, false); }
    });
  }

  /* --------------------- 2) أكمل الفراغ --------------------- */
  function renderFill(host, list, slider) {
    var st, sl;
    function clear() {
      st = list.map(function (item) {
        return {
          val: '',
          checked: false,
          ok: false,
          bank: Array.isArray(item.w) && item.w.length ? shuffleCopy(item.w) : []
        };
      });
    }
    clear();
    function right() { return st.filter(function (s) { return s.checked && s.ok; }).length; }
    function done() { return st.filter(function (s) { return s.checked; }).length; }

    sl = slider(host, {
      noun: 'تمرين',
      count: list.length,
      lastLabel: 'إنهاء التمرين',
      reset: clear,
      extra: function () { return done() ? 'الصحيحة: ' + right() : ''; },
      render: function (i) {
        var x = list[i], cur = st[i], el = document.createElement('div');
        var parts = String(x.q).split('______');
        var qHtml = esc(parts[0]) +
          '<span class="pr-slot" data-slot>' + (cur.checked ? esc(cur.ok ? (cur.val || x.a) : x.a) : (cur.val ? esc(cur.val) : '______')) + '</span>' +
          esc(parts.slice(1).join('______'));

        var bankHtml = cur.bank.length
          ? '<div class="pr-fl-bank"><small class="pr-sub">أو اختر الكلمة المناسبة:</small><div class="pr-chips">' +
            cur.bank.map(function (w) {
              return '<button type="button" class="pr-chip" data-w="' + esc(w) + '">' + esc(w) + '</button>';
            }).join('') +
            '</div></div>'
          : '';

        el.innerHTML =
          '<div class="mq-q pr-fl-q">' + qHtml + '</div>' +
          '<div class="pr-fl-row">' +
          '<input class="pr-fl-in" type="text" autocomplete="off" placeholder="اكتب الإجابة هنا..." value="' + esc(cur.val) + '">' +
          '<button class="qbtn pri pr-fl-chk" type="button">تحقق</button>' +
          '</div>' +
          bankHtml +
          '<div class="pr-fb" hidden></div>';

        var inp = el.querySelector('.pr-fl-in');
        var btn = el.querySelector('.pr-fl-chk');
        var slot = el.querySelector('[data-slot]');
        var chips = el.querySelectorAll('.pr-chip');
        var fb = el.querySelector('.pr-fb');

        function syncSlotPreview() {
          if (cur.checked) return;
          var v = inp.value.trim();
          slot.textContent = v || '______';
          chips.forEach(function (c) {
            c.classList.toggle('sel', normAr(c.dataset.w) === normAr(v) && v !== '');
          });
        }

        function mark() {
          if (!cur.checked) return;
          inp.disabled = true;
          btn.disabled = true;
          chips.forEach(function (c) {
            c.disabled = true;
            if (matchBlank(c.dataset.w, x.a, x.alt)) c.classList.add('ok');
            else if (normAr(c.dataset.w) === normAr(cur.val)) c.classList.add('no');
          });
          slot.textContent = cur.ok ? (cur.val || x.a) : x.a;
          slot.classList.remove('ok', 'no');
          slot.classList.add(cur.ok ? 'ok' : 'no');
          fb.hidden = false;
          fb.className = 'pr-fb ' + (cur.ok ? 'ok' : 'no');
          fb.innerHTML = cur.ok
            ? '<b>إجابة صحيحة!</b>' + (x.e ? '<div>' + esc(x.e) + '</div>' : '')
            : '<b>إجابة غير صحيحة</b><div>الإجابة الصحيحة: <strong>' + esc(x.a) + '</strong>' + (x.e ? ' — ' + esc(x.e) : '') + '</div>';
        }

        function submit() {
          if (cur.checked) return;
          var v = inp.value.trim();
          if (!v) { inp.focus(); return; }
          cur.val = v;
          cur.ok = matchBlank(v, x.a, x.alt);
          cur.checked = true;
          mark();
          sl.refresh();
        }

        inp.oninput = function () {
          cur.val = inp.value;
          syncSlotPreview();
        };
        inp.onkeydown = function (e) {
          if (e.key === 'Enter') { e.preventDefault(); submit(); }
        };
        btn.onclick = submit;
        chips.forEach(function (c) {
          c.onclick = function () {
            if (cur.checked) return;
            inp.value = c.dataset.w;
            cur.val = c.dataset.w;
            syncSlotPreview();
          };
        });

        if (cur.checked) mark();
        else syncSlotPreview();
        return el;
      },
      summary: function (act) { return buildSummary(right(), done(), list.length, act, false); }
    });
  }

  /* --------------------- 3) ترتيب العناصر --------------------- */
  function renderOrder(host, list, slider) {
    var st, sl;
    function clear() {
      st = list.map(function (item) {
        return {
          order: shuffledIndices(item.items.length, true),
          checked: false,
          ok: false
        };
      });
    }
    clear();
    function right() { return st.filter(function (s) { return s.checked && s.ok; }).length; }
    function done() { return st.filter(function (s) { return s.checked; }).length; }

    sl = slider(host, {
      noun: 'تمرين',
      count: list.length,
      lastLabel: 'إنهاء التمرين',
      reset: clear,
      extra: function () { return done() ? 'الصحيحة: ' + right() : ''; },
      render: function (i) {
        var x = list[i], cur = st[i], el = document.createElement('div');
        el.innerHTML =
          '<div class="mq-q">' + esc(x.q) + '</div>' +
          '<p class="pr-hint">اسحب العناصر أو استخدم الأسهم لترتيبها بالتسلسل الصحيح</p>' +
          '<div class="pr-ord-list"></div>' +
          '<div class="pr-ord-act"><button class="qbtn pri pr-ord-chk" type="button">تحقق من الترتيب</button></div>' +
          '<div class="pr-fb" hidden></div>';

        var ul = el.querySelector('.pr-ord-list');
        var chkBtn = el.querySelector('.pr-ord-chk');
        var fb = el.querySelector('.pr-fb');
        var dragPos = -1;

        function moveItem(from, to) {
          if (cur.checked || from === to || to < 0 || to >= cur.order.length) return;
          var arr = cur.order;
          var item = arr.splice(from, 1)[0];
          arr.splice(to, 0, item);
          drawList();
        }

        function drawList() {
          ul.innerHTML = '';
          cur.order.forEach(function (origIdx, pos) {
            var row = document.createElement('div');
            row.className = 'pr-ord-item';
            if (cur.checked) row.classList.add(origIdx === pos ? 'ok' : 'no');
            row.draggable = !cur.checked;
            row.innerHTML =
              '<span class="pr-ord-num">' + (pos + 1) + '</span>' +
              '<span class="pr-ord-grip" aria-hidden="true">⋮⋮</span>' +
              '<span class="pr-ord-txt">' + esc(x.items[origIdx]) + '</span>' +
              '<span class="pr-ord-mv">' +
              '<button type="button" class="pr-up" aria-label="تحريك للأعلى" ' + (cur.checked || pos === 0 ? 'disabled' : '') + '>▲</button>' +
              '<button type="button" class="pr-dn" aria-label="تحريك للأسفل" ' + (cur.checked || pos === cur.order.length - 1 ? 'disabled' : '') + '>▼</button>' +
              '</span>';

            row.querySelector('.pr-up').onclick = function (e) { e.stopPropagation(); moveItem(pos, pos - 1); };
            row.querySelector('.pr-dn').onclick = function (e) { e.stopPropagation(); moveItem(pos, pos + 1); };

            if (!cur.checked) {
              row.ondragstart = function (e) {
                dragPos = pos;
                row.classList.add('drag');
                if (e.dataTransfer) {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(pos));
                }
              };
              row.ondragend = function () {
                dragPos = -1;
                ul.querySelectorAll('.pr-ord-item').forEach(function (n) { n.classList.remove('drag', 'over'); });
              };
              row.ondragover = function (e) {
                e.preventDefault();
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                row.classList.add('over');
              };
              row.ondragleave = function () { row.classList.remove('over'); };
              row.ondrop = function (e) {
                e.preventDefault();
                row.classList.remove('over');
                var from = dragPos;
                if (from < 0 && e.dataTransfer) from = parseInt(e.dataTransfer.getData('text/plain'), 10);
                if (!isNaN(from) && from >= 0) moveItem(from, pos);
              };
            }
            ul.appendChild(row);
          });

          chkBtn.disabled = cur.checked;
          if (cur.checked) {
            fb.hidden = false;
            fb.className = 'pr-fb ' + (cur.ok ? 'ok' : 'no');
            if (cur.ok) {
              fb.innerHTML = '<b>أحسنت! الترتيب صحيح بالكامل.</b>' + (x.e ? '<div>' + esc(x.e) + '</div>' : '');
            } else {
              fb.innerHTML =
                '<b>يوجد خطأ في الترتيب — التسلسل الصحيح:</b>' +
                '<ol class="pr-ord-ans">' +
                x.items.map(function (txt) { return '<li>' + esc(txt) + '</li>'; }).join('') +
                '</ol>' +
                (x.e ? '<div>' + esc(x.e) + '</div>' : '');
            }
          }
        }

        chkBtn.onclick = function () {
          if (cur.checked) return;
          cur.checked = true;
          cur.ok = cur.order.every(function (origIdx, pos) { return origIdx === pos; });
          drawList();
          sl.refresh();
        };

        drawList();
        return el;
      },
      summary: function (act) { return buildSummary(right(), done(), list.length, act, false); }
    });
  }

  /* --------------------- 4) المطابقة --------------------- */
  function renderMatch(host, list, slider) {
    var st, sl;
    function clear() {
      st = list.map(function (item) {
        var n = item.pairs.length;
        return {
          leftOrder: shuffledIndices(n, false),
          rightOrder: shuffledIndices(n, true),
          matched: {}, /* origIdx -> pairNumber (1..n) */
          nextNum: 1,
          mistakes: 0,
          done: false
        };
      });
    }
    clear();
    function right() { return st.filter(function (s) { return s.done && s.mistakes === 0; }).length; }
    function done() { return st.filter(function (s) { return s.done; }).length; }

    sl = slider(host, {
      noun: 'تمرين',
      count: list.length,
      lastLabel: 'إنهاء التمرين',
      reset: clear,
      extra: function () { return done() ? 'دون أخطاء: ' + right() : ''; },
      render: function (i) {
        var x = list[i], cur = st[i], el = document.createElement('div');
        var selL = null, selR = null, lockTimer = null;

        el.innerHTML =
          '<div class="mq-q">' + esc(x.q) + '</div>' +
          '<p class="pr-hint">اضغط على العنصر من العمود الأول ثم اختر ما يطابقه من العمود الثاني</p>' +
          '<div class="pr-mt-grid">' +
          '<div class="pr-mt-col" data-col="l"><div class="pr-mt-col-h">العنصر / المصطلح</div></div>' +
          '<div class="pr-mt-col" data-col="r"><div class="pr-mt-col-h">ما يناسبه</div></div>' +
          '</div>' +
          '<div class="pr-mt-msg" role="status" aria-live="polite"></div>' +
          '<div class="pr-fb" hidden></div>';

        var colL = el.querySelector('[data-col="l"]');
        var colR = el.querySelector('[data-col="r"]');
        var msg = el.querySelector('.pr-mt-msg');
        var fb = el.querySelector('.pr-fb');

        function draw() {
          /* احتفظ برأس العمود */
          while (colL.children.length > 1) colL.removeChild(colL.lastChild);
          while (colR.children.length > 1) colR.removeChild(colR.lastChild);

          cur.leftOrder.forEach(function (idx) {
            var num = cur.matched[idx];
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'pr-mt-card' + (num ? ' ok' : (selL === idx ? ' sel' : ''));
            b.disabled = !!num;
            b.dataset.li = idx;
            b.innerHTML = '<span>' + esc(x.pairs[idx][0]) + '</span>' + (num ? '<span class="pr-mt-tag">' + num + '</span>' : '');
            b.onclick = function () { pick('l', idx, b); };
            colL.appendChild(b);
          });

          cur.rightOrder.forEach(function (idx) {
            var num = cur.matched[idx];
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'pr-mt-card' + (num ? ' ok' : (selR === idx ? ' sel' : ''));
            b.disabled = !!num;
            b.dataset.ri = idx;
            b.innerHTML = '<span>' + esc(x.pairs[idx][1]) + '</span>' + (num ? '<span class="pr-mt-tag">' + num + '</span>' : '');
            b.onclick = function () { pick('r', idx, b); };
            colR.appendChild(b);
          });

          if (cur.done) {
            msg.textContent = '';
            fb.hidden = false;
            fb.className = 'pr-fb ' + (cur.mistakes === 0 ? 'ok' : 'no');
            fb.innerHTML = cur.mistakes === 0
              ? '<b>ممتاز! أتممت المطابقة دون أي خطأ.</b>' + (x.e ? '<div>' + esc(x.e) + '</div>' : '')
              : '<b>اكتملت المطابقة (أخطاء المحاولة: ' + cur.mistakes + ')</b><div>لتحقيق العلامة الكاملة، جرّب إعادة التمرين والربط من أول محاولة.</div>' + (x.e ? '<div>' + esc(x.e) + '</div>' : '');
          } else {
            msg.textContent = cur.mistakes ? 'محاولات خاطئة: ' + cur.mistakes : '';
          }
        }

        function pick(side, idx) {
          if (cur.done || cur.matched[idx] || lockTimer) return;
          if (side === 'l') selL = (selL === idx ? null : idx);
          else selR = (selR === idx ? null : idx);

          if (selL !== null && selR !== null) {
            if (selL === selR) {
              cur.matched[selL] = cur.nextNum++;
              selL = null; selR = null;
              if (Object.keys(cur.matched).length === x.pairs.length) cur.done = true;
              draw();
              if (cur.done) sl.refresh();
            } else {
              cur.mistakes++;
              var lBtn = colL.querySelector('[data-li="' + selL + '"]');
              var rBtn = colR.querySelector('[data-ri="' + selR + '"]');
              if (lBtn) lBtn.classList.add('no');
              if (rBtn) rBtn.classList.add('no');
              msg.textContent = 'تطابق غير صحيح، حاول مجدداً (الأخطاء: ' + cur.mistakes + ')';
              selL = null; selR = null;
              lockTimer = setTimeout(function () {
                lockTimer = null;
                draw();
              }, 420);
            }
          } else {
            draw();
          }
        }

        draw();
        return el;
      },
      summary: function (act) { return buildSummary(right(), done(), list.length, act, true); }
    });
  }

  function mount(kind, host, key, slider) {
    var bank = window.PRACTICE_DATA && window.PRACTICE_DATA[key];
    var list = bank && Array.isArray(bank[kind]) ? bank[kind] : [];
    if (!list.length) {
      host.innerHTML = '<p style="text-align:center;margin:30px auto">لا توجد تمارين متاحة لهذه المحاضرة بعد</p>';
      return;
    }
    if (kind === 'tf') renderTF(host, list, slider);
    else if (kind === 'fill') renderFill(host, list, slider);
    else if (kind === 'order') renderOrder(host, list, slider);
    else if (kind === 'match') renderMatch(host, list, slider);
  }

  window.PracticeDecks = {
    mount: mount,
    normAr: normAr,
    matchBlank: matchBlank
  };
})();
