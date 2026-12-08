const { Engine, Render, Runner, Bodies, Composite, Events } = Matter;
const engine = Engine.create();
const render = Render.create({
  element: document.querySelector('#stage'), engine,
  options: { width: 600, height: 600,
    wireframes: false, background: '#18243a' }
});
const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h,
  { isStatic: true, render: { fillStyle: '#7185a7' } });
Composite.add(engine.world, [
  wall(5, 300, 10, 600), wall(595, 300, 10, 600),
  wall(300, 590, 600, 20)
]);
for (let row = 0; row < 6; row++) {
  for (let col = 0; col < 7; col++) {
    Composite.add(engine.world, Bodies.circle(
      60 + col * 70 + (row % 2) * 35,
      120 + row * 60, 8,
      { isStatic: true, render: { fillStyle: '#55d6be' } }
    ));
  }
}
const points = [10, 20, 50, 20, 10];
const colors = ['#446399', '#496b91', '#9c6c26', '#496b91', '#446399'];
const zones = points.map((value, i) => Bodies.rectangle(
  i * 120 + 60, 560, 120, 70, {
    isStatic: true, isSensor: true,
    label: 'zone-' + i, render: { fillStyle: colors[i] }
  }
));
Composite.add(engine.world, zones);
let ball = null;
let score = 0;
let remaining = 5;
let finished = false;
let startedAt = 0;
const target = 100;
const drop = document.querySelector('#drop');
const position = document.querySelector('#position');
const status = document.querySelector('#status');
const message = document.querySelector('#message');
function update() {
  status.textContent = '得点: ' + score + ' / ' + target
    + '　残り: ' + remaining;
  drop.disabled = Boolean(ball) || finished;
}
function finishBall(value) {
  if (!ball) return;
  Composite.remove(engine.world, ball);
  ball = null;
  score += value;
  message.textContent = '+' + value + ' 点';
  if (score >= target) {
    finished = true;
    message.textContent += '　クリア！';
  } else if (remaining === 0) {
    finished = true;
    message.textContent += '　ゲームオーバー';
  }
  update();
}
drop.addEventListener('click', () => {
  if (ball || finished || remaining <= 0) return;
  remaining--;
  ball = Bodies.circle(Number(position.value), 35, 12, {
    restitution: 0.65, friction: 0.02,
    render: { fillStyle: '#ffd166' }
  });
  startedAt = engine.timing.timestamp;
  Composite.add(engine.world, ball);
  message.textContent = '落下中…';
  update();
});
Events.on(engine, 'collisionStart', event => {
  if (!ball) return;
  for (const pair of event.pairs) {
    const other = pair.bodyA === ball ? pair.bodyB
      : pair.bodyB === ball ? pair.bodyA : null;
    if (!zones.includes(other)) continue;
    // 境界で2ゾーンに当たっても、中心座標で1つに決める
    const i = Math.max(0, Math.min(4,
      Math.floor(ball.position.x / 120)));
    finishBall(points[i]);
    break;
  }
});
Events.on(engine, 'afterUpdate', () => {
  if (ball && engine.timing.timestamp - startedAt > 12000) {
    finishBall(0);
    message.textContent += '（時間切れ）';
  }
});
Events.on(render, 'afterRender', () => {
  const ctx = render.context;
  ctx.save();
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  points.forEach((value, i) => ctx.fillText(value + '点', i * 120 + 60, 570));
  ctx.restore();
});
document.querySelector('#reset').addEventListener('click', () => {
  if (ball) Composite.remove(engine.world, ball);
  ball = null;
  score = 0;
  remaining = 5;
  finished = false;
  message.textContent = '';
  update();
});
update();
Render.run(render);
Runner.run(Runner.create(), engine);
