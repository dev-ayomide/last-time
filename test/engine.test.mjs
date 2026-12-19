import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPack } from '../shared/node-data.js';
import { search, plainJob } from '../shared/engine.js';
import { checkProcedure, FAMILIES, familyOf } from '../shared/hazards.js';
import { zoneOf, ZONES } from '../shared/zones.js';
const { ix, load } = openPack(fileURLToPath(new URL('../data', import.meta.url)));
const id = (n) => FAMILIES[n].id;
const all = (f) => FAMILIES.map((x) => (x.id === f ? 30 : 0));
const check = (f, t) => checkProcedure(t, all(f))[0];
test('real jobs find real matches', async () => {
  for (const [q, f] of [
    ['Replace conveyor belt roller', 'machine'],
    ['Clean the gutters', 'fall'],
    ['Clean the meat slicer', 'machine'],
    ['Clean the dough mixer', 'machine'],
    ['Trim trees near power line', 'electric'],
  ]) {
    const r = await search(ix, q, load);
    assert.notEqual(r.strength, 'none', q);
    assert.ok(r.people.length >= 4, q + r.people.length);
    const top = r.counts.indexOf(Math.max(...r.counts));
    if (f !== 'electric') assert.equal(id(top), f, q);
    else assert.ok(r.counts[FAMILIES.findIndex((x) => x.id === f)] > 0);
  }
});
test('nonsense finds nobody', async () => {
  for (const q of ['Update the website homepage', 'asdf qwerty', '', 'Refactor the login API'])
    assert.equal((await search(ix, q, load)).people.length, 0, q);
});
test('covered dangers are recognised in different wording', () => {
  for (const [f, t] of [
    ['machine', 'Lock out and tag out the drive motor.'],
    ['machine', 'Switch the conveyor off at the panel.'],
    ['machine', 'Unplug the slicer.'],
    ['machine', 'De-energise the line.'],
    ['machine', 'Turn off the power.'],
    ['machine', 'Apply LOTO.'],
    ['machine', 'Make sure the machine is shut down.'],
    ['fall', 'Have a second person foot the ladder.'],
    ['fall', 'Wear a harness.'],
    ['fall', 'Keep three points of contact.'],
    ['electric', 'Test for voltage before touching.'],
    ['electric', 'Turn the breaker off.'],
    ['burn', 'Let the oil cool to 40 C.'],
    ['vehicle', 'Chock the wheels.'],
    ['slip', 'Mop up any spill.'],
    ['crush', 'Two people lift the battery.'],
    ['pressure', 'Bleed the line.'],
    ['blade', 'Wear cut-resistant gloves.'],
    ['struck', 'Stand clear of the load.'],
    ['toxic', 'Wear a respirator.'],
  ])
    assert.equal(check(f, t).covered, true, t);
});
test('missing dangers are reported missing', () => {
  for (const [f, t] of [
    ['machine', 'Remove the guard. Slide out the old roller. Fit the new roller. Replace the guard.'],
    ['machine', 'There is no need to switch off the conveyor for this job.'],
    ['machine', 'Do it without isolating the line.'],
    ['machine', 'Log off the terminal when done. Turn in the key.'],
    ['fall', 'Climb up and scoop out the leaves.'],
    ['fall', 'Anchovies go on the pizza'.replace('Anchov', 'Cherr')],
    ['electric', 'Unscrew the fixture and twist the wires.'],
    ['burn', 'Drain the oil into the drum.'],
    ['vehicle', 'Drive to the bay and unload.'],
    ['crush', 'Slide the battery out.'],
  ])
    assert.equal(check(f, t).covered, false, t);
});
test('a quote is always a real sentence from the procedure', () => {
  const t = 'Open panel.\nLock out the motor. Fit roller.';
  assert.equal(check('machine', t).quote, 'Lock out the motor.');
});
test('testing is not a sting', () =>
  assert.notEqual(
    id(familyOf('Struck by running powered equipment  during maintenance, cleaning, testing')),
    'attack',
  ));
test('zones', () => {
  for (const [t, z] of [
    ['Fingertip(s)', 'finger'],
    ['Hip joint(s)', 'pelvis'],
    ['Toes(s), toenail(s)', 'toe'],
    ['Lower leg(s)', 'shin'],
    ['Eye(s)', 'face'],
    ['BODY SYSTEMS', 'whole'],
    ['Brain', 'head'],
  ])
    assert.equal(ZONES[zoneOf(t)], z, t);
});
test('no employer, address or contact fields in the pack', async () => {
  const c = await load(0);
  assert.equal(c[0].length, 4);
});
test('locations and tags do not change the job', async () => {
  for (const [a, b] of [
    ['[URGENT] Replace conveyor belt roller on line 3', 'Replace conveyor belt roller'],
    ['Clean gutters at building B', 'Clean gutters'],
    ['Install a window', 'Install a window'],
    ['Repair line', 'Repair line'],
  ])
    assert.equal(plainJob(a), b);
});
