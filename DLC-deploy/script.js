const screens = {
  dlcCover: document.getElementById("dlcCover"),
  dlcPageOne: document.getElementById("dlcPageOne"),
};

const openDlc = document.getElementById("openDlc");
const sparkles = document.getElementById("sparkles");
const dlcStage = document.getElementById("dlcStage");
const dlcTap = document.getElementById("dlcTap");
const dlcOpenBox = document.getElementById("dlcOpenBox");
const dlcTooBig = document.getElementById("dlcTooBig");
const dlcFlyPhoto = document.getElementById("dlcFlyPhoto");
const dlcDayNext = document.getElementById("dlcDayNext");
const dlcDayDraft = document.getElementById("dlcDayDraft");
const dlcDayScroll = document.getElementById("dlcDayScroll");
const dlcNightPanel = document.getElementById("dlcNightPanel");
const dlcLightning = document.getElementById("dlcLightning");
const dlcFinalPanel = document.getElementById("dlcFinalPanel");
const dlcNarration = document.getElementById("dlcNarration");
const dlcNarrationText = document.getElementById("dlcNarrationText");
const dlcQixi = document.getElementById("dlcQixi");
const dlcRestart = document.getElementById("dlcRestart");
const dlcWechat = document.querySelector(".dlc-wechat");

const narrationLines = [
  "后来你的房间里，多了一只很大的饼饼。",
  "我不知道它是不是真的能让你不怕打雷。",
  "但至少以后我不在的时候——",
  "希望还有什么，可以替我抱抱你。",
];

let dayBusy = false;
let nightStep = 0;
let finalStep = 0;
let narrationIndex = 0;
let tapHandler = null;
let timers = [];

const bgmAudio = new Audio("assets/audio/bgm.mp3");
const cameraAudio = new Audio("assets/audio/camera.mp3");
const rainAudio = new Audio("assets/audio/rain.mp3");
const thunderAudio = new Audio("assets/audio/thunder.mp3");
const reactionAudio = new Audio("assets/audio/reaction.mp3");
const sendMessageAudio = new Audio("assets/audio/send-message.mp3");
const receiveMessageAudio = new Audio("assets/audio/receive-message.mp3");

bgmAudio.preload = "auto";
cameraAudio.preload = "auto";
rainAudio.preload = "auto";
thunderAudio.preload = "auto";
reactionAudio.preload = "auto";
sendMessageAudio.preload = "auto";
receiveMessageAudio.preload = "auto";
bgmAudio.loop = true;
rainAudio.loop = true;
cameraAudio.loop = false;
thunderAudio.loop = false;
reactionAudio.loop = false;
sendMessageAudio.loop = false;
receiveMessageAudio.loop = false;
bgmAudio.volume = 0;
rainAudio.volume = 0;
cameraAudio.volume = 0.6;
thunderAudio.volume = 0.7;
reactionAudio.volume = 0.5;
sendMessageAudio.volume = 0.45;
receiveMessageAudio.volume = 0.55;

let bgmStarted = false;
let rainStarted = false;
let cameraPlayed = false;
let thunderPlayed = false;
let reactionPlayed = false;
let thunderTimer = null;
const fadeHandles = new Map();

function cancelFade(audio) {
  const handle = fadeHandles.get(audio);
  if (!handle) {
    return;
  }
  handle.cancelled = true;
  cancelAnimationFrame(handle.id);
  fadeHandles.delete(audio);
}

function fadeVolume(audio, targetVolume, duration, onDone) {
  cancelFade(audio);
  const startVolume = audio.volume;
  const startTime = performance.now();
  const handle = { id: 0, cancelled: false };

  const tick = (now) => {
    if (handle.cancelled) {
      return;
    }

    const progress = duration <= 0 ? 1 : Math.min(1, (now - startTime) / duration);
    audio.volume = startVolume + (targetVolume - startVolume) * progress;

    if (progress < 1) {
      handle.id = requestAnimationFrame(tick);
      return;
    }

    audio.volume = targetVolume;
    fadeHandles.delete(audio);
    if (onDone) {
      onDone();
    }
  };

  fadeHandles.set(audio, handle);
  handle.id = requestAnimationFrame(tick);
}

function safePlay(audio) {
  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {});
  }
}

function safeSeek(audio, time) {
  try {
    audio.currentTime = time;
  } catch (error) {
    /* ignore seek errors before metadata */
  }
}

function startBGM() {
  bgmStarted = true;
  cancelFade(bgmAudio);
  bgmAudio.loop = true;
  bgmAudio.volume = 0;
  safeSeek(bgmAudio, 0);
  safePlay(bgmAudio);
  fadeVolume(bgmAudio, 0.24, 900);
}

function startRain() {
  if (rainStarted) {
    return;
  }

  rainStarted = true;
  cancelFade(rainAudio);
  rainAudio.loop = true;
  rainAudio.volume = 0;
  safeSeek(rainAudio, 0);
  safePlay(rainAudio);
  fadeVolume(rainAudio, 0.22, 2300);
  fadeVolume(bgmAudio, 0.22, 2300);
}

function playReactionOnce() {
  if (reactionPlayed) {
    return;
  }

  reactionPlayed = true;
  reactionAudio.loop = false;
  reactionAudio.volume = 0.5;
  safeSeek(reactionAudio, 0);
  safePlay(reactionAudio);
}

function playCameraOnce() {
  if (cameraPlayed) {
    return;
  }

  cameraPlayed = true;
  cameraAudio.loop = false;
  cameraAudio.volume = 0.6;
  safeSeek(cameraAudio, 0);
  safePlay(cameraAudio);
}

function playSendMessageSound() {
  sendMessageAudio.pause();
  safeSeek(sendMessageAudio, 0);
  sendMessageAudio.volume = 0.45;
  safePlay(sendMessageAudio);
}

function playReceiveMessageSound() {
  receiveMessageAudio.pause();
  safeSeek(receiveMessageAudio, 0);
  receiveMessageAudio.volume = 0.55;
  safePlay(receiveMessageAudio);
}

function onLightningTriggered() {
  if (thunderPlayed) {
    return;
  }

  clearThunderTimer();
  thunderTimer = setTimeout(() => {
    thunderTimer = null;
    if (dlcStage.dataset.step !== "6") {
      return;
    }
    playThunderOnce();
  }, 0);
}

function clearThunderTimer() {
  if (thunderTimer === null) {
    return;
  }
  clearTimeout(thunderTimer);
  thunderTimer = null;
}

function leaveThunderScene() {
  clearThunderTimer();
  cancelFade(thunderAudio);
  thunderAudio.pause();
  safeSeek(thunderAudio, 0);
}

function playThunderOnce() {
  if (thunderPlayed) {
    return;
  }

  thunderPlayed = true;
  thunderAudio.loop = false;
  thunderAudio.volume = 0.7;
  safeSeek(thunderAudio, 0);
  safePlay(thunderAudio);
  fadeVolume(bgmAudio, 0.11, 180, () => {
    fadeVolume(bgmAudio, 0.22, 1400);
  });
}

function stopAndResetAllAudio() {
  [bgmAudio, rainAudio, thunderAudio, cameraAudio, reactionAudio, sendMessageAudio, receiveMessageAudio].forEach((audio) => {
    cancelFade(audio);
    audio.pause();
    safeSeek(audio, 0);
  });
  bgmAudio.volume = 0;
  rainAudio.volume = 0;
  cameraAudio.volume = 0.6;
  thunderAudio.volume = 0.7;
  reactionAudio.volume = 0.5;
  sendMessageAudio.volume = 0.45;
  receiveMessageAudio.volume = 0.55;
  bgmStarted = false;
  rainStarted = false;
  cameraPlayed = false;
  thunderPlayed = false;
  reactionPlayed = false;
  clearThunderTimer();
}

function showScreen(name) {
  Object.values(screens).forEach((screen) => screen.classList.remove("is-active"));
  screens[name].classList.add("is-active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function burst() {
  sparkles.classList.remove("burst");
  void sparkles.offsetWidth;
  sparkles.classList.add("burst");
}

function goShot(stage, shotIndex, duration = 760) {
  if (stage.dataset.step === String(shotIndex)) {
    return;
  }

  stage.dataset.step = String(shotIndex);
  const current = stage.querySelector(".shot.is-current");
  const next = stage.querySelector(`.shot[data-shot="${shotIndex}"]`);
  if (!next) {
    return;
  }

  stage.classList.toggle("is-slow", duration > 1000);

  if (current) {
    current.classList.add("is-exiting");
    current.classList.remove("is-current", "is-entering");
  }

  next.classList.remove("is-exiting");
  next.classList.add("is-current", "is-entering");

  later(duration, () => {
    if (current) {
      current.classList.remove("is-exiting");
    }
    next.classList.remove("is-entering");
    stage.classList.remove("is-slow");
  });
}

function resetShot(stage, shotIndex) {
  stage.dataset.step = String(shotIndex);
  stage.querySelectorAll(".shot").forEach((shot) => {
    shot.classList.remove("is-exiting", "is-entering");
    shot.classList.toggle("is-current", shot.dataset.shot === String(shotIndex));
  });
}

function later(delay, fn) {
  const id = setTimeout(fn, delay);
  timers.push(id);
  return id;
}

function clearTimers() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
}

function reveal(el) {
  if (!el) {
    return;
  }
  el.classList.remove("hidden");
  el.classList.remove("is-in");
  void el.offsetWidth;
  el.classList.add("is-in");
}

function disarmTap() {
  tapHandler = null;
  dlcTap.classList.remove("is-armed");
}

function armTap(handler, delay = 0) {
  disarmTap();
  later(delay, () => {
    tapHandler = handler;
    dlcTap.classList.add("is-armed");
  });
}

function resetDlc() {
  clearTimers();
  disarmTap();
  dayBusy = false;
  nightStep = 0;
  finalStep = 0;
  narrationIndex = 0;
  resetShot(dlcStage, 0);
  dlcStage.classList.remove("is-slow");
  dlcOpenBox.disabled = true;
  dlcTooBig.classList.add("hidden");
  dlcFlyPhoto.classList.remove("is-flying");
  dlcWechat.classList.remove("is-fading");
  dlcDayNext.disabled = false;
  dlcDayDraft.textContent = "这只好大啊！";
  document.querySelectorAll("[data-day], [data-night], [data-final]").forEach((el) => {
    el.classList.add("hidden");
    el.classList.remove("is-in");
  });
  dlcNightPanel.classList.add("hidden");
  dlcLightning.classList.remove("is-on");
  dlcFinalPanel.classList.add("hidden");
  dlcNarration.classList.add("hidden");
  dlcNarrationText.textContent = "";
  dlcQixi.classList.add("hidden");
  dlcQixi.classList.remove("is-in");
  document.querySelector(".soft-rain")?.classList.remove("is-quiet");
  dlcRestart.classList.add("hidden");
}

function revealDay(index) {
  reveal(document.querySelector(`[data-day="${index}"]`));
  dlcDayScroll.scrollTop = dlcDayScroll.scrollHeight;
}

function startDayChat() {
  dlcDayDraft.textContent = "这只好大啊！";
  dlcDayNext.disabled = false;
  fadeVolume(bgmAudio, 0.2, 800);
}

function playLReplies() {
  later(1200, () => {
    revealDay(2);
    playReceiveMessageSound();
  });
  later(2800, () => {
    revealDay(3);
    playReceiveMessageSound();
  });
  later(4400, () => {
    revealDay(4);
    playReceiveMessageSound();
    armTap(leaveWechat, 800);
  });
}

function leaveWechat() {
  burst();
  dlcWechat.classList.add("is-fading");
  startRain();
  later(720, () => {
    goShot(dlcStage, 5);
    later(900, () => armTap(advanceNight));
  });
}

function advanceFromPackage() {
  burst();
  dlcOpenBox.disabled = true;
  goShot(dlcStage, 1);
  later(450, () => {
    dlcOpenBox.disabled = false;
  });
}

function advanceFromOpen() {
  burst();
  goShot(dlcStage, 2);
  later(960, playReactionOnce);
  later(1400, () => dlcTooBig.classList.remove("hidden"));
}

function advanceFromHug() {
  burst();
  goShot(dlcStage, 3);
  later(150, playCameraOnce);
  later(700, () => dlcFlyPhoto.classList.add("is-flying"));
  later(1500, () => {
    goShot(dlcStage, 4);
    startDayChat();
  });
}

function advanceNight() {
  dlcNightPanel.classList.remove("hidden");

  if (nightStep >= 2) {
    reveal(document.querySelector('[data-night="2"]'));
    later(1100, () => {
      burst();
      goShot(dlcStage, 6);
      startHideScene();
    });
    return;
  }

  reveal(document.querySelector(`[data-night="${nightStep}"]`));
  nightStep += 1;
  armTap(advanceNight, 320);
}

function startHideScene() {
  fadeVolume(rainAudio, 0.24, 800);
  later(180, () => {
    dlcLightning.classList.add("is-on");
    onLightningTriggered();
  });
  later(1600, () => armTap(enterBed));
}

function enterBed() {
  leaveThunderScene();
  goShot(dlcStage, 7);
  rainAudio.loop = true;
  if (rainAudio.paused) {
    safePlay(rainAudio);
  }
  fadeVolume(bgmAudio, 0.22, 800);
  fadeVolume(rainAudio, 0.2, 1500);
  armTap(advanceFinal, 900);
}

function advanceFinal() {
  if (finalStep === 0) {
    dlcFinalPanel.classList.remove("hidden");
    reveal(document.querySelector('[data-final="0"]'));
    finalStep = 1;
    armTap(advanceFinal, 320);
    return;
  }

  if (finalStep === 1) {
    reveal(document.querySelector('[data-final="1"]'));
    finalStep = 2;
    armTap(advanceFinal, 320);
    return;
  }

  if (finalStep === 2) {
    reveal(document.querySelector('[data-final="2"]'));
    finalStep = 3;
    fadeVolume(bgmAudio, 0.24, 2300);
    fadeVolume(rainAudio, 0.18, 2300);
    later(2600, () => {
      dlcNarrationText.textContent = narrationLines[0];
      dlcNarration.classList.remove("hidden");
      armTap(advanceNarration, 280);
      fadeVolume(rainAudio, 0.16, 1500);
    });
  }
}

function advanceNarration() {
  narrationIndex += 1;
  if (narrationIndex < narrationLines.length) {
    dlcNarrationText.textContent = narrationLines[narrationIndex];
    armTap(advanceNarration, 240);
    return;
  }

  dlcNarration.classList.add("hidden");
  later(800, () => {
    dlcFinalPanel.classList.add("hidden");
    reveal(dlcQixi);
    document.querySelector(".soft-rain")?.classList.add("is-quiet");
    fadeVolume(rainAudio, 0.14, 1200);
  });
  later(4400, () => {
    fadeVolume(rainAudio, 0, 2200, () => {
      rainAudio.pause();
      safeSeek(rainAudio, 0);
    });
    goShot(dlcStage, 8, 2200);
  });
  later(6800, () => dlcRestart.classList.remove("hidden"));
}

dlcLightning.addEventListener("animationstart", (event) => {
  if (event.animationName !== "lightning") {
    return;
  }
  onLightningTriggered();
});

openDlc.addEventListener("click", () => {
  if (openDlc.classList.contains("is-opening")) {
    return;
  }

  openDlc.classList.add("is-opening");
  resetDlc();
  burst();
  startBGM();
  later(720, () => {
    showScreen("dlcPageOne");
    openDlc.classList.remove("is-opening");
    armTap(advanceFromPackage, 500);
  });
});

dlcTap.addEventListener("click", () => {
  if (!tapHandler) {
    return;
  }

  const next = tapHandler;
  tapHandler = null;
  next();
  later(400, () => {
    if (!tapHandler) {
      dlcTap.classList.remove("is-armed");
    }
  });
});

dlcOpenBox.addEventListener("click", (event) => {
  event.stopPropagation();
  disarmTap();
  advanceFromOpen();
});

dlcTooBig.addEventListener("click", (event) => {
  event.stopPropagation();
  if (dlcTooBig.classList.contains("hidden")) {
    return;
  }

  disarmTap();
  dlcTooBig.classList.add("hidden");
  advanceFromHug();
});

dlcDayNext.addEventListener("click", (event) => {
  event.stopPropagation();
  if (dayBusy) {
    return;
  }

  dayBusy = true;
  dlcDayNext.disabled = true;
  dlcDayDraft.textContent = "";
  playSendMessageSound();
  revealDay(0);
  revealDay(1);
  playLReplies();
});

dlcRestart.addEventListener("click", () => {
  burst();
  resetDlc();
  later(360, () => showScreen("dlcCover"));
  fadeVolume(bgmAudio, 0, 650, stopAndResetAllAudio);
});
