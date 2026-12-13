import * as THREE from 'three';
import { STAIR } from './land.js';

// Routes are in world coordinates. Sample by distance so knots around a
// landmark change the direction of travel without speeding up the walk.
export function dreamRoute(level, start, end, knee) {
  const routes = [
    [[3,492],[0,458],[-3,431],[-16,386],[11,335],[1,303],[-10,277],[-11,267]],
    [[22,230],[37,202],[42,171],[37,145],[22,122],[1,103],[-19,79],[-40,47],[-58,32],[-71,30]],
    [[-30,-32],[-16,-60],[4,-88],[3,-112],[12,-132],[17,-144]],
    [[9,-212],[4,-235],[knee.x+1.6,knee.z+1],[-11,-273],[7,-299],[26,-322],[44,-341]],
    [[62,-354,0.12],[198,-354,0.12],[246,-354,0.12],[260,-354,0.5],[298,-353,14],
      [350,-309,58],[418,-267,105],[426,-209,151],[370,-179,155],[end?.x,end?.z,end?.y]],
    [[start?.[0],start?.[1]],[STAIR.ax,STAIR.az],[STAIR.bx,STAIR.bz],[360,-120],[360+STAIR.dx*5,-120+STAIR.dz*5]],
  ];
  const curve = new THREE.CatmullRomCurve3(routes[level].map(([x,z,y=0]) => new THREE.Vector3(x,y,z)));
  const length = curve.getLength(), rate = [4.6,4.35,3.8,3.65,17,2.25][level];
  const pos = new THREE.Vector3(), dir = new THREE.Vector3();
  return {
    distance: 0, speed: 0, pos, dir, progress: 0, elapsed: 0, finished: false,
    step(dt) {
      this.elapsed += dt;
      const left = length - this.distance;
      const speed = level === 4 ? (pos.x < 260 && pos.z < -330 ? 13 : 20) : rate;
      this.speed += (Math.min(speed, left*1.6) - this.speed) * (1 - Math.exp(-3.5 * dt));
      this.distance = Math.min(length, this.distance + dt*this.speed);
      this.progress = this.distance / length;
      this.finished = left < 0.35;
      curve.getPointAt(this.progress, pos);
      curve.getTangentAt(this.progress, dir);
    },
  };
}
