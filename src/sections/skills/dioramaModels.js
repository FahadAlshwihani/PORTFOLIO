// Model space: +X across, +Y up, +Z toward the viewer. Cycles use one
// normalized clock per object; paths and mechanical assemblies share it.
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const pulse = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
const run = (packet, t, from, to, active, reverse = false) => {
  const phase = Math.max(0, Math.min(1, (t - from) / (to - from)));
  packet(reverse ? 1 - phase : phase, active && t >= from && t <= to);
};

export function webModel(root, kit) {
  const { group, part, bevel, screw, plinth, cable, packet, lamp, moving } = kit;
  plinth(root, 0, -1.02, .12, 4.7, 1.75);
  for (const x of [-1.2, .53, 1.72]) bevel(root, 'rail', x, -.81, -.17, .32, .29, .44);
  const rack = group(root, 1.13, -.30, -.31);
  bevel(rack, 'chamfer', 0, 0, 0, 1.86, .98, .64);
  bevel(rack, 'black', 0, 0, .322, 1.76, .84, .075);
  for (const y of [-.27, 0, .27]) {
    bevel(rack, 'graphite', 0, y, .366, 1.59, .19, .12);
    for (let i = 0; i < 8; i++) part(rack, 'black', -.64 + i * .102, y, .43, .052, .095, .011);
    part(rack, 'rail', .36, y, .43, .18, .055, .014);
    part(rack, 'green', .63, y, .435, .044, .043, .014);
  }
  const browser = group(root, -.49, .33, -.12);
  bevel(browser, 'aluminum', 0, 0, 0, 3.45, 2.12, .23);
  bevel(browser, 'graphite', 0, 0, .088, 3.39, 2.05, .14);
  bevel(browser, 'screen', 0, -.04, .160, 3.24, 1.84, .055);
  // Recessed surround and two edge reflections emphasize the display stack.
  part(browser,'black',0,-.943,.19,3.13,.028,.024);
  part(browser,'rail',0,.927,.195,3.02,.015,.021);
  bevel(browser, 'tile', 0, .76, .193, 3.15, .22, .029);
  for (let i = 0; i < 3; i++) bevel(browser, i === 0 ? 'lavender' : 'rail', -1.41 + i * .13, .76, .224, .062, .062, .028);
  bevel(browser, 'black', .16, .76, .22, 1.45, .105, .035);
  part(browser, 'dim', -.08, .76, .242, .75, .027, .011);
  bevel(browser, 'tile', -1.23, -.15, .20, .63, 1.44, .042);
  for (let i = 0; i < 5; i++) {
    part(browser, 'pixel', -1.42, .35 - i * .225, .233, .074, .071, .024);
    part(browser, 'dim', -1.18, .35 - i * .225, .233, i % 2 ? .21 : .30, .041, .017);
  }
  for (const x of [-.48, .34, 1.17]) {
    bevel(browser, 'tile', x, .39, .205, .69, .35, .047);
    part(browser, 'pixel', x - .09, .43, .242, .34, .035, .013);
    part(browser, 'dim', x - .13, .31, .242, .26, .026, .013);
  }
  bevel(browser, 'black', -.1, -.34, .202, 1.46, .91, .04);
  for (let i = 0; i < 4; i++) part(browser, 'tile', -.1, -.63 + i * .19, .231, 1.30, .015, .01);
  [.36, .49, .34, .61, .48, .67, .54, .75].forEach((h, i) => bevel(browser, i % 3 ? 'lavender' : 'trace', -.65 + i * .155, -.68 + h / 2, .25, .098, h, .047));

  const overlay = group(root, .72, -.24, .47);
  bevel(overlay, 'rail', 0, 0, 0, 1.58, .98, .14);
  bevel(overlay, 'screen', 0, 0, .071, 1.48, .89, .075);
  bevel(overlay, 'tile', -.365, .005, .12, .61, .73, .07);
  for (let i = 0; i < 3; i++) part(overlay, 'pixel', .36, .225 - i * .19, .176, .49 - i * .08, .036, .014);
  const drawChart = lamp(overlay, 'green', -.35, .02, .166, .081);
  bevel(overlay, 'lavender', .37, -.27, .145, .43, .135, .038);
  part(overlay,'rail',-.37,-.31,.166,.22,.025,.020);

  const pane = group(root, .57, .30, .247);
  bevel(pane, 'chamfer', 0, 0, 0, 1.30, .65, .045);
  bevel(pane, 'glass', 0, 0, .022, 1.245, .60, .027);
  for (const x of [-.56, .56]) screw(pane, x, .251, .05);
  for (let i = 0; i < 4; i++) part(pane, 'pixel', -.23, .13 - i * .088, .054, .45 - i * .06, .031, .014);
  moving(browser, pane, overlay, rack);

  const send = packet(cable(root, [[-1.1, -.865, .23], [-.65, -.84, .64], [.25, -.84, .78], [1.18, -.84, .52], [1.53, -.61, .03]]));
  const ack = packet(cable(root, [[1.61, -.61, .05], [1.4, -.83, .54], [.36, -.83, .87], [-.68, -.84, .71], [-1.19, -.865, .23]], 'rail', .013), 'green');
  return (open, time) => {
    const t = (time / 3.4) % 1;
    browser.position.set(-.49 - .43 * open, .33 + .21 * open, -.12 - .30 * open);
    pane.position.set(.57 + .46 * open, .30 + .48 * open, .247 + .26 * open);
    overlay.position.set(.72 + .08 * open, -.24 - .12 * open, .47 + .51 * open);
    rack.position.x = 1.13 + .34 * open;
    drawChart.position.x = -.54 + .32 * (open > .05 ? .5 - .5 * Math.cos(t * Math.PI * 2) : .5);
    run(send, t, .16, .52, open > .06);
    run(ack, t, .60, .92, open > .06);
  };
}

export function backendModel(root, kit) {
  const { group, part, bevel, cylinder, screw, plinth, cable, packet, lamp } = kit;
  plinth(root, 0, -.91, 0, 4.62, 2.49);
  bevel(root, 'board', 0, -.777, 0, 4.37, .095, 2.26);
  for (const x of [-1.98, 1.98]) for (const z of [-.99, .99]) cylinder(root, 'aluminum', x, -.708, z, .1, .035, .1, 'pin');
  const gateway = group(root, -1.53, -.38, .25);
  bevel(gateway, 'chamfer', 0, -.034, 0, 1.10, .63, .92);
  bevel(gateway, 'black', 0, -.1, .458, .97, .43, .067);
  bevel(gateway, 'rail', 0, .29, 0, 1.09, .08, .91);
  for (let i = 0; i < 4; i++) {
    bevel(gateway, 'rail', -.35 + i * .234, -.095, .49, .171, .16, .064);
    part(gateway, 'black', -.35 + i * .234, -.095, .526, .115, .093, .026);
    part(gateway, 'copper', -.35 + i * .234, -.119, .54, .075, .02, .014);
    part(gateway, i === 0 ? 'green' : 'dim', -.35 + i * .234, .046, .514, .046, .026, .017);
  }
  for (let i = 0; i < 5; i++) bevel(gateway, 'chamfer', -.34 + i * .17, .35, -.12, .055, .085, .49);
  const gLed = lamp(gateway, 'white', .32, .221, .48);
  const compute = group(root, -.12, -.43, -.15);
  bevel(compute, 'rail', 0, -.12, 0, 1.38, .26, 1.34);
  bevel(compute, 'black', 0, .027, 0, 1.22, .16, 1.14);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    part(compute, 'copper', side * .61, .08, -.43 + i * .144, .18, .041, .055);
    part(compute, 'copper', -.43 + i * .144, .08, side * .54, .055, .041, .17);
  }
  bevel(compute, 'chamfer', 0, .16, 0, 1.06, .19, 1.02);
  for (let i = 0; i < 9; i++) bevel(compute, 'aluminum', -.43 + i * .108, .333, -.12, .047, .24, .76);
  for (const side of [-1,1]) part(compute,'rail',side*.43,.46,-.12,.042,.023,.71);
  const cLed = lamp(compute, 'green', .42, .249, .427, .078);
  const db = group(root, 1.4, -.70, -.26);
  cylinder(db, 'rail', 0, .075, 0, 1.45, .17, 1.45, 'cap');
  cylinder(db, 'black', 0, .72, 0, .99, 1.24);
  const disks = [];
  for (let i = 0; i < 4; i++) {
    const y = .292 + i * .341;
    cylinder(db, 'graphite', 0, y, 0, 1.34, .24);
    cylinder(db, 'rail', 0, y + .12, 0, 1.36, .08, 1.36, 'cap');
    cylinder(db, 'trace', 0, y - .135, 0, 1.19, .065);
    cylinder(db, 'aluminum', 0, y - .09, 0, 1.344, .016);
    bevel(db, 'black', .23, y, .635, .24, .10, .060);
    disks.push(lamp(db, i === 3 ? 'green' : 'white', .238, y, .678, .068));
    screw(db, -.22, y, .65);
  }
  cylinder(db, 'aluminum', 0, 1.59, 0, 1.12, .134, 1.12, 'cap');
  cylinder(db, 'chamfer', 0, 1.665, 0, .70, .055, .70, 'cap');
  cylinder(db, 'rail', 0, 1.7, 0, .38, .035, .38, 'pin');

  const incoming = packet(cable(root, [[-2.1, -.67, 1.04], [-1.72, -.665, 1.04], [-1.61, -.655, .77], [-1.6, -.54, .73]]));
  const api = cable(root, [[-1.14, -.58, .73], [-1.04, -.67, .94], [-.70, -.665, .94], [-.51, -.67, .52], [-.15, -.50, .47]], 'trace', .025);
  const data = cable(root, [[.44, -.57, .17], [.67, -.66, .38], [.88, -.665, .66], [1.35, -.665, .65], [1.54, -.49, .43]], 'copper', .025);
  const request = packet(api), reply = packet(api, 'green'), query = packet(data), result = packet(data, 'green');
  return (open, time) => {
    const t = (time / 4.3) % 1, on = open > .045;
    run(incoming, t, .02, .18, on);
    run(request, t, .19, .38, on);
    run(query, t, .40, .59, on);
    run(result, t, .65, .80, on, true);
    run(reply, t, .81, .98, on, true);
    gLed.visible = !on || (t > .145 && t < .34) || t > .89;
    cLed.visible = !on || (t > .34 && t < .80);
    disks.forEach((led, i) => { led.visible = !on || (i === 2 && t > .55 && t < .76) || (i === 3 && t > .67); });
  };
}

export function deploymentModel(root, kit) {
  const { group, part, bevel, cylinder, screw, plinth, cable, packet, lamp, moving } = kit;
  plinth(root, .05, -1.37, .02, 2.71, 2.09);
  bevel(root, 'graphite', 0, 1.20, 0, 1.95, .17, 1.59);
  bevel(root, 'chamfer', 0, 1.30, 0, 1.82, .075, 1.49);
  bevel(root, 'graphite', 0, -1.20, 0, 1.95, .16, 1.60);
  bevel(root, 'satin', 0, 0, -.745, 1.89, 2.31, .112);
  for (const x of [-.91, .91]) {
    for (const z of [-.69, .70]) bevel(root, 'rail', x, 0, z, .12, 2.41, .12);
    bevel(root, 'graphite', x, 0, 0, .09, 2.27, 1.40);
    for (let i = 0; i < 10; i++) {
      part(root, 'black', x + (x > 0 ? .051 : -.051), .89 - i * .185, -.36, .018, .065, .56);
      part(root, 'black', x * .94, 1.06 - i * .23, .78, .045, .073, .012);
    }
    for (const y of [-.62, -.17, .28, .72]) for (const z of [-.3, .3, .86]) part(root, 'aluminum', x * .85, y, z, .064, .051, .60);
  }
  for (let i = 0; i < 7; i++) part(root, 'black', -.56 + i * .188, 1.343, -.19, .077, .02, .61);
  const servers = [], leds = [];
  for (let i = 0; i < 4; i++) {
    const server = group(root, 0, .83 - i * .478, 0);
    servers.push(server);
    bevel(server, 'rail', 0, 0, -.03, 1.67, .34, 1.35);
    bevel(server, 'satin', 0, 0, .657, 1.68, .308, .12);
    bevel(server, 'black', -.26, 0, .728, .84, .211, .036);
    for (let j = 0; j < 9; j++) part(server, 'chamfer', -.63 + j * .093, 0, .754, .036, .155, .017);
    bevel(server, 'graphite', .432, .016, .73, .39, .181, .055);
    part(server, 'black', .41, .024, .766, .21, .099, .018);
    leds.push(lamp(server, i % 2 ? 'white' : 'green', .425, .024, .783, .055));
    part(server, 'dim', .541, .025, .772, .042, .049, .017);
    for (const side of [-1, 1]) {
      bevel(server, 'aluminum', side * .723, 0, .761, .065, .212, .068);
      screw(server, side * .802, 0, .73);
    }
  }
  const drawer = servers[1];
  bevel(drawer, 'board', 0, .18, .045, 1.46, .056, 1.19);
  const fans = [];
  for (const x of [-.42, .07, .52]) {
    cylinder(drawer, 'black', x, .226, .23, .36, .079);
    cylinder(drawer, 'rail', x, .273, .23, .11, .023, .11, 'pin');
    const fan = group(drawer, x, .274, .23);
    fans.push(fan);
    moving(fan);
    for (let i = 0; i < 5; i++) {
      const blade = group(fan);
      blade.rotation.y = i * Math.PI * 2 / 5;
      part(blade, 'rail', .096, 0, 0, .12, .021, .044);
    }
  }
  for (let i = 0; i < 8; i++) bevel(drawer, 'aluminum', -.559 + i * .15, .257, -.30, .044, .10, .39);
  // Front door is pivoted on its own left-hand hinges. Glass draws last.
  const door = group(root, -.965, 0, .835);
  for (const x of [.045, 1.9]) bevel(door, 'rail', x, 0, 0, .064, 2.33, .053);
  for (const y of [-1.14, 1.14]) bevel(door, 'rail', .98, y, 0, 1.91, .063, .061);
  bevel(door, 'glass', .965, 0, 0, 1.83, 2.27, .028);
  bevel(door, 'aluminum', 1.83, -.23, .071, .046, .47, .092);
  for (const y of [-.81, .81]) cylinder(root, 'aluminum', -.969, y, .852, .084, .23);
  moving(door, drawer);

  const sw = group(root, .19, -1.072, .27);
  bevel(sw, 'chamfer', 0, 0, .114, 1.28, .19, .90);
  for (let i = 0; i < 7; i++) {
    part(sw, 'rail', -.49 + i * .157, .018, .57, .125, .09, .032);
    part(sw, 'black', -.49 + i * .157, .018, .597, .083, .062, .019);
    part(sw, i % 3 ? 'dim' : 'green', -.49 + i * .157, .078, .594, .055, .020, .024);
  }
  const out = packet(cable(root, [[.9, .83, .43], [1.22, .76, .45], [1.29, -.33, .44], [1.15, -.97, .81], [.71, -.99, .94], [.64, -1.056, .88]], 'trace', .034), 'green');
  const sync = packet(cable(root, [[.9, -.08, .38], [1.13, -.15, .40], [1.18, -.69, .49], [1.08, -1.02, .96], [.48, -1.11, 1.01], [.47, -1.056, .88]], 'copper', .026));
  return (open, time) => {
    const cycle = (time / 4.6) % 1;
    // Swing clear of the rack before the drawer reaches the door plane.
    // Reversing the same travel retracts the drawer before the door shuts.
    door.rotation.y = -1.52 * smooth(0, .65, open);
    drawer.position.z = .66 * smooth(.62, 1, open);
    fans.forEach((fan,i) => { fan.rotation.y = time * (3.6+i*.14) * smooth(.62,.95,open); });
    leds.forEach((led, i) => { led.visible = open < .08 || (cycle + i * .2) % 1 < .70; });
    run(out, cycle, .04, .54, open > .10);
    run(sync, cycle, .49, .92, open > .10);
  };
}

export function businessModel(root, kit) {
  const { group, part, bevel, cylinder, plinth, track, packet, lamp, moving } = kit;
  plinth(root, 0, -.85, 0, 5.22, 2.65);
  bevel(root, 'board', 0, -.715, 0, 5.06, .097, 2.47);
  for (const x of [-2.34, 2.34]) for (const z of [-1.09, 1.09]) cylinder(root, 'aluminum', x, -.643, z, .093, .04, .093, 'pin');

  const intake = group(root, -1.92, -.64, .25);
  for (const side of [-1,1]) {
    bevel(intake,'graphite',0,.25,side*.24,.63,.52,.13);
    bevel(intake,'rail',0,.48,side*.24,.65,.065,.17);
  }
  bevel(intake,'chamfer',0,.52,0,.50,.17,.62);
  part(intake,'black',0,.618,0,.35,.025,.39);
  for(let i=0;i<3;i++) part(intake,'pixel',-.095+i*.095,.636,0,.045,.014,.13);
  const start = lamp(intake, 'white', .19, .61, .19, .08);
  const stages = [];
  for (const [x, height] of [[-1.11,.59], [-.41,.45]]) {
    const unit = group(root, x, -.64, .25);
    for (const side of [-1,1]) bevel(unit,'graphite',0,height/2,side*.27,.56,height,.18);
    bevel(unit, 'chamfer', 0, height, 0, .61, .13, .72);
    bevel(unit, 'glass', 0, height+.06, 0, .49, .065, .55);
    for (let i = 0; i < 4; i++) bevel(unit, 'aluminum', -.18 + i * .12, height+.115, -.15, .033, .07, .27);
    stages.push(lamp(unit, 'green', .13, height-.05, .37, .07));
  }
  const junction = group(root, .56, -.60, .25);
  cylinder(junction,'chamfer',0,0,0,.94,.12,.94,'pin');
  cylinder(junction,'rail',0,.075,0,.79,.06,.79,'cap');
  const selector = group(junction, 0, .125, 0);
  bevel(selector,'black',0,0,0,.27,.042,.75);
  for (const side of [-1,1]) part(selector,'lavender',side*.145,.025,0,.032,.037,.75);
  moving(selector);

  const terminals = [], paths = [];
  const process = packet(track(root,[[-2.43,.25],[.16,.25]],'copper'),'white',root,true);
  const shuttle = lamp(selector,'white',0,.07,0,.19);
  shuttle.scale.set(.18,.055,.24);
  for (const side of [-1, 1]) {
    const z = side === 1 ? .89 : -.45;
    const out = group(root, 1.92, -.60, z);
    bevel(out,'graphite',.05,.04,0,1.10,.18,.52);
    for (const rail of [-1,1]) part(out,side===1?'trace':'rail',.05,.17,rail*.24,1.10,.11,.069);
    bevel(out,'chamfer',.53,.23,0,.16,.47,.55);
    const tick = group(out, .37, .18, 0);
    // Check glyph aligned to the sloped top view, not a UI label.
    for (const [x, dz] of [[-.14, .007], [-.08, .071], [-.02, .135], [.04, .075], [.10, .015], [.16, -.045], [.22, -.105]]) {
      part(tick, 'green', x, 0, dz, .083, .041, .087);
    }
    terminals.push(tick);
    moving(tick);
    paths.push(packet(track(root,[[.87,.25+side*.22],[1.43,z],[2.24,z]],side===1?'trace':'rail'),'green',root,true));
  }
  return (open, time) => {
    const t = (time / 4.9) % 1, on = open > .055;
    const lane = Math.floor(time / 4.9) % 2;
    start.visible = !on || t < .17;
    stages.forEach((led, i) => { led.visible = !on || (t > .20 + i * .12 && t < .46 + i * .12); });
    selector.rotation.y = Math.PI/2 + pulse(.45,.57,.84,.96,t) * (lane === 0 ? .64 : -.64) * (on ? 1 : 0);
    run(process, t, .02, .43, on);
    shuttle.visible = on && t >= .43 && t <= .61;
    shuttle.position.z = -.38 + .76 * smooth(.43,.61,t);
    paths.forEach((path, i) => run(path, t, .61, .84, on && lane === i));
    terminals.forEach((tick, i) => { tick.visible = on ? lane === i && t > .79 && t < .98 : i === 1; });
  };
}
