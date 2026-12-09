// 今天吃什么 —— 午饭 / 晚饭随机决定
(function () {
  var STORAGE_KEY = "what-to-eat-v1";

  var MODES = {
    lunch: {
      label: "今天中午吃",
      panelTitle: "☀️ 我的午饭菜单",
      hint: "先添加几道想吃的午饭吧",
      emojis: ["🍚", "🍜", "🍱", "🥗", "🍛"]
    },
    dinner: {
      label: "今天晚上吃",
      panelTitle: "🌙 我的晚饭菜单",
      hint: "先添加几道想吃的晚饭吧",
      emojis: ["🍲", "🍢", "🥘", "🍝", "🍣"]
    }
  };

  var state = { mode: "lunch", lunch: [], dinner: [] };

  // DOM 引用
  var body = document.body;
  var btnLunch = document.getElementById("btn-lunch");
  var btnDinner = document.getElementById("btn-dinner");
  var resultEl = document.getElementById("result");
  var resultLabel = document.getElementById("result-label");
  var resultHint = document.getElementById("result-hint");
  var rollBtn = document.getElementById("roll-btn");
  var panelTitle = document.getElementById("panel-title");
  var dishCount = document.getElementById("dish-count");
  var dishInput = document.getElementById("dish-input");
  var addBtn = document.getElementById("add-btn");
  var dishList = document.getElementById("dish-list");

  // ---- 状态读写 ----
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && typeof saved === "object") {
          if (Array.isArray(saved.lunch)) state.lunch = saved.lunch.filter(validDish);
          if (Array.isArray(saved.dinner)) state.dinner = saved.dinner.filter(validDish);
          if (saved.mode === "lunch" || saved.mode === "dinner") state.mode = saved.mode;
        }
      }
    } catch (e) { /* 忽略损坏数据 */ }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* 隐私模式下存储不可用，静默降级 */ }
  }

  function validDish(v) {
    return typeof v === "string" && v.trim().length > 0;
  }

  function dishes() {
    return state[state.mode];
  }

  // ---- 渲染 ----
  function renderMode() {
    var m = MODES[state.mode];
    body.setAttribute("data-mode", state.mode);
    btnLunch.classList.toggle("active", state.mode === "lunch");
    btnDinner.classList.toggle("active", state.mode === "dinner");
    btnLunch.setAttribute("aria-selected", state.mode === "lunch");
    btnDinner.setAttribute("aria-selected", state.mode === "dinner");
    resultLabel.textContent = m.label;
    panelTitle.textContent = m.panelTitle;
    renderDishes();
  }

  function renderDishes() {
    dishList.innerHTML = "";
    var list = dishes();
    dishCount.textContent = list.length + " 道";
    if (list.length === 0) {
      var empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = MODES[state.mode].hint;
      dishList.appendChild(empty);
      return;
    }
    list.forEach(function (dish, i) {
      var chip = document.createElement("span");
      chip.className = "chip";
      var name = document.createElement("span");
      name.textContent = dish;
      var del = document.createElement("button");
      del.textContent = "×";
      del.setAttribute("aria-label", "删除 " + dish);
      del.addEventListener("click", function () {
        list.splice(i, 1);
        save();
        renderDishes();
      });
      chip.appendChild(name);
      chip.appendChild(del);
      dishList.appendChild(chip);
    });
  }

  // ---- 添加菜品 ----
  function addDish() {
    var name = dishInput.value.trim();
    if (!name) return;
    if (dishes().indexOf(name) !== -1) {
      resultHint.textContent = "「" + name + "」已经在菜单里啦";
      dishInput.value = "";
      return;
    }
    dishes().push(name);
    dishInput.value = "";
    dishInput.focus();
    save();
    renderDishes();
    resultHint.textContent = "已添加「" + name + "」，共 " + dishes().length + " 道菜";
  }

  // ---- 随机抽取（老虎机式滚动） ----
  var spinning = false;
  function roll() {
    var list = dishes();
    if (spinning) return;
    if (list.length === 0) {
      resultHint.textContent = MODES[state.mode].hint;
      return;
    }
    spinning = true;
    rollBtn.disabled = true;
    resultEl.classList.add("spin");
    resultHint.textContent = "命运转盘中……";

    var m = MODES[state.mode];
    var duration = 1500;
    var elapsed = 0;
    var interval = 80;

    function tick() {
      elapsed += interval;
      var pick = list[Math.floor(Math.random() * list.length)];
      var emoji = m.emojis[Math.floor(Math.random() * m.emojis.length)];
      resultEl.textContent = emoji + " " + pick;
      if (elapsed >= duration) {
        finish(pick);
      } else {
        interval = Math.min(240, interval + 18); // 越转越慢
        setTimeout(tick, interval);
      }
    }
    setTimeout(tick, interval);
  }

  function finish(pick) {
    var m = MODES[state.mode];
    var emoji = m.emojis[Math.floor(Math.random() * m.emojis.length)];
    resultEl.classList.remove("spin");
    resultEl.classList.add("pop");
    resultEl.textContent = emoji + " " + pick;
    resultHint.textContent = "就是它了！不满意就再来一次～";
    rollBtn.disabled = false;
    spinning = false;
    setTimeout(function () { resultEl.classList.remove("pop"); }, 500);
  }

  // ---- 事件绑定 ----
  btnLunch.addEventListener("click", function () {
    if (spinning) return;
    state.mode = "lunch";
    save();
    renderMode();
    resultEl.textContent = "？";
    resultHint.textContent = dishes().length ? "点下方按钮开始随机" : MODES.lunch.hint;
  });
  btnDinner.addEventListener("click", function () {
    if (spinning) return;
    state.mode = "dinner";
    save();
    renderMode();
    resultEl.textContent = "？";
    resultHint.textContent = dishes().length ? "点下方按钮开始随机" : MODES.dinner.hint;
  });
  rollBtn.addEventListener("click", roll);
  addBtn.addEventListener("click", addDish);
  dishInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") addDish();
  });

  // ---- 启动 ----
  load();
  renderMode();
  resultHint.textContent = dishes().length ? "点下方按钮开始随机" : MODES[state.mode].hint;
})();
