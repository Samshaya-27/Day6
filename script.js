const choices = ["rock", "paper", "scissors"];
const icons = { rock: "◆", paper: "▰", scissors: "✂" };

let playerScore = 0;
let computerScore = 0;
let round = 1;
let soundEnabled = true;

const playerChoiceEl = document.getElementById("playerChoice");
const computerChoiceEl = document.getElementById("computerChoice");
const playerScoreEl = document.getElementById("playerScore");
const computerScoreEl = document.getElementById("computerScore");
const roundNumberEl = document.getElementById("roundNumber");
const resultBanner = document.getElementById("resultBanner");
const resultEyebrow = document.getElementById("resultEyebrow");
const resultText = document.getElementById("resultText");
const soundButton = document.getElementById("soundButton");
const soundIcon = document.getElementById("soundIcon");

function playTone(type) {
  if (!soundEnabled) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.frequency.value = type === "win" ? 540 : type === "lose" ? 180 : 330;
  oscillator.type = "sine";
  gain.gain.setValueAtTime(0.05, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.22);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.22);
}

function determineWinner(player, computer) {
  if (player === computer) return "draw";
  if (
    (player === "rock" && computer === "scissors") ||
    (player === "paper" && computer === "rock") ||
    (player === "scissors" && computer === "paper")
  ) return "win";
  return "lose";
}

function updateChoiceStyle(playerOrbit, computerOrbit, result) {
  playerOrbit.classList.remove("winner", "loser");
  computerOrbit.classList.remove("winner", "loser");
  if (result === "win") {
    playerOrbit.classList.add("winner");
    computerOrbit.classList.add("loser");
  } else if (result === "lose") {
    computerOrbit.classList.add("winner");
    playerOrbit.classList.add("loser");
  }
}

function playRound(playerChoice) {
  const computerChoice = choices[Math.floor(Math.random() * choices.length)];
  const result = determineWinner(playerChoice, computerChoice);
  const playerOrbit = playerChoiceEl.closest(".choice-orbit");
  const computerOrbit = computerChoiceEl.closest(".choice-orbit");

  playerChoiceEl.textContent = icons[playerChoice];
  computerChoiceEl.textContent = icons[computerChoice];

  playerOrbit.classList.remove("reveal");
  computerOrbit.classList.remove("reveal");
  void playerOrbit.offsetWidth;
  playerOrbit.classList.add("reveal");
  computerOrbit.classList.add("reveal");

  if (result === "win") {
    playerScore++;
    resultEyebrow.textContent = "VICTORY";
    resultText.textContent = `${playerChoice.toUpper ? playerChoice.toUpperCase() : playerChoice} conquers ${computerChoice.toUpperCase()}`;
  } else if (result === "lose") {
    computerScore++;
    resultEyebrow.textContent = "DEFEAT";
    resultText.textContent = `${computerChoice.toUpperCase()} conquers ${playerChoice.toUpperCase()}`;
  } else {
    resultEyebrow.textContent = "STALEMATE";
    resultText.textContent = `Both wielded ${playerChoice.toUpperCase()}`;
  }

  playerScoreEl.textContent = playerScore;
  computerScoreEl.textContent = computerScore;
  round++;
  roundNumberEl.textContent = round;
  resultBanner.className = `result-banner ${result}`;
  updateChoiceStyle(playerOrbit, computerOrbit, result);
  playTone(result);
}

document.querySelectorAll(".weapon").forEach(button => {
  button.addEventListener("click", () => playRound(button.dataset.choice));
});

document.getElementById("resetButton").addEventListener("click", () => {
  playerScore = 0;
  computerScore = 0;
  round = 1;
  playerScoreEl.textContent = "0";
  computerScoreEl.textContent = "0";
  roundNumberEl.textContent = "1";
  playerChoiceEl.textContent = "✦";
  computerChoiceEl.textContent = "✦";
  resultBanner.className = "result-banner";
  resultEyebrow.textContent = "CHOOSE YOUR WEAPON";
  resultText.textContent = "The arena awaits";
  document.querySelectorAll(".choice-orbit").forEach(orbit => orbit.classList.remove("winner", "loser", "reveal"));
});

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundIcon.textContent = soundEnabled ? "♪" : "×";
  soundButton.setAttribute("aria-label", soundEnabled ? "Mute sound" : "Enable sound");
});

const cameraVideo = document.getElementById("cameraVideo");
const cameraCanvas = document.getElementById("cameraCanvas");
const cameraContext = cameraCanvas.getContext("2d");
const cameraButton = document.getElementById("cameraButton");
const cameraStatus = document.getElementById("cameraStatus");
const cameraStatusText = document.getElementById("cameraStatusText");
const gestureText = document.getElementById("gestureText");
let hands;
let camera;
let cameraEnabled = false;
let lastGesture = "";
let gestureFrames = 0;
let lastPlayedGesture = "";
let cooldownUntil = 0;

function fingerIsExtended(landmarks, tip, pip) {
  return landmarks[tip].y < landmarks[pip].y;
}

function detectGesture(landmarks) {
  const index = fingerIsExtended(landmarks, 8, 6);
  const middle = fingerIsExtended(landmarks, 12, 10);
  const ring = fingerIsExtended(landmarks, 16, 14);
  const pinky = fingerIsExtended(landmarks, 20, 18);
  const thumb = Math.abs(landmarks[4].x - landmarks[3].x) > 0.025;

  if (!index && !middle && !ring && !pinky) return "rock";
  if (index && middle && ring && pinky) return "paper";
  if (index && middle && !ring && !pinky) return "scissors";
  return "";
}

function onHandResults(results) {
  cameraCanvas.width = cameraVideo.videoWidth;
  cameraCanvas.height = cameraVideo.videoHeight;
  cameraContext.save();
  cameraContext.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
  cameraContext.translate(cameraCanvas.width, 0);
  cameraContext.scale(-1, 1);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length) {
    for (const landmarks of results.multiHandLandmarks) {
      drawConnectors(cameraContext, landmarks, HAND_CONNECTIONS, { color: "#cba46b", lineWidth: 2 });
      drawLandmarks(cameraContext, landmarks, { color: "#f4edda", fillColor: "#6f55a7", lineWidth: 1, radius: 3 });
    }

    const gesture = detectGesture(results.multiHandLandmarks[0]);
    gestureText.textContent = gesture ? gesture.toUpperCase() : "—";

    if (gesture && gesture === lastGesture) {
      gestureFrames++;
    } else {
      lastGesture = gesture;
      gestureFrames = 0;
    }

    if (gesture && gestureFrames >= 18 && Date.now() > cooldownUntil && gesture !== lastPlayedGesture) {
      playRound(gesture);
      lastPlayedGesture = gesture;
      cooldownUntil = Date.now() + 1800;
    } else if (!gesture) {
      lastPlayedGesture = "";
    }
  } else {
    gestureText.textContent = "—";
    lastGesture = "";
    gestureFrames = 0;
  }
  cameraContext.restore();
}

async function toggleCamera() {
  if (cameraEnabled) {
    if (camera) camera.stop();
    const tracks = cameraVideo.srcObject?.getTracks();
    tracks?.forEach(track => track.stop());
    cameraVideo.srcObject = null;
    cameraContext.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
    cameraEnabled = false;
    cameraButton.textContent = "ENABLE CAMERA";
    cameraStatus.classList.remove("live");
    cameraStatusText.textContent = "CAMERA OFF";
    gestureText.textContent = "—";
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    cameraStatusText.textContent = "CAMERA UNSUPPORTED";
    return;
  }

  try {
    if (!hands) {
      hands = new Hands({ locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}` });
      hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.65, minTrackingConfidence: 0.65 });
      hands.onResults(onHandResults);
    }

    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
    cameraVideo.srcObject = stream;
    await cameraVideo.play();

    cameraEnabled = true;
    cameraButton.textContent = "DISABLE CAMERA";
    cameraStatus.classList.add("live");
    cameraStatusText.textContent = "CAMERA LIVE";

    camera = new Camera(cameraVideo, {
      onFrame: async () => {
        await hands.send({ image: cameraVideo });
      },
      width: 640,
      height: 480
    });
    camera.start();
  } catch (error) {
    console.error(error);
    cameraStatusText.textContent = "CAMERA ACCESS DENIED";
  }
}

cameraButton.addEventListener("click", toggleCamera);
