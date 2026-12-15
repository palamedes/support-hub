// Every page on the hub. Each function returns { path, file, html }.

import { layout } from './layout.mjs';
import { esc, heading, listText, paysFor, screenshot, supportButton, supportOptions } from './parts.mjs';

const toolData = (cfg) => ({
  tools: Object.fromEntries(cfg.tools.map((t) => [t.id, { name: t.name, thanks_text: t.thanks_text }])),
});

const building = (tool) => tool.stage === 'building';
// "Why I built it" for a tool people can use, "Why I'm building it" for one in progress.
const whyTitle = (tool) => (building(tool) ? 'Why I\'m building it' : 'Why I built it');

/** The main way in: the tool itself, else its code on GitHub. */
function openLink(tool, cls = 'btn pay') {
  if (tool.url) return `<a class="${cls}" href="${esc(tool.url)}">Open ${esc(tool.name)}</a>`;
  if (tool.repo) return `<a class="${cls}" href="${esc(tool.repo)}">Get ${esc(tool.name)} on GitHub</a>`;
  return '';
}

/** The small labels over a card's title: its status, private, and draft (while Jason checks it). */
function labels(tool) {
  const out = [];
  if (tool.status) out.push(`<span class="status${building(tool) ? ' building' : ''}">${esc(tool.status)}</span>`);
  if (tool.private) out.push('<span class="status private">Private for now</span>');
  if (tool.draft) out.push('<span class="ph">draft</span>');
  return out.length ? `<p class="labels">${out.join(' ')}</p>` : '';
}

/** The card's picture: the screenshot, or the name on a dark tile until there is one. */
function cardImage(tool) {
  return tool.screenshot
    ? screenshot(tool, 'card-image')
    : `<div class="card-image blank" aria-hidden="true"><span>${esc(tool.name)}</span></div>`;
}

function toolCard(tool) {
  const more = tool.page
    ? `<a href="/tools/${esc(tool.id)}/">${esc(whyTitle(tool).replace(/ it$/, ` ${tool.name}`))}</a>`
    : '';
  return `<article class="tool-card${building(tool) ? ' is-building' : ''}">
  ${cardImage(tool)}
  <div class="card-body">
    ${labels(tool)}
    <h3 class="card-title">${esc(tool.name)}</h3>
    ${tool.description ? `<p class="card-excerpt">${esc(tool.description)}</p>` : ''}
    <p class="card-links">
      ${openLink(tool)}
      ${more}
    </p>
  </div>
</article>`;
}

function homeHero(cfg) {
  const { brand, site } = cfg;
  return `<section class="home-hero">
  <div class="hero-inner">
    ${brand.portrait ? `<img class="profile-image" src="/images/${esc(brand.portrait)}" width="250" height="250" alt="${esc(brand.name)}">` : ''}
    <div class="hero-text">
      <h1 class="hero-name">${esc(brand.name)}</h1>
      <p class="hero-site-name">${esc(site.name)}</p>
      ${brand.also_known_as.length ? `<p class="hero-aka">aka ${brand.also_known_as.map(esc).join(' · ')}</p>` : ''}
      ${brand.intro ? `<p class="hero-tagline">${esc(brand.intro)}</p>` : ''}
    </div>
  </div>
</section>`;
}

export function homePage(cfg) {
  const { brand } = cfg;
  const listed = cfg.tools.filter((t) => t.listed); // `listed: false` sites use the widget but aren't tools
  const ready = listed.filter((t) => !building(t));
  const inProgress = listed.filter(building);
  const body = `
<section id="tools" aria-labelledby="tools-title">
  ${heading('Tools you can use', 'tools-title')}
  ${ready.length
    ? `<div class="tool-grid">${ready.map(toolCard).join('\n')}</div>`
    : '<p>The first tools are on their way.</p>'}
</section>
${inProgress.length ? `
<section id="building" aria-labelledby="building-title">
  ${heading('What I\'m building', 'building-title')}
  <p class="section-intro">Works in progress. Some are private for now, so there's no code to look at yet,
  but each one says what it is and why I'm building it.</p>
  <div class="tool-grid">${inProgress.map(toolCard).join('\n')}</div>
</section>
` : ''}
<section id="support" aria-labelledby="support-title">
  ${heading('Support the tools', 'support-title')}
  <div class="card-panel">
    <p>${esc(brand.pitch)}</p>
    ${paysFor(cfg)}
    ${supportButton(null)}
  </div>
</section>`;
  return {
    path: '/',
    file: 'index.html',
    html: layout(cfg, {
      title: cfg.site.title,
      section: 'Home',
      description: `Free tools and works in progress by ${brand.name}: what each one is, why I built it, and an optional way to leave a tip.`,
      path: '/',
      hero: homeHero(cfg),
      body,
      script: '/hub.js',
      widget: {},
    }),
  };
}

export function supportPage(cfg, qr) {
  const body = `
<div class="card-panel support-page">
  <p class="from-note" id="from-note" hidden></p>
  <p class="lead">${esc(cfg.brand.pitch)}</p>
  ${paysFor(cfg)}
  ${supportOptions(cfg, { qr })}
  <p class="fine">${esc(cfg.brand.tax_note)}</p>
</div>`;
  return {
    path: '/support/',
    file: 'support/index.html',
    html: layout(cfg, {
      title: 'Support',
      heading: 'Support the tools',
      description: `Every way to leave a tip for ${cfg.brand.name}'s free tools: card, Ko-fi, Patreon and more. Always optional.`,
      path: '/support/',
      body,
      script: '/hub.js',
      data: toolData(cfg),
    }),
  };
}

export function toolPage(cfg, tool) {
  const crumbs = building(tool)
    ? '<a href="/#building">Everything I\'m building</a>'
    : '<a href="/#tools">All tools</a>';
  const links = [openLink(tool)];
  // A live tool with public code links to both.
  if (tool.url && tool.repo) links.push(`<a class="btn" href="${esc(tool.repo)}">The code on GitHub</a>`);
  const linkRow = links.filter(Boolean).join(' ');
  const why = tool.why.length ? `
<section aria-labelledby="why-title">
  ${heading(whyTitle(tool), 'why-title')}
  <div class="card-panel why">
    ${tool.why.map((p) => `<p>${esc(p)}</p>`).join('\n    ')}
  </div>
</section>` : '';
  // Only a tool people can use asks for tips; a work in progress just explains itself.
  const support = building(tool) ? '' : `
<section aria-labelledby="support-title">
  ${heading(`Support ${tool.name}`, 'support-title')}
  <div class="card-panel">
    <p>${esc(tool.thanks_text || cfg.brand.pitch)}</p>
    ${paysFor(cfg)}
    ${supportButton(tool.id)}
  </div>
</section>`;
  const body = `
<p class="crumbs">${crumbs}</p>
<div class="card-panel">
  ${labels(tool)}
  ${tool.description ? `<p class="lead">${esc(tool.description)}</p>` : ''}
  ${tool.tech.length ? `<p class="tech">Built with ${esc(listText(tool.tech))}</p>` : ''}
  ${screenshot(tool)}
  ${linkRow ? `<p class="link-row">${linkRow}</p>` : ''}
</div>
${why}
${support}`;
  return {
    path: `/tools/${tool.id}/`,
    file: `tools/${tool.id}/index.html`,
    html: layout(cfg, {
      title: tool.name,
      section: building(tool) ? 'Building' : 'Tools',
      description: tool.description || `${tool.name}, a free tool by ${cfg.brand.name}.`,
      path: `/tools/${tool.id}/`,
      body,
      script: '/hub.js',
      // The big Support button opens the widget; a work in progress has none.
      widget: building(tool) ? undefined : { tool: tool.id },
    }),
  };
}

export function thanksPage(cfg) {
  const body = `
<div class="card-panel">
  <p class="lead">Your tip went through. It keeps these tools free and running, and it pays for
  the next one. I really appreciate it.</p>
  <p><a href="/#tools">Back to the tools</a></p>
</div>`;
  return {
    path: '/thanks/',
    file: 'thanks/index.html',
    html: layout(cfg, {
      title: 'Thank you',
      heading: 'Thank you!',
      description: 'Thanks for the tip.',
      path: '/thanks/',
      body,
      noindex: true,
    }),
  };
}

export function demoPage(cfg) {
  const tool = cfg.tools[0];
  const id = tool ? tool.id : 'my-tool';
  const snippet =
`<script>window.supportHub=window.supportHub||function(){(supportHub.q=supportHub.q||[]).push(arguments)}</script>
<script async src="${cfg.site.url}/widget.js" data-tool="${id}"></script>`;
  const body = `
<div class="card-panel">
  <p class="lead">This page loads the Support widget the same way a tool would.
  The quiet <strong>Support</strong> button is in the bottom-right corner.</p>

  <div class="demo-actions">
    <button type="button" class="btn pay" id="demo-open">Open the panel</button>
    <button type="button" class="btn" id="demo-thanks">Show the thank-you note</button>
    <button type="button" class="btn" id="demo-reset">Reset the note's memory</button>
  </div>
  <p class="fine" id="demo-result" role="status"></p>

  <h2>The snippet</h2>
  <pre><code>${esc(snippet)}</code></pre>
  <p>${cfg.thanks.interval_days
    ? `The thank-you note shows at most once every ${cfg.thanks.interval_days} days per tool.`
    : 'The thank-you note shows after every success.'}
  Once you click <em>Don't show again</em> or a tip link, it stops; use <em>Reset</em> to bring it back.</p>
</div>

<script>window.supportHub=window.supportHub||function(){(supportHub.q=supportHub.q||[]).push(arguments)}</script>
<script async src="/widget.js" data-tool="${esc(id)}"></script>
<script>
  document.getElementById('demo-open').onclick = function () { supportHub('open'); };
  document.getElementById('demo-thanks').onclick = function () {
    var shown = supportHub('thanks');
    document.getElementById('demo-result').textContent = shown
      ? 'Shown.'
      : 'Not shown: "Don\\'t show again" or a tip link was clicked${cfg.thanks.interval_days ? ', or it showed recently' : ''}. Reset to try again.';
  };
  document.getElementById('demo-reset').onclick = function () {
    supportHub('reset');
    document.getElementById('demo-result').textContent = 'Reset. The note will show on the next try.';
  };
</script>`;
  return {
    path: '/demo/',
    file: 'demo/index.html',
    html: layout(cfg, {
      title: 'Widget demo',
      description: 'A plain page that loads the Support widget.',
      path: '/demo/',
      body,
      noindex: true,
    }),
  };
}

export function notFoundPage(cfg) {
  const body = `
<div class="card-panel">
  <p class="lead">That page isn't here. It may have moved.</p>
  <p><a href="/">Go to the home page</a></p>
</div>`;
  return {
    path: '/404.html',
    file: '404.html',
    html: layout(cfg, {
      title: 'Not found',
      heading: 'Page not found',
      description: 'Page not found.',
      path: '/404.html',
      body,
      noindex: true,
    }),
  };
}
