// Fixed-step arcade driving model, independent of Phaser and art.
const approach = (value, target, amount) => value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

export function makeVehicle(map) {
  return {...map.spawn, speed:0, collided:false};
}

export function collides(vehicle, config, world, obstacles) {
  const c = Math.cos(vehicle.angle), s = Math.sin(vehicle.angle);
  const a = config.length / 2, b = config.width / 2;
  const ex = Math.abs(c)*a + Math.abs(s)*b, ey = Math.abs(s)*a + Math.abs(c)*b;
  if (vehicle.x-ex < 0 || vehicle.x+ex > world.width || vehicle.y-ey < 0 || vehicle.y+ey > world.height) return true;
  // Separating-axis test: oriented vehicle rectangle against axis-aligned scenery.
  for (const o of obstacles) {
    const hx = o.w/2, hy = o.h/2, dx = o.x+hx-vehicle.x, dy = o.y+hy-vehicle.y;
    if (Math.abs(dx) > ex+hx || Math.abs(dy) > ey+hy) continue;
    if (Math.abs(dx*c+dy*s) > a+hx*Math.abs(c)+hy*Math.abs(s)) continue;
    if (Math.abs(-dx*s+dy*c) > b+hx*Math.abs(s)+hy*Math.abs(c)) continue;
    return true;
  }
  return false;
}

export function obstacleList(map) {
  return [...map.blocks, ...map.parkedCars, ...map.trees.map(([x,y])=>({x:x-10,y:y-10,w:20,h:20}))];
}

export function stepVehicle(v, input, dt, config, world, obstacles) {
  v.collided = false;
  const {forward, reverse, left, right, handbrake} = input;
  let nextSpeed = v.speed;
  if (handbrake || (forward && reverse)) nextSpeed = approach(nextSpeed, 0, config.handbrake*dt);
  else if (forward) nextSpeed = approach(nextSpeed, config.maxForward, (nextSpeed < 0 ? config.braking : config.acceleration)*dt);
  else if (reverse) nextSpeed = approach(nextSpeed, -config.maxReverse, (nextSpeed > 0 ? config.braking : config.reverseAcceleration)*dt);
  else nextSpeed = approach(nextSpeed, 0, config.drag*dt);

  const steer = Number(!!right) - Number(!!left);
  const speedFactor = clamp(Math.abs(nextSpeed)/55,0,1) * (1-0.45*clamp(Math.abs(nextSpeed)/config.maxForward,0,1));
  const nextAngle = v.angle + steer * config.steeringRate * speedFactor * Math.sign(nextSpeed) * dt;
  const turned = {...v, angle:nextAngle};
  if (!collides(turned,config,world,obstacles)) v.angle = nextAngle;
  else if (steer) v.collided = true;

  const moved = {...v, x:v.x + Math.cos(v.angle)*nextSpeed*dt, y:v.y + Math.sin(v.angle)*nextSpeed*dt};
  if (collides(moved,config,world,obstacles)) {
    v.speed = 0;
    v.collided = true;
  } else {
    v.x = moved.x; v.y = moved.y; v.speed = nextSpeed;
  }
  return v;
}
