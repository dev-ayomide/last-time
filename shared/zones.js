// OSHA body-part titles -> drawable zones. Order matters: first match wins.
export const ZONES = ['whole', 'head', 'face', 'neck', 'shoulder', 'chest', 'back', 'abdomen', 'pelvis', 'upperarm', 'elbow', 'forearm', 'wrist', 'hand', 'finger', 'thigh', 'knee', 'shin', 'ankle', 'foot', 'toe', 'arm', 'leg'];
export const ZONE_LABEL = { whole: 'Whole body', head: 'Head', face: 'Face and eyes', neck: 'Neck', shoulder: 'Shoulder', chest: 'Chest', back: 'Back', abdomen: 'Abdomen', pelvis: 'Hip and pelvis', upperarm: 'Upper arm', elbow: 'Elbow', forearm: 'Forearm', wrist: 'Wrist', hand: 'Hand', finger: 'Fingers', thigh: 'Thigh', knee: 'Knee', shin: 'Lower leg', ankle: 'Ankle', foot: 'Foot', toe: 'Toes', arm: 'Arm', leg: 'Leg' };
const RULES = [
  ['whole', /body system|multiple body|nonclassif|part of body|upper and lower|head and trunk|head and extrem|trunk and other|head, neck/i],
  ['finger', /finger|thumb|nail\(s\), nailbed/i], ['toe', /^toe|toenail/i], ['wrist', /wrist/i], ['hand', /hand/i], ['forearm', /forearm/i], ['elbow', /elbow/i], ['upperarm', /upper arm/i],
  ['shoulder', /shoulder|clavicle|scapula/i], ['arm', /arm\(s\)|upper extrem/i],
  ['face', /face|facial|eye|jaw|chin|nose|cheek|forehead|mouth|lip|tooth|teeth|ear\(s\)|ears|tongue/i], ['neck', /neck|throat|cervical/i], ['head', /head|brain|skull|scalp|cranial/i],
  ['back', /back|lumbar|thoracic|spin|coccy|sacral/i], ['pelvis', /hip|pelvi|groin|buttock|genital|scrot|testi|penis/i], ['chest', /chest|rib|heart|lung|sternum|trunk/i], ['abdomen', /abdom|stomach|kidney|liver|spleen|intestin|internal|side/i],
  ['thigh', /thigh/i], ['knee', /knee/i], ['shin', /lower leg|calf|shin/i], ['ankle', /ankle/i], ['foot', /foot|feet|heel|sole|instep/i], ['leg', /leg|lower extrem/i],
];
export const zoneOf = (title) => { const t = title.trim(); for (const [z, re] of RULES) if (re.test(t)) return ZONES.indexOf(z); return 0; };
