import { Figure } from './body.js';
import { openIndex, search } from '../shared/engine.js';
import { checkProcedure, FAMILIES } from '../shared/hazards.js';
import { ZONE_LABEL } from '../shared/zones.js';
import { briefing } from '../shared/brief.js';
import { host } from './host.js';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const fmt = (n) => n.toLocaleString('en-US');
const plural = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;
const gunzip = async (f) => {
  const r = await fetch(`./data/${f}`);
  if (!r.ok) throw new Error(`Could not load ${f}`);
  const b = await r.arrayBuffer();
  const h = new Uint8Array(b, 0, 2);
  if (h[0] !== 0x1f || h[1] !== 0x8b) return new Uint8Array(b);
  return new Uint8Array(
    await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  );
};
const chunks = new Map();
const chunk = (k) => {
  if (!chunks.has(k)) {
    const p = gunzip(`r${k}.bin`).then((b) => JSON.parse(new TextDecoder().decode(b)));
    p.catch(() => chunks.delete(k));
    chunks.set(k, p);
  }
  return chunks.get(k);
};
const IDEAS = [
  'Clean the gutters',
  'Replace conveyor belt roller',
  'Change a light bulb',
  'Clear snow with the snowblower',
  'Clean the meat slicer',
  'Make coffee',
];
const TOTAL = 106827;
const S = { issue: null, res: null, at: 0, page: null, ms: 0, seq: 0 };
let ix, fig, field;
let isReady;
const ready = new Promise((r) => {
  isReady = r;
});

const shell = (panel) => `
<main class="${panel ? 'panel' : 'home'}">
 <section class="stage" aria-labelledby="q">
  <div class="ask">
   ${panel ? '' : '<p class="mark">Last Time</p>'}<p class="on" id="on" hidden></p>
   <form id="form"><label id="q" for="job">${panel ? 'This job' : 'What job are you about to do?'}</label>
    <div class="field"><input id="job" name="job" autocomplete="off" maxlength="160" placeholder="Clean the gutters, or a key like OPS-12" /><button type="submit">Show me</button></div></form>
   ${panel ? '' : `<div class="ideas" aria-label="Jobs to try">${IDEAS.map((i) => `<button type="button" data-try="${esc(i)}">${esc(i)}</button>`).join('')}</div>`}
   <div id="answer" aria-live="polite"><p class="intro"><b>Each dot is someone badly hurt at work.</b> ${fmt(TOTAL)} real reports from the United States, 2015 to 2025, each placed where the injury happened. Look at the hands. Then name a job.</p></div>
  </div>
  <div class="figure" id="figure" role="img" aria-label="A human figure made of one dot for every reported injury"><p class="loading">Placing ${fmt(TOTAL)} people…</p></div>
 </section>
 <div id="more" hidden></div>
 ${panel ? '' : `<section class="sample" id="sample">${sampleBox()}</section>`}
 <footer id="foot"><p>Reports: US Occupational Safety and Health Administration (OSHA), severe injuries, January 2015 to December 2025. They leave out deaths and most workplaces in states that run their own safety program. A job with no match here is not a safe job. Last Time supports your own risk assessment and does not replace it.</p></footer>
</main>`;

const sampleBox = () =>
  `<div><h2>Try it on a real work item</h2><p>This adds one Jira work item and one Confluence procedure to this site, both marked as samples. Open the work item and Last Time will find what the procedure leaves out.</p></div>${S.sample ? `<p class="done" role="status">Ready. <a href="/browse/${esc(S.sample.key)}" data-link>Open ${esc(S.sample.key)}</a>${S.sample.page ? '' : '<br><span class="quiet">No Confluence space to add a page to, so the sample steps are checked here. Create a space and reload to try the page too.</span>'}</p>` : `<button type="button" data-sample ${S.sampling ? 'disabled' : ''}>${S.sampling ? 'Adding…' : 'Add the sample job'}</button>`}${S.sampleErr ? `<p class="err" role="alert">${esc(S.sampleErr)}</p>` : ''}`;
function story() {
  const r = S.res,
    p = r.people[S.at];
  if (!p) return '';
  const place = [
    p.year,
    p.state &&
      p.state
        .toLowerCase()
        .replace(/(^|\s)\w/g, (x) => x.toUpperCase())
        .replace(' Of ', ' of '),
  ]
    .filter(Boolean)
    .join(', ');
  return `<p class="where">${esc(ZONE_LABEL[p.zone])}${p.side ? `, ${p.side} side` : ''}${p.amputation ? '. Amputation' : ''}</p><blockquote>${esc(p.text)}</blockquote>
  <div class="step"><button type="button" data-go="-1" aria-label="Previous person">←</button><span>${S.at + 1} of ${r.people.length}</span><button type="button" data-go="1" aria-label="Next person">→</button><span class="src">${esc(place)}. OSHA report ${esc(p.id)}</span></div>`;
}
function answer() {
  const r = S.res;
  const n = r.people.length;
  const amp = r.people.filter((p) => p.amputation).length;
  if (!n)
    return `<h1 class="none">No close match.</h1><p class="intro">None of the ${fmt(TOTAL)} reports describe this job closely enough to show you. <b>That does not mean it is safe.</b> Try naming the task and the equipment, such as “clean the slicer”.</p>`;
  const more = r.close > n;
  const what = r.broadened
    ? `<p class="note">${r.exact ? plural(r.exact, 'report matches', 'reports match') : 'No report matches'} every word, so this shows <b>“${esc(r.broadened)}”</b>.</p>`
    : r.strength === 'few'
      ? `<p class="note">Only ${plural(n, 'report comes', 'reports come')} close. Treat this as a hint, not a pattern.</p>`
      : '';
  return `<h1><span class="num">${fmt(n)}</span> ${n === 1 ? 'person was' : 'people were'} badly hurt doing work like this.</h1>${what}<p class="facts">${more ? `These are the ${n} closest of ${r.capped ? `${fmt(r.close)} or more` : fmt(r.close)} matching reports. ` : ''}${amp ? `${amp === n ? 'All' : fmt(amp)} of them lost part of their body. ` : ''}<span class="ms">Searched ${fmt(TOTAL)} reports in ${S.ms < 1 ? 'under 1' : Math.round(S.ms)} ms.</span></p><div class="story" id="story">${story()}</div>`;
}
const compactShell = () =>
  `<main class="compact"><section class="stage"><div class="figure" id="figure" role="img" aria-label=""></div><div class="ask"><div id="answer" aria-live="polite"><p class="intro" role="status">Reading ${fmt(TOTAL)} reports…</p></div></div></section><div id="verdict"></div></main>`;
function verdict() {
  const r = S.res;
  if (!r?.people.length) return '';
  if (!S.page && !S.checked) return `<div class="wait" role="status">Checking your procedure…</div>`;
  if (!S.page) return `<button type="button" data-expand>See the people and brief the crew</button>`;
  const miss = checkProcedure(S.page.text, r.counts).filter((c) => !c.covered);
  const g = miss[0];
  return `${g ? `<div class="gap"><h3>“${esc(S.page.title)}” never mentions ${esc(g.gap)}.</h3><p><b>${g.count} of ${g.total}</b> people here were ${esc(g.label)}.${miss.length > 1 ? ` ${plural(miss.length - 1, 'more danger is', 'more dangers are')} missing.` : ''}</p></div>` : `<p class="quiet">“${esc(S.page.title)}” mentions every main cause.</p>`}<button type="button" data-expand>${g ? 'Fix it and brief the crew' : 'Brief the crew'}</button>`;
}
function compactAnswer() {
  const n = S.res.people.length;
  return n
    ? `<h1><span class="num">${n}</span> ${n === 1 ? 'person was' : 'people were'} badly hurt doing work like this.</h1>`
    : `<h1 class="none">No close match.</h1><p class="intro">That does not mean this job is safe.</p>`;
}
const ranked = (r) =>
  r.counts
    .map((n, i) => ({ n, f: FAMILIES[i] }))
    .filter((x) => x.n && x.f.id !== 'other')
    .sort((a, b) => b.n - a.n);
function more() {
  const r = S.res;
  if (!r?.people.length) return '';
  const n = r.people.length;
  const top = ranked(r).slice(0, 4);
  return `<section class="block"><h2>What hurt them</h2><ul class="causes">${top.map((x) => `<li><button type="button" data-cause="${x.f.id}"><span><b>${x.n} of ${n}</b> ${esc(x.f.label)}</span><span class="tally" aria-hidden="true">${'<i></i>'.repeat(Math.min(x.n, 60))}</span></button></li>`).join('')}</ul></section>
  <section class="block" id="proc">${procedure()}</section><section class="block" id="brief">${brief()}</section>`;
}
function procedure() {
  const r = S.res;
  const p = S.page;
  const head = '<h2>Does your procedure cover it?</h2>';
  if (S.procBusy) return `${head}<p class="quiet">${esc(S.procBusy)}</p>`;
  if (!p)
    return `${head}<p>${S.pages?.length ? 'Pick the procedure. Last Time compares what it says with what hurt these people.' : 'Last Time compares what hurt these people with what your procedure says.'}</p>${!S.pages && !S.procErr ? '<p class="quiet">Looking for a matching Confluence page…</p>' : ''}${S.procErr ? `<p class="err" role="alert">${esc(S.procErr)}</p>` : ''}
   ${S.pages?.length ? `<ul class="pages">${S.pages.map((x) => `<li><button type="button" data-page="${esc(x.id)}"><b>${esc(x.title)}</b><span>${esc(x.space || '')}</span></button></li>`).join('')}</ul>` : S.pages ? '<p class="quiet">No Confluence page mentions this job yet. You can paste the steps instead.</p>' : ''}
   <form id="paste"><label for="steps">Or paste your steps</label><textarea id="steps" rows="4" placeholder="1. Remove the guard.&#10;2. Slide out the old roller."></textarea><button type="submit">Check these steps</button></form>`;
  const checks = checkProcedure(p.text, r.counts);
  const miss = checks.filter((c) => !c.covered),
    ok = checks.filter((c) => c.covered);
  return `${head}<p class="doc">${p.url ? `<a href="${esc(p.url)}" data-link>${esc(p.title)}</a>` : esc(p.title)} <button type="button" class="text" data-reset>Check a different one</button></p>
   ${miss.map((c) => `<div class="gap"><h3>It never mentions ${esc(c.gap)}.</h3><p><b>${c.count} of ${c.total}</b> people here were ${esc(c.label)}.</p><p class="add">Add: ${esc(c.ask)}</p></div>`).join('')}
   ${!miss.length ? `<div class="good"><h3>${checks.length ? 'It mentions every main cause.' : 'Too few reports to compare.'}</h3><p>${checks.length ? 'Being written down is not the same as being done. Read the briefing with the crew.' : 'Use your own judgment for this job.'}</p></div>` : ''}
   ${ok.length ? `<ul class="covered">${ok.map((c) => `<li><b>${esc(c.gap[0].toUpperCase() + c.gap.slice(1))}:</b> your page says “${esc(c.quote.slice(0, 180))}”</li>`).join('')}</ul>` : ''}
   ${S.added ? `<p class="done" role="status">Added to the page. <a href="${esc(S.added)}" data-link>Open it in Confluence</a></p>` : miss.length && p.id ? `<button type="button" data-add ${S.adding ? 'disabled' : ''}>${S.adding ? 'Adding…' : `Add ${miss.length === 1 ? 'this warning' : 'these warnings'} to the page`}</button>${S.addErr ? `<p class="err" role="alert">${esc(S.addErr)}</p>` : ''}` : ''}
   <p class="quiet">This check looks for words in your text. It can tell you something is missing, not that a step is good enough.</p>`;
}
const currentBrief = () =>
  briefing({
    job: S.res.query,
    result: S.res,
    person: S.res.people[S.at],
    checks: S.page ? checkProcedure(S.page.text, S.res.counts) : null,
  });
function brief() {
  const b = currentBrief();
  return `<h2>Read this to the crew</h2><div class="read">${b.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<ol>${b.asks.map((a) => `<li>${esc(a)}</li>`).join('')}</ol><p>${esc(b.close)}</p></div>
  <div class="row">${S.issue ? (S.posted ? `<p class="done" role="status">Posted on ${esc(S.issue)}.</p>` : `<button type="button" data-post ${S.posting ? 'disabled' : ''}>${S.posting ? 'Posting…' : `Post briefing on ${esc(S.issue)}`}</button>`) : ''}<button type="button" class="second" data-copy>${S.copied ? 'Copied' : 'Copy briefing'}</button></div>${S.postErr ? `<p class="err" role="alert">${esc(S.postErr)}</p>` : ''}`;
}
const paint = (id, f) => {
  const e = $(id);
  if (e) e.innerHTML = f();
};
function refresh() {
  $('main').classList.add('asked');
  if (S.compact) {
    $('#answer').innerHTML = compactAnswer();
    paint('#verdict', verdict);
    return;
  }
  $('#answer').innerHTML = answer();
  const m = $('#more');
  m.innerHTML = more();
  m.hidden = !S.res.people.length;
}
function go(k) {
  if (S.compact) {
    host.expand(S.issue);
    return;
  }
  const n = S.res.people.length;
  S.at = (k + n) % n;
  fig.focus(S.at);
  paint('#story', story);
  paint('#brief', brief);
}

const KEY = /^\s*(?:https?:\/\/\S+\/browse\/)?([A-Z][A-Z0-9_]*-\d+)\s*$/;
function attach(key) {
  S.issue = key;
  const o = $('#on');
  if (o) {
    o.hidden = !key;
    o.innerHTML = key ? `Work item <a href="/browse/${esc(key)}" data-link>${esc(key)}</a>` : '';
  }
}
async function openIssue(key) {
  const seq = ++S.seq;
  const early = host.search('', key);
  early.catch(() => {});
  try {
    const t = await early.then(
      (r) => r.title,
      () => host.jobTitle(key),
    );
    if (seq !== S.seq) return;
    attach(key);
    await run(t, true, early);
  } catch {
    $('#answer').innerHTML =
      `<p class="err" role="alert">Could not open ${esc(key)}. Check the key and that you can see it.</p>`;
  }
}
/** Ask the server and, once its copy has loaded, the browser too. The first answer wins; they run the same code. */
const here = async (q) => {
  const t = performance.now();
  let wait = 0;
  const r = await search(ix, q, async (k) => {
    const a = performance.now();
    const c = await chunk(k);
    wait = Math.max(wait, performance.now() - a);
    return c;
  });
  return { ...r, ms: Math.max(0, performance.now() - t - wait) };
};
const ask = (q, early) => Promise.any([early || host.search(q), ready.then(() => here(q))]);
async function run(q, keep, early) {
  const k = q.match(KEY);
  if (k) return openIssue(k[1]);
  if (!keep && !S.locked) attach(null);
  const J = $('#job');
  q = q.trim();
  if (!q) {
    J?.focus();
    return;
  }
  if (J) J.value = q;
  const seq = ++S.seq;
  if (!S.res) $('#answer').innerHTML = `<p class="intro" role="status">Reading ${fmt(TOTAL)} reports…</p>`;
  $('#answer').setAttribute('aria-busy', 'true');
  try {
    const r = await ask(q, early);
    await field;
    if (seq !== S.seq) return;
    Object.assign(S, {
      res: r,
      at: 0,
      ms: r.ms,
      page: null,
      pages: null,
      procErr: '',
      added: null,
      addErr: '',
      posted: false,
      postErr: '',
      copied: false,
      procBusy: '',
    });
    $('#answer').removeAttribute('aria-busy');
    refresh();
    fig.show(r.people);
    $('#figure').setAttribute(
      'aria-label',
      r.people.length
        ? `A human figure with ${r.people.length} dots, one for each person hurt doing similar work`
        : 'A human figure made of one dot for every reported injury',
    );
    if (r.people.length)
      host
        .findPages(q, S.issue)
        .then((p) => {
          if (seq === S.seq && !S.page) {
            S.pages = p;
            if (p[0]?.hit >= 2) openPage(p[0].id);
            else paint('#proc', procedure);
            if (S.compact && !(p[0]?.hit >= 2)) {
              S.checked = true;
              paint('#verdict', verdict);
            }
          }
        })
        .catch(() => {
          if (seq === S.seq && !S.page) {
            S.procErr = 'Could not search Confluence. You can still paste the steps.';
            paint('#proc', procedure);
            S.checked = true;
            paint('#verdict', verdict);
          }
        });
  } catch (e) {
    if (seq === S.seq) $('#answer').removeAttribute('aria-busy');
    if (seq === S.seq)
      $('#answer').innerHTML =
        `<p class="err" role="alert">Could not read the reports. Check your connection, then press Show me again.</p>`;
  }
}
async function openPage(id) {
  const seq = S.seq;
  S.procBusy = 'Reading the page…';
  S.procErr = '';
  paint('#proc', procedure);
  try {
    const p = await host.readPage(id);
    if (seq !== S.seq) return;
    S.page = p;
    S.added = null;
    S.addErr = '';
  } catch (e) {
    S.procErr = 'Could not open that page. You may not have access to it.';
  }
  S.procBusy = '';
  S.checked = true;
  paint('#proc', procedure);
  paint('#verdict', verdict);
  if (S.page) paint('#brief', brief);
}
async function act(e) {
  const t = e.target.closest('button,a');
  if (!t) return;
  const d = t.dataset;
  if ('close' in d) host.close();
  else if ('expand' in d) host.expand(S.issue, () => S.page?.id && openPage(S.page.id));
  else if (d.try) run(d.try);
  else if (d.go) go(S.at + +d.go);
  else if (d.page) openPage(d.page);
  else if (d.cause) {
    const f = FAMILIES.findIndex((x) => x.id === d.cause);
    const P = S.res.people;
    for (let k = 1; k <= P.length; k++) {
      const j = (S.at + k) % P.length;
      if (P[j].family === f) {
        go(j);
        $('.stage').scrollIntoView({ behavior: fig.calm ? 'auto' : 'smooth', block: 'start' });
        break;
      }
    }
  } else if ('reset' in d) {
    S.page = null;
    S.added = null;
    paint('#proc', procedure);
    paint('#brief', brief);
  } else if ('add' in d) {
    const seq = S.seq;
    S.adding = true;
    S.addErr = '';
    paint('#proc', procedure);
    try {
      const gaps = checkProcedure(S.page.text, S.res.counts).filter((c) => !c.covered);
      const url = await host.addWarnings(S.page.id, S.res.query, gaps);
      if (seq === S.seq) {
        // The page now contains these sentences, so check it again with them in.
        S.page = { ...S.page, text: `${S.page.text}\n${gaps.map((g) => g.ask).join('\n')}` };
        S.added = url;
        paint('#brief', brief);
      }
    } catch (x) {
      S.addErr = 'Could not change the page. Check that you can edit it, then try again.';
    }
    S.adding = false;
    paint('#proc', procedure);
  } else if ('sample' in d) {
    S.sampling = true;
    S.sampleErr = '';
    paint('#sample', sampleBox);
    try {
      const r = await host.sample();
      if (r.error) S.sampleErr = r.error;
      else {
        S.sample = r;
        $('.stage').scrollIntoView({ behavior: fig.calm ? 'auto' : 'smooth' });
        await openIssue(r.key);
        if (r.steps && S.issue === r.key && S.res && !S.page) {
          S.page = { title: 'Sample procedure', text: r.steps };
          paint('#proc', procedure);
          paint('#brief', brief);
        }
      }
    } catch {
      S.sampleErr = 'Could not add the sample. If a permission box opened, allow it and try again.';
    }
    S.sampling = false;
    paint('#sample', sampleBox);
  } else if ('post' in d) {
    const seq = S.seq;
    S.posting = true;
    S.postErr = '';
    paint('#brief', brief);
    try {
      await host.postBrief(S.issue, currentBrief());
      if (seq === S.seq) S.posted = true;
    } catch (x) {
      S.postErr =
        'Could not post the briefing. Check that you can comment on this work item, then try again.';
    }
    S.posting = false;
    paint('#brief', brief);
  } else if ('copy' in d) {
    const b = currentBrief();
    try {
      await navigator.clipboard.writeText(
        [...b.lines, ...b.asks.map((a, i) => `${i + 1}. ${a}`), b.close].join('\n'),
      );
      S.copied = true;
    } catch {
      const g = getSelection(),
        o = document.createRange();
      o.selectNodeContents($('.read'));
      g.removeAllRanges();
      g.addRange(o);
      S.copied = document.execCommand('copy');
    }
    paint('#brief', brief);
  } else if ('link' in d) {
    e.preventDefault();
    host.open(t.getAttribute('href'));
  }
}
async function start() {
  const ctx = await host.context();
  S.issue = ctx.issue;
  S.locked = !!ctx.issue;
  S.compact = !!ctx.compact;
  document.documentElement.dataset.mode = ctx.dark ? 'dark' : 'light';
  $('#app').innerHTML = S.compact ? compactShell() : shell(!!ctx.issue);
  if (ctx.issue) attach(ctx.issue);
  if (ctx.modal)
    $('.stage').insertAdjacentHTML(
      'beforeend',
      '<button type="button" class="close" data-close aria-label="Close">×</button>',
    );
  fig = new Figure($('#figure'), { onPick: go });
  document.addEventListener('click', act);
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'form') run($('#job').value);
    if (e.target.id === 'paste') {
      const text = $('#steps').value.trim();
      if (!text) {
        $('#steps').focus();
        return;
      }
      S.page = { title: 'Your pasted steps', text };
      S.added = null;
      paint('#proc', procedure);
      paint('#brief', brief);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (
      !S.compact &&
      S.res?.people.length &&
      !/INPUT|TEXTAREA/.test(e.target.tagName) &&
      (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
    ) {
      e.preventDefault();
      go(S.at + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  field = gunzip('dots.bin').then((dots) => {
    $('.loading')?.remove();
    fig.setField(dots, dots.length / 3);
    return dots;
  });
  const first = ctx.issue ? openIssue(ctx.issue) : null;
  if (!first) $('#job').focus({ preventScroll: true });
  try {
    const dots = await field;
    if (first) await Promise.race([first, new Promise((r) => setTimeout(r, 2500))]);
    ix = openIndex(await gunzip('index.bin'), dots);
    isReady();
  } catch {
    if (!fig.n && !S.res)
      $('#answer').innerHTML =
        '<p class="err" role="alert">The injury reports did not load. Reload the page to try again.</p>';
  }
}
start();
