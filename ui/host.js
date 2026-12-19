import { invoke, view, router, requestJira, Modal } from '@forge/bridge';
export const host = {
  async context() {
    const c = await view.getContext();
    try {
      await view.theme?.enable();
    } catch {
      /* older hosts */
    }
    const m = c.extension?.modal;
    return {
      issue: m?.issue || c.extension?.issue?.key || null,
      modal: !!m,
      compact: !m && c.extension?.type === 'jira:issueContext',
      dark: document.documentElement.dataset.colorMode === 'dark' || c.theme?.colorMode === 'dark',
    };
  },
  async jobTitle(key) {
    const r = await requestJira(`/rest/api/3/issue/${encodeURIComponent(key)}?fields=summary`);
    return (await r.json()).fields.summary;
  },
  search: (job, issue) => invoke('search', { job, issue }),
  findPages: (job, issue) => invoke('findPages', { job, issue }),
  readPage: (id) => invoke('readPage', { id }),
  addWarnings: (id, job, gaps) =>
    invoke('addWarnings', {
      id,
      job,
      gaps: gaps.map((g) => g.id),
      counts: gaps.map((g) => [g.count, g.total]),
    }),
  postBrief: (issue, brief) => invoke('postBrief', { issue, brief }),
  expand: (issue, onClose) => new Modal({ resource: 'app', size: 'max', context: { issue }, onClose }).open(),
  close: () => view.close(),
  sample: () => invoke('sample'),
  open: (u) => router.open(u),
};
