// Run from the console of a loaded ?capture&at=flight session.
(() => {
  const { story, input, player, ctx, camera } = window.lab;
  const check = (condition, name) => { if (!condition) throw Error(name); };
  const walk = (fps, modifier) => {
    input.keys.clear();
    story.visit(1);
    const start = player.feet.clone();
    input.keys.add('KeyW');
    if (modifier) input.keys.add(modifier);
    lab.advance(4, fps);
    input.keys.clear();
    return player.feet.distanceTo(start);
  };
  const distances = [10, 30, 60].map(fps => walk(fps));
  check(Math.max(...distances)-Math.min(...distances) < .1, 'Frame-dependent movement');
  const sprint = walk(30,'ShiftLeft'), slow = walk(30,'AltLeft');
  check(slow < distances[0] && sprint > distances[0], 'Gait speeds');
  story.visit(1);
  lab.advance(.4);
  const ground = player.feet.y;
  input.pressed.add('Space');
  lab.advance(.25);
  check(player.feet.y > ground+.35, 'Takeoff');
  lab.advance(1.5);
  check(player.grounded && Math.abs(ground-player.feet.y)<.2, 'Landing');

  story.visit(4);
  let worst = 0;
  for (let i=0; i<90; i++) {
    if (i===45) input.keys.add('KeyD');
    if (i===53) input.keys.clear();
    lab.advance(.4,10);
    const hip = ctx.scripted.hip;
    worst = Math.max(worst,ctx.body.joint('pelvis').distanceTo(hip));
    check(ctx.body.joint('Head').distanceTo(hip) > .55, 'Torso collapsed');
  }
  check(worst < .001 && story.flight.air, 'Saddle alignment or takeoff');
  story.visit(0);
  lab.teleport(-5,472,0,410);
  check(story.state.got === 1,'Pearl collection');
  story.visit(0,true);
  const route = [];
  for (let i=0;i<340;i++){
    lab.advance(1,10);
    check(camera.position.toArray().every(Number.isFinite),'Camera');
    if (route.at(-1)!==story.level) route.push(story.level);
    if (route.length===7) break;
  }
  check(route.join() === '0,1,2,3,4,5,0','Dream loop');
  return {distances, slow, sprint, worst, route};
})();
