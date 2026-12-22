import { getCurrentWindow } from "@tauri-apps/api/window";
import { emit } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { enable as enableLogin, disable as disableLogin, isEnabled as loginEnabled } from "@tauri-apps/plugin-autostart";
import { loadSettings, saveSettings } from "./settings";
import type { Candidate } from "./cities";
import { currentAir, currentWeather, details, findPlaces } from "./weather";
import { phrasePacks } from "./study";
import { cast, character, dailyNames, spritePath, wardrobeChoice, AUTO_CYCLE, AUTO_DAILY } from "./wardrobe";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const isTauri = "__TAURI_INTERNALS__" in window;
const form = $<HTMLFormElement>("settings");
const person = $<HTMLSelectElement>("character");
const clothes = $<HTMLSelectElement>("outfit");
const closeUp = $<HTMLInputElement>("close-up");
const status = $<HTMLParagraphElement>("city-status");
const login = $<HTMLInputElement>("login");
const city = $<HTMLInputElement>("city");
const cityChoice = $<HTMLSelectElement>("city-choice");
let settings = loadSettings();
/** Set once the city field is edited: its search results, or null before searching. */
let search: { found: Candidate[] | null } | undefined;

city.oninput = () => {
  search = { found: null };
  cityChoice.hidden = true;
  status.textContent = "";
};

/** The place to save, or null when the user still has to act on the message shown. */
async function choosePlace() {
  const name = city.value.trim();
  if (!search || !name) return settings.place;
  if (!search.found) {
    const mine = search;
    status.textContent = "찾는 중…";
    const found = await findPlaces(name).catch(() => undefined);
    if (search !== mine) return null;
    if (!found?.length) {
      status.textContent = found ? "도시를 찾지 못했어요" : "도시를 찾는 중 연결에 실패했어요";
      return null;
    }
    mine.found = found;
    status.textContent = "";
    if (found.length > 1) {
      cityChoice.replaceChildren(...found.map((c, i) => new Option(c.label, String(i))));
      cityChoice.hidden = false;
      status.textContent = "어느 곳인가요? 고른 뒤 저장해 주세요";
      return null;
    }
  }
  return search.found![search.found!.length > 1 ? Number(cityChoice.value) : 0].place;
}

function preview() {
  form.classList.toggle("close-up", closeUp.checked);
  const selected = character(person.value);
  const index = Number(clothes.value);
  const look = selected.outfits?.[index - 1] ?? selected.sprites;
  $<HTMLImageElement>("preview").src = spritePath(selected.id, index, look.default, new Date().getHours(), "unknown");
}

function listOutfits() {
  const selected = character(person.value);
  const daily = selected.daily
    ? [new Option("일상 · 시간과 날씨", String(AUTO_DAILY)), ...dailyNames.map((name, i) => new Option(name, String(-3 - i)))]
    : [];
  const cycle = selected.outfits?.length ? [new Option("자동 변경", String(AUTO_CYCLE))] : [];
  clothes.replaceChildren(...daily, ...cycle, ...selected.outfitNames.map((name, i) => new Option(name, String(i))));
  clothes.value = String(wardrobeChoice(selected, settings.wardrobeChoices[selected.id]));
  clothes.disabled = clothes.options.length < 2;
  preview();
}

async function showConditions() {
  $("conditions").textContent = "날씨 확인 중…";
  const [report, air] = await Promise.all([currentWeather(settings.place), currentAir(settings.place)]);
  $("conditions").textContent = details(settings.place, report ?? undefined, !report, air);
}

function showReview() {
  $("study-review").textContent = phrasePacks.find(p => p.lang === $<HTMLSelectElement>("study").value)?.review ?? "";
}

function fill() {
  person.replaceChildren(...cast.map(p => new Option(p.name, p.id)));
  person.value = settings.characterId;
  closeUp.checked = settings.closeUp;
  listOutfits();
  $<HTMLSelectElement>("study").replaceChildren(
    ...phrasePacks.map(p => new Option(`${p.name} 회화 ${p.lines.length}문장`, p.lang)),
    new Option("캐릭터 대사만", ""),
  );
  $<HTMLSelectElement>("study").value = settings.studyLang;
  showReview();
  $<HTMLInputElement>("alerts").checked = settings.weatherAlerts;
  $<HTMLInputElement>("effects").checked = settings.effects;
  city.value = settings.place.name;
  $<HTMLSelectElement>("every").value = String(settings.bubbleEveryMin);
  $<HTMLInputElement>("translate").checked = settings.showTranslation;
  $<HTMLInputElement>("reading").checked = settings.showReading;
  login.disabled = !isTauri;
  if (isTauri) void loginEnabled().then(on => { login.checked = on; }, () => { login.disabled = true; });
  void showConditions();
}

const close = () => (isTauri ? getCurrentWindow().close() : undefined);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const place = await choosePlace();
  if (!place) return;
  const selected = character(person.value);
  settings = {
    ...loadSettings(),
    characterId: selected.id,
    closeUp: closeUp.checked,
    wardrobeChoices: { ...settings.wardrobeChoices, [selected.id]: Number(clothes.value) },
    weatherAlerts: $<HTMLInputElement>("alerts").checked,
    effects: $<HTMLInputElement>("effects").checked,
    place,
    bubbleEveryMin: Number($<HTMLSelectElement>("every").value),
    showTranslation: $<HTMLInputElement>("translate").checked,
    showReading: $<HTMLInputElement>("reading").checked,
    studyLang: $<HTMLSelectElement>("study").value,
  };
  saveSettings(settings);
  search = undefined;
  await emit("settings-changed", settings);
  if (isTauri && !login.disabled) {
    try {
      await (login.checked ? enableLogin() : disableLogin());
    } catch {
      status.textContent = "자동 실행 설정을 바꾸지 못했어요";
      return;
    }
  }
  await close();
});

$("study").onchange = showReview;
person.onchange = listOutfits;
clothes.onchange = preview;
closeUp.onchange = preview;
$("refresh").onclick = () => {
  void showConditions();
  void emit("refresh-weather");
};
$("close").onclick = () => void close();
$("quit").onclick = () => void invoke("quit");
window.addEventListener("keydown", (e) => e.key === "Escape" && void close());

fill();
