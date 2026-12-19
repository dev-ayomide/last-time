import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { search } from '../shared/engine.js';
import { openPack } from '../shared/node-data.js';
import { checkProcedure, FAMILIES } from '../shared/hazards.js';
import { briefing } from '../shared/brief.js';
import { tokens, ACTIONS } from '../shared/text.js';
import { storageToText, briefAdf, warningStorage, MARK } from '../shared/adf.js';
let pack;
const data = () => (pack ||= openPack('./data'));
const find = (job) => {
  const { ix, load } = data();
  return search(ix, String(job || '').slice(0, 200), load);
};
// Everything runs as the signed-in person, so they only see and change what they already can.
async function call(product, r, init = {}) {
  const u = api.asUser();
  const res = await (product === 'jira' ? u.requestJira(r, opts(init)) : u.requestConfluence(r, opts(init)));
  const t = await res.text();
  if (!res.ok) throw new Error(`${product} ${res.status}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : {};
}
const opts = (i) => ({ ...i, headers: { Accept: 'application/json', 'Content-Type': 'application/json' } });
const jira = (r, i) => call('jira', r, i),
  conf = (r, i) => call('confluence', r, i);
const KEY = /^[A-Z][A-Z0-9_]*-\d+$/i;
const needKey = (k) => {
  if (!KEY.test(k || '')) throw new Error('That is not a Jira work item key.');
  return k;
};
const needId = (i) => {
  if (!/^\d+$/.test(String(i || ''))) throw new Error('That is not a Confluence page ID.');
  return String(i);
};
const summary = async (key) =>
  (await jira(route`/rest/api/3/issue/${needKey(key)}?fields=summary`)).fields.summary;

async function findPages(job) {
  const words = [
    ...new Set(
      (job.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => {
        const t = tokens(w);
        return t.length && !t.every((x) => ACTIONS.has(x));
      }),
    ),
  ].slice(0, 5);
  if (!words.length) return [];
  const cql = `type = page AND (${words.map((w) => `title ~ "${w}*"`).join(' OR ')})`;
  const want = new Set(tokens(job));
  // Search lists a new page only after a delay, so the newest pages are read directly as well.
  const [r, n] = await Promise.all([
    conf(route`/wiki/rest/api/search?cql=${cql}&limit=20`),
    conf(route`/wiki/api/v2/pages?sort=-created-date&status=current&limit=50`).catch((e) => {
      if (e.name === 'NeedsAuthenticationError') throw e;
      return {};
    }),
  ]);
  const all = [
    ...(r.results || [])
      .filter((x) => x.content?.id)
      .map((x) => ({
        id: String(x.content.id),
        title: x.content.title,
        space: x.resultGlobalContainer?.title || '',
        url: (r._links?.base || '') + x.url,
      })),
    ...(n.results || []).map((x) => ({
      id: String(x.id),
      title: x.title,
      space: '',
      url: (n._links?.base || r._links?.base || '') + (x._links?.webui || ''),
    })),
  ];
  return [...new Map(all.reverse().map((x) => [x.id, x])).values()]
    .reverse()
    .map((x) => ({ ...x, hit: [...new Set(tokens(x.title))].filter((t) => want.has(t)).length }))
    .filter((x) => x.hit)
    .sort((a, b) => b.hit - a.hit)
    .slice(0, 4);
}
async function readPage(id) {
  const p = await conf(route`/wiki/api/v2/pages/${needId(id)}?body-format=storage`);
  return {
    id: p.id,
    title: p.title,
    text: storageToText(p.body?.storage?.value),
    url: (p._links?.base || '') + (p._links?.webui || ''),
    raw: p.body?.storage?.value || '',
    version: p.version?.number || 1,
    status: p.status,
  };
}
async function addWarnings({ id, job, gaps, counts }) {
  const p = await readPage(id);
  if (p.raw.includes(MARK)) return p.url;
  const list = (gaps || [])
    .map((g, i) => ({
      ...FAMILIES.find((f) => f.id === g),
      count: Number(counts?.[i]?.[0]) || 0,
      total: Number(counts?.[i]?.[1]) || 0,
    }))
    .filter((g) => g.ask);
  if (!list.length) throw new Error('Nothing to add.');
  await conf(route`/wiki/api/v2/pages/${p.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      id: p.id,
      status: p.status,
      title: p.title,
      body: { representation: 'storage', value: warningStorage(String(job).slice(0, 200), list) + p.raw },
      version: { number: p.version + 1, message: 'Last Time: added what hurt people doing this job' },
    }),
  });
  return p.url;
}
const clean = (b) => ({
  lines: (b.lines || []).slice(0, 8).map((x) => String(x).slice(0, 2500)),
  asks: (b.asks || []).slice(0, 5).map((x) => String(x).slice(0, 300)),
  close: String(b.close || '').slice(0, 300),
  source: String(b.source || '').slice(0, 80),
});
async function postBrief(issue, b) {
  await jira(route`/rest/api/3/issue/${needKey(issue)}/comment`, {
    method: 'POST',
    body: JSON.stringify({ body: briefAdf(clean(b)) }),
  });
  return true;
}

// ---- One-click sample, clearly labelled, so anyone can try the whole loop on an empty site ----
const LABEL = 'last-time-sample',
  TITLE = 'Sample: Conveyor roller replacement procedure';
const STEPS =
  '<p><em>Sample page made by Last Time. Safe to delete.</em></p><ol><li>Remove the side guard.</li><li>Slide out the worn roller.</li><li>Fit the new roller and check it turns freely.</li><li>Wear gloves and keep hands clear of the frame.</li><li>Put the guard back and sign the sheet.</li></ol>';
async function sample() {
  let key = (
    await jira(
      route`/rest/api/3/search/jql?jql=${`labels = "${LABEL}" AND projectType != service_desk ORDER BY created DESC`}&fields=summary&maxResults=1`,
    )
  ).issues?.[0]?.key;
  if (!key) {
    const ps =
      (
        await jira(
          route`/rest/api/3/project/search?maxResults=50&action=create&orderBy=-lastIssueUpdatedTime`,
        )
      ).values || [];
    const open = ps.filter((x) => x.projectTypeKey === 'software' || x.projectTypeKey === 'business');
    const pr = open.find((x) => /operat|facilit|mainten|plant|field/i.test(x.name)) || open[0] || ps[0];
    if (!pr)
      return { error: 'This site has no Jira project you can add work to. Create one, then try again.' };
    const ty = await jira(route`/rest/api/3/issue/createmeta/${pr.key}/issuetypes`);
    const T = (ty.issueTypes || ty.values || []).filter((t) => !t.subtask);
    const type = T.find((t) => /^task$/i.test(t.name)) || T.find((t) => !/epic/i.test(t.name)) || T[0];
    key = (
      await jira(route`/rest/api/3/issue`, {
        method: 'POST',
        body: JSON.stringify({
          fields: {
            project: { key: pr.key },
            issuetype: { id: type.id },
            summary: 'Replace conveyor belt roller on line 3',
            labels: [LABEL],
          },
        }),
      })
    ).key;
  }
  let page = null;
  try {
    const f = await conf(route`/wiki/api/v2/pages?title=${TITLE}&status=current&limit=1`);
    const hit = f.results?.[0]?.id;
    if (hit) {
      page = hit;
      const p = await readPage(hit);
      if (p.raw.includes(MARK))
        await conf(route`/wiki/api/v2/pages/${p.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            id: p.id,
            status: p.status,
            title: p.title,
            body: { representation: 'storage', value: STEPS },
            version: { number: p.version + 1, message: 'Last Time: sample reset' },
          }),
        });
    } else {
      const sp = (await conf(route`/wiki/api/v2/spaces?limit=25&status=current`)).results || [];
      for (const s of [
        ...sp.filter((x) => x.type !== 'personal'),
        ...sp.filter((x) => x.type === 'personal'),
      ].slice(0, 6)) {
        try {
          page = (
            await conf(route`/wiki/api/v2/pages`, {
              method: 'POST',
              body: JSON.stringify({
                spaceId: s.id,
                status: 'current',
                title: TITLE,
                body: { representation: 'storage', value: STEPS },
              }),
            })
          ).id;
          break;
        } catch (e) {
          if (e.name === 'NeedsAuthenticationError') throw e;
        }
      }
    }
  } catch (e) {
    if (e.name === 'NeedsAuthenticationError') throw e;
    console.warn('sample page', e.message);
  }
  return { key, page, steps: page ? null : storageToText(STEPS) };
}
const R = new Resolver();
R.define('findPages', ({ payload }) => findPages(String(payload.job || '')));
R.define('readPage', async ({ payload }) => {
  const { raw, version, status, ...p } = await readPage(payload.id);
  return p;
});
R.define('addWarnings', ({ payload }) => addWarnings(payload));
R.define('postBrief', ({ payload }) => postBrief(payload.issue, payload.brief || {}));
R.define('sample', () => sample());
R.define('warm', () => {
  data();
  return true;
});
// The first answer comes from here, so nobody waits for the reports to download to their browser.
R.define('search', async ({ payload }) => {
  const title = payload.issue && !payload.job ? await summary(payload.issue) : String(payload.job || '');
  data();
  const t = performance.now();
  const r = await find(title);
  return { ...r, title, ms: performance.now() - t };
});
export const handler = R.getDefinitions();

// ---- Rovo and MCP actions ----
const inp = (p) => (p?.inputs ? { ...p, ...p.inputs } : p || {});
const out = (r) => ({
  job: r.query,
  strength: r.strength,
  broadened: r.broadened,
  closeReports: r.close,
  shown: r.people.length,
  amputations: r.people.filter((p) => p.amputation).length,
  causes: r.counts
    ? r.counts
        .map((n, i) => ({ cause: FAMILIES[i].label, n }))
        .filter((c) => c.n)
        .sort((a, b) => b.n - a.n)
        .slice(0, 5)
        .map(({ cause, n }) => ({ cause, reports: `${n} of the ${r.people.length} closest reports` }))
    : [],
  reports: r.people
    .slice(0, 5)
    .map((p) => ({
      oshaReportId: p.id,
      year: p.year,
      state: p.state,
      bodyPart: p.zone,
      whatHappened: p.text,
    })),
  limits:
    'OSHA severe injury reports, January 2015 to December 2025. Excludes deaths and most state-plan workplaces. No match does not mean safe.',
});
export async function findInjuries(payload) {
  const i = inp(payload);
  const job = i.job || (i.issueKey ? await summary(i.issueKey) : '');
  if (!job) return { error: 'Say what the job is, or give a Jira work item key.' };
  return out(await find(job));
}
export async function checkProcedureAction(payload) {
  const i = inp(payload);
  const r = await find(i.job);
  if (!r.people.length)
    return {
      strength: r.strength,
      message:
        'No close reports for this job, so there is nothing to compare. That does not mean it is safe.',
    };
  const id = i.pageId || (await findPages(i.job))[0]?.id;
  if (!id) return { error: 'No Confluence page about this job was found. Ask for a page link or ID.' };
  const p = await readPage(id);
  const c = checkProcedure(p.text, r.counts);
  return {
    page: { title: p.title, url: p.url },
    neverMentions: c
      .filter((x) => !x.covered)
      .map((x) => ({
        missing: x.gap,
        reports: `${x.count} of ${x.total}`,
        cause: x.label,
        suggestedStep: x.ask,
      })),
    alreadyMentions: c.filter((x) => x.covered).map((x) => ({ danger: x.gap, quote: x.quote })),
    note: 'This checks wording only. It cannot say a step is good enough.',
  };
}
export async function postBriefingAction(payload) {
  const { issueKey } = inp(payload);
  const job = await summary(issueKey);
  const r = await find(job);
  if (!r.people.length) return { error: 'No close reports for this job, so no briefing was posted.' };
  let checks = null;
  try {
    const pg = (await findPages(job))[0];
    if (pg) checks = checkProcedure((await readPage(pg.id)).text, r.counts);
  } catch {
    /* Confluence is optional here */
  }
  const b = briefing({ job, result: r, person: r.people[0], checks });
  await postBrief(issueKey, b);
  return { posted: true, issueKey, briefing: b };
}
