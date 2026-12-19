const P = {
  id: '1',
  title: 'Conveyor roller replacement',
  hit: 2,
  space: 'Plant maintenance',
  url: '#',
  text: '1. Remove the side guard.\n2. Slide out the worn roller.\n3. Fit the new roller and check it turns freely.\n4. Wear gloves and keep hands clear of the frame.\n5. Replace the guard and sign the sheet.',
};
const q = new URLSearchParams(location.search);
const later = (v) => new Promise((r) => setTimeout(() => r(v), 250));
export const host = {
  context: async () => ({
    issue: q.get('issue'),
    modal: q.has('modal'),
    compact: q.has('compact'),
    dark: q.has('dark'),
  }),
  jobTitle: async () => 'Replace conveyor belt roller on line 3',
  search: async () => {
    if (!q.has('server')) throw new Error('preview searches in the browser');
    return (await fetch('./server.json')).json();
  },
  findPages: () => later(q.has('nospace') ? [] : [P]),
  readPage: () => later(P),
  addWarnings: () => later('#'),
  postBrief: () => later(true),
  close() {},
  expand() {},
  sample: () =>
    later(q.has('nospace') ? { key: 'OPS-1', page: null, steps: P.text } : { key: 'OPS-1', page: '1' }),
  open() {},
};
