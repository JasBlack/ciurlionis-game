import * as THREE from 'three';
import { heightAt } from './land.js';
const {smoothstep, damp} = THREE.MathUtils;
const envelope = (x,a,b,c,d) => smoothstep(x,a,b)*(1-smoothstep(x,c,d));

// Direct the lens independently from the player's steering. Free camera and
// manual orbit always have priority. All distances are in world metres.
export function director(camera, follow, story, shared) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const target = new THREE.Vector3(), eye = new THREE.Vector3();
  let bank = 0, manual = 0, current = null;
  return (dt, root, inp, speed, swim) => {
    const route = story.route, fl = story.flight;
    if (current !== route) { current = route; manual = 0; }
    manual = inp.orbit || Math.abs(inp.look.x) > .005 ? 1 : Math.max(0, manual-dt*.42);
    const active = !calm.matches && !follow.free && !story.waiting;
    const lens = fl ? 50 + 13*smoothstep(fl.speed, 9, 32) : 46 + 5*smoothstep(speed, 3, 8);
    camera.fov = damp(camera.fov, active ? lens : 46, 3, dt);
    camera.updateProjectionMatrix();
    bank = damp(bank, active && fl?.air && !inp.orbit ? -fl.bank*.26 : 0, 3, dt);
    if (!active) return;

    if (route && manual < 1) {
      const t = route.progress, n = story.level;
      // From the swimmer's face to an aerial view of the woven slopes.
      const rise = n === 0 ? envelope(t,.25,.43,.58,.82) : 0;
      const front = n === 0 ? 1-smoothstep(t,.055,.20) : 0;
      const side = n === 4 ? 1-smoothstep(t,.21,.34) : 0;
      const close = n === 3 ? envelope(t,.03,.18,.38,.56) : 0;
      const arc = fl ? .75*envelope(t,.36,.52,.73,.92) : 0;
      const angle = follow.yaw + front*Math.PI + side*1.22 + arc + .26*Math.sin(t*5.2);
      const range = fl ? 16 - 4*side + 4*arc : 6 + 6*rise - 2*front - 2.6*close;
      const height = fl ? 4.5 - fl.pitch*2 + 3*arc : 2.2 + rise*24 - swim*1.15;
      eye.set(root.x - Math.sin(angle)*range, root.y + height, root.z - Math.cos(angle)*range);
      eye.y = Math.max(eye.y, heightAt(eye.x,eye.z)+1.2, shared.uSea.value+.48);
      target.copy(root);
      target.y += fl ? 1.75 : 1.47;
      // Look up as the angel descends, then let the rising water fill the frame.
      if (n === 5 && t > .82) {
        const reveal = smoothstep(t,.82,1) * (1.-swim);
        target.y += 3.2*reveal;
        eye.addScaledVector(route.dir,-6*reveal);
        eye.y = Math.max(eye.y,heightAt(eye.x,eye.z)+1.2);
      }
      const weight = 1 - smoothstep(manual,0,1);
      const before = camera.quaternion.clone();
      camera.position.lerp(eye,weight);
      camera.lookAt(target);
      camera.quaternion.slerp(before,1-weight);
    }
    camera.rotateZ(bank);
  };
}
