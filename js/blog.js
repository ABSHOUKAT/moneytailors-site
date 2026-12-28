/* blog.js — MoneyTailors */

const POSTS_URL = 'https://raw.githubusercontent.com/ABSHOUKAT/moneytailors-site/main/content/posts.json';

// Article pictures live in the GitHub repo, so point to them there
const IMG_BASE = 'https://raw.githubusercontent.com/ABSHOUKAT/moneytailors-site/main/images/blog/';
function fixImages(content) {
  return content.replace(/src="\/images\/blog\//g, 'src="' + IMG_BASE);
}

// ---- Single post page ----
async function loadPost() {
  const params  = new URLSearchParams(window.location.search);
  const slug    = params.get('slug');
  const wrapper = document.getElementById('post-wrapper');
  if (!wrapper || !slug) return;

  wrapper.innerHTML = '<div class="spinner"></div>';

  // Old links (/post?slug=...) go to the article's own page once it is built
  try {
    const page = '/insights/' + encodeURIComponent(slug);
    const check = await fetch(page, { method: 'HEAD' });
    if (check.ok) { location.replace(page); return; }
  } catch (e) { /* show the article here instead */ }

  try {
    const res   = await fetch(POSTS_URL + '?v=' + Date.now());
    const posts = await res.json();
    const post  = posts.find(p => p.slug === slug);

    if (!post) {
      wrapper.innerHTML = '<div class="empty-state"><h3>Post not found</h3><p><a href="insights.html" style="color:var(--cyan)">Back to Insights</a></p></div>';
      return;
    }

    // Update page meta
    document.title = post.title + ' | MoneyTailors';
    const desc = document.querySelector('meta[name="description"]');
    if (desc && post.excerpt) desc.setAttribute('content', post.excerpt);

    // Tell Google the official address of this article
    let canon = document.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement('link');
      canon.rel = 'canonical';
      document.head.appendChild(canon);
    }
    canon.href = 'https://moneytailors.com/insights/' + encodeURIComponent(post.slug);

    const tagClass = 'tag-' + (post.category || 'analysis').toLowerCase();
    wrapper.innerHTML = `
      <div class="post-header" style="margin-bottom:40px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px">
          <span class="tag ${tagClass}">${post.category || 'Analysis'}</span>
          <span class="mono" style="font-size:12px;color:var(--body)">${formatDate(post.date)}</span>
        </div>
        <h1 style="font-family:var(--font-h);font-size:clamp(26px,4vw,40px);font-weight:700;color:var(--primary);line-height:1.15;letter-spacing:-0.5px;margin-bottom:16px">${escHtml(post.title)}</h1>
        <p style="font-size:16px;color:var(--body);line-height:1.7;max-width:680px">${escHtml(post.excerpt || '')}</p>
        <hr style="border:none;border-top:1px solid var(--rim);margin-top:28px">
      </div>
      <div class="post-content" style="max-width:720px">${fixImages(post.content || '<p>Full article content coming soon.</p>')}</div>
      <div style="margin-top:48px;padding-top:24px;border-top:1px solid var(--rim)">
        <a href="insights.html" class="btn btn-outline">← Back to Insights</a>
      </div>`;

  } catch (e) {
    wrapper.innerHTML = '<div class="empty-state"><h3>Failed to load post</h3></div>';
  }
}

// ---- Category filter ----
function initCategoryFilter() {
  const cards = document.querySelectorAll('#insights-grid .insight-card');
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.filter;
      cards.forEach(c => { c.style.display = cat === 'all' || c.dataset.category === cat ? '' : 'none'; });
    });
  });
}

// ---- Helpers ----
function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return dateStr; }
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
