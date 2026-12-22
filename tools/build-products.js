// Builds the product pages, product logos, menus and homepage section from tools/products.js.
// Run from anywhere:  node tools/build-products.js
// Safe to re-run: generated blocks in existing pages sit between <!-- products:* --> markers
// and are replaced on each run.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { categories, products } = require('./products.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); console.log('wrote', f); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const page = p => `product-${p.slug}.html`;
const catName = id => categories.find(c => c.id === id).name;

// ------------------------------------------------------------------ logos
// "ClearID" -> ["Clear", "ID"]; the second part is drawn in the brand colour.
function splitName(name) {
  const m = name.match(/^([A-Z][a-z]+)(.+)$/);
  return m ? [m[1], m[2]] : [name, ''];
}
function monogram(name) {
  const caps = name.replace(/[^A-Z]/g, '');
  return (caps.length >= 2 ? caps.slice(0, 2) : name.slice(0, 2)).toUpperCase();
}
function iconSvg(p, size = 64) {
  const [c1, c2] = p.color;
  const id = `g-${p.slug}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="64" height="64" rx="16" fill="url(#${id})"/>
  <circle cx="52" cy="12" r="22" fill="#fff" opacity=".12"/>
  <text x="32" y="42" text-anchor="middle" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="26" font-weight="700" fill="#fff" letter-spacing="-1">${monogram(p.name)}</text>
</svg>
`;
}
function logoSvg(p) {
  const [a, b] = splitName(p.name);
  const [c1, c2] = p.color;
  const id = `lg-${p.slug}`;
  const width = 76 + p.name.length * 17;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="64" viewBox="0 0 ${width} 64">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect x="2" y="6" width="52" height="52" rx="13" fill="url(#${id})"/>
  <circle cx="45" cy="15" r="17" fill="#fff" opacity=".12"/>
  <text x="28" y="41" text-anchor="middle" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="21" font-weight="700" fill="#fff" letter-spacing="-1">${monogram(p.name)}</text>
  <text x="66" y="42" font-family="Poppins, 'Segoe UI', Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="-0.5"><tspan fill="#151b2c">${esc(a)}</tspan><tspan fill="${c2}">${esc(b)}</tspan></text>
</svg>
`;
}

// ------------------------------------------------------------------ menus
function desktopMenu() {
  const groups = categories.map(c =>
    `<li class="sub-menu-title"><span>${esc(c.name)}</span></li>\n` +
    products.filter(p => p.category === c.id).map(p => `<li><a href="${page(p)}">${esc(p.name)}</a></li>`).join('\n')
  ).join('\n');
  return `<!-- products:menu -->\n<li class="products-menu"><a class="pages" href="products.html">Products</a>\n<ul class="sub-menu products-sub-menu">\n${groups}\n</ul>\n</li>\n<!-- /products:menu -->`;
}
function mobileMenu() {
  const items = products.map(p => `<li><a href="${page(p)}">${esc(p.name)}</a></li>`).join('\n');
  return `<!-- products:mmenu -->\n<li><a class="pages" href="products.html">Products</a>\n<ul>\n<li><a href="products.html">All products</a></li>\n${items}\n</ul>\n</li>\n<!-- /products:mmenu -->`;
}
// Insert (or refresh) a marked block. If the marker is missing, insert after `anchor`.
function upsert(html, name, block, anchorRe) {
  const re = new RegExp(`<!-- products:${name} -->[\\s\\S]*?<!-- /products:${name} -->`);
  if (re.test(html)) return html.replace(re, block);
  if (!anchorRe.test(html)) throw new Error(`anchor for ${name} not found`);
  return html.replace(anchorRe, m => `${m}\n${block}`);
}
function withMenus(html) {
  html = upsert(html, 'menu', desktopMenu(), /<li><a href="services\.html">Services<\/a><\/li>/);
  html = upsert(html, 'mmenu', mobileMenu(), /<li><a class="pages" href="services\.html">Services<\/a><\/li>/);
  // products.css = product cards/pages; site.css = sitewide components + responsive fixes
  html = upsert(html, 'css', '<!-- products:css -->\n    <link rel="stylesheet" href="css/products.css">\n    <link rel="stylesheet" href="css/site.css">\n    <!-- /products:css -->', /<link rel="stylesheet" href="css\/responsive\.css">/);
  return html;
}

// ------------------------------------------------------------------ page shell
// Header and footer come from services.html, so product pages always match the site.
function shell(title, description, banner, crumbs, body) {
  const src = withMenus(read('services.html'));
  const head = src.slice(0, src.indexOf('<!-- Start Bottom Header -->'));
  const foot = src.slice(src.indexOf('<!-- Start Footer Area -->'));
  const top = head
    .replace(/<body[^>]*>/, '<body class="page-product">')
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} | Isys Technologies</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  const crumbHtml = crumbs.map(([t, href]) => href ? `<li class="home-bread"><a href="${href}">${esc(t)}</a></li>` : `<li>${esc(t)}</li>`).join('\n                                ');
  return `${top}<!-- Start Bottom Header -->
        <div class="page-area">
            <div class="breadcumb-overlay"></div>
            <div class="container">
                <div class="row">
                    <div class="col-md-12 col-sm-12 col-xs-12">
                        <div class="breadcrumb text-center">
                            <div class="section-headline white-headline text-center">
                                <h3>${banner}</h3>
                            </div>
                            <ul>
                                ${crumbHtml}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- END Header -->
${body}
        ${foot}`;
}

function card(p, delay = 0.3, colExtra = '') {
  return `<div class="col-md-4 col-sm-6 col-xs-12"${colExtra}>
                        <a class="product-card wow fadeInUp" data-wow-delay="${delay}s" href="${page(p)}" style="--pc1:${p.color[0]};--pc2:${p.color[1]}">
                            <img class="product-card-icon" src="img/products/${p.slug}-icon.svg" alt="${esc(p.name)} logo">
                            <h4>${esc(p.name)}</h4>
                            <span class="product-card-tag">${esc(p.tagline)}</span>
                            <p>${esc(p.short)}</p>
                            <span class="product-card-more">Learn more <i class="ti-arrow-right"></i></span>
                        </a>
                    </div>`;
}
function grid(list) {
  return list.map((p, i) => card(p, [0.3, 0.5, 0.7][i % 3]) + ((i + 1) % 3 === 0 ? '\n                    <div class="clearfix visible-md-block visible-lg-block"></div>' : '') + ((i + 1) % 2 === 0 ? '\n                    <div class="clearfix visible-sm-block"></div>' : '')).join('\n                    ');
}

// ------------------------------------------------------------------ product detail page
function productPage(p) {
  const faqs = p.faqs.map(([q, a], i) => `<div class="panel faq-item">
                                <a class="faq-q${i ? ' collapsed' : ''}" data-toggle="collapse" data-parent="#faq-${p.slug}" href="#faq-${p.slug}-${i}">${esc(q)}<i class="ti-plus"></i></a>
                                <div id="faq-${p.slug}-${i}" class="panel-collapse collapse${i ? '' : ' in'}"><div class="faq-a">${esc(a)}</div></div>
                            </div>`).join('\n                            ');
  const related = products.filter(x => x.category === p.category && x !== p).slice(0, 3);
  const fill = products.filter(x => x.category !== p.category && x !== p);
  while (related.length < 3) related.push(fill.shift());

  const body = `        <!-- Start product intro -->
        <div class="product-page" style="--pc1:${p.color[0]};--pc2:${p.color[1]}">
        <div class="product-intro area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-7 col-sm-12 col-xs-12">
                        <div class="product-intro-text">
                            <img class="product-logo" src="img/products/${p.slug}.svg" alt="${esc(p.name)} logo">
                            <span class="product-badge">${esc(catName(p.category))}</span>
                            <h2>${esc(p.tagline)}</h2>
                            ${p.overview.map(t => `<p>${esc(t)}</p>`).join('\n                            ')}
                            <div class="product-actions">
                                <a class="ready-btn" href="contact.html?product=${encodeURIComponent(p.name)}">Request a demo</a>
                                <a class="product-link" href="products.html">View all products <i class="ti-arrow-right"></i></a>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-5 col-sm-12 col-xs-12">
                        <div class="product-stats">
                            ${p.stats.map(([v, l]) => `<div class="product-stat"><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('\n                            ')}
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- End product intro -->
        <!-- Start capabilities -->
        <div class="product-capabilities bg-color area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-12">
                        <div class="section-headline text-center">
                            <h3>Key capabilities</h3>
                            <p>Everything ${esc(p.name)} does for you.</p>
                        </div>
                    </div>
                </div>
                <div class="row">
                    ${p.capabilities.map(c => `<div class="col-md-4 col-sm-6 col-xs-12"><div class="capability"><i class="ti-check"></i>${esc(c)}</div></div>`).join('\n                    ')}
                </div>
            </div>
        </div>
        <!-- End capabilities -->
        <!-- Start how it works -->
        <div class="product-steps area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-12">
                        <div class="section-headline text-center">
                            <h3>${esc(p.stepsTitle || 'How it works')}</h3>
                        </div>
                    </div>
                </div>
                <div class="row">
                    ${p.steps.map((s, i) => `<div class="col-md-4 col-sm-4 col-xs-12"><div class="product-step"><span class="step-no">${i + 1}</span><p>${esc(s)}</p></div></div>`).join('\n                    ')}
                </div>
            </div>
        </div>
        <!-- End how it works -->
        <!-- Start use cases -->
        <div class="product-usecases bg-color area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-12">
                        <div class="section-headline text-center">
                            <h3>${esc(p.useCasesTitle)}</h3>
                        </div>
                        <ul class="usecase-tags">
                            ${p.useCases.map(u => `<li>${esc(u)}</li>`).join('\n                            ')}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
        <!-- End use cases -->
        <!-- Start FAQ -->
        <div class="product-faq area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-8 col-md-offset-2 col-sm-12 col-xs-12">
                        <div class="section-headline text-center">
                            <h3>Frequently asked questions</h3>
                        </div>
                        <div class="panel-group" id="faq-${p.slug}">
                            ${faqs}
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- End FAQ -->
        <!-- Start CTA -->
        <div class="product-cta">
            <div class="container">
                <div class="row">
                    <div class="col-md-8 col-sm-8 col-xs-12">
                        <h3>Ready to try ${esc(p.name)}?</h3>
                        <p>Talk to our team about a demo, pricing or ${p.type === 'api' ? 'API access' : 'deployment options'}.</p>
                    </div>
                    <div class="col-md-4 col-sm-4 col-xs-12 text-right">
                        <a class="cta-btn" href="contact.html?product=${encodeURIComponent(p.name)}">Contact us</a>
                    </div>
                </div>
            </div>
        </div>
        <!-- End CTA -->
        </div>
        <!-- Start related -->
        <div class="product-related bg-color area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-12">
                        <div class="section-headline text-center">
                            <h3>Related products</h3>
                        </div>
                    </div>
                </div>
                <div class="row">
                    ${grid(related)}
                </div>
            </div>
        </div>
        <!-- End related -->
        `;
  return shell(p.name, `${p.name}: ${p.tagline}. ${p.short}`, esc(p.name), [['Home', 'index.html'], ['Products', 'products.html'], [p.name]], body);
}

// ------------------------------------------------------------------ products overview page
function productsPage() {
  const sections = categories.map((c, i) => `        <div class="product-category${i % 2 ? ' bg-color' : ''} area-padding-2" id="${c.id}">
            <div class="container">
                <div class="row">
                    <div class="col-md-12">
                        <div class="section-headline text-center">
                            <span class="eyebrow">${String(i + 1).padStart(2, '0')} · ${c.id === 'platform' ? 'Platforms' : c.id === 'ai' ? 'Artificial intelligence' : 'APIs'}</span>
                            <h3>${esc(c.name)}</h3>
                            <p>${esc(c.intro)}</p>
                        </div>
                    </div>
                </div>
                <div class="row">
                    ${grid(products.filter(p => p.category === c.id))}
                </div>
            </div>
        </div>`).join('\n');
  const body = `        <!-- Start products -->
${sections}
        <!-- End products -->
        `;
  return shell('Products', 'Isys Technologies products: KYC & verification APIs, AI & financial intelligence, and enterprise ERP & CRM platforms.', 'Our Products', [['Home', 'index.html'], ['Products']], body);
}

// ------------------------------------------------------------------ homepage section
function homeSection() {
  const featured = ['clearid', 'docuscan', 'ledgerlens', 'convoai', 'nexaflow', 'synapsehub'].map(s => products.find(p => p.slug === s));
  return `<!-- products:home -->
        <!-- Start products area -->
        <div class="home-products area-padding-2">
            <div class="container">
                <div class="row">
                    <div class="col-md-12 col-sm-12 col-xs-12">
                        <div class="section-headline text-center">
                            <span class="eyebrow">Ready-made solutions</span>
                            <h3>Our products</h3>
                            <p>Ready-to-use APIs and platforms for KYC verification, financial intelligence, conversational AI, ERP and CRM.</p>
                        </div>
                    </div>
                </div>
                <div class="row">
                    ${grid(featured)}
                </div>
                <div class="row">
                    <div class="col-md-12 text-center">
                        <a class="ready-btn" href="products.html">View all ${products.length} products</a>
                    </div>
                </div>
            </div>
        </div>
        <!-- End products area -->
        <!-- /products:home -->`;
}

// ------------------------------------------------------------------ portfolio product showcase
function portfolioSection() {
  const filters = [['all', 'All products'], ...categories.map(c => [c.id, c.name])]
    .map(([id, name], i) => `<button type="button" class="pf-filter${i ? '' : ' active'}" data-filter="${id}">${esc(name)}</button>`).join('\n                        ');
  const cards = products.map((p, i) => card(p, [0.2, 0.3, 0.4][i % 3], ` data-cat="${p.category}"`)).join('\n                    ');
  return `<!-- products:portfolio -->
                <div class="pf-filters">
                        ${filters}
                </div>
                <div class="row row-eq pf-grid">
                    ${cards}
                </div>
                <!-- /products:portfolio -->`;
}

// ------------------------------------------------------------------ run
for (const p of products) {
  write(`img/products/${p.slug}-icon.svg`, iconSvg(p));
  write(`img/products/${p.slug}.svg`, logoSvg(p));
}
for (const f of ['index.html', 'about.html', 'services.html', 'project-details.html', 'contact.html']) {
  let html = withMenus(read(f));
  if (f === 'index.html') html = upsert(html, 'home', homeSection(), /<!-- End service area -->/);
  if (f === 'project-details.html') html = upsert(html, 'portfolio', portfolioSection(), /<!-- portfolio-products-anchor -->/);
  write(f, html);
}
write('products.html', productsPage());
for (const p of products) write(page(p), productPage(p));
