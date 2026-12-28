/* fire-calculator.js — MoneyTailors V2 */

const FIRE_CURRENCIES = {
  USD: { symbol: '$',   name: 'US Dollar',   rate: 1 },
  SAR: { symbol: 'SAR ',name: 'Saudi Riyal', rate: 3.75 },
  PKR: { symbol: 'PKR ',name: 'Pakistani Rupee', rate: 278 },
  AED: { symbol: 'AED ',name: 'UAE Dirham',  rate: 3.67 },
};

let fireRates = { USD: 1, SAR: 3.75, PKR: 278, AED: 3.67 };
let fireChart = null;

async function fetchFireRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const data = await res.json();
    if (data && data.result === 'success' && data.rates) {
      fireRates.SAR = data.rates.SAR || 3.75;
      fireRates.PKR = data.rates.PKR || 278;
      fireRates.AED = data.rates.AED || 3.67;
      const badge = document.getElementById('fire-rate-badge');
      if (badge) badge.textContent = 'Live rates ✓';
    }
  } catch(e) {
    const badge = document.getElementById('fire-rate-badge');
    if (badge) badge.textContent = 'Using fixed rates';
  }
}

function fireFmt(n, decimals) {
  decimals = decimals === undefined ? 0 : decimals;
  if (isNaN(n) || !isFinite(n)) return '—';
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fireConvert(usdAmount) {
  var cur = (document.getElementById('fire-currency') || {}).value || 'USD';
  return usdAmount * (fireRates[cur] || 1);
}

function fireSym() {
  var cur = (document.getElementById('fire-currency') || {}).value || 'USD';
  return (FIRE_CURRENCIES[cur] || FIRE_CURRENCIES.USD).symbol;
}

function getVal(id, fallback) {
  var el = document.getElementById(id);
  if (!el) return fallback;
  var v = parseFloat(el.value);
  return isNaN(v) ? fallback : v;
}

function getMonthlyExpenses() {
  var total = 0;
  document.querySelectorAll('.expense-input').forEach(function(inp) {
    total += parseFloat(inp.value) || 0;
  });
  return total;
}

function getAssetMix() {
  var cash   = getVal('fire-mix-cash',   10);
  var stocks = getVal('fire-mix-stocks', 50);
  var bonds  = getVal('fire-mix-bonds',  40);
  var sum = cash + stocks + bonds;
  if (sum <= 0) return 0.033;
  return (cash/sum * 0.001) + (stocks/sum * 0.05) + (bonds/sum * 0.02);
}

function calcFIRE() {
  try {
    var curAge     = getVal('fire-current-age', 35);
    var retireAge  = getVal('fire-retire-age', 55);
    var annualExp  = getVal('fire-expenses', 40000);
    var annualSav  = getVal('fire-savings', 20000);
    var savGrowth  = getVal('fire-savings-growth', 0.5) / 100;
    var portfolio  = getVal('fire-portfolio', 100000);
    var withdrawal = getVal('fire-withdrawal', 3.3) / 100;
    var expRatio   = getVal('fire-expense-ratio', 80) / 100;
    var otherInc   = getVal('fire-other-income', 0);
    var downsize   = getVal('fire-downsize', 0);
    var medical    = getVal('fire-medical', 0);

    var growthRate = getAssetMix();
    var monthlyExp = getMonthlyExpenses();
    var effectiveAnnualExp = monthlyExp > 0 ? monthlyExp * 12 : annualExp;
    var retireExp = (effectiveAnnualExp * expRatio) + medical - otherInc;
    if (retireExp < 0) retireExp = 0;
    var targetPortfolio = retireExp / withdrawal;

    var ages = [], portfolios = [], targets = [];
    var pf = portfolio + downsize;
    var sav = annualSav;
    var actualRetireAge = null;

    for (var age = curAge; age <= 80; age++) {
      ages.push(age);
      portfolios.push(Math.round(pf));
      targets.push(Math.round(targetPortfolio));
      if (pf >= targetPortfolio && actualRetireAge === null) actualRetireAge = age;
      pf = pf + (pf * growthRate) + sav;
      sav = sav * (1 + savGrowth);
    }

    var sym = fireSym();
    var conv = function(v) { return fireConvert(v); };

    // Show result section
    var rEl = document.getElementById('fire-result');
    if (rEl) rEl.style.display = 'block';

    setText('fire-result-age', actualRetireAge ? actualRetireAge : '80+');
    setText('fire-result-target', sym + fireFmt(conv(targetPortfolio)));
    setText('fire-result-current', sym + fireFmt(conv(portfolio)));
    setText('fire-result-annual-exp', sym + fireFmt(conv(retireExp)));
    setText('fire-result-rate', (growthRate * 100).toFixed(2) + '%');
    setText('fire-result-withdrawal', (withdrawal * 100).toFixed(1) + '%');

    var shortfall = Math.max(0, targetPortfolio - portfolio);
    var sfRow = document.getElementById('fire-shortfall-row');
    if (shortfall > 0) {
      setText('fire-result-shortfall', sym + fireFmt(conv(shortfall)));
      if (sfRow) sfRow.style.display = '';
    } else {
      if (sfRow) sfRow.style.display = 'none';
    }

    var statusEl = document.getElementById('fire-status');
    if (statusEl) {
      if (actualRetireAge !== null && actualRetireAge <= retireAge) {
        statusEl.textContent = '✓ On track — retire at age ' + actualRetireAge;
        statusEl.className = 'fire-status-on';
      } else if (actualRetireAge !== null) {
        statusEl.textContent = '⚠ Retire at age ' + actualRetireAge + ' (target: ' + retireAge + ')';
        statusEl.className = 'fire-status-off';
      } else {
        statusEl.textContent = '✗ Target not reached by age 80 at current savings rate';
        statusEl.className = 'fire-status-off';
      }
    }

    renderFireChart(ages, portfolios.map(conv), targets.map(conv), sym, actualRetireAge);

  } catch(e) {
    console.error('FIRE calc error:', e);
    var rEl = document.getElementById('fire-result');
    if (rEl) {
      rEl.style.display = 'block';
      rEl.innerHTML = '<div style="color:var(--red);padding:16px">Error: ' + e.message + '</div>';
    }
  }
}

function setText(id, val) {
  var el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderFireChart(ages, portfolios, targets, sym, retireAge) {
  try {
    var canvas = document.getElementById('fire-chart');
    if (!canvas) return;
    if (typeof Chart === 'undefined') {
      canvas.parentElement.innerHTML = '<p style="color:var(--body);font-size:13px;padding:20px">Chart unavailable — results shown above.</p>';
      return;
    }
    if (fireChart) { try { fireChart.destroy(); } catch(e){} fireChart = null; }
    var ctx = canvas.getContext('2d');
    fireChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: ages,
        datasets: [
          {
            label: 'Your Portfolio',
            data: portfolios,
            borderColor: '#D4A85A',
            backgroundColor: 'rgba(212,168,90,0.12)',
            fill: true, tension: 0.4, pointRadius: 0, pointHoverRadius: 5, borderWidth: 2.5
          },
          {
            label: 'FIRE Target',
            data: targets,
            borderColor: '#00E57A',
            borderDash: [6,4],
            fill: false, tension: 0, pointRadius: 0, pointHoverRadius: 5, borderWidth: 2,
            backgroundColor: 'transparent'
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 600 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { color: '#7A9BB5', font: { family: 'Inter', size: 12 }, boxWidth: 20, padding: 16 } },
          tooltip: {
            backgroundColor: '#0C1017', borderColor: '#1A2535', borderWidth: 1,
            titleColor: '#E8DCC4', bodyColor: '#7A9BB5',
            callbacks: { label: function(c) { return ' ' + c.dataset.label + ': ' + sym + Number(c.raw).toLocaleString(); } }
          }
        },
        scales: {
          x: {
            ticks: { color: '#7A9BB5', font: { size: 11 }, maxTicksLimit: 10 },
            grid: { color: 'rgba(26,37,53,0.5)' },
            title: { display: true, text: 'Age', color: '#7A9BB5', font: { size: 11 } }
          },
          y: {
            ticks: {
              color: '#7A9BB5', font: { size: 11 },
              callback: function(v) { return sym + (v >= 1000000 ? (v/1000000).toFixed(1)+'M' : v >= 1000 ? (v/1000).toFixed(0)+'K' : v); }
            },
            grid: { color: 'rgba(26,37,53,0.5)' }
          }
        }
      }
    });
  } catch(e) {
    console.error('Chart render error:', e);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  fetchFireRates();

  var curSel = document.getElementById('fire-currency');
  if (curSel) {
    curSel.addEventListener('change', function() {
      var rEl = document.getElementById('fire-result');
      if (rEl && rEl.style.display !== 'none') calcFIRE();
    });
  }

  ['fire-mix-cash','fire-mix-stocks','fire-mix-bonds'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', function() {
      var c = getVal('fire-mix-cash',0);
      var s = getVal('fire-mix-stocks',0);
      var b = getVal('fire-mix-bonds',0);
      var warn = document.getElementById('fire-mix-warn');
      if (warn) warn.style.display = (Math.round(c+s+b) !== 100) ? 'block' : 'none';
    });
  });
});
