// --- Sound Helper (Web Audio API, no external files needed) ---
let soundEnabled = true;
let audioCtx = null;

function playTone(freq = 440, duration = 0.12, type = "sine") {
  if (!soundEnabled) return;
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();
  }
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

const soundToggle = document.getElementById("soundToggle");
soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.textContent = soundEnabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
});

// --- Tab Switching ---
const tabButtons = document.querySelectorAll(".tab-btn");
const panels = document.querySelectorAll(".game-panel");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.game;
    tabButtons.forEach((b) => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-selected", String(b === btn));
    });
    panels.forEach((panel) => {
      const match = panel.id === `game-${target}`;
      panel.classList.toggle("active", match);
      panel.hidden = !match;
    });
    playTone(520, 0.08, "triangle");
  });
});

// =========================================================
// 1. HOPSCOTCH HERO
// =========================================================
const hopBoard = document.getElementById("hopBoard");
const hopNextEl = document.getElementById("hopNext");
const hopTimeEl = document.getElementById("hopTime");
const hopBestEl = document.getElementById("hopBest");
const hopMsg = document.getElementById("hopMsg");
const hopReset = document.getElementById("hopReset");

let hopNext = 1;
let hopStartTime = null;
let hopTimerId = null;

const savedHopBest = localStorage.getItem("sunnypark_hop_best");
if (savedHopBest) hopBestEl.textContent = `${savedHopBest}s`;

function initHopscotch() {
  clearInterval(hopTimerId);
  hopNext = 1;
  hopStartTime = null;
  hopNextEl.textContent = "1";
  hopTimeEl.textContent = "0.0s";
  hopMsg.textContent = "";

  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].sort(() => Math.random() - 0.5);
  hopBoard.innerHTML = "";

  numbers.forEach((num) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "hop-tile";
    tile.textContent = num;
    tile.addEventListener("click", () => handleHopClick(tile, num));
    hopBoard.appendChild(tile);
  });
}

function handleHopClick(tile, num) {
  if (hopNext > 10 || tile.classList.contains("done")) return;

  if (hopStartTime === null) {
    hopStartTime = performance.now();
    hopTimerId = setInterval(() => {
      const elapsed = ((performance.now() - hopStartTime) / 1000).toFixed(1);
      hopTimeEl.textContent = `${elapsed}s`;
    }, 100);
  }

  if (num === hopNext) {
    tile.classList.add("done");
    playTone(360 + num * 40, 0.1, "triangle");
    hopNext += 1;
    if (hopNext <= 10) {
      hopNextEl.textContent = String(hopNext);
    } else {
      clearInterval(hopTimerId);
      const finalTime = ((performance.now() - hopStartTime) / 1000).toFixed(1);
      hopTimeEl.textContent = `${finalTime}s`;
      hopNextEl.textContent = "🎉";
      hopMsg.textContent = `Awesome hopping! You finished in ${finalTime}s!`;
      playTone(784, 0.25, "sine");

      const prevBest = parseFloat(localStorage.getItem("sunnypark_hop_best"));
      if (!prevBest || parseFloat(finalTime) < prevBest) {
        localStorage.setItem("sunnypark_hop_best", finalTime);
        hopBestEl.textContent = `${finalTime}s`;
      }
    }
  } else {
    tile.classList.add("wrong");
    playTone(180, 0.15, "sawtooth");
    setTimeout(() => tile.classList.remove("wrong"), 250);
  }
}

hopReset.addEventListener("click", initHopscotch);
initHopscotch();

// =========================================================
// 2. PLAYGROUND MEMORY MATCH
// =========================================================
const memBoard = document.getElementById("memBoard");
const memMovesEl = document.getElementById("memMoves");
const memPairsEl = document.getElementById("memPairs");
const memMsg = document.getElementById("memMsg");
const memReset = document.getElementById("memReset");

const emojis = ["🐶", "🦊", "🐸", "🦋", "🌻", "⚽"];
let flippedCards = [];
let matchedPairs = 0;
let memMoves = 0;
let memLocked = false;

function initMemory() {
  flippedCards = [];
  matchedPairs = 0;
  memMoves = 0;
  memLocked = false;
  memMovesEl.textContent = "0";
  memPairsEl.textContent = "0/6";
  memMsg.textContent = "";

  const deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
  memBoard.innerHTML = "";

  deck.forEach((emoji) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "mem-card";
    card.dataset.emoji = emoji;
    card.textContent = "?";
    card.addEventListener("click", () => flipCard(card));
    memBoard.appendChild(card);
  });
}

function flipCard(card) {
  if (memLocked || card.classList.contains("flipped") || card.classList.contains("matched")) {
    return;
  }

  card.classList.add("flipped");
  card.textContent = card.dataset.emoji;
  playTone(500, 0.07, "sine");
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    memMoves += 1;
    memMovesEl.textContent = String(memMoves);
    const [a, b] = flippedCards;

    if (a.dataset.emoji === b.dataset.emoji) {
      a.classList.add("matched");
      b.classList.add("matched");
      matchedPairs += 1;
      memPairsEl.textContent = `${matchedPairs}/6`;
      flippedCards = [];
      playTone(660, 0.16, "triangle");

      if (matchedPairs === 6) {
        memMsg.textContent = `🎉 You matched all 6 pairs in ${memMoves} moves!`;
      }
    } else {
      memLocked = true;
      setTimeout(() => {
        a.classList.remove("flipped");
        b.classList.remove("flipped");
        a.textContent = "?";
        b.textContent = "?";
        flippedCards = [];
        memLocked = false;
      }, 650);
    }
  }
}

memReset.addEventListener("click", initMemory);
initMemory();

// =========================================================
// 3. BALLOON POP
// =========================================================
const balStage = document.getElementById("balStage");
const balPrompt = document.getElementById("balPrompt");
const balScoreEl = document.getElementById("balScore");
const balTimeEl = document.getElementById("balTime");
const balBestEl = document.getElementById("balBest");
const balMsg = document.getElementById("balMsg");
const balStart = document.getElementById("balStart");

const balloonColors = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#9b5de5"];
let balScore = 0;
let balTimeLeft = 30;
let balSpawnId = null;
let balCountdownId = null;
let balRunning = false;

const savedBalBest = localStorage.getItem("sunnypark_bal_best");
if (savedBalBest) balBestEl.textContent = savedBalBest;

function spawnBalloon() {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "balloon";
  b.ariaLabel = "Pop balloon";
  b.style.left = `${Math.random() * 84 + 4}%`;
  b.style.background = balloonColors[Math.floor(Math.random() * balloonColors.length)];
  const duration = 2.6 + Math.random() * 1.6;
  b.style.animationDuration = `${duration}s`;

  b.addEventListener("click", () => {
    if (!balRunning) return;
    balScore += 1;
    balScoreEl.textContent = String(balScore);
    playTone(720, 0.08, "sine");
    b.remove();
  });

  b.addEventListener("animationend", () => b.remove());
  balStage.appendChild(b);
}

function startBalloonRound() {
  clearInterval(balSpawnId);
  clearInterval(balCountdownId);
  balStage.querySelectorAll(".balloon").forEach((el) => el.remove());

  balScore = 0;
  balTimeLeft = 30;
  balRunning = true;
  balScoreEl.textContent = "0";
  balTimeEl.textContent = "30s";
  balMsg.textContent = "";
  balPrompt.style.display = "none";

  spawnBalloon();
  balSpawnId = setInterval(spawnBalloon, 520);
  balCountdownId = setInterval(() => {
    balTimeLeft -= 1;
    balTimeEl.textContent = `${balTimeLeft}s`;
    if (balTimeLeft <= 0) {
      clearInterval(balSpawnId);
      clearInterval(balCountdownId);
      balRunning = false;
      balMsg.textContent = `🎈 Time's up! You popped ${balScore} balloons!`;
      playTone(587, 0.25, "triangle");

      const prevBest = parseInt(localStorage.getItem("sunnypark_bal_best") || "0", 10);
      if (balScore > prevBest) {
        localStorage.setItem("sunnypark_bal_best", String(balScore));
        balBestEl.textContent = String(balScore);
      }
    }
  }, 1000);
}

balStart.addEventListener("click", startBalloonRound);

// =========================================================
// 4. COLOR SIMON
// =========================================================
const simPads = document.querySelectorAll(".simon-pad");
const simLevelEl = document.getElementById("simLevel");
const simBestEl = document.getElementById("simBest");
const simMsg = document.getElementById("simMsg");
const simStart = document.getElementById("simStart");

const simColors = ["red", "blue", "yellow", "green"];
const simTones = { red: 330, blue: 440, yellow: 554, green: 659 };
let simSequence = [];
let simPlayerIndex = 0;
let simAccepting = false;

const savedSimBest = localStorage.getItem("sunnypark_sim_best");
if (savedSimBest) simBestEl.textContent = savedSimBest;

function flashPad(color) {
  const pad = document.querySelector(`.simon-pad[data-color="${color}"]`);
  pad.classList.add("lit");
  playTone(simTones[color], 0.2, "sine");
  setTimeout(() => pad.classList.remove("lit"), 320);
}

function nextSimonRound() {
  simAccepting = false;
  simPlayerIndex = 0;
  const nextColor = simColors[Math.floor(Math.random() * simColors.length)];
  simSequence.push(nextColor);
  simLevelEl.textContent = String(simSequence.length);
  simMsg.textContent = "Watch carefully...";

  simSequence.forEach((color, idx) => {
    setTimeout(() => {
      flashPad(color);
      if (idx === simSequence.length - 1) {
        setTimeout(() => {
          simAccepting = true;
          simMsg.textContent = "Your turn!";
        }, 360);
      }
    }, (idx + 1) * 550);
  });
}

simStart.addEventListener("click", () => {
  simSequence = [];
  nextSimonRound();
});

simPads.forEach((pad) => {
  pad.addEventListener("click", () => {
    if (!simAccepting) return;
    const chosen = pad.dataset.color;
    flashPad(chosen);

    if (chosen === simSequence[simPlayerIndex]) {
      simPlayerIndex += 1;
      if (simPlayerIndex === simSequence.length) {
        const level = simSequence.length;
        const prevBest = parseInt(localStorage.getItem("sunnypark_sim_best") || "0", 10);
        if (level > prevBest) {
          localStorage.setItem("sunnypark_sim_best", String(level));
          simBestEl.textContent = String(level);
        }
        simAccepting = false;
        simMsg.textContent = "Great job! Next level...";
        setTimeout(nextSimonRound, 800);
      }
    } else {
      simAccepting = false;
      playTone(170, 0.3, "sawtooth");
      simMsg.textContent = `Oops! You reached Level ${simSequence.length}. Press Start to try again!`;
    }
  });
});
