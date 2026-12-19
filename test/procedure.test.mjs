// Saying "covered" when a danger is not covered is the worst mistake this app can make.
// Each row: the danger, one sentence from a procedure, and whether that sentence really deals with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAMILIES, checkProcedure } from '../shared/hazards.js';
const only = (id) => FAMILIES.map((f) => (f.id === id ? 30 : 0));
const ROWS = [
  ['machine', 'Turn off the lights when you leave.', 0],
  ['machine', 'Switch off the conveyor at the isolator and padlock it.', 1],
  ['machine', 'Do not lock out the machine for quick jobs.', 0],
  ['machine', 'Apply LOTO before removing guards.', 1],
  ['machine', 'Shut down the computer after logging the job.', 0],
  ['machine', 'Check the isolation ward is clean.', 0],
  ['machine', 'Never reach in while the belt is moving.', 0],
  ['fall', 'Bring the ladder from the store.', 0],
  ['fall', 'Wear a harness above 6 feet.', 1],
  ['fall', 'Harnesses are not needed.', 0],
  ['fall', 'Have a second person foot the ladder.', 1],
  ['fall', 'Put the scaffold boards in the truck.', 0],
  ['slip', 'Mop up any spilled oil.', 1],
  ['slip', 'Return the slip to the office.', 0],
  ['slip', 'Pack the mop.', 0],
  ['electric', 'Open the breaker and test for voltage.', 1],
  ['electric', 'Turn off the tap.', 0],
  ['burn', 'Let the fryer cool before draining.', 1],
  ['burn', 'Store milk in the cooler at the right temperature.', 0],
  ['vehicle', 'Use a spotter when reversing.', 1],
  ['vehicle', 'Blow the horn at the end of shift.', 0],
  ['struck', 'Secure the load before moving.', 1],
  ['struck', 'Wear safety glasses.', 1],
  ['crush', 'Use a hoist to take the weight.', 1],
  ['crush', 'Block the calendar for the job.', 0],
  ['toxic', 'Wear a respirator.', 1],
  ['toxic', 'Open a window to ventilate.', 1],
  ['blade', 'Fit the blade guard.', 1],
  ['strain', 'Lift with a second person.', 1],
  ['strain', 'Use a trolley.', 1],
  ['pressure', 'Bleed the line to zero.', 1],
  ['buried', 'Shore the trench walls.', 1],
  ['heat', 'Take a water break every hour.', 1],
  ['machine', 'Never start work without locking out the power.', 1],
  ['machine', 'Turn the machine off and unplug it.', 1],
  ['machine', 'Power off the slicer, then remove the blade.', 1],
  ['machine', 'You can clean it without unplugging it.', 0],
  ['machine', 'Shut off the main switch and hang a tag.', 1],
  ['machine', 'Make sure nobody can start the belt.', 1],
  ['fall', 'Work from a scaffold with guardrails.', 1],
  ['fall', 'Maintain three points of contact.', 1],
  ['fall', 'Do not climb without a harness.', 1],
  ['slip', 'Keep the walkway clear.', 1],
  ['slip', 'Watch for slippery floors.', 1],
  ['electric', 'Turn off the circuit at the panel.', 1],
  ['burn', 'Check the oil temperature is below 100 F.', 1],
  ['vehicle', 'Set out cones around the truck.', 1],
  ['crush', 'Block the wheel before lifting.', 1],
  ['electric', 'Locked out and tagged by the electrician.', 1],
  ['machine', 'Turn off the lights, then lock out the conveyor.', 1],
  ['machine', 'Remove the side guard.', 0],
  ['machine', 'Wear gloves and keep hands clear of the frame.', 0],
  ['attack', 'Beekeeping club meets Friday.', 0],
];
for (const [danger, sentence, covered] of ROWS) {
  test(`${danger}: "${sentence}" is ${covered ? 'covered' : 'missing'}`, () => {
    assert.equal(checkProcedure(sentence, only(danger))[0].covered, !!covered);
  });
}

test('adding our own warning closes the gap it was written for', () => {
  for (const f of FAMILIES.filter((x) => x.ask)) {
    assert.equal(checkProcedure(f.ask, only(f.id))[0].covered, true, `${f.id}: "${f.ask}"`);
  }
});
