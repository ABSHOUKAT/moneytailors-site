// MoneyTailors site builder. Runs in Cloudflare before every deploy.
// Reads content/posts.json, then writes insights/<slug>.html for each article,
// the article lists on the home and insights pages, and the sitemap entries.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';

const SITE = 'https://moneytailors.com';
const MIN_ARTICLES = 150; // safety stop: never publish if articles have gone missing

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const niceDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const swap = (text, from, to, file) => {
  if (text.split(from).length !== 2) throw new Error(`Expected exactly one "${from}" in ${file}`);
  return text.replace(from, () => to);
};
const between = (text, tag, body, file) => {
  const a = `<!-- ${tag}:START -->`, b = `<!-- ${tag}:END -->`;
  const i = text.indexOf(a), j = text.indexOf(b);
  if (i < 0 || j < i) throw new Error(`Markers ${tag} missing in ${file}`);
  return text.slice(0, i + a.length) + '\n' + body + '\n' + text.slice(j);
};

const posts = JSON.parse(readFileSync('content/posts.json', 'utf8'));
if (posts.length < MIN_ARTICLES) throw new Error(`Only ${posts.length} articles found. Stopping so the live site is not damaged.`);
for (const p of posts) if (!/^[a-z0-9-]+$/.test(p.slug)) throw new Error(`Bad article address: ${p.slug}`);
posts.sort((a, b) => b.date.localeCompare(a.date)); // stable: keeps file order within a day

const url = p => `/insights/${p.slug}`;
const card = p => `    <a class="insight-card" data-category="${esc(p.category)}" href="${url(p)}">
      <div class="insight-meta"><span class="tag tag-analysis">${esc(p.category || 'Analysis')}</span><span class="insight-date mono">${niceDate(p.date)}</span></div>
      <div class="insight-body"><div class="insight-title">${esc(p.title)}</div><div class="insight-excerpt">${esc(p.excerpt)}</div></div>
    </a>`;

// Article pages use post.html as the template, with root-relative links
let tpl = readFileSync('post.html', 'utf8')
  .replace(/(href|src)="(?!https?:|\/|#|mailto:|data:)([^"]*)"/g, (m, k, v) => {
    v = v.replace(/^index\.html/, '').replace(/\.html(?=#|$)/, '');
    return `${k}="/${v}"`;
  });
tpl = swap(tpl, '<script src="/js/blog.js"></script>\n<script>loadPost();</script>\n', '', 'post.html');

rmSync('insights', { recursive: true, force: true });
mkdirSync('insights');
posts.forEach((p, i) => {
  const link = SITE + url(p);
  const img = p.image && existsSync('.' + p.image) ? SITE + p.image : SITE + '/images/logo-full.png';
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.excerpt,
    datePublished: p.date, dateModified: p.date, image: img, mainEntityOfPage: link,
    author: { '@type': 'Organization', name: 'MoneyTailors', url: SITE + '/about' },
    publisher: { '@type': 'Organization', name: 'MoneyTailors', logo: { '@type': 'ImageObject', url: SITE + '/images/logo-full.png' } },
  };
  const head = `<title>${esc(p.title)} | MoneyTailors</title>
  <meta name="description" content="${esc(p.excerpt)}">
  <link rel="canonical" href="${link}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(p.title)}">
  <meta property="og:description" content="${esc(p.excerpt)}">
  <meta property="og:url" content="${link}">
  <meta property="og:image" content="${img}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  const newer = posts[i - 1], older = posts[i + 1];
  const nav = [
    older && `<p><strong>Previous:</strong> <a href="${url(older)}">${esc(older.title)}</a></p>`,
    newer && `<p><strong>Next:</strong> <a href="${url(newer)}">${esc(newer.title)}</a></p>`,
  ].filter(Boolean).join('\n        ');
  const body = `<div id="post-wrapper">
    <article>
      <div class="post-header" style="margin-bottom:40px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px"><span class="tag tag-analysis">${esc(p.category)}</span><time class="mono" datetime="${p.date}" style="font-size:12px;color:var(--body)">${niceDate(p.date)}</time></div>
        <h1 style="font-family:var(--font-h);font-size:clamp(26px,4vw,40px);font-weight:700;color:var(--primary);line-height:1.15;letter-spacing:-0.5px;margin-bottom:16px">${esc(p.title)}</h1>
        <p style="font-size:16px;color:var(--body);line-height:1.7;max-width:680px">${esc(p.excerpt)}</p>
        <hr style="border:none;border-top:1px solid var(--rim);margin-top:28px">
      </div>
      <div class="post-content" style="max-width:720px">${p.content}</div>
    </article>
    <div class="post-content" style="max-width:720px;margin-top:48px;padding-top:24px;border-top:1px solid var(--rim)">
        ${nav}
    </div>
    <a href="/insights" class="btn btn-outline">← Back to Insights</a>
  </div>`;
  let page = tpl.replace(/<title>[^<]*<\/title>\s*<meta name="description"[^>]*>/, () => head);
  page = swap(page, '<div id="post-wrapper"></div>', body, 'post.html');
  writeFileSync(`insights/${p.slug}.html`, page);
});

for (const [file, list] of [['insights.html', posts], ['index.html', posts.slice(0, 3)]])
  writeFileSync(file, between(readFileSync(file, 'utf8'), 'ARTICLES', list.map(card).join('\n'), file));
writeFileSync('sitemap.xml', between(readFileSync('sitemap.xml', 'utf8'), 'ARTICLES',
  posts.map(p => `  <url><loc>${SITE}${url(p)}</loc><lastmod>${p.date}</lastmod></url>`).join('\n'), 'sitemap.xml'));
console.log(`Built ${posts.length} article pages, newest ${posts[0].date}`);
