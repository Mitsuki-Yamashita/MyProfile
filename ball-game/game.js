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
    const x = 60 + col * 70 + (row % 2) * 35;
    const y = 120 + row * 60;
    const pin = Bodies.circle(x, y, 8, {
      isStatic: true, render: { fillStyle: '#55d6be' }
    });
    Composite.add(engine.world, pin);
  }
}
let ball = null;
const drop = document.querySelector('#drop');
const position = document.querySelector('#position');
const message = document.querySelector('#message');
drop.addEventListener('click', () => {
  if (ball) return;
  const x = Number(position.value);
  ball = Bodies.circle(x, 35, 12, {
    restitution: 1.2, friction: 0.02,
    render: { fillStyle: '#ffd166' }
  });
  Composite.add(engine.world, ball);
  drop.disabled = true;
  message.textContent = '落下中…';
});
Events.on(engine, 'afterUpdate', () => {
  if (!ball || ball.position.y < 550) return;
  Composite.remove(engine.world, ball);
  ball = null;
  drop.disabled = false;
  message.textContent = '到着！ 次のボールを落とそう。';
});
document.querySelector('#reset').addEventListener('click', () => {
  if (ball) Composite.remove(engine.world, ball);
  ball = null;
  drop.disabled = false;
  message.textContent = '';
});
Render.run(render);
Runner.run(Runner.create(), engine);
