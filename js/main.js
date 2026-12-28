/* main.js — MoneyTailors V2 */

document.addEventListener('DOMContentLoaded', () => {

  // ── 1. NAV DRAWER ──────────────────────────────────────────
  const hamburger = document.querySelector('.nav-hamburger');
  const navLinks  = document.querySelector('.nav-links');

  // Create overlay once
  var overlay = document.getElementById('nav-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'nav-overlay';
    overlay.className = 'nav-overlay';
    document.body.appendChild(overlay);
  }

  function openNav() {
    if (!navLinks) return;
    navLinks.classList.add('open');
    hamburger && hamburger.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeNav() {
    if (!navLinks) return;
    navLinks.classList.remove('open');
    hamburger && hamburger.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function() {
      navLinks.classList.contains('open') ? closeNav() : openNav();
    });
    overlay.addEventListener('click', closeNav);
    // Close when any nav link clicked
    navLinks.querySelectorAll('a').forEach(function(a) {
      a.addEventListener('click', closeNav);
    });
  }

  // ── 2. ACTIVE NAV LINK ─────────────────────────────────────
  var path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(function(a) {
    var href = a.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  // ── 3. SCROLL REVEAL ───────────────────────────────────────
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.fade-up').forEach(function(el) {
      observer.observe(el);
    });
  }

  // ── 4. PORTFOLIO SIDEBAR MOBILE TOGGLE ─────────────────────
  var sidebar = document.querySelector('.pf-sidebar');
  if (sidebar) {
    // Wrap inner content in .pf-sidebar-body if not already done
    if (!sidebar.querySelector('.pf-sidebar-body')) {
      var body = document.createElement('div');
      body.className = 'pf-sidebar-body';
      while (sidebar.firstChild) body.appendChild(sidebar.firstChild);
      sidebar.appendChild(body);
    }
    // Add toggle button
    var toggleBtn = document.createElement('button');
    toggleBtn.className = 'pf-sidebar-toggle';
    toggleBtn.innerHTML = '<span>📂 My Portfolios</span><span class="toggle-arrow">▼</span>';
    sidebar.insertBefore(toggleBtn, sidebar.firstChild);

    var sidebarBody = sidebar.querySelector('.pf-sidebar-body');

    function updateSidebarLayout() {
      if (window.innerWidth <= 900) {
        // Start collapsed on mobile
        if (!sidebarBody.classList.contains('collapsed') && !sidebarBody.dataset.init) {
          sidebarBody.classList.add('collapsed');
          toggleBtn.classList.add('collapsed');
          sidebarBody.style.maxHeight = '0';
          sidebarBody.dataset.init = '1';
        }
      } else {
        sidebarBody.classList.remove('collapsed');
        toggleBtn.classList.remove('collapsed');
        sidebarBody.style.maxHeight = '';
      }
    }

    toggleBtn.addEventListener('click', function() {
      var isCollapsed = sidebarBody.classList.toggle('collapsed');
      toggleBtn.classList.toggle('collapsed', isCollapsed);
      sidebarBody.style.maxHeight = isCollapsed ? '0' : sidebarBody.scrollHeight + 'px';
    });

    window.addEventListener('resize', updateSidebarLayout);
    updateSidebarLayout();
  }

  // ── 5. PWA INSTALL PROMPTS ─────────────────────────────────
  initPWA();

  // ── 6. MARKET DATA (homepage) ──────────────────────────────
  animateMarketData();
});


// ── PWA: Android (beforeinstallprompt) + iOS (manual instructions) ──
var deferredInstallPrompt = null;

function initPWA() {
  var dismissed = localStorage.getItem('pwa-dismissed');
  if (dismissed) return;

  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  var isInStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

  // Don't show if already installed
  if (isInStandaloneMode) return;

  if (isIOS) {
    // iOS: show manual instructions banner after 3 seconds
    setTimeout(function() {
      var bar = document.getElementById('ios-install-bar');
      if (bar) bar.classList.add('show');
    }, 3000);

    var closeBtn = document.getElementById('ios-bar-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function() {
        var bar = document.getElementById('ios-install-bar');
        if (bar) bar.classList.remove('show');
        localStorage.setItem('pwa-dismissed', '1');
      });
    }
  } else {
    // Android/Chrome: wait for browser prompt
    window.addEventListener('beforeinstallprompt', function(e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      var bar = document.getElementById('pwa-install-bar');
      if (bar) bar.classList.add('show');
    });

    var installBtn = document.getElementById('pwa-install-btn');
    if (installBtn) {
      installBtn.addEventListener('click', async function() {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        var result = await deferredInstallPrompt.userChoice;
        if (result.outcome === 'accepted') {
          var bar = document.getElementById('pwa-install-bar');
          if (bar) bar.classList.remove('show');
        }
        deferredInstallPrompt = null;
      });
    }

    var closeBtn = document.getElementById('pwa-install-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function() {
        var bar = document.getElementById('pwa-install-bar');
        if (bar) bar.classList.remove('show');
        localStorage.setItem('pwa-dismissed', '1');
      });
    }
  }
}


// ── Live market snapshot (homepage) ──
var SNAPSHOT_METALS = [
  { idx: 0, sym: 'XAU', label: 'XAU/USD', name: 'Gold' },
  { idx: 1, sym: 'XAG', label: 'XAG/USD', name: 'Silver' },
];
var SNAPSHOT_CRYPTO = [
  { idx: 2, id: 'bitcoin',  label: 'BTC/USD', name: 'Bitcoin'  },
  { idx: 3, id: 'ethereum', label: 'ETH/USD', name: 'Ethereum' },
];
var SNAPSHOT_FX = [
  { idx: 4, base: 'EUR', quote: 'USD', label: 'EUR/USD', name: 'Euro / Dollar' },
  { idx: 5, base: 'USD', quote: 'JPY', label: 'USD/JPY', name: 'Dollar / Yen'  },
];

function fmtSnapPrice(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  if (n >= 1000) return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (n >= 1)    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return Number(n).toFixed(4);
}

function paintSnapshotRow(idx, label, name, price, pct) {
  var row = document.querySelector('.market-row[data-idx="' + idx + '"]');
  if (!row) return;
  var symEl    = row.querySelector('.market-symbol');
  var nameEl   = row.querySelector('.market-name');
  var priceEl  = row.querySelector('.market-price');
  var changeEl = row.querySelector('.market-change');
  if (symEl)   symEl.textContent  = label;
  if (nameEl)  nameEl.textContent = name;
  if (priceEl) priceEl.textContent = fmtSnapPrice(price);
  if (changeEl) {
    if (pct === null || pct === undefined || isNaN(pct)) {
      changeEl.textContent = ''; changeEl.className = 'market-change';
    } else {
      changeEl.textContent = (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
      changeEl.className = 'market-change ' + (pct >= 0 ? 'up' : 'down');
    }
  }
}

async function loadSnapshotMetals() {
  await Promise.all(SNAPSHOT_METALS.map(async function(m) {
    try {
      var res  = await fetch('https://api.gold-api.com/price/' + m.sym);
      var data = await res.json();
      paintSnapshotRow(m.idx, m.label, m.name, data && data.price ? data.price : null, null);
    } catch(e) { paintSnapshotRow(m.idx, m.label, m.name, null, null); }
  }));
}

async function loadSnapshotCrypto() {
  var ids = SNAPSHOT_CRYPTO.map(function(r) { return r.id; }).join(',');
  try {
    var res  = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=' + ids + '&vs_currencies=usd&include_24hr_change=true');
    var data = await res.json();
    SNAPSHOT_CRYPTO.forEach(function(r) {
      var d = data[r.id];
      paintSnapshotRow(r.idx, r.label, r.name, d && d.usd ? d.usd : null, d ? d.usd_24h_change : null);
    });
  } catch(e) { SNAPSHOT_CRYPTO.forEach(function(r) { paintSnapshotRow(r.idx, r.label, r.name, null, null); }); }
}

async function loadSnapshotFx() {
  try {
    var res  = await fetch('https://open.er-api.com/v6/latest/USD');
    var data = await res.json();
    if (!data || data.result !== 'success' || !data.rates) throw new Error('bad fx');
    var r = data.rates;
    SNAPSHOT_FX.forEach(function(row) {
      var price = row.base === 'USD' ? r[row.quote] : (r[row.base] ? 1 / r[row.base] : null);
      paintSnapshotRow(row.idx, row.label, row.name, price, null);
    });
  } catch(e) { SNAPSHOT_FX.forEach(function(row) { paintSnapshotRow(row.idx, row.label, row.name, null, null); }); }
}

function animateMarketData() {
  SNAPSHOT_METALS.concat(SNAPSHOT_CRYPTO).concat(SNAPSHOT_FX).forEach(function(r) {
    var row = document.querySelector('.market-row[data-idx="' + r.idx + '"]');
    if (row) {
      var s = row.querySelector('.market-symbol'), n = row.querySelector('.market-name');
      if (s) s.textContent = r.label;
      if (n) n.textContent = r.name;
    }
  });
  loadSnapshotMetals();
  loadSnapshotCrypto();
  loadSnapshotFx();
  setInterval(function() { loadSnapshotMetals(); loadSnapshotCrypto(); loadSnapshotFx(); }, 300000);
}
