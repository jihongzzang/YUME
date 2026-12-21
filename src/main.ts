import { jumpHeight } from "./motion";
import { getCurrentWindow, currentMonitor, availableMonitors, PhysicalPosition } from "@tauri-apps/api/window";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { pickLine, spriteFor, timeOfDay, type CharacterPack, type Line, type Scene, type Weather, type TimeOfDay } from "./domain";
import { currentWeather, change, headline, type Report } from "./weather";
import { bubblesToday, countBubble, loadSettings, loadPosition, savePosition, type Settings } from "./settings";

import { linesFor } from "./study";
import { character, nextOutfit, spritePath, wardrobeChoice, AUTO_CYCLE } from "./wardrobe";
const WEATHER_REFRESH_MS = 5 * 60_000;
const BUBBLE_MS = 8_000;
const HAPPY_MS = 3_000;
const MARGIN = 24;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const stage = $("stage");
const sprite = $<HTMLImageElement>("sprite");
const bubble = $<HTMLDivElement>("bubble");

/** Dev overrides for previewing states: ?weather=rain&hour=23 */
const params = new URLSearchParams(location.search);
const forcedWeather = params.get("weather") as Weather | null;
const forcedHour = params.has("hour") ? Number(params.get("hour")) : null;
const isTauri = "__TAURI_INTERNALS__" in window;

let settings: Settings = loadSettings();
let pack: CharacterPack = character(settings.characterId);
let scene: Scene = { weather: forcedWeather ?? "unknown", time: currentTime(), mood: "idle" };
let lastLine: Line | undefined;
let bubbleTimer: number | undefined;
let happyTimer: number | undefined;

function currentTime(): TimeOfDay {
  return timeOfDay(forcedHour ?? new Date().getHours());
}

const choice = () => wardrobeChoice(pack, settings.wardrobeChoices[pack.id]);
let outfit = nextOutfit(pack, -1, choice());
function rotateOutfit() {
  if (choice() !== AUTO_CYCLE) return;
  outfit = nextOutfit(pack, outfit, choice());
  render();
}


function render() {
  stage.classList.toggle("close-up", settings.closeUp);
  const state = scene.mood === "idle" && !bubble.hidden && !bubble.dataset.weather ? "talking" : spriteFor(scene);
  const sprites = pack.outfits?.[outfit - 1] ?? pack.sprites;
  const path = spritePath(pack.id, choice(), sprites[state], forcedHour ?? new Date().getHours(), scene.weather, report?.temp);
  if (sprite.getAttribute("src") !== path) sprite.src = path;
  sprite.alt = `${pack.name} (${state})`;
  document.body.dataset.state = state;
}

function setScene(next: Partial<Scene>) {
  const before = scene;
  scene = { ...scene, ...next };
  render();
  if (before.time !== scene.time) ambience();
  if (before.time !== scene.time && bubble.hidden) say("auto");
}

function say(reason: "auto" | "click" | "idle") {
  if (reason === "idle" && !bubble.hidden) return;
  if (reason === "idle" && bubblesToday() >= settings.dailyBubbleCap) return;
  const line = pickLine(reason === "click" ? pack.reactions ?? pack.lines : linesFor(pack, settings.studyLang), scene, lastLine);
  if (!line) return;
  lastLine = line;
  if (reason !== "click") countBubble();
  const rows: [string, string, boolean][] = [
    ["text", line.text, true],
    ["read", line.read, settings.showReading],
    ["ko", line.ko, settings.showTranslation],
  ];
  delete bubble.dataset.weather;
  bubble.replaceChildren(
    ...rows.filter(([, , show]) => show).map(([cls, text]) => {
      const p = document.createElement("p");
      p.className = cls;
      p.textContent = text;
      return p;
    }),
  );
  bubble.hidden = false;
  render();
  clearTimeout(bubbleTimer);
  bubbleTimer = window.setTimeout(() => { bubble.hidden = true; render(); }, BUBBLE_MS);
}

let report: Report | undefined;
let requestId = 0;
let lastCheck = 0;
let offline = false;

function showWeather(message = "") {
  bubble.dataset.weather = "yes";
  const detail = report ? `체감 ${report.feels}° · 습도 ${report.humidity}%` : "";
  bubble.textContent = [headline(settings.place, report, offline), message || detail, offline && report ? "이전 정보 · 연결 확인 중" : ""].filter(Boolean).join("\n");
  bubble.hidden = false;
  clearTimeout(bubbleTimer);
  bubbleTimer = window.setTimeout(() => { bubble.hidden = true; render(); }, 10000);
  render();
}

function ambience() {
  document.body.classList.toggle("still", !settings.effects);
  const host = $("ambience");
  // Only falling rain and snow; clear skies and night stay quiet.
  const kind = scene.weather === "rain" || scene.weather === "snow" ? scene.weather : "";
  if (host.dataset.kind === kind) return;
  host.dataset.kind = kind;
  host.replaceChildren();
  if (!kind) return;
  const symbol = kind === "snow" ? "❄" : "";
  const count = kind === "rain" ? 10 : 7;
  for (let i=0; i<count; i++) {
    const dot = document.createElement("i");
    dot.textContent = symbol;
    dot.style.left = (6 + (i * 37) % 87) + "%";
    dot.style.animationDelay = (-i * 0.73) + "s";
    dot.style.animationDuration = ((kind === "rain" ? 0.9 : 4) * (1 + (i%5)/10)) + "s";
    host.append(dot);
  }
}

async function refreshWeather(manual = false) {
  if (forcedWeather) return;
  const id = ++requestId;
  lastCheck = Date.now();
  const result = await currentWeather(settings.place);
  if (id !== requestId) return;
  offline = !result;
  const message = result ? change(report, result) : "";
  if (result && (!report || result.at >= report.at)) {
    report = result;
    setScene({ weather: result.weather });
    ambience();
  }
  if ((manual && bubble.dataset.weather && !bubble.hidden) || (message && settings.weatherAlerts)) showWeather(message);
}


/** Restore the last position if it is still on a connected display, else sit at the bottom right. */
async function placeWindow() {
  if (!isTauri) return;
  const win = getCurrentWindow();
  const outer = await win.outerSize();
  const saved = loadPosition();
  const monitors = await availableMonitors();
  const onScreen = saved && monitors.some(({ workArea: { position: p, size } }) =>
    saved.x >= p.x && saved.y >= p.y && saved.x + outer.width / 2 <= p.x + size.width && saved.y + outer.height / 2 <= p.y + size.height);
  if (onScreen) {
    await win.setPosition(new PhysicalPosition(saved.x, saved.y));
  } else {
    const monitor = await currentMonitor();
    if (monitor) {
      const { position, size } = monitor.workArea;
      const margin = Math.round(MARGIN * monitor.scaleFactor);
      await win.setPosition(
        new PhysicalPosition(position.x + size.width - outer.width - margin, position.y + size.height - outer.height),
      );
    }
  }
  let saveTimer: number | undefined;
  await win.onMoved(({ payload }) => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => savePosition({ x: payload.x, y: payload.y }), 500);
  });
}

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let bounce: Animation | undefined;
reduced.addEventListener("change", () => bounce?.cancel());

function jump() {
  const { symbol, color } = pack.accent ?? { symbol: "♥", color: "#ff85b7" };
  if (reduced.matches || !settings.effects) return;
  bounce?.cancel();
  // Sample a ballistic arc, with a smaller rebound after landing.
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 32; i++) {
    const height = jumpHeight(0.52 * i / 32);
    frames.push({ transform: `translateY(-${height}px) rotate(${height / 6}deg)` });
  }
  bounce = sprite.animate(frames, { duration: 520 });
  for (const side of [-1, 1]) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.setAttribute("aria-hidden", "true");
    spark.textContent = symbol;
    spark.style.color = color;
    stage.append(spark);
    const trail = spark.animate([0, 0.25, 0.5, 0.75, 1].map(t => ({
      transform: `translate(${side * (45 + 38*t)}px, ${70*t*t - 94*t}px) rotate(${side*90*t}deg)`,
      opacity: Math.sin(Math.PI*t),
    })), { duration: 620 });
    trail.onfinish = () => spark.remove();
  }
}

/** Left-drag moves the window; a left click without movement makes Luna react. */
function wirePointer() {
  let down: { x: number; y: number } | null = null;
  stage.addEventListener("mousedown", (e) => {
    if (e.button === 0) down = { x: e.screenX, y: e.screenY };
  });
  window.addEventListener("mousemove", (e) => {
    if (!down || !isTauri) return;
    if (Math.hypot(e.screenX - down.x, e.screenY - down.y) > 4) {
      down = null;
      getCurrentWindow().startDragging();
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (down && e.button === 0 && e.shiftKey) {
      down = null;
      showWeather();
      void refreshWeather(true);
      return;
    }
    if (down && e.button === 0) {
      rotateOutfit();
      setScene({ mood: "happy" });
      clearTimeout(happyTimer);
      happyTimer = window.setTimeout(() => setScene({ mood: "idle" }), HAPPY_MS);
      say("click");
      jump();
    }
    down = null;
  });
  stage.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (isTauri) void invoke("open_settings");
  });
}

/** Settings are edited in their own window, which sends the saved result here. */
function applySettings(next: Settings) {
  const moved = next.place.latitude !== settings.place.latitude || next.place.longitude !== settings.place.longitude;
  settings = next;
  if (moved) {
    requestId++;
    report = undefined;
    scene.weather = forcedWeather ?? "unknown";
  }
  const selected = character(settings.characterId);
  if (pack !== selected) lastLine = undefined;
  pack = selected;
  outfit = nextOutfit(pack, -1, choice());
  clearTimeout(happyTimer);
  clearTimeout(bubbleTimer);
  bubble.hidden = true;
  scene.mood = "idle";
  ambience();
  render();
  scheduleIdle();
  void refreshWeather();
}

let idleTimer: number | undefined;
function scheduleIdle() {
  clearInterval(idleTimer);
  if (settings.bubbleEveryMin > 0) {
    idleTimer = window.setInterval(() => say("idle"), settings.bubbleEveryMin * 60_000);
  }
}

async function main() {

  render();
  ambience();
  wirePointer();
  await placeWindow();
  if (isTauri) {
    void listen<Settings>("settings-changed", ({ payload }) => applySettings(payload));
    void listen("refresh-weather", () => void refreshWeather());
  }
  say("auto");
  void refreshWeather();
  const resume = () => {
    if (Date.now() - lastCheck >= WEATHER_REFRESH_MS) void refreshWeather();
  };
  window.addEventListener("online", () => void refreshWeather());
  window.addEventListener("focus", resume);
  document.addEventListener("visibilitychange", resume);
  setInterval(resume, 15_000);
  setInterval(() => setScene({ time: currentTime() }), 60_000);
  setInterval(() => { if (bubble.hidden) rotateOutfit(); }, 5 * 60_000);
  scheduleIdle();
}

main();
