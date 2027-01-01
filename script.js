(() => {
  const expressionDisplay = document.getElementById("expressionDisplay");
  const cgstLabel = document.getElementById("cgstLabel");
  const cgstValue = document.getElementById("cgstValue");
  const sgstLabel = document.getElementById("sgstLabel");
  const sgstValue = document.getElementById("sgstValue");
  const igstLabel = document.getElementById("igstLabel");
  const igstValue = document.getElementById("igstValue");
  const taxLabel = document.getElementById("taxLabel");
  const taxValue = document.getElementById("taxValue");
  const totalValue = document.getElementById("totalValue");
  const wordsBanner = document.getElementById("wordsBanner");
  const wordsText = document.getElementById("wordsText");
  const toastEl = document.getElementById("toast");

  const STATE_KEY = "india_gst_calc_history_v1";
  let expression = "0";
  let activeRate = 0;
  let activeMode = "add"; // 'add' or 'remove'
  let lastTotal = 0;
  let showWords = false;

  const GST_RATES_DB = [
    { item: "Gold, Silver & Bullion", rate: 3, hsn: "7108" },
    { item: "Essential Food Items (Packed)", rate: 5, hsn: "0401" },
    { item: "Sugar, Tea, Coffee, Spices", rate: 5, hsn: "0902" },
    { item: "Footwear (up to ₹1000)", rate: 5, hsn: "6402" },
    { item: "Medicines & Medical Supplies", rate: 5, hsn: "3004" },
    { item: "Processed Food, Butter, Ghee", rate: 12, hsn: "0405" },
    { item: "Mobile Phones & Accessories", rate: 18, hsn: "8517" },
    { item: "Laptops, Computers & Electronics", rate: 18, hsn: "8471" },
    { item: "Restaurants (AC / General)", rate: 5, hsn: "9963" },
    { item: "IT & Software Services", rate: 18, hsn: "9983" },
    { item: "Air Conditioners & Refrigerators", rate: 28, hsn: "8415" },
    { item: "Automobiles & Motorcycles", rate: 28, hsn: "8703" },
    { item: "Cement & Construction", rate: 28, hsn: "2523" }
  ];

  // Safe arithmetic evaluator (no eval)
  function safeEvaluate(expr) {
    const cleaned = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").trim();
    if (!cleaned || !/^[0-9+\-*/.() ]+$/.test(cleaned)) return 0;

    // Remove trailing operators
    const trimmed = cleaned.replace(/[+\-*/.]+$/, "");
    if (!trimmed) return 0;

    try {
      const tokens = tokenize(trimmed);
      const rpn = toRPN(tokens);
      const result = evalRPN(rpn);
      return Number.isFinite(result) ? result : 0;
    } catch {
      return 0;
    }
  }

  function tokenize(str) {
    const tokens = [];
    let i = 0;
    while (i < str.length) {
      const ch = str[i];
      if (ch === " ") {
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let num = "";
        while (i < str.length && /[0-9.]/.test(str[i])) {
          num += str[i++];
        }
        tokens.push({ type: "num", val: parseFloat(num) });
      } else if ("+-*/".includes(ch)) {
        if (ch === "-" && (tokens.length === 0 || tokens[tokens.length - 1].type === "op")) {
          let num = "-";
          i++;
          while (i < str.length && /[0-9.]/.test(str[i])) {
            num += str[i++];
          }
          tokens.push({ type: "num", val: parseFloat(num || "0") });
        } else {
          tokens.push({ type: "op", val: ch });
          i++;
        }
      } else {
        i++;
      }
    }
    return tokens;
  }

  function toRPN(tokens) {
    const out = [];
    const ops = [];
    const prec = { "+": 1, "-": 1, "*": 2, "/": 2 };
    for (const t of tokens) {
      if (t.type === "num") {
        out.push(t);
      } else if (t.type === "op") {
        while (ops.length && prec[ops[ops.length - 1].val] >= prec[t.val]) {
          out.push(ops.pop());
        }
        ops.push(t);
      }
    }
    while (ops.length) out.push(ops.pop());
    return out;
  }

  function evalRPN(rpn) {
    const stack = [];
    for (const t of rpn) {
      if (t.type === "num") {
        stack.push(t.val);
      } else {
        const b = stack.pop() ?? 0;
        const a = stack.pop() ?? 0;
        if (t.val === "+") stack.push(a + b);
        else if (t.val === "-") stack.push(a - b);
        else if (t.val === "*") stack.push(a * b);
        else if (t.val === "/") stack.push(b === 0 ? 0 : a / b);
      }
    }
    return stack[0] ?? 0;
  }

  function fmt(num) {
    return (Math.round((num + Number.EPSILON) * 100) / 100).toFixed(2);
  }

  function displayExpr(expr) {
    return expr.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−");
  }

  function updateDisplay() {
    expressionDisplay.textContent = displayExpr(expression);
    const amount = safeEvaluate(expression);
    const rate = activeRate;
    const halfRate = rate / 2;

    let tax = 0;
    let total = amount;

    if (rate > 0 && amount !== 0) {
      if (activeMode === "add") {
        tax = amount * (rate / 100);
        total = amount + tax;
      } else {
        const net = amount / (1 + rate / 100);
        tax = amount - net;
        total = net;
      }
    }

    const halfTax = tax / 2;
    lastTotal = total;

    cgstLabel.textContent = `CGST [${halfRate.toFixed(1)}%]`;
    sgstLabel.textContent = `SGST [${halfRate.toFixed(1)}%]`;
    igstLabel.textContent = `IGST [${rate.toFixed(1)}%]`;
    taxLabel.textContent = `Tax [${rate.toFixed(1)}%]`;

    cgstValue.textContent = fmt(halfTax);
    sgstValue.textContent = fmt(halfTax);
    igstValue.textContent = fmt(tax);

    const sign = activeMode === "remove" && rate > 0 ? "-" : "+";
    taxValue.textContent = `${sign}${fmt(tax)}`;
    totalValue.textContent = fmt(total);

    if (showWords) {
      wordsText.textContent = amountToIndianWords(total);
    }
  }

  function appendValue(val) {
    if (expression === "0" && /[0-9]/.test(val)) {
      expression = val === "00" ? "0" : val;
    } else if (val === ".") {
      const parts = expression.split(/[+\-*/]/);
      const last = parts[parts.length - 1];
      if (last.includes(".")) return;
      expression += ".";
    } else if (/[+\-*/]/.test(val)) {
      if (/[+\-*/]$/.test(expression)) {
        expression = expression.slice(0, -1) + val;
      } else {
        expression += val;
      }
    } else {
      expression += val;
    }
    updateDisplay();
  }

  function handleEquals() {
    const val = safeEvaluate(expression);
    expression = Number.isInteger(val) ? String(val) : String(Math.round((val + Number.EPSILON) * 10000) / 10000);
    updateDisplay();
  }

  function handlePercent() {
    const val = safeEvaluate(expression);
    const pct = val / 100;
    expression = String(Math.round((pct + Number.EPSILON) * 10000) / 10000);
    updateDisplay();
  }

  function handleBackspace() {
    if (expression.length <= 1) {
      expression = "0";
    } else {
      expression = expression.slice(0, -1);
    }
    updateDisplay();
  }

  function handleClear() {
    expression = "0";
    activeRate = 0;
    activeMode = "add";
    updateDisplay();
  }

  function applyGST(rate, mode) {
    activeRate = Number(rate);
    activeMode = mode;
    updateDisplay();
    saveHistory();
  }

  // Indian Number to Words
  function amountToIndianWords(num) {
    const absNum = Math.abs(num);
    const rupees = Math.floor(absNum);
    const paise = Math.round((absNum - rupees) * 100);

    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
      "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    function twoDigits(n) {
      if (n < 20) return ones[n];
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    }

    function convert(n) {
      if (n === 0) return "Zero";
      let str = "";
      if (n >= 10000000) {
        str += convert(Math.floor(n / 10000000)) + " Crore ";
        n %= 10000000;
      }
      if (n >= 100000) {
        str += twoDigits(Math.floor(n / 100000)) + " Lakh ";
        n %= 100000;
      }
      if (n >= 1000) {
        str += twoDigits(Math.floor(n / 1000)) + " Thousand ";
        n %= 1000;
      }
      if (n >= 100) {
        str += ones[Math.floor(n / 100)] + " Hundred ";
        n %= 100;
      }
      if (n > 0) {
        str += twoDigits(n);
      }
      return str.trim();
    }

    let result = `${convert(rupees)} Rupees`;
    if (paise > 0) {
      result += ` and ${convert(paise)} Paise`;
    }
    return (num < 0 ? "Minus " : "") + result + " Only";
  }

  function getSummaryText() {
    return [
      `Amount: ${displayExpr(expression)}`,
      `${cgstLabel.textContent}: ${cgstValue.textContent}`,
      `${sgstLabel.textContent}: ${sgstValue.textContent}`,
      `${igstLabel.textContent}: ${igstValue.textContent}`,
      `${taxLabel.textContent}: ${taxValue.textContent}`,
      `Total: ${totalValue.textContent}`
    ].join("\n");
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toastEl.hidden = true;
    }, 2000);
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(STATE_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function saveHistory() {
    const amount = safeEvaluate(expression);
    if (amount === 0 || activeRate === 0) return;
    const list = getHistory();
    const entry = {
      expr: expression,
      rate: activeRate,
      mode: activeMode,
      tax: taxValue.textContent,
      total: totalValue.textContent,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    list.unshift(entry);
    localStorage.setItem(STATE_KEY, JSON.stringify(list.slice(0, 30)));
  }

  function renderHistory() {
    const container = document.getElementById("historyList");
    const list = getHistory();
    if (!list.length) {
      container.innerHTML = '<p class="empty-msg">No history yet.</p>';
      return;
    }
    container.innerHTML = list.map((item, idx) => `
      <div class="history-item" data-idx="${idx}">
        <div class="history-top">
          <span>${displayExpr(item.expr)} (${item.mode === "add" ? "+" : "-"}${item.rate}%)</span>
          <span>${item.total}</span>
        </div>
        <div class="history-sub">Tax: ${item.tax} • ${item.time}</div>
      </div>
    `).join("");

    container.querySelectorAll(".history-item").forEach(el => {
      el.addEventListener("click", () => {
        const item = list[Number(el.dataset.idx)];
        expression = item.expr;
        activeRate = item.rate;
        activeMode = item.mode;
        updateDisplay();
        document.getElementById("historyOverlay").hidden = true;
      });
    });
  }

  function renderRateSearch(query = "") {
    const container = document.getElementById("rateResults");
    const q = query.toLowerCase().trim();
    const filtered = GST_RATES_DB.filter(r =>
      r.item.toLowerCase().includes(q) || r.hsn.includes(q) || String(r.rate).includes(q)
    );
    container.innerHTML = filtered.map(r => `
      <div class="rate-item" data-rate="${r.rate}">
        <div>
          <div style="font-weight:500;">${r.item}</div>
          <div style="font-size:0.8rem;color:#777;">HSN/SAC: ${r.hsn}</div>
        </div>
        <span class="rate-badge">${r.rate}%</span>
      </div>
    `).join("") || '<p class="empty-msg">No matching items found.</p>';

    container.querySelectorAll(".rate-item").forEach(el => {
      el.addEventListener("click", () => {
        applyGST(Number(el.dataset.rate), "add");
        document.getElementById("searchOverlay").hidden = true;
        showToast(`Applied +${el.dataset.rate}% GST`);
      });
    });
  }

  // Keypad listeners
  document.querySelectorAll(".num-key, .op-key").forEach(btn => {
    btn.addEventListener("click", () => appendValue(btn.dataset.val));
  });

  document.querySelectorAll(".slab-btn").forEach(btn => {
    btn.addEventListener("click", () => applyGST(btn.dataset.gst, btn.dataset.mode));
  });

  document.querySelector("[data-action='equals']").addEventListener("click", handleEquals);
  document.querySelector("[data-action='backspace']").addEventListener("click", handleBackspace);
  document.querySelector("[data-action='clear']").addEventListener("click", handleClear);
  document.querySelector("[data-action='percent']").addEventListener("click", handlePercent);

  // Action bar buttons
  document.getElementById("copyBtn").addEventListener("click", async () => {
    const text = getSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied to clipboard!");
    } catch {
      showToast("Copy failed");
    }
  });

  document.getElementById("shareBtn").addEventListener("click", async () => {
    const text = getSummaryText();
    if (navigator.share) {
      try {
        await navigator.share({ title: "GST Calculation", text });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(text);
        showToast("Summary copied to share!");
      } catch {
        showToast("Share not supported");
      }
    }
  });

  document.getElementById("wordsBtn").addEventListener("click", (e) => {
    showWords = !showWords;
    e.currentTarget.classList.toggle("active", showWords);
    wordsBanner.hidden = !showWords;
    if (showWords) wordsText.textContent = amountToIndianWords(lastTotal);
  });

  document.getElementById("historyBtn").addEventListener("click", () => {
    renderHistory();
    document.getElementById("historyOverlay").hidden = false;
  });

  // Menus & Modals
  document.getElementById("menuBtn").addEventListener("click", () => {
    document.getElementById("menuOverlay").hidden = false;
  });
  document.getElementById("closeMenuBtn").addEventListener("click", () => {
    document.getElementById("menuOverlay").hidden = true;
  });
  document.getElementById("closeHistoryBtn").addEventListener("click", () => {
    document.getElementById("historyOverlay").hidden = true;
  });
  document.getElementById("searchBtn").addEventListener("click", () => {
    renderRateSearch();
    document.getElementById("searchOverlay").hidden = false;
    document.getElementById("rateSearchInput").focus();
  });
  document.getElementById("closeSearchBtn").addEventListener("click", () => {
    document.getElementById("searchOverlay").hidden = true;
  });

  document.getElementById("rateSearchInput").addEventListener("input", (e) => {
    renderRateSearch(e.target.value);
  });

  function clearHistory() {
    localStorage.removeItem(STATE_KEY);
    renderHistory();
    showToast("History cleared");
  }
  document.getElementById("clearHistoryBtn").addEventListener("click", clearHistory);
  document.getElementById("clearHistoryFromMenu").addEventListener("click", () => {
    clearHistory();
    document.getElementById("menuOverlay").hidden = true;
  });

  // Close overlays on backdrop click
  ["menuOverlay", "historyOverlay", "searchOverlay"].forEach(id => {
    document.getElementById(id).addEventListener("click", (e) => {
      if (e.target.id === id) e.currentTarget.hidden = true;
    });
  });

  // Keyboard support
  window.addEventListener("keydown", (e) => {
    if (document.activeElement.tagName === "INPUT") return;
    if (/^[0-9]$/.test(e.key) || "+-*/.".includes(e.key)) {
      appendValue(e.key);
    } else if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      handleEquals();
    } else if (e.key === "Backspace") {
      handleBackspace();
    } else if (e.key === "Escape") {
      handleClear();
    } else if (e.key === "%") {
      handlePercent();
    }
  });

  // Initialize with empty zero display
  updateDisplay();
})();
