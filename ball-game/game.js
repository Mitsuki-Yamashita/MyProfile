const { Engine, Render, Runner, Bodies, Composite, Events } = Matter; // Matter.jsから物理エンジンや描画、イベント処理に使う機能を取り出す
const engine = Engine.create(); // 物理演算を行うエンジンを作成する
const render = Render.create({ // Matter.jsの描画設定を作り始める
  element: document.querySelector('#stage'), engine, // 描画先の要素と物理エンジンを指定する
  options: { width: 600, height: 600, // 描画領域の幅と高さを600ピクセルにする
    wireframes: false, background: '#dff4ff' } // ワイヤーフレーム表示を無効にし、明るい背景色を指定する
}); // 描画設定を作成する
const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, // 指定位置とサイズの壁となる長方形を作る関数
  { isStatic: true, render: { fillStyle: '#8ba9c4' } }); // 壁を固定し、見た目の色を指定する
Composite.add(engine.world, [ // 以下の壁を物理世界に追加する
  wall(5, 300, 10, 600), wall(595, 300, 10, 600), // ステージ左右の壁を作る
  wall(300, 590, 600, 20) // ステージ下端の壁を作る
]); // 壁の追加を完了する
for (let row = 0; row < 6; row++) { // ピンを6段作るため行番号を繰り返す
  for (let col = 0; col < 8; col++) { // 各段に7個のピンを並べる
    Composite.add(engine.world, Bodies.circle( // ピンを円形の物体として物理世界に追加する
      60 + col * 70 + (row % 2) * 35, // 段ごとに位置をずらしてピンの横座標を決める
      120 + row * 60, 8, // 段に応じた縦座標とピンの半径を指定する
      { isStatic: true, render: { fillStyle: '#35c9a4' } } // ピンを固定し、明るい表示色を設定する
    )); // 円形ピンの追加を完了する
  } // 1段分のピン配置を終える
} // すべての段のピン配置を終える
const points = [10, 20, 30, 20, 10]; // 左右から中央へ高くなる5つの得点を設定する
const colors = ['#a9d8ff', '#b8e5f2', '#ffe08a', '#b8e5f2', '#a9d8ff']; // 各得点ゾーンを明るい色で表示する
const zones = points.map((value, i) => Bodies.rectangle( // 得点ごとに対応するゾーンの長方形を作る
  i * 120 + 60, 560, 120, 70, { // 各ゾーンを横120ピクセルでステージ下部に配置する
    isStatic: true, isSensor: true, // ゾーンを固定し、衝突検出のみ行うセンサーにする
    label: 'zone-' + i, render: { fillStyle: colors[i] } // ゾーン識別用ラベルと対応する表示色を設定する
  } // ゾーンの物理設定を閉じる
)); // 5つのゾーンを配列として作成する
Composite.add(engine.world, zones); // すべての得点ゾーンを物理世界に追加する
let ball = null; // 現在落下している球を保持し、未投入状態はnullで表す
let score = 0; // 現在の合計得点を0点で初期化する
let highScore = Number(localStorage.getItem('ballDropHighScore')) || 0;
let remaining = 5; // 投入できる残りの球数を5球に設定する
let finished = false; // ゲームが終了しているかどうかを記録する
let startedAt = 0; // 球を投入した時点の経過時間を記録する
const target = 100; // クリアに必要な目標得点を設定する
const drop = document.querySelector('#drop'); // 球を投入するボタンを取得する
const position = document.querySelector('#position'); // 球の投入位置を選ぶ入力欄を取得する
const status = document.querySelector('#status'); // 得点と残り球数を表示する要素を取得する
const highScoreDisplay = document.querySelector('#high-score');
const message = document.querySelector('#message'); // 投入や結果のメッセージを表示する要素を取得する
function update() { // ゲーム状態に合わせて画面表示とボタンを更新する関数
  status.textContent = '得点: ' + score + ' / ' + target // 現在の得点と目標得点を表示する
    + '　残り: ' + remaining; // 残りの球数を表示に加える
  highScoreDisplay.textContent = 'ハイスコア: ' + highScore;
  drop.disabled = Boolean(ball) || finished; // 球が落下中またはゲーム終了後は投入ボタンを無効にする
} // 画面更新関数を定義し終える
function finishBall(value) { // 球を確定し、指定点を加算する関数
  if (!ball) return; // 対象の球がなければ何もせず終了する（二重処理を防ぐ）
  Composite.remove(engine.world, ball); // 球を物理世界から取り除く
  ball = null; // 球を未投入状態に戻し、再度の得点処理を防ぐ
  score += value; // 確定した点数を合計得点に加える
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('ballDropHighScore', String(highScore));
  }
  message.textContent = '+' + value + ' 点'; // 今回獲得した点数を表示する
  if (score >= target) { // 合計得点が目標以上か確認する
    finished = true; // 目標達成によりゲームを終了状態にする
    message.textContent += '　クリア！'; // クリアしたことをメッセージに追加する
  } else if (remaining === 0) { // 目標未達成で残り球数がないか確認する
    finished = true; // 球を使い切ったためゲームを終了状態にする
    message.textContent += '　ゲームオーバー'; // ゲームオーバーをメッセージに追加する
  } // ゲーム終了条件の判定を終える
  update(); // 得点、残り球数、ボタン状態を画面に反映する
} // 球の確定処理を定義し終える
drop.addEventListener('click', () => { // 投入ボタンがクリックされたときの処理を登録する
  if (ball || finished || remaining <= 0) return; // 落下中、終了後、球切れのいずれかなら投入しない
  remaining--; // 投入する球の分だけ残り球数を減らす
  ball = Bodies.circle(Number(position.value), 35, 12, { // 入力された横位置に球を作る
    restitution: 0.5 + Math.random() * 0.7, friction: 0.02, // 球ごとに0.5〜1.2の反発係数をランダムに設定する
    render: { fillStyle: '#ef4444' } // 球を赤色で表示する
  }); // 球の作成を完了する
  startedAt = engine.timing.timestamp; // 12秒の判定に使う開始時刻を記録する
  Composite.add(engine.world, ball); // 作成した球を物理世界に追加する
  message.textContent = '落下中…'; // 球が落下中であることを表示する
  update(); // 残り球数とボタン状態を画面に反映する
}); // 投入ボタンのクリック処理を登録し終える
Events.on(engine, 'collisionStart', event => { // 物体同士が接触を開始したときの処理を登録する
  if (!ball) return; // 落下中の球がなければ接触イベントを無視する
  for (const pair of event.pairs) { // 今回発生したすべての接触組を順に調べる
    const other = pair.bodyA === ball ? pair.bodyB // 球がA側なら、接触相手はB側とする
      : pair.bodyB === ball ? pair.bodyA : null; // 球がB側ならA側を相手とし、どちらでもなければnullにする
    if (!zones.includes(other)) continue; // 接触相手が得点ゾーンでなければ次の接触組へ進む
    // 境界で2ゾーンに当たっても、中心座標で1つに決める // 球の中心位置を基準にして得点ゾーンを1つだけ選ぶ
    const i = Math.max(0, Math.min(4, // ゾーン番号が0から4の範囲に収まるようにする
      Math.floor(ball.position.x / 120))); // 球の中心の横座標からゾーン番号を計算する
    finishBall(points[i]); // 該当ゾーンの点数を確定して球を取り除く
    break; // 得点処理を1回だけ行い、接触組の確認を終える
  } // 今回の接触組の確認を終える
}); // 接触開始イベントの処理を登録し終える
Events.on(engine, 'afterUpdate', () => { // 物理演算の更新後に実行する処理を登録する
  if (ball && engine.timing.timestamp - startedAt > 12000) { // 球があり、投入から12秒を超えたか判定する
    finishBall(0); // 時間切れの球を0点として確定し、物理世界から取り除く
    message.textContent += '（時間切れ）'; // 時間切れだったことをメッセージに追加する
  } // 時間切れの場合の処理を終える
}); // 物理演算更新後の処理を登録し終える
Events.on(render, 'afterRender', () => { // 描画が終わるたびに得点表示を描く処理を登録する
  const ctx = render.context; // 描画に使うCanvasのコンテキストを取得する
  ctx.save(); // 描画設定を一時保存して後の描画に影響させない
  ctx.font = 'bold 20px sans-serif'; // 得点表示のフォントと文字サイズを設定する
  ctx.fillStyle = '#263c5a'; // 明るい背景でも読みやすい得点表示色にする
  ctx.textAlign = 'center'; // 得点表示を指定位置の中央揃えにする
  points.forEach((value, i) => ctx.fillText(value + '点', i * 120 + 60, 570)); // 各ゾーンの中央に得点を描く
  ctx.restore(); // 一時保存した描画設定に戻す
}); // 描画後の得点表示処理を登録し終える
document.querySelector('#reset').addEventListener('click', () => { // リセットボタンのクリック処理を登録する
  if (ball) Composite.remove(engine.world, ball); // 落下中の球があれば物理世界から取り除く
  ball = null; // 落下中の球がない状態にする
  score = 0; // 合計得点を0点に戻す
  remaining = 5; // 残り球数を5球に戻す
  finished = false; // ゲーム終了状態を解除する
  message.textContent = ''; // 表示中のメッセージを消す
  update(); // リセット後の状態を画面に反映する
}); // リセットボタンのクリック処理を登録し終える
update(); // 初期状態の得点、球数、ボタン状態を表示する
Render.run(render); // Matter.jsの描画ループを開始する
Runner.run(Runner.create(), engine); // 物理演算の更新ループを開始する
