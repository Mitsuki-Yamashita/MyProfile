// MediaPipeのジェスチャー認識機能と、推論に必要なWebAssemblyファイルを読み込む。
import {
  GestureRecognizer,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs";

// HTML上の映像表示、認識結果、状態表示、操作ボタンを取得する。
const camera = document.querySelector("#camera");
const result = document.querySelector("#result");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const stopButton = document.querySelector("#stop");
const hands = ["グー", "チョキ", "パー"];
// じゃんけんの手と表示用の絵文字を対応させる。
const handEmojis = {
  "グー": "✊",
  "チョキ": "✌️",
  "パー": "✋"
};


// 認識器、カメラ映像、処理中状態、およびフレーム更新に使う値を保持する。
let recognizer;
let stream;
let running = false;
let frameId;
let lastTime = -1;
let player = "";
let wins = 0;
let losses = 0;
let draws = 0;

document.querySelector("#battleButton")
  .addEventListener("click", playGame);

document.querySelector("#resetScore")
  .addEventListener("click", function () {

    wins = 0;
    losses = 0;
    draws = 0;

    showScore();

    document.querySelector("#computerHand").textContent =
      "未選択";

    document.querySelector("#battleResult").textContent =
      "対戦待ち";

  });


// MediaPipeの実行環境と、動画向け・片手用のジェスチャー認識モデルを準備する。
async function setupAI() {

  const vision =
    await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );

  recognizer =
    await GestureRecognizer.createFromOptions(vision, {

      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task"
      },

      runningMode: "VIDEO",
      numHands: 1

    });

}

// AIモデルとユーザー向きカメラを準備し、映像のジェスチャー認識を開始する。
async function startCamera() {

  // 二重起動を防ぐ。
  if (running) return;

  // 起動処理中の重複操作を防ぐ。
  startButton.disabled = true;
  stopButton.disabled = true;

  try {

    // モデルが未作成の場合だけ初期化し、カメラ映像を取得する。
    status.textContent = "AIモデルを準備しています…";

    if (!recognizer) {
      await setupAI();
    }

    stream =
      await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user"
        },
        audio: false
      });

    camera.srcObject = stream;
    await camera.play();

    // 新しい映像のフレームから認識できるよう時刻を初期化する。
    lastTime = -1;
    running = true;

    // 起動状態を画面に反映し、フレームごとの認識処理を始める。
    status.textContent = "カメラ起動中";
    stopButton.disabled = false;

    detectGesture();

  } catch (error) {

    // モデル準備やカメラ取得に失敗した場合も後片付けし、原因を表示する。
    stopCamera();
    status.textContent = error.message;
    console.error(error);

  }

}

// 新しいカメラ映像フレームをAIで解析し、認識結果を画面に表示する。
function detectGesture() {

  // 停止後に予約済みの処理が呼ばれても、認識を続けない。
  if (!running) return;

  // 映像が再生可能で、前回とは異なるフレームの場合だけ推論する。
  if (
    camera.readyState >= 2 &&
    camera.currentTime !== lastTime
  ) {

    lastTime = camera.currentTime;

    const prediction =
      recognizer.recognizeForVideo(
        camera,
        performance.now()
      );

    const hand = prediction.gestures[0]?.[0];
    const gesture = hand ? hand.categoryName : "None";
    updatePlayer(gesture);


    // 認識されたジェスチャー名を指定された日本語と絵文字に変換する。
    if (gesture === "Closed_Fist") {
      result.textContent = "✊ グー";
      result.style.color = "#1e3a8a";
      result.style.backgroundColor = "#dbeafe";
    } else if (gesture === "Victory") {
      result.textContent = "✌️ チョキ";
      result.style.color = "#9f1239";
      result.style.backgroundColor = "#ffe4e6";
    } else if (gesture === "Open_Palm") {
      result.textContent = "✋ パー";
      result.style.color = "#166534";
      result.style.backgroundColor = "#dcfce7";
    } else if (gesture === "Thumb_Up") {
      result.textContent = "👍 いいね";
      result.style.color = "#9a3412";
      result.style.backgroundColor = "#ffedd5";
    } else if (gesture === "Thumb_Down") {
      result.textContent = "👎 よくない";
      result.style.color = "#5b21b6";
      result.style.backgroundColor = "#ede9fe";
    } else if (gesture === "Pointing_Up") {
      result.textContent = "☝️ 人差し指";
      result.style.color = "#86198f";
      result.style.backgroundColor = "#fae8ff";
    } else if (gesture === "ILoveYou") {
      result.textContent = "🤟 I LOVE YOU";
      result.style.color = "#075985";
      result.style.backgroundColor = "#e0f2fe";
    } else if (gesture === "None") {
      result.textContent = "未認識";
      result.style.color = "#000000";
      result.style.backgroundColor = "#ffffff";
    } else {
      result.textContent = gesture;
      result.style.color = "#000000";
      result.style.backgroundColor = "#ffffff";
    }

    // ジェスチャーの認識確度を表示する。検出なしの場合は空欄にする。
    if (hand) {
      const confidence = Math.round(hand.score * 100);
      score.textContent = confidence < 80
        ? `${confidence}%\n⚠️ 認識の信頼度が低いです。手をカメラに近づけて、形をはっきり見せてください。`
        : `${confidence}%`;
      score.style.whiteSpace = "pre-line";
    } else {
      score.textContent = "";
    }

  }

  // 次の描画フレームでも認識処理を実行する。
  frameId = requestAnimationFrame(detectGesture);

}

// 認識ループとカメラ映像を停止し、画面とボタンを初期状態に戻す。
function stopCamera() {

  running = false;

  // 次のフレームに予約されている認識処理をキャンセルする。
  cancelAnimationFrame(frameId);

  if (stream) {
    // カメラの全トラックを停止して、端末のカメラを解放する。
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  // 映像と認識結果を消し、操作ボタンを停止後の状態にする。
  camera.srcObject = null;

  result.textContent = "未認識";
  score.textContent = "";
  status.textContent = "カメラ停止中";

  startButton.disabled = false;
  stopButton.disabled = true;
  updatePlayer("");


}

// 起動・停止ボタンを、それぞれカメラ制御処理に接続する。
startButton.addEventListener("click", startCamera);
stopButton.addEventListener("click", stopCamera);

// 起動前は停止ボタンを押せないようにする。
stopButton.disabled = true;

// 資料STEP 3：AIのジェスチャー名を、ゲームで使う手に変換して保存する。
function updatePlayer(gesture) {

  if (gesture === "Closed_Fist") {

    player = "グー";

  } else if (gesture === "Victory") {

    player = "チョキ";

  } else if (gesture === "Open_Palm") {

    player = "パー";

  } else {

    player = "";

  }

  document.querySelector("#playerHand").textContent = player
    ? `${handEmojis[player]} ${player}`
    : "未認識";

}

// 資料STEP 4：配列と乱数でコンピューターの手を1つ選ぶ。
function getComputerHand() {

  const index =
    Math.floor(Math.random() * hands.length);

  return hands[index];

}

// 資料STEP 5：2人の手を比較し、勝ち・負け・あいこを返す。
function judge(player, computer) {

  if (player === computer) {

    return "あいこ";

  } else if (

    (player === "グー" && computer === "チョキ") ||

    (player === "チョキ" && computer === "パー") ||

    (player === "パー" && computer === "グー")

  ) {

    return "勝ち";

  } else {

    return "負け";

  }

}

// 資料STEP 6：対戦ボタンを押したときに1回だけ対戦する。
function playGame() {

  // プレイヤーの手が有効か確認する
  if (player === "") {

    alert("グー・チョキ・パーを出してください");

    return;

  }

  // コンピューターの手を決定する
  const computer = getComputerHand();

  // 勝敗を判定する
  const outcome = judge(player, computer);

  // コンピューターの手を表示する
  document.querySelector("#computerHand").textContent =
    `${handEmojis[computer]} ${computer}`;

  // 勝敗を表示する
  document.querySelector("#battleResult").textContent =
    outcome;
  updateScore(outcome);

}

// 資料STEP 7：対戦結果に応じてスコアを加算する。
function updateScore(outcome) {

  if (outcome === "勝ち") {

    wins++;

  } else if (outcome === "負け") {

    losses++;

  } else if (outcome === "あいこ") {

    draws++;

  }

  showScore();

}

// 資料STEP 7：スコアをHTMLの表示に反映する。
function showScore() {

  document.querySelector("#winCount").textContent =
    wins;

  document.querySelector("#loseCount").textContent =
    losses;

  document.querySelector("#drawCount").textContent =
    draws;

}

// 資料STEP 8：PC用テストボタンを、AIの認識結果の代わりに使う。
document.querySelector("#testRock")
  .addEventListener("click", function () {

    if (running) return;

    updatePlayer("Closed_Fist");

  });

document.querySelector("#testScissors")
  .addEventListener("click", function () {

    if (running) return;

    updatePlayer("Victory");

  });

document.querySelector("#testPaper")
  .addEventListener("click", function () {

    if (running) return;

    updatePlayer("Open_Palm");

  });
