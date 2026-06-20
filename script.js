document.addEventListener('DOMContentLoaded', () => {
  const exprDisplay = document.getElementById('expr-display');
  const resultDisplay = document.getElementById('result-display');
  const toggleHistoryBtn = document.getElementById('toggle-history-btn');
  const historySidebar = document.getElementById('history-sidebar');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const historyItemsContainer = document.getElementById('history-items-container');
  const buttonsContainer = document.getElementById('buttons-container');

  let expression = '';
  let result = '0';
  let isCalculated = false;
  let history = JSON.parse(localStorage.getItem('calc_history')) || [];

  // Update localStorage and UI list
  function saveHistory() {
    localStorage.setItem('calc_history', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    historyItemsContainer.innerHTML = '';
    if (history.length === 0) {
      historyItemsContainer.innerHTML = '<div class="empty-history">Belum ada riwayat</div>';
      return;
    }

    history.forEach((item, index) => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      historyItem.innerHTML = `
        <div class="history-item-exp">${item.expr}</div>
        <div class="history-item-res">${item.res}</div>
      `;
      historyItem.addEventListener('click', () => {
        expression = item.expr;
        result = item.res;
        isCalculated = true;
        updateScreen();
      });
      historyItemsContainer.appendChild(historyItem);
    });
  }

  function updateScreen() {
    exprDisplay.textContent = expression;
    // Replace standard operator signs with nice ones for display
    let formattedExpr = expression
      .replace(/\*/g, ' × ')
      .replace(/\//g, ' ÷ ')
      .replace(/\+/g, ' + ')
      .replace(/\-/g, ' − ');
    exprDisplay.textContent = formattedExpr;
    resultDisplay.textContent = result;
    
    // Automatically scroll output to the right if long
    resultDisplay.scrollLeft = resultDisplay.scrollWidth;
  }

  function clearAll() {
    expression = '';
    result = '0';
    isCalculated = false;
    updateScreen();
  }

  function deleteLast() {
    if (isCalculated) {
      clearAll();
      return;
    }
    expression = expression.slice(0, -1);
    if (expression === '') {
      result = '0';
    }
    updateScreen();
  }

  function appendCharacter(char) {
    if (isCalculated) {
      // If result is already computed and user clicks a number, start a new expression
      if (!isNaN(char) || char === '.' || char === '(' || char === ')') {
        expression = '';
      } else {
        // If user clicks an operator, continue operating on the previous result
        expression = result;
      }
      isCalculated = false;
    }

    // Input validations
    const lastChar = expression.slice(-1);
    const operators = ['+', '-', '*', '/', '%'];
    
    // Prevent double operators
    if (operators.includes(char) && operators.includes(lastChar)) {
      expression = expression.slice(0, -1) + char;
      updateScreen();
      return;
    }

    // Prevent starting with operators except minus or parenthesis
    if (expression === '' && ['+', '*', '/', '%'].includes(char)) {
      return;
    }

    expression += char;
    updateScreen();
  }

  function toggleSign() {
    if (isCalculated) {
      expression = result;
      isCalculated = false;
    }

    // Simple sign toggle logic
    if (expression.startsWith('-')) {
      expression = expression.slice(1);
    } else if (expression !== '0' && expression !== '') {
      // If it's a compound expression, wrap it or toggle the last number
      // For simplicity, we toggle the whole expression if it doesn't start with -
      expression = '-' + expression;
    }
    updateScreen();
  }

  // Safe Math evaluation helper
  function evaluateExpression(expr) {
    try {
      // Check for empty or invalid characters
      if (!expr || /[^0-9\+\-\*\/\.\(\)\%\s]/g.test(expr)) {
        return 'Error';
      }

      // Pre-process percentages: e.g. "50%" -> "50/100", "50%*2" -> "50/100*2"
      // Match percentage sign, replace it with /100
      let sanitized = expr.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

      // Safe evaluation using Function
      // Because we strictly whitelisted the characters, it is safe from XSS injection
      const evalFn = new Function(`return (${sanitized})`);
      const calcResult = evalFn();

      if (calcResult === Infinity || calcResult === -Infinity) {
        return 'Bagi 0';
      }
      
      if (isNaN(calcResult)) {
        return 'Error';
      }

      // Limit floating point numbers to 8 decimal places to avoid precision errors
      const roundedResult = Math.round(calcResult * 1e8) / 1e8;
      return roundedResult.toString();
    } catch (e) {
      return 'Error';
    }
  }

  function calculateResult() {
    if (!expression) return;
    
    const finalResult = evaluateExpression(expression);
    
    if (finalResult !== 'Error' && finalResult !== 'Bagi 0') {
      // Save to history
      history.unshift({ expr: expression, res: finalResult });
      // Keep only top 20 items in history
      if (history.length > 20) {
        history.pop();
      }
      saveHistory();
    }
    
    result = finalResult;
    isCalculated = true;
    updateScreen();
  }

  // Event listener for buttons
  buttonsContainer.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;

    const val = target.getAttribute('data-val');
    const action = target.getAttribute('data-action');

    if (val) {
      appendCharacter(val);
    } else if (action) {
      switch (action) {
        case 'clear':
          clearAll();
          break;
        case 'backspace':
          deleteLast();
          break;
        case 'toggle-sign':
          toggleSign();
          break;
        case 'calculate':
          calculateResult();
          break;
      }
    }
  });

  // Toggle History Sidebar
  toggleHistoryBtn.addEventListener('click', () => {
    historySidebar.classList.toggle('collapsed');
  });

  // Clear History
  clearHistoryBtn.addEventListener('click', () => {
    history = [];
    saveHistory();
  });

  // Keyboard support
  document.addEventListener('keydown', (e) => {
    const key = e.key;

    if (key >= '0' && key <= '9') {
      appendCharacter(key);
    } else if (key === '.') {
      appendCharacter('.');
    } else if (key === '+') {
      appendCharacter('+');
    } else if (key === '-') {
      appendCharacter('-');
    } else if (key === '*') {
      appendCharacter('*');
    } else if (key === '/') {
      appendCharacter('/');
    } else if (key === '%') {
      appendCharacter('%');
    } else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      calculateResult();
    } else if (key === 'Backspace') {
      deleteLast();
    } else if (key === 'Escape' || key.toLowerCase() === 'c') {
      clearAll();
    }
  });

  // Initial render
  renderHistory();
});
