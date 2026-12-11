(() => {
  const calc = document.getElementById('calculator');
  if (!calc) return;

  const displayEl = document.getElementById('display');
  const historyEl = document.getElementById('history');
  const buttons = [...calc.querySelectorAll('.calc-btn')];

  const MAX_DIGITS = 12;
  const OP_SYMBOLS = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  const KEY_MAP = {
    Enter: '=', '=': '=',
    Backspace: 'DEL',
    Escape: 'AC', Delete: 'AC',
    '+': '+', '-': '-', '*': '*', x: '*', X: '*', '/': '/',
    '.': '.', ',': '.', '%': '%'
  };

  const state = {
    current: '0',        // number currently shown (string)
    previous: null,      // first operand (string)
    operator: null,      // + - * /
    overwrite: false,    // next digit replaces the display
    error: false,        // error state (e.g. divide by zero)
    history: ''          // small expression line above the display
  };

  /* ---------- Formatting & rendering ---------- */

  function formatNumber(str) {
    if (/e/i.test(str)) return str;               // scientific notation, leave as is
    const isNeg = str.startsWith('-');
    const body = isNeg ? str.slice(1) : str;
    const [intPart, decPart] = body.split('.');
    const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (isNeg ? '-' : '') + withCommas + (decPart !== undefined ? '.' + decPart : '');
  }

  function render(animate = true) {
    const text = state.error ? 'Error' : formatNumber(state.current);

    displayEl.textContent = text;
    displayEl.classList.toggle('error', state.error);
    displayEl.classList.toggle('shrink', text.length > 9 && text.length <= 12);
    displayEl.classList.toggle('shrink-2', text.length > 12);
    historyEl.textContent = state.history;

    if (animate) {
      displayEl.classList.remove('pop');
      void displayEl.offsetWidth; // restart the CSS animation
      displayEl.classList.add('pop');
    }
  }

  /* ---------- Visual effects ---------- */

  function createRipple(e, btn) {
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');

    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  function flash(key) {
    const btn = buttons.find(b => b.dataset.key === key);
    if (!btn) return;
    btn.classList.add('active');
    setTimeout(() => btn.classList.remove('active'), 120);
  }

  function shake() {
    calc.classList.remove('shake');
    void calc.offsetWidth;
    calc.classList.add('shake');
  }

  /* ---------- State changes ---------- */

  function clearAll() {
    Object.assign(state, {
      current: '0', previous: null, operator: null,
      overwrite: false, error: false, history: ''
    });
    render(false);
  }

  function showError(message) {
    Object.assign(state, {
      current: '0', previous: null, operator: null,
      overwrite: true, error: true, history: message
    });
    shake();
    render();
  }

  function inputDigit(digit) {
    if (state.overwrite) {
      state.current = digit;
      state.overwrite = false;
    } else if (state.current === '0') {
      state.current = digit;
    } else {
      if (state.current.replace(/[-.]/g, '').length >= MAX_DIGITS) return;
      state.current += digit;
    }
    render();
  }

  function inputDecimal() {
    if (state.overwrite) {
      state.current = '0.';
      state.overwrite = false;
    } else if (!state.current.includes('.')) {
      state.current += '.';
    }
    render();
  }

  function compute() {
    if (state.operator === null || state.previous === null) return false;

    const a = parseFloat(state.previous);
    const b = parseFloat(state.current);
    let result;

    switch (state.operator) {
      case '+': result = a + b; break;
      case '-': result = a - b; break;
      case '*': result = a * b; break;
      case '/':
        if (b === 0) {
          showError('Cannot divide by zero');
          return false;
        }
        result = a / b;
        break;
    }

    if (!Number.isFinite(result)) {
      showError('Number too large');
      return false;
    }

    result = parseFloat(result.toPrecision(12));
    state.current = String(result);
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    return true;
  }

  function setOperator(op) {
    // Chained operations: 2 + 3 × 4 computes 2 + 3 first
    if (state.operator && !state.overwrite) {
      if (!compute()) return;
    }

    state.previous = state.current;
    state.operator = op;
    state.overwrite = true;
    state.history = `${formatNumber(state.previous)} ${OP_SYMBOLS[op]}`;
    render(false);
  }

  function equals() {
    if (state.error || state.operator === null) return;

    const expression =
      `${formatNumber(state.previous)} ${OP_SYMBOLS[state.operator]} ${formatNumber(state.current)} =`;

    if (compute()) {
      state.history = expression;
    }
    render();
  }

  function toggleSign() {
    if (state.current === '0') return;
    state.current = state.current.startsWith('-')
      ? state.current.slice(1)
      : '-' + state.current;
    render(false);
  }

  function percent() {
    const value = parseFloat(state.current) / 100;
    state.current = String(parseFloat(value.toPrecision(12)));
    render(false);
  }

  function backspace() {
    if (state.overwrite) return;
    state.current = state.current.length > 1 ? state.current.slice(0, -1) : '0';
    if (state.current === '-') state.current = '0';
    render(false);
  }

  /* ---------- Input routing ---------- */

  function handleKey(key) {
    if (state.error) {
      clearAll();
      if (key === 'AC') return;
    }

    if (/^\d$/.test(key)) inputDigit(key);
    else if (key === '.') inputDecimal();
    else if (['+', '-', '*', '/'].includes(key)) setOperator(key);
    else if (key === '=') equals();
    else if (key === 'AC') clearAll();
    else if (key === 'DEL') backspace();
    else if (key === '+/-') toggleSign();
    else if (key === '%') percent();
  }

  /* ---------- Event listeners ---------- */

  // Mouse / touch
  buttons.forEach(btn => {
    btn.addEventListener('pointerdown', e => createRipple(e, btn));
    btn.addEventListener('click', () => handleKey(btn.dataset.key));
  });

  // Keyboard
  document.addEventListener('keydown', e => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let key = null;
    if (/^[0-9]$/.test(e.key)) key = e.key;
    else if (KEY_MAP[e.key]) key = KEY_MAP[e.key];
    if (!key) return;

    e.preventDefault();
    flash(key);
    handleKey(key);
  });

  render(false);
})();