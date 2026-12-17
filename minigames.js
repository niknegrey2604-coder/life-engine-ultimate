/* LIFE ENGINE: ULTIMATE — arcade scenes. Outcomes are abstract, not instructions. */
var MINIGAMES = (function () {
  var stop = null;

  function close() {
    if (stop) { stop(); stop = null; }
    var root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
  }

  function shell(title, inner) {
    var root = document.getElementById("modal-root");
    root.innerHTML = '<div class="modal-back"><div class="modal"><div class="headline"><div class="icon">' + GFX.icon("dice") + '</div><h3>' + title + '</h3></div>' + inner + '<div class="btn-row" id="mg-actions"></div></div></div>';
  }

  function skillOf(opt) {
    var n = opt && typeof opt.skill === "number" ? opt.skill : 30;
    if (n < 0) n = 0;
    if (n > 100) n = 100;
    return n;
  }

  function finish(cb, res) {
    close();
    SFX.play(res.win ? "success" : "error");
    cb(res);
  }

  function escapeGame(opt, cb) {
    var walls = { "1,1": 1, "1,2": 1, "2,2": 1, "4,1": 1, "4,2": 1, "4,3": 1, "6,4": 1, "6,5": 1, "3,5": 1, "2,6": 1, "5,6": 1 };
    var px = 0, py = 7, ex = 7, ey = 0;
    var guards = [{ x: 3, y: 1, d: 1 }, { x: 6, y: 6, d: -1 }];
    var left = 32;
    var seen = {};
    shell("Побег по двору", '<p class="muted">Дойдите до зелёной калитки. Красные клетки видят вас. Сдаться можно сразу.</p><div class="mg-grid" id="mg-grid"></div><p id="mg-info">Время: 32</p>');
    function draw() {
      var html = "";
      for (var y = 0; y < 8; y++) {
        for (var x = 0; x < 8; x++) {
          var cls = "cell";
          var mark = "";
          if (walls[x + "," + y]) cls += " wall";
          if (seen[x + "," + y]) cls += " seen";
          if (x === ex && y === ey) { cls += " exit"; mark = "▸"; }
          if (x === px && y === py) { cls += " player"; mark = "●"; }
          guards.forEach(function (g) { if (g.x === x && g.y === y) { cls += " guard"; mark = "!"; } });
          html += '<div class="' + cls + '">' + mark + "</div>";
        }
      }
      document.getElementById("mg-grid").innerHTML = html;
      document.getElementById("mg-info").textContent = "Время: " + left;
    }
    function vision() {
      seen = {};
      guards.forEach(function (g) {
        for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
          var dist = Math.abs(x - g.x) + Math.abs(y - g.y);
          if (dist > 0 && dist <= 3 && (x === g.x || y === g.y) && !walls[x + "," + y]) seen[x + "," + y] = 1;
        }
      });
    }
    function caught() {
      vision();
      return !!seen[px + "," + py];
    }
    function move(dx, dy) {
      var nx = px + dx, ny = py + dy;
      if (nx < 0 || ny < 0 || nx > 7 || ny > 7 || walls[nx + "," + ny]) return;
      px = nx; py = ny;
      SFX.play("ui");
      if (px === ex && py === ey) return finish(cb, { win: true, score: 80, money: 0, log: "Калитка за спиной." });
      if (caught()) return finish(cb, { win: false, score: 10, money: 0, log: "Прожектор нашёл вас." });
      draw();
    }
    function stepGuards() {
      guards.forEach(function (g) {
        var nx = g.x + g.d;
        if (nx < 1 || nx > 6 || walls[nx + "," + g.y]) g.d *= -1;
        else g.x = nx;
      });
    }
    vision();
    draw();
    function key(e) {
      var map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (map[e.key]) { e.preventDefault(); move(map[e.key][0], map[e.key][1]); }
    }
    document.addEventListener("keydown", key);
    var timer = setInterval(function () {
      left -= 1;
      stepGuards();
      if (caught()) { clearInterval(timer); return finish(cb, { win: false, score: 15, money: 0 }); }
      if (left <= 0) { clearInterval(timer); return finish(cb, { win: false, score: 20, money: 0, log: "Смена охранников обновилась." }); }
      draw();
    }, 700);
    stop = function () { clearInterval(timer); document.removeEventListener("keydown", key); };
    document.getElementById("mg-actions").innerHTML = '<button type="button" data-m="u">Вверх</button><button type="button" data-m="l">Влево</button><button type="button" data-m="r">Вправо</button><button type="button" data-m="d">Вниз</button><button type="button" class="danger" data-m="give">Сдаться</button>';
    document.getElementById("mg-actions").onclick = function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var m = b.getAttribute("data-m");
      if (m === "u") move(0, -1);
      if (m === "d") move(0, 1);
      if (m === "l") move(-1, 0);
      if (m === "r") move(1, 0);
      if (m === "give") finish(cb, { win: false, score: 0, money: 0, log: "Вы остаётесь во дворе." });
    };
  }

  function safeGame(opt, cb) {
    var skill = skillOf(opt);
    var width = 46 - skill * 0.22;
    var stage = 1;
    var angle = 0;
    var hits = 0;
    var zone = Math.random() * 360;
    shell("Замок", '<p class="muted">Остановите метку в зелёном секторе. Три оборота.</p><div class="dial" id="dial"><div class="needle" id="needle"></div></div><p class="zone-note" id="mg-info">Оборот 1 из 3</p>');
    var needle = document.getElementById("needle");
    function paint() {
      needle.style.transform = "translate(-50%, -100%) rotate(" + angle + "deg)";
    }
    var raf = null;
    var last = 0;
    function loop(t) {
      if (!last) last = t;
      angle = (angle + (2.4 + (100 - skill) / 80) * ((t - last) / 16)) % 360;
      last = t;
      paint();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    stop = function () { if (raf) cancelAnimationFrame(raf); };
    document.getElementById("mg-actions").innerHTML = '<button type="button" class="primary" id="mg-stop">Стоп</button><button type="button" class="danger" id="mg-abort">Бросить</button>';
    document.getElementById("mg-abort").onclick = function () { finish(cb, { win: false, score: hits * 20, money: 0 }); };
    document.getElementById("mg-stop").onclick = function () {
      var diff = Math.abs(angle - zone);
      if (diff > 180) diff = 360 - diff;
      var ok = diff <= width / 2;
      if (ok) hits += 1;
      SFX.play(ok ? "chip" : "error");
      if (stage >= 3) {
        var stake = opt.stake || 12000;
        var money = ok || hits >= 2 ? Math.round(stake * (0.4 + hits * 0.35)) : 0;
        return finish(cb, { win: hits >= 2, score: hits * 33, money: money, log: "Попадания: " + hits + " из 3." });
      }
      stage += 1;
      zone = Math.random() * 360;
      width *= 0.82;
      document.getElementById("mg-info").textContent = "Оборот " + stage + " из 3 · попадания " + hits;
    };
  }

  function cardGame(opt, cb, mode) {
    var skill = skillOf(opt);
    var rounds = mode === "debate"
      ? [
          { q: "Оппонент перебивает и сужает вашу реформу до лозунга.", a: [["Вернуть один факт и цену", 2], ["Повысить голос", 0], ["Уйти в биографию", 1]] },
          { q: "Зал просит сказать, кто заплатит.", a: [["Назвать источник и кого защищаете", 2], ["Пообещать, что заплатят другие", 0], ["Отшутиться", 1]] },
          { q: "Вам подсовывают чужую цитату.", a: [["Поправить цитату дословно", 2], ["Обвинить зал", 0], ["Сменить тему навсегда", 1]] }
        ]
      : [
          { q: "Другая сторона называет ваш потолок «несерьёзным».", a: [["Показать расчёт и уступку в мелочи", 2], ["Хлопнуть папкой", 0], ["Сразу согласиться на их цифру", 1]] },
          { q: "Они тянут время, чтобы вы устали.", a: [["Зафиксировать дедлайн решения", 2], ["Тоже молчать час", 1], ["Уступить от скуки", 0]] },
          { q: "Вам предлагают бонус, если подпишете сегодня и не читаете приложение.", a: [["Читать приложение", 2], ["Подписать ради бонуса", 0], ["Уйти, громко оскорбив", 1]] },
          { q: "Финальный торг. Остался один пункт.", a: [["Обменять пункт на срок", 2], ["Принять всё", 1], ["Потребовать вдвое без аргумента", 0]] }
        ];
    var i = 0;
    var score = 40 + skill * 0.2;
    function draw() {
      if (i >= rounds.length) {
        var win = score >= 62;
        var stake = opt.stake || (mode === "debate" ? 0 : 8000);
        return finish(cb, { win: win, score: Math.max(0, Math.min(100, Math.round(score))), money: mode === "debate" ? 0 : Math.round((score - 50) * stake / 80), log: (mode === "debate" ? "Зал: " : "Стол: ") + Math.round(score) });
      }
      var r = rounds[i];
      shell(mode === "debate" ? "Дебаты" : "Переговоры", '<p>' + r.q + '</p><div class="meter"><i id="mg-meter"></i></div><p class="muted">Навык помогает, но формулировка решает.</p><div class="choices" id="mg-choices"></div>');
      document.getElementById("mg-meter").style.width = Math.max(4, Math.min(100, score)) + "%";
      document.getElementById("mg-choices").innerHTML = r.a.map(function (pair, idx) {
        return '<button type="button" data-i="' + idx + '">' + pair[0] + "</button>";
      }).join("");
      document.getElementById("mg-choices").onclick = function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var pair = r.a[+b.getAttribute("data-i")];
        var roll = pair[1] * 12 + (Math.random() * 10 - 4) + skill / 12;
        score += roll - 8;
        i += 1;
        SFX.play(pair[1] === 2 ? "success" : "ui");
        draw();
      };
    }
    draw();
    stop = function () {};
  }

  function surgery(opt, cb) {
    var skill = skillOf(opt);
    var stage = 0;
    var names = ["Разрез", "Зажим", "Основной шов", "Закрытие"];
    var stability = 78 + skill * 0.15;
    var pos = 0;
    var dir = 1;
    var timer = null;
    shell("Операционная", '<div class="scene">' + GFX.patient() + '</div><p id="mg-info"></p><div class="timing"><div class="sweet" id="sweet"></div><div class="cursor-bar" id="cur"></div></div><div class="meter"><i id="stab"></i></div>');
    function layout() {
      var width = 22 + skill * 0.12;
      var start = 20 + stage * 12;
      document.getElementById("sweet").style.left = start + "%";
      document.getElementById("sweet").style.width = width + "%";
      document.getElementById("sweet").dataset.start = start;
      document.getElementById("sweet").dataset.width = width;
      document.getElementById("mg-info").textContent = names[stage] + " · стабильность " + Math.round(stability);
      document.getElementById("stab").style.width = Math.max(0, Math.min(100, stability)) + "%";
    }
    layout();
    timer = setInterval(function () {
      pos += dir * (1.8 + (100 - skill) / 90);
      if (pos > 100 || pos < 0) { dir *= -1; pos = Math.max(0, Math.min(100, pos)); }
      var cur = document.getElementById("cur");
      if (cur) cur.style.left = pos + "%";
    }, 20);
    stop = function () { clearInterval(timer); };
    document.getElementById("mg-actions").innerHTML = '<button type="button" class="primary" id="mg-cut">Действовать</button>';
    document.getElementById("mg-cut").onclick = function () {
      var sweet = document.getElementById("sweet");
      var start = +sweet.dataset.start;
      var width = +sweet.dataset.width;
      var ok = pos >= start && pos <= start + width;
      stability += ok ? 6 : -18;
      SFX.play(ok ? "chip" : "punch");
      stage += 1;
      if (stability <= 0 || stage >= 4) {
        var win = stability > 35 && stage >= 4;
        return finish(cb, { win: win, score: Math.max(0, Math.min(100, Math.round(stability))), money: 0 });
      }
      layout();
    };
  }

  function trade(opt, cb) {
    var skill = skillOf(opt);
    var price = 100;
    var hist = [100];
    var cash = 10000;
    var shares = 0;
    var short = 0;
    var tick = 0;
    var maxT = 14;
    function nextPrice() {
      var drift = (skill - 50) / 900;
      var shock = (Math.random() - 0.48) * 0.08;
      price = Math.max(8, price * (1 + drift + shock));
      hist.push(price);
    }
    function draw() {
      var equity = cash + shares * price - short * price;
      shell("Торговая сессия", '<div class="chart">' + GFX.spark(hist) + '</div><div class="kv"><span>Цена</span><b>' + price.toFixed(2) + '</b></div><div class="kv"><span>Кэш</span><b>' + Math.round(cash) + '</b></div><div class="kv"><span>Лонг / шорт</span><b>' + shares + " / " + short + '</b></div><div class="kv"><span>Оценка</span><b>' + Math.round(equity) + '</b></div><p class="muted">Ход ' + tick + " из " + maxT + ". Это учебный стакан, не прогноз.</p>");
      document.getElementById("mg-actions").innerHTML = '<button type="button" data-t="buy">Купить</button><button type="button" data-t="sell">Продать</button><button type="button" data-t="short">Шорт</button><button type="button" data-t="cover">Закрыть шорт</button><button type="button" class="primary" data-t="next">Дальше</button>';
      document.getElementById("mg-actions").onclick = function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var t = b.getAttribute("data-t");
        if (t === "buy" && cash >= price) { shares += 1; cash -= price; }
        if (t === "sell" && shares > 0) { shares -= 1; cash += price; }
        if (t === "short") { short += 1; cash += price; }
        if (t === "cover" && short > 0 && cash >= price) { short -= 1; cash -= price; }
        if (t === "next") {
          tick += 1;
          nextPrice();
          if (tick >= maxT) {
            cash += shares * price;
            cash -= short * price;
            var pnl = cash - 10000;
            var stake = opt.stake || 5000;
            return finish(cb, { win: pnl > 0, score: Math.max(0, Math.min(100, 50 + pnl / 80)), money: Math.round(pnl * stake / 10000), log: "Бумажный результат сессии: " + Math.round(pnl) });
          }
        }
        SFX.play("ui");
        draw();
      };
    }
    draw();
    stop = function () {};
  }

  function open(kind, opt, cb) {
    close();
    opt = opt || {};
    if (kind === "escape") return escapeGame(opt, cb);
    if (kind === "safe") return safeGame(opt, cb);
    if (kind === "negotiate") return cardGame(opt, cb, "negotiate");
    if (kind === "debate") return cardGame(opt, cb, "debate");
    if (kind === "surgery") return surgery(opt, cb);
    if (kind === "trade") return trade(opt, cb);
    cb({ win: false, score: 0, money: 0, log: "Неизвестная сцена." });
  }

  return { open: open, close: close };
})();
