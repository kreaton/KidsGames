import { TEXTS } from "./texts.js";
import { faceSvg, backSvg } from "./cards.js";
import { playLose, playSwish, playTie, playWin, setSoundEnabled, unlockSound } from "./sounds.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/* ---------- Saved choices and score ---------- */

const STORAGE_KEY = "animal-21";

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

const saved = {
  language: navigator.language?.startsWith("en") ? "en" : "da",
  mode: "easy",
  sound: true,
  playerWins: 0,
  dealerWins: 0,
  ...loadSaved(),
};

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Private browsing can block storage. The game still works without it.
  }
}

/* ---------- Game state on screen ---------- */

let round = null;                 // The latest answer from the rules.
let busy = false;                 // True while cards are moving.
let message = { key: "welcome" }; // Kept as a key so it can switch language.
const shown = { player: [], dealer: [] }; // [{ card, element }]

const text = (key) => TEXTS[saved.language][key];

/* ---------- Drawing ---------- */

function cardName(card) {
  if (!card) return text("hiddenCard");
  const { suits, ranks } = TEXTS[saved.language];
  const rank = saved.mode === "hard" ? ranks[card.rank] ?? card.rank : card.rank;
  return `${suits[card.suit]} ${rank}`;
}

function renderTexts() {
  document.documentElement.lang = saved.language;
  document.documentElement.dataset.mode = saved.mode;

  for (const element of document.querySelectorAll("[data-text]"))
    element.textContent = text(element.dataset.text);
  for (const element of document.querySelectorAll("[data-label]"))
    element.setAttribute("aria-label", text(element.dataset.label));

  const title = text(saved.mode === "easy" ? "title" : "titleHard");
  document.querySelector("h1").textContent = title;
  document.title = title;
  $("deal").textContent = text(round ? "dealAgain" : "deal");

  for (const button of document.querySelectorAll("[data-lang]"))
    button.setAttribute("aria-pressed", button.dataset.lang === saved.language);
  for (const button of document.querySelectorAll("[data-mode-choice]"))
    button.setAttribute("aria-pressed", button.dataset.modeChoice === saved.mode);

  $("sound").textContent = saved.sound ? "🔊" : "🔇";
  $("sound").setAttribute("aria-label", text(saved.sound ? "soundOn" : "soundOff"));

  $("rules-list").replaceChildren(...text(saved.mode === "easy" ? "rulesEasy" : "rulesHard").map((rule) => {
    const item = document.createElement("li");
    item.textContent = rule;
    return item;
  }));

  for (const { card, element } of [...shown.player, ...shown.dealer])
    element.setAttribute("aria-label", cardName(card));

  renderMessage();
}

function renderMessage() {
  $("message").textContent = text(message.key)
    .replace("{p}", round?.playerTotal)
    .replace("{d}", round?.dealerTotal);
}

function setMessage(key, mood = "") {
  message = { key };
  document.documentElement.dataset.mood = mood;
  renderMessage();
}

function renderWins() {
  $("player-wins").textContent = saved.playerWins;
  $("dealer-wins").textContent = saved.dealerWins;
}

/** In easy mode this shows the whole sum, for example 5 + 9 = 14. */
function renderTotal(who, total) {
  const box = $(`${who}-total`);
  box.replaceChildren();
  if (total == null) return;

  if (saved.mode === "easy")
    box.append(`${shown[who].map(({ card }) => card.rank).join(" + ")} = `);
  const sum = document.createElement("strong");
  sum.textContent = total;
  box.append(sum);
}

function renderButtons() {
  const playing = round !== null && !round.finished;
  $("deal").hidden = playing || busy;
  $("hit").hidden = $("stand").hidden = !(playing || busy);
  $("hit").disabled = $("stand").disabled = busy;
  for (const button of document.querySelectorAll("[data-mode-choice]")) button.disabled = busy;
}

/* ---------- Moving cards ---------- */

function clearTable() {
  for (const who of ["player", "dealer"]) {
    shown[who] = [];
    $(`${who}-hand`).replaceChildren();
    $(`${who}-hand`).style.setProperty("--count", 0);
    renderTotal(who, null);
  }
}

async function turnCard(slot, card) {
  slot.card = card;
  slot.element.querySelector(".front").innerHTML = faceSvg(saved.mode, card);
  slot.element.setAttribute("aria-label", cardName(card));
  slot.element.classList.add("face-up");
  playSwish();
  await wait(450);
}

async function dealCard(who, card) {
  const element = document.createElement("div");
  element.className = "card";
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", cardName(null));
  element.innerHTML = `<div class="flipper"><div class="back">${backSvg(saved.mode)}</div><div class="front"></div></div>`;

  const slot = { card: null, element };
  shown[who].push(slot);
  $(`${who}-hand`).append(element);
  $(`${who}-hand`).style.setProperty("--count", shown[who].length);

  await wait(220);
  if (card) await turnCard(slot, card);
}

/** Moves the table from what is on screen to what the rules answered. */
async function showRound() {
  if (shown.player.length === 0) {
    await dealCard("player", round.player[0]);
    await dealCard("dealer", round.dealer[0]);
    await dealCard("player", round.player[1]);
    await dealCard("dealer", null);
  }

  for (const card of round.player.slice(shown.player.length)) await dealCard("player", card);
  if (saved.mode === "easy") renderTotal("player", round.playerTotal);

  if (!round.finished) {
    setMessage("yourTurn");
    return;
  }

  if (round.reason !== "playerBust") {
    setMessage("dealerTurn");
    await wait(400);
  }
  await turnCard(shown.dealer[1], round.dealer[1]);
  for (const card of round.dealer.slice(shown.dealer.length)) {
    await wait(350);
    await dealCard("dealer", card);
  }

  renderTotal("dealer", round.dealerTotal);
  renderTotal("player", round.playerTotal);
  finishRound();
}

function finishRound() {
  const { outcome, reason } = round;
  if (outcome === "tie") {
    setMessage("tie", "tie");
    playTie();
    return;
  }

  // For example "player" + "DealerBust".
  setMessage(outcome + reason[0].toUpperCase() + reason.slice(1), outcome === "player" ? "win" : "lose");
  if (outcome === "player") {
    saved.playerWins++;
    playWin();
  } else {
    saved.dealerWins++;
    playLose();
  }
  save();
  renderWins();
}

/* ---------- Talking to the rules in C# (GameApi.cs) ---------- */

// The page is shown at once, and the first round waits here until .NET has loaded.
// Blazor.start() finishes a little too early, so Program.cs calls gameReady when the rules can be used.
const started = new Promise((resolve, reject) => {
  window.gameReady = () => resolve();
  Blazor.start().catch(reject);
});
started.catch((error) => console.error(error));

async function call(method, ...args) {
  await started;
  return DotNet.invokeMethodAsync("AnimalTwentyOne", method, ...args);
}

async function play(request) {
  if (busy) return;
  busy = true;
  unlockSound();
  renderButtons();
  try {
    round = await request();
    await showRound();
  } catch (error) {
    // For example when .NET could not be downloaded.
    console.error(error);
    round = null;
    clearTable();
    setMessage("error");
  }
  busy = false;
  $("deal").textContent = text(round ? "dealAgain" : "deal");
  renderButtons();
}

const newRound = () => play(() => {
  clearTable();
  setMessage("dealing");
  return call("NewRound", saved.mode);
});

/* ---------- Buttons ---------- */

$("deal").addEventListener("click", newRound);
$("hit").addEventListener("click", () => play(() => call("Hit")));
$("stand").addEventListener("click", () => play(() => call("Stand")));

for (const button of document.querySelectorAll("[data-lang]")) {
  button.addEventListener("click", () => {
    saved.language = button.dataset.lang;
    save();
    renderTexts();
  });
}

for (const button of document.querySelectorAll("[data-mode-choice]")) {
  button.addEventListener("click", () => {
    if (saved.mode === button.dataset.modeChoice) return;
    saved.mode = button.dataset.modeChoice;
    save();
    // The decks are different, so an unfinished round is dropped without counting.
    round = null;
    clearTable();
    setMessage("welcome");
    renderTexts();
    renderButtons();
  });
}

$("sound").addEventListener("click", () => {
  saved.sound = !saved.sound;
  setSoundEnabled(saved.sound);
  save();
  renderTexts();
});

$("help").addEventListener("click", () => $("rules").showModal());

$("reset").addEventListener("click", () => {
  saved.playerWins = saved.dealerWins = 0;
  save();
  renderWins();
});

/* ---------- Start ---------- */

setSoundEnabled(saved.sound);
renderTexts();
renderWins();
renderButtons();
