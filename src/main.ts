import { device } from "@shared/device";
import { loadValues } from "@shared/settings";
import { generateXpm2 } from "@busy-app/busy-lib";
import manifest from "./appmeta/manifest.json";
import { rules } from "./rules";
import { LANGS, type Lang } from "./langs";
import { PAIR_COUNT, THEMES, pairWords, themeName, wordsFor } from "./words";
import { tr } from "./texts";

/**
 * Odd One Out: deals secret roles and words for party games, using the BUSY Bar's two displays.
 *
 * The FRONT display is private: it faces one player at a time and is the only place a role ever appears. The BACK
 * display is public: it calls each player in turn, then guides the group through the game and the reveal.
 *
 * Games: Impostor (everyone gets the same word but the impostor), Undercover (a few get a close word and do not know
 * it), Spy (everyone knows the place but the spy) and Wink Murder (a murderer kills with a wink, a detective hunts).
 * Menu: wheel picks the game, OK reads the rules, START goes on, BACK quits.
 */

const APP = manifest.id;
const STORE_KEY = "oddoneout";
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 16;
const PEEK_MS = 15000; // a role left on the front hides itself
const CONFIRM_MS = 4000; // time to press START a second time before a reveal
const HINT_MS = 2500;
const SPY_THEME = "places";
const WINK_GUESSES = 2; // wrong accusations the detective may make before the murderer wins
type Game = "impostor" | "undercover" | "spy" | "wink";
const GAMES: Game[] = ["impostor", "undercover", "spy", "wink"];
type Role = "civilian" | "impostor" | "spy" | "undercover" | "white" | "murderer" | "detective";
type Mode = "rules" | "menu" | "count" | "call" | "peek" | "play" | "recall" | "confirm" | "reveal" | "pick" | "out" | "guess" | "verdict" | "over";
/** What a player pick is for: the Undercover vote, a Wink Murder victim, or the detective's accusation. */
type PickFor = "vote" | "dead" | "accuse";
type Winner = "" | "civilians" | "undercover" | "white" | "detective" | "murderer";

// --- Look -----------------------------------------------------------------------------------------
const WHITE = "#FFFFFFFF";
const DIM = "#FFFFFF99";
const FAINT = "#FFFFFF40";
const RED = "#FF453AFF";
const YELLOW = "#FFCC00FF";
const PURPLE = "#BF5AF2FF";
const BLUE = "#0A84FFFF";
const ORANGE = "#FF9F0AFF";
const GREEN = "#30D158FF";

const ICON_EYE = [
  "............",
  "............",
  "....####....",
  "..##....##..",
  ".#...##...#.",
  "#...####...#",
  "#...####...#",
  ".#...##...#.",
  "..##....##..",
  "....####....",
  "............",
  "............",
];
const ICON_HIDDEN = [
  "............",
  "..........#.",
  "....####.#..",
  "..##....#...",
  ".#.....#..#.",
  "#.....#....#",
  "#....#.....#",
  ".#..#.....#.",
  "..##....##..",
  ".#..####....",
  "#...........",
  "............",
];
const iconCache: Record<string, string> = {};
const ICON_MASK = [
  "............",
  ".##########.",
  "############",
  "############",
  "##o.####.o##",
  "#oo.####.oo#",
  "############",
  ".##########.",
  ".####..####.",
  "..###..###..",
  "...######...",
  "....####....",
];
const ICON_SPY = [
  "....####....",
  "...######...",
  "...######...",
  "...oooooo...",
  "..########..",
  "############",
  "............",
  ".####..####.",
  "######o#####",
  "#####o.#####",
  ".####..####.",
  "............",
];
const ICON_WORD = [
  ".##########.",
  "############",
  "##oooooooo##",
  "############",
  "##oooooo####",
  "############",
  "##oooo######",
  "############",
  ".##########.",
  "..###.......",
  "..##........",
  "..#.........",
];
const ICON_PIN = [
  "....####....",
  "..########..",
  ".####oo####.",
  ".###oooo###.",
  ".###oooo###.",
  ".####oo####.",
  "..########..",
  "..########..",
  "...######...",
  "....####....",
  ".....##.....",
  ".....##.....",
];

/** Undercover: a face behind dark glasses. */
const ICON_SHADES = [
  "...######...",
  "..########..",
  ".##########.",
  ".##########.",
  "oooooooooooo",
  "#oooo##oooo#",
  "#oooo##oooo#",
  ".##########.",
  ".##########.",
  "..###oo###..",
  "...######...",
  "....####....",
];
/** Mr. White: a blank card with a question mark. */
const ICON_BLANK = [
  "..########..",
  ".##########.",
  ".####oo####.",
  ".###o##o###.",
  ".######o###.",
  ".#####o####.",
  ".####o#####.",
  ".####o#####.",
  ".##########.",
  ".####o#####.",
  ".##########.",
  "..########..",
];
/** Wink Murder: a face with one eye shut. */
const ICON_WINK = [
  "...######...",
  ".##########.",
  ".##########.",
  "###oo#######",
  "###oo##ooo##",
  "############",
  "############",
  "##o######o##",
  "###oooooo###",
  ".##########.",
  ".##########.",
  "...######...",
];
/** The murderer: a dagger. */
const ICON_DAGGER = [
  "..........#.",
  ".........##.",
  "........###.",
  ".......###..",
  "......###...",
  ".....###....",
  "..#.###.....",
  "...###......",
  "..#o#.......",
  ".#o#.#......",
  "#o#.........",
  ".#..........",
];
/** The detective: a magnifying glass. */
const ICON_LENS = [
  "..#####.....",
  ".##ooo##....",
  "##ooooo##...",
  "#ooooooo#...",
  "#ooooooo#...",
  "#ooooooo#...",
  "##ooooo##...",
  ".##ooo###...",
  "..#####.##..",
  ".........##.",
  "..........##",
  "...........#",
];
/** A Wink Murder townsperson. */
const ICON_PERSON = [
  "....####....",
  "...######...",
  "...######...",
  "...######...",
  "....####....",
  "............",
  "..########..",
  ".##########.",
  "############",
  "############",
  "############",
  "............",
];

const GREY = "#666666FF";
/** Each game and role has its own picture: [grid, main color, "o" color, "w" color]. */
const PIC: Record<string, [string[], string, string, string]> = {
  impostor: [ICON_MASK, PURPLE, "none", WHITE],
  spy: [ICON_SPY, BLUE, WHITE, WHITE],
  word: [ICON_WORD, WHITE, GREY, WHITE],
  place: [ICON_PIN, WHITE, RED, WHITE],
  undercover: [ICON_SHADES, ORANGE, "none", WHITE],
  white: [ICON_BLANK, WHITE, "none", WHITE],
  wink: [ICON_WINK, RED, "none", WHITE],
  murderer: [ICON_DAGGER, RED, WHITE, WHITE],
  detective: [ICON_LENS, BLUE, "none", WHITE],
  person: [ICON_PERSON, WHITE, WHITE, WHITE],
};
function pic(name: string, main?: string): string {
  const p = PIC[name];
  const c = main || p[1];
  const key = "pic" + name + c;
  const hex = (x: string) => (x === "none" ? "none" : x.slice(0, 7));
  if (!iconCache[key]) iconCache[key] = generateXpm2({ palette: { "#": hex(c), o: hex(p[2]), w: hex(p[3]), ".": "none" }, grid: p[0] });
  return iconCache[key];
}
function icon(name: string, grid: string[], color: string): string {
  const key = name + color;
  if (!iconCache[key]) iconCache[key] = generateXpm2({ palette: { "#": color.slice(0, 7), ".": "none" }, grid });
  return iconCache[key];
}


// --- State ------------------------------------------------------------------------------------------
interface State {
  mode: Mode;
  lang: Lang;
  game: Game;
  count: number; // players in this game
  names: string[]; // from the settings, may be fewer than count
  roles: Role[]; // one per player, dealt at the start of a game
  word: string; // impostor and undercover: the civilians' word; spy: the place
  word2: string; // undercover: the close word the undercovers get
  hintTheme: string; // impostor: the word's theme, shown to the impostor when the setting is on
  impostorHint: boolean;
  spyMinutes: number;
  whiteOn: boolean; // undercover: a Mr. White from 5 players
  alive: boolean[]; // undercover and wink murder: who is still in the game
  pickFor: PickFor;
  sel: number; // the highlighted entry of a pick
  lastOut: number; // the player just voted out, killed or accused
  guessRight: boolean; // undercover: Mr. White's guess, as the group judges it
  verdict: boolean; // wink murder: the accusation was right
  guesses: number; // wink murder: wrong accusations left
  winner: Winner;
  endAt: number; // spy: end of the round (ms)
  timeUp: boolean;
  turn: number; // the player being called or looking
  first: number; // the player who starts talking
  step: number; // werewolf: narrator step; reveal: first row of the list
  pick: number; // recall: the chosen player
  peekHidden: boolean; // the role has hidden itself on the front
  backTo: Mode; // where a recall returns
  hint: boolean; // which hint the front shows
}

const state: State = {
  mode: "menu",
  lang: "en",
  game: "impostor",
  word: "",
  word2: "",
  hintTheme: "",
  impostorHint: true,
  spyMinutes: 8,
  whiteOn: true,
  alive: [],
  pickFor: "vote",
  sel: 0,
  lastOut: -1,
  guessRight: false,
  verdict: false,
  guesses: WINK_GUESSES,
  winner: "",
  endAt: 0,
  timeUp: false,
  count: 6,
  names: [],
  roles: [],
  turn: 0,
  first: 0,
  step: 0,
  pick: 0,
  peekHidden: false,
  backTo: "play",
  hint: false,
};

/** The language last read from the settings: a new choice there wins over the OK button's. */
let settingLang = "";

const t = (key: string) => tr(key, state.lang);
const wrapN = (i: number, n: number) => ((i % n) + n) % n;

// Our own random numbers, seeded with the clock: on a small device the built-in generator may start the same way
// after every boot, which would deal the same roles each time the bar is switched on.
let seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0 || 1;
function random(): number {
  seed ^= seed << 13;
  seed >>>= 0;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  seed >>>= 0;
  return seed / 4294967296;
}
const randInt = (n: number) => Math.floor(random() * n);
function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    const x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a;
}

/** Printable ASCII only: the fonts have no other letters; accents are dropped, anything else is left out. */
function ascii(s: string, max: number): string {
  const from = "àáâäãåçèéêëìíîïñòóôöõùúûüýÿÀÁÂÄÃÅÇÈÉÊËÌÍÎÏÑÒÓÔÖÕÙÚÛÜÝłŁøØšŠžŽčČćĆńŃśŚźŹżŻ";
  const to = "aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUYlLoOsSzZcCcCnNsSzZzZ";
  let out = "";
  for (let i = 0; i < s.length && out.length < max; i++) {
    const ch = s.charAt(i);
    const k = from.indexOf(ch);
    const c = s.charCodeAt(i);
    if (k >= 0) out += to.charAt(k);
    else if (c >= 32 && c < 127) out += ch;
  }
  return out;
}

/** Player names from the settings: separated by commas, cleaned, without duplicates, at most MAX_PLAYERS. */
function parseNames(raw: string): string[] {
  const out: string[] = [];
  for (const part of raw.split(/[,;\n]/)) {
    const name = ascii(part, 40).replace(/\s+/g, " ").trim().slice(0, 14).trim().toUpperCase();
    if (name && out.indexOf(name) < 0) out.push(name);
    if (out.length >= MAX_PLAYERS) break;
  }
  return out;
}

const nameOf = (i: number) => state.names[i] || `${t("player")} ${i + 1}`;

// --- Dealing ----------------------------------------------------------------------------------------
const impostorCount = (n: number) => (n <= 6 ? 1 : 2);
/** Undercover's usual table: 1 undercover up to 6 players, 2 up to 11, then 3; Mr. White from 5 players. */
const undercoverCount = (n: number) => (n <= 6 ? 1 : n <= 11 ? 2 : 3);
const whiteCount = (n: number) => (state.whiteOn && n >= 5 ? 1 : 0);
/** Wink Murder needs a murderer, a detective and at least two others. */
const minPlayers = (g: Game) => (g === "wink" ? 4 : MIN_PLAYERS);

function composition(): Role[] {
  const n = state.count;
  const roles: Role[] = [];
  const add = (r: Role, k: number) => {
    for (let i = 0; i < k; i++) roles.push(r);
  };
  if (state.game === "impostor") add("impostor", impostorCount(n));
  else if (state.game === "spy") add("spy", 1);
  else if (state.game === "undercover") {
    add("undercover", undercoverCount(n));
    add("white", whiteCount(n));
  } else {
    add("murderer", 1);
    add("detective", 1);
  }
  add("civilian", n - roles.length);
  return roles;
}

/** The roles of the "other side", the ones the group is looking for. */
const isOdd = (r: Role) => r !== "civilian" && r !== "detective";
const aliveWith = (pred: (r: Role) => boolean) => {
  let k = 0;
  for (let i = 0; i < state.count; i++) if (state.alive[i] && pred(state.roles[i])) k++;
  return k;
};

function deal(): void {
  state.roles = shuffle(composition());
  state.first = randInt(state.count);
  state.turn = 0;
  state.step = 0;
  state.word = "";
  state.word2 = "";
  state.hintTheme = "";
  state.alive = state.roles.map(() => true);
  state.lastOut = -1;
  state.winner = "";
  state.guesses = WINK_GUESSES;
  if (state.game === "undercover") {
    // a random pair; which of its two words the civilians get is random too
    const pair = pairWords(randInt(PAIR_COUNT), state.lang);
    const swap = randInt(2) === 1;
    state.word = swap ? pair[1] : pair[0];
    state.word2 = swap ? pair[0] : pair[1];
  } else if (state.game === "impostor") {
    const theme = THEMES[randInt(THEMES.length)];
    const words = wordsFor(theme, state.lang);
    state.word = words[randInt(words.length)];
    state.hintTheme = themeName(theme, state.lang);
  } else if (state.game === "spy") {
    let theme = THEMES[0];
    for (const th of THEMES) if (th.id === SPY_THEME) theme = th;
    const places = wordsFor(theme, state.lang);
    state.word = places[randInt(places.length)];
  }
  state.timeUp = false;
}


/** "WEREWOLF x2, SEER, WITCH, VILLAGER x3" */
function compositionText(): string {
  const counts: Record<string, number> = {};
  const order: Role[] = [];
  for (const r of composition()) {
    if (!counts[r]) order.push(r);
    counts[r] = (counts[r] || 0) + 1;
  }
  // "~" keeps a role and its count on one line; lines() turns it back into a space
  return order.map((r) => (roleName(r) + (counts[r] > 1 ? ` x${counts[r]}` : "")).replace(/ /g, "~")).join(", ");
}

/** The picture shown with a role on the front. */
function rolePic(r: Role): string {
  if (r === "civilian") return state.game === "spy" ? "place" : state.game === "wink" ? "person" : "word";
  if (r === "undercover") return "word"; // an undercover must not know it: same picture as the civilians
  return r;
}

/** A role's public name, as the count screen, a vote and the reveal show it. */
function roleName(r: Role): string {
  if (r === "civilian") return state.game === "spy" ? t("the_place") : state.game === "impostor" ? t("secret_word") : t("r_civilian");
  if (r === "impostor" || r === "spy" || r === "undercover") return t("g_" + r);
  return t("r_" + r);
}

/** The card a player sees on the front: a title, its color, and one line below. */
function card(r: Role): { title: string; color: string; sub: string } {
  switch (r) {
    case "civilian":
      if (state.game === "wink") return { title: t("r_civilian"), color: WHITE, sub: t("wink_die") };
      if (state.game === "undercover") return { title: state.word, color: WHITE, sub: t("your_word") };
      return { title: state.word, color: WHITE, sub: state.game === "spy" ? t("the_place") : t("secret_word") };
    case "impostor":
      return { title: t("g_impostor"), color: RED, sub: state.impostorHint ? `${t("theme")}: ${state.hintTheme}` : t("no_word") };
    case "spy":
      return { title: t("g_spy"), color: RED, sub: t("guess_place") };
    case "undercover":
      return { title: state.word2, color: WHITE, sub: t("your_word") }; // looks exactly like a civilian's card
    case "white":
      return { title: t("r_white"), color: WHITE, sub: t("no_word_bluff") };
    case "murderer":
      return { title: t("r_murderer"), color: RED, sub: t("wink_kill") };
    default:
      return { title: t("r_detective"), color: BLUE, sub: t("say_detective") };
  }
}


/** Splits a sentence into lines of at most `max` characters, at spaces. */
const RULE_ROWS = 5;
const RULE_PX = 134; // room for a rules line: x 3 to 137, clear of the scroll arrows and the status bar

/** Estimated width of a text in the back's small font, measured on the bar: capitals are wider than lowercase. */
function pxWidth(s: string): number {
  let w = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === "M" || c === "W" || c === "m" || c === "w") w += 6.5;
    else if (c === "I" || c === "i" || c === "l" || c === "." || c === "," || c === ":" || c === "'" || c === "!" || c === "|") w += 2.5;
    else if (c === " ") w += 3;
    else if (c >= "A" && c <= "Z") w += 5.5;
    else if (c >= "0" && c <= "9") w += 5;
    else w += 3.6;
  }
  return w;
}

let ruleHeads: boolean[] = [];
let ruleKey = "";
let ruleCache: string[] = [];
/** The rules of the current game in the current language, wrapped into lines; marks each paragraph's first line. */
function ruleLines(): string[] {
  const key = state.game + state.lang;
  if (key !== ruleKey) {
    ruleKey = key;
    ruleCache = [];
    ruleHeads = [];
    for (const para of rules(state.game, state.lang)) {
      let line = "";
      let first = true;
      for (const w of para.split(" ")) {
        const stuck = w === "!" || w === "?" || w === ":" || w === ";";
        if (line && !stuck && pxWidth(line + " " + w) > RULE_PX) {
          ruleCache.push(line);
          ruleHeads.push(first);
          first = false;
          line = w;
        } else line = line ? line + " " + w : w;
      }
      if (line) {
        ruleCache.push(line);
        ruleHeads.push(first);
      }
    }
  }
  return ruleCache;
}

function wrap(s: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of s.split(" ")) {
    // French puts a space before ! ? : ; - never leave one alone at the start of a line
    const stuck = w === "!" || w === "?" || w === ":" || w === ";";
    if (line && !stuck && (line + " " + w).length > max) {
      out.push(line);
      line = w;
    } else line = line ? line + " " + w : w;
  }
  if (line) out.push(line);
  if (out.length > lines) {
    const rest = out.slice(lines - 1).join(" ");
    out.length = lines - 1;
    out.push(rest);
  }
  return out;
}

// --- Votes, victims and accusations (Undercover, Wink Murder) ------------------------------------------
/** The players a pick offers: the living, but never the murderer as a victim nor the detective as a suspect. */
function choices(): number[] {
  const out: number[] = [];
  for (let i = 0; i < state.count; i++) {
    if (!state.alive[i]) continue;
    const r = state.roles[i];
    if (state.pickFor === "dead" && (r === "murderer" || r === "detective")) continue;
    if (state.pickFor === "accuse" && r === "detective") continue;
    out.push(i);
  }
  return out;
}
const picked = () => {
  const c = choices();
  return c.length ? c[wrapN(state.sel, c.length)] : -1;
};

/** Who has won, if anyone, after a player leaves the game. */
function findWinner(): Winner {
  if (state.game === "undercover") {
    if (aliveWith(isOdd) === 0) return "civilians";
    if (aliveWith((r) => r === "civilian") <= 1) return aliveWith((r) => r === "undercover") > 0 ? "undercover" : "white";
    return "";
  }
  if (state.game === "wink") {
    if (state.verdict && state.lastOut >= 0 && state.roles[state.lastOut] === "murderer") return "detective";
    if (state.guesses <= 0 || aliveWith((r) => r === "civilian") === 0) return "murderer";
  }
  return "";
}

/** The first living player from the one who started: the next round opens with them. */
function opener(): number {
  for (let k = 0; k < state.count; k++) {
    const i = (state.first + k) % state.count;
    if (state.alive[i] !== false) return i;
  }
  return state.first;
}

// --- Storage: the game, the language and the number of players, never the roles ---------------------
function save(): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ l: state.lang, s: settingLang, g: state.game, n: state.count }));
  } catch {
    // storage is a convenience
  }
}

function restore(): void {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw) as { l?: unknown; s?: unknown; g?: unknown; n?: unknown };
    if (typeof s.l === "string" && (LANGS as readonly string[]).indexOf(s.l) >= 0) state.lang = s.l as Lang;
    if (typeof s.g === "string" && (GAMES as string[]).indexOf(s.g) >= 0) state.game = s.g as Game;
    if (typeof s.n === "number" && s.n >= MIN_PLAYERS && s.n <= MAX_PLAYERS) state.count = Math.floor(s.n);
    state.count = Math.max(minPlayers(state.game), state.count);
  } catch {
    // a broken entry is ignored
  }
}

// --- Elements ---------------------------------------------------------------------------------------
type El = Record<string, unknown> & { id: string; type: string };

/** A text above the boxes (z 1); with a width, a text too long for it scrolls. */
const text = (id: string, s: string, font: string, color: string, x: number, y: number, align: string, width?: number): El => {
  const e: El = { id, type: "text", text: s || " ", font, color, x, y, align, z_index: 1 };
  // a width makes the screen left-align the text, so it is only set when the text must scroll
  const cw = font === "tiny" ? 3.6 : font === "small" ? 4.2 : 7;
  if (width && (s || " ").length * cw > width) {
    e.width = width;
    e.scroll_rate = 400;
    e.scroll_start_delay = 800;
    e.scroll_repeat_delay = 1200;
  }
  return e;
};

const rect = (id: string, x: number, y: number, w: number, h: number, fill: string): El => ({
  id,
  type: "rectangle",
  x,
  y,
  width: w,
  height: h,
  fill: "solid",
  fill_colors: [fill],
  border_width: 0,
  align: "top_left",
  z_index: 0,
});

const iconEl = (data: string): El => ({ id: "f_icon", type: "xpmbitmap", data, x: 2, y: 2, align: "top_left" });

const countdownEl = (id: string, font: string, color: string, x: number, y: number, align: string): El => ({
  id,
  type: "countdown",
  timestamp: String(Math.floor(state.endAt / 1000)),
  direction: "time_left",
  show_hours: "when_non_zero",
  font,
  color,
  x,
  y,
  align,
  z_index: 1,
});

const gameName = () => t("g_" + state.game);

/** The private display. A role appears here, and only here, while its player looks (mode "peek"). */
function front(): El[] {
  const els: El[] = [];
  const W = 53; // text width right of the icon
  switch (state.mode) {
    case "menu":
      els.push(iconEl(pic(state.game)));
      els.push(text("f_title", gameName(), "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", state.hint ? t("rules_hint") : `${state.lang.toUpperCase()} - ${state.count} ${t("players")}`, "tiny", DIM, 17, 10, "top_left", W));
      break;
    case "rules":
      els.push(iconEl(pic(state.game)));
      els.push(text("f_title", t("rules"), "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", state.hint ? t("lang") : t("scroll"), "tiny", DIM, 17, 10, "top_left", W));
      break;
    case "count":
      els.push(iconEl(pic(state.game)));
      els.push(text("f_title", `${state.count} ${t("players")}`, "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", state.hint ? t("wheel_count") : t("start_deal"), "tiny", DIM, 17, 10, "top_left", W));
      break;
    case "call":
      els.push(iconEl(icon("hidden", ICON_HIDDEN, YELLOW)));
      els.push(text("f_title", nameOf(state.turn), "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", t("see_short"), "tiny", YELLOW, 17, 10, "top_left", W));
      break;
    case "peek": {
      if (state.peekHidden) {
        els.push(iconEl(icon("hidden", ICON_HIDDEN, DIM)));
        els.push(text("f_title", t("hidden"), "small", DIM, 17, 0, "top_left", W));
        els.push(text("f_sub", t("next_ok"), "tiny", DIM, 17, 10, "top_left", W));
        break;
      }
      const c = card(state.roles[state.turn]);
      els.push(iconEl(pic(rolePic(state.roles[state.turn]))));
      els.push(text("f_title", c.title, "small", c.color, 17, 0, "top_left", W));
      els.push(text("f_sub", c.sub, "tiny", DIM, 17, 10, "top_left", W));
      break;
    }
    case "play":
      if (state.game === "spy") {
        els.push(iconEl(pic("spy", state.timeUp ? RED : BLUE)));
        if (state.timeUp) els.push(text("f_title", t("time_up"), "small", RED, 17, 0, "top_left", W));
        else els.push(countdownEl("f_title", "small", WHITE, 17, 0, "top_left"));
        els.push(text("f_sub", t("reveal"), "tiny", DIM, 17, 10, "top_left", W));
      } else if (state.game === "wink") {
        els.push(iconEl(pic("wink")));
        els.push(text("f_title", t("game_on"), "small", WHITE, 17, 0, "top_left", W));
        els.push(text("f_sub", state.hint ? t("start_accuse_s") : t("ok_dead_s"), "tiny", DIM, 17, 10, "top_left", W));
      } else {
        els.push(iconEl(pic(state.game)));
        els.push(text("f_title", t("game_on"), "small", WHITE, 17, 0, "top_left", W));
        els.push(text("f_sub", state.game === "undercover" && state.hint ? t("ok_vote_s") : t("reveal"), "tiny", DIM, 17, 10, "top_left", W));
      }
      break;
    case "pick": {
      const i = picked();
      const key = state.pickFor === "vote" ? "vote" : state.pickFor === "dead" ? "victim" : "suspect";
      els.push(iconEl(state.pickFor === "dead" ? pic("person", GREY) : pic(state.pickFor === "vote" ? "undercover" : "detective")));
      els.push(text("f_title", i >= 0 ? nameOf(i) : " ", "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", state.hint ? t("wheel_choose") : t(key), "tiny", YELLOW, 17, 10, "top_left", W));
      break;
    }
    case "out": {
      const i = state.lastOut;
      if (state.game === "wink") {
        els.push(iconEl(pic("person", GREY)));
        els.push(text("f_title", nameOf(i), "small", WHITE, 17, 0, "top_left", W));
        els.push(text("f_sub", t("dead"), "tiny", RED, 17, 10, "top_left", W));
      } else {
        const r = state.roles[i];
        els.push(iconEl(pic(r === "civilian" ? "word" : r)));
        els.push(text("f_title", roleName(r), "small", isOdd(r) ? RED : WHITE, 17, 0, "top_left", W));
        els.push(text("f_sub", nameOf(i), "tiny", DIM, 17, 10, "top_left", W));
      }
      break;
    }
    case "guess":
      els.push(iconEl(pic("white")));
      els.push(text("f_title", t(state.guessRight ? "yes" : "no"), "small", state.guessRight ? GREEN : RED, 17, 0, "top_left", W));
      els.push(text("f_sub", t("right_q"), "tiny", DIM, 17, 10, "top_left", W));
      break;
    case "verdict":
      els.push(iconEl(pic(state.verdict ? "murderer" : "detective")));
      els.push(text("f_title", t(state.verdict ? "right" : "wrong"), "small", state.verdict ? GREEN : RED, 17, 0, "top_left", W));
      els.push(text("f_sub", nameOf(state.lastOut), "tiny", DIM, 17, 10, "top_left", W));
      break;
    case "over": {
      const w = state.winner;
      els.push(iconEl(pic(w === "civilians" ? (state.game === "wink" ? "person" : "word") : w === "undercover" ? "undercover" : w)));
      els.push(text("f_title", t("win_" + w), "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", t("roles_short"), "tiny", DIM, 17, 10, "top_left", W));
      break;
    }
    case "recall":
      els.push(iconEl(icon("hidden", ICON_HIDDEN, YELLOW)));
      els.push(text("f_title", nameOf(state.pick), "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", state.hint ? t("wheel_choose") : t("see_short"), "tiny", YELLOW, 17, 10, "top_left", W));
      break;
    case "confirm":
      els.push(iconEl(icon("eye", ICON_EYE, RED)));
      els.push(text("f_title", t("confirm"), "small", RED, 17, 0, "top_left", W));
      els.push(text("f_sub", t("reveal"), "tiny", DIM, 17, 10, "top_left", W));
      break;
    case "reveal":
      els.push(iconEl(pic(state.game)));
      els.push(text("f_title", gameName(), "small", WHITE, 17, 0, "top_left", W));
      els.push(text("f_sub", t("new_short"), "tiny", DIM, 17, 10, "top_left", W));
      break;
  }
  return els;
}

/** The public display: never a role while the game runs. The right 12 px are the firmware's status bar. */
function back(): El[] {
  const els: El[] = [];
  const cx = 74;
  const lines = (prefix: string, s: string, y: number, max: number, n: number, color: string, gap = 10) => {
    const ls = wrap(s, max, n);
    for (let i = 0; i < n; i++) els.push(text(`${prefix}${i}`, (ls[i] || " ").replace(/~/g, " "), "small", color, cx, y + i * gap, "center", 144));
  };
  switch (state.mode) {
    case "menu":
      els.push(text("b_l1", t("title"), "bold", WHITE, cx, 7, "center"));
      els.push(text("b_l2", `${gameName()} - ${state.lang.toUpperCase()}`, "small", PURPLE, cx, 19, "center", 140));
      els.push(rect("b_rule", 24, 26, 100, 1, FAINT));
      lines("b_d", t("d_" + state.game), 31, 30, 2, DIM);
      els.push(text("b_l5", `${state.count} ${t("players")}`, "small", DIM, cx, 54, "center"));
      els.push(text("b_l6", `${t("start_play")} - ${t("rules_hint")}`, "small", WHITE, cx, 67, "center", 144));
      break;
    case "rules": {
      els.push(text("b_l1", `${t("rules")} - ${gameName()}`, "bold", WHITE, cx, 4, "center", 144));
      els.push(rect("b_rule", 6, 13, 136, 1, FAINT));
      const all = ruleLines();
      const first = Math.max(0, Math.min(state.step, all.length - RULE_ROWS));
      for (let r = 0; r < RULE_ROWS; r++) {
        // a paragraph's first line is bright, the rest dimmer
        els.push(text(`b_rl${r}`, all[first + r] || " ", "small", ruleHeads[first + r] ? WHITE : DIM, 3, 16 + r * 10, "top_left"));
      }
      if (first > 0) els.push(text("b_up", "^", "tiny", WHITE, 143, 16, "center"));
      if (first + RULE_ROWS < all.length) els.push(text("b_dn", "v", "tiny", WHITE, 143, 58, "center"));
      els.push(text("b_l6", t("rules_foot"), "tiny", FAINT, cx, 70, "center", 144));
      break;
    }
    case "count":
      els.push(text("b_l1", `${state.count} ${t("players")}`, "bold", WHITE, cx, 7, "center"));
      els.push(text("b_l2", gameName(), "small", PURPLE, cx, 19, "center", 140));
      els.push(rect("b_rule", 24, 26, 100, 1, FAINT));
      lines("b_d", compositionText(), 31, 26, 3, DIM);
      els.push(text("b_l6", t("start_deal"), "tiny", FAINT, cx, 67, "center", 144));
      break;
    case "call":
      els.push(text("b_l1", `${state.turn + 1}/${state.count}`, "small", DIM, cx, 4, "center"));
      els.push(text("b_big", nameOf(state.turn), "large", WHITE, cx, 21, "center", 144));
      els.push(text("b_l3", t("come"), "small", DIM, cx, 38, "center", 144));
      els.push(text("b_l4", t("see"), "small", WHITE, cx, 50, "center", 144));
      els.push(text("b_l5", t("dont_look"), "tiny", FAINT, cx, 66, "center", 144));
      break;
    case "peek":
      els.push(text("b_l1", `${state.turn + 1}/${state.count}`, "small", DIM, cx, 4, "center"));
      els.push(text("b_big", nameOf(state.turn), "large", WHITE, cx, 21, "center", 144));
      els.push(text("b_l3", t("looking"), "small", DIM, cx, 38, "center", 144));
      els.push(text("b_l4", t("hide"), "small", WHITE, cx, 50, "center", 144));
      els.push(text("b_l5", t("dont_look"), "tiny", FAINT, cx, 66, "center", 144));
      break;
    case "play":
      {
        els.push(text("b_l1", gameName(), "bold", WHITE, cx, 7, "center"));
        if (state.game === "spy") {
          if (state.timeUp) els.push(text("b_time", t("time_up"), "small", RED, cx, 18, "center"));
          else els.push(countdownEl("b_time", "small", BLUE, cx, 18, "center"));
        } else els.push(text("b_time", " ", "small", DIM, cx, 18, "center"));
        if (state.game === "undercover" || state.game === "wink") {
          const wink = state.game === "wink";
          els.push(text("b_l2", wink ? `${t("guesses")}: ${state.guesses}` : `${t("starts")} ${nameOf(opener())}`, "small", YELLOW, cx, 28, "center", 144));
          lines("b_d", t(wink ? "wink_rule" : "und_rule"), 39, 30, 2, DIM);
          els.push(text("b_l5", `${aliveWith(() => true)} ${t("still_in")}`, "tiny", DIM, cx, 58, "center", 144));
          els.push(text("b_l6", wink ? `${t("ok_dead")}  ${t("start_accuse")}` : `${t("ok_vote")}  ${t("wheel_again")}`, "tiny", FAINT, cx, 68, "center", 144));
        } else {
          els.push(text("b_l2", `${t("starts")} ${nameOf(state.first)}`, "small", YELLOW, cx, 28, "center", 144));
          lines("b_d", t(state.game === "spy" ? "spy_rule" : "imp_rule"), 39, 30, 2, DIM);
          els.push(text("b_l6", `${t("reveal")}  ${t("review")}`, "tiny", FAINT, cx, 64, "center", 144));
        }
      }
      break;
    case "recall":
      els.push(text("b_l1", t("who_again"), "small", DIM, cx, 6, "center", 144));
      els.push(text("b_big", nameOf(state.pick), "large", WHITE, cx, 23, "center", 144));
      els.push(text("b_l4", t("see"), "small", WHITE, cx, 42, "center", 144));
      els.push(text("b_l5", t("wheel_choose"), "tiny", FAINT, cx, 56, "center", 144));
      els.push(text("b_l6", t("dont_look"), "tiny", FAINT, cx, 66, "center", 144));
      break;
    case "confirm":
      els.push(text("b_l1", gameName(), "bold", WHITE, cx, 10, "center"));
      lines("b_d", t("confirm_long"), 30, 30, 2, RED);
      break;
    case "pick": {
      const c = choices();
      const i = picked();
      const q = state.pickFor === "vote" ? "q_vote" : state.pickFor === "dead" ? "q_dead" : "q_accuse";
      els.push(text("b_l1", state.pickFor === "dead" ? t("victim").toUpperCase() : t(state.pickFor === "accuse" ? "r_detective" : "vote"), "bold", WHITE, cx, 4, "center"));
      els.push(text("b_l2", t(q), "small", DIM, cx, 16, "center", 144));
      els.push(text("b_big", i >= 0 ? `< ${nameOf(i)} >` : " ", "large", WHITE, cx, 29, "center", 144));
      els.push(text("b_l4", c.length ? `${wrapN(state.sel, c.length) + 1}/${c.length}` : " ", "tiny", FAINT, cx, 45, "center"));
      els.push(text("b_l5", t("ok_confirm"), "small", WHITE, cx, 54, "center", 144));
      els.push(text("b_l6", t("back_cancel"), "tiny", FAINT, cx, 67, "center", 144));
      break;
    }
    case "out": {
      const i = state.lastOut;
      const wink = state.game === "wink";
      els.push(text("b_l1", t(wink ? "dead_title" : "eliminated"), "small", DIM, cx, 4, "center"));
      els.push(text("b_big", nameOf(i), "large", WHITE, cx, 16, "center", 144));
      if (wink) els.push(text("b_l3", t("killed_by"), "small", RED, cx, 34, "center", 144));
      else els.push(text("b_l3", roleName(state.roles[i]), "bold", isOdd(state.roles[i]) ? RED : WHITE, cx, 34, "center", 144));
      els.push(text("b_l4", wink ? " " : state.roles[i] === "white" ? t("white_last") : " ", "small", DIM, cx, 47, "center", 144));
      els.push(text("b_l6", t("ok_continue"), "small", WHITE, cx, 62, "center", 144));
      break;
    }
    case "guess":
      els.push(text("b_l1", t("r_white"), "bold", WHITE, cx, 4, "center"));
      lines("b_d", t("white_guess"), 16, 30, 2, DIM);
      els.push(text("b_big", `< ${t(state.guessRight ? "yes" : "no")} >`, "large", state.guessRight ? GREEN : WHITE, cx, 39, "center"));
      els.push(text("b_l6", t("ok_confirm"), "small", WHITE, cx, 62, "center", 144));
      break;
    case "verdict":
      els.push(text("b_l1", t("r_detective"), "small", DIM, cx, 4, "center"));
      els.push(text("b_big", t(state.verdict ? "right" : "wrong"), "large", state.verdict ? GREEN : RED, cx, 16, "center"));
      els.push(text("b_l3", `${nameOf(state.lastOut)} ${t(state.verdict ? "is_murderer" : "not_murderer")}`, "small", WHITE, cx, 34, "center", 144));
      els.push(text("b_l4", state.verdict ? " " : `${t("guesses")}: ${state.guesses}`, "small", YELLOW, cx, 46, "center", 144));
      els.push(text("b_l6", t("ok_continue"), "small", WHITE, cx, 62, "center", 144));
      break;
    case "over":
      els.push(text("b_l1", gameName(), "small", DIM, cx, 6, "center"));
      els.push(text("b_big", t("win_" + state.winner), "bold", WHITE, cx, 22, "center", 144));
      if (state.game === "wink") els.push(text("b_l3", `${t("r_murderer")}: ${nameOf(state.roles.indexOf("murderer"))}`, "small", DIM, cx, 38, "center", 144));
      else if (state.lastOut >= 0) els.push(text("b_l3", `${t("last")}: ${nameOf(state.lastOut)}`, "small", DIM, cx, 38, "center", 144));
      else els.push(text("b_l3", " ", "small", DIM, cx, 38, "center"));
      els.push(text("b_l6", t("over_foot"), "tiny", FAINT, cx, 64, "center", 144));
      break;
    case "reveal":
      if (state.game === "undercover") {
        const und: string[] = [];
        let white = "";
        for (let i = 0; i < state.count; i++) {
          if (state.roles[i] === "undercover") und.push(nameOf(i));
          if (state.roles[i] === "white") white = nameOf(i);
        }
        els.push(text("b_l1", t("g_undercover"), "small", DIM, cx, 3, "center"));
        els.push(text("b_big", und.join(", "), "bold", WHITE, cx, 14, "center", 144));
        els.push(text("b_l3", t("words"), "small", DIM, cx, 27, "center"));
        els.push(text("b_l4", `${state.word} / ${state.word2}`, "bold", WHITE, cx, 38, "center", 144));
        els.push(text("b_l5", white ? `${t("r_white")}: ${white}` : " ", "small", DIM, cx, 52, "center", 144));
      } else if (state.game === "wink") {
        els.push(text("b_l1", t("was_murderer"), "small", DIM, cx, 6, "center"));
        els.push(text("b_big", nameOf(state.roles.indexOf("murderer")), "bold", RED, cx, 20, "center", 144));
        els.push(text("b_l3", t("r_detective"), "small", DIM, cx, 34, "center"));
        els.push(text("b_l4", nameOf(state.roles.indexOf("detective")), "bold", WHITE, cx, 47, "center", 144));
      } else {
        const odd: Role = state.game === "impostor" ? "impostor" : "spy";
        const who: string[] = [];
        for (let i = 0; i < state.count; i++) if (state.roles[i] === odd) who.push(nameOf(i));
        els.push(text("b_l1", t(state.game === "spy" ? "was_spy" : "was_impostor"), "small", DIM, cx, 6, "center"));
        els.push(text("b_big", who.join(", "), "bold", WHITE, cx, 20, "center", 144));
        els.push(text("b_l3", t(state.game === "spy" ? "was_place" : "was_word"), "small", DIM, cx, 34, "center"));
        els.push(text("b_l4", state.word, "bold", WHITE, cx, 47, "center", 144));
      }
      els.push(text("b_l6", t("again"), "tiny", FAINT, cx, 70, "center", 144));
      break;
  }
  for (const e of els) e.display = "back";
  return els;
}

// --- Drawing: only what changed --------------------------------------------------------------------
const shown: Record<string, string> = {};
const shownType: Record<string, string> = {};
let drawing = false;
let pending = false;

async function draw(): Promise<void> {
  if (drawing) {
    pending = true;
    return;
  }
  drawing = true;
  try {
    do {
      pending = false;
      const els = [...front(), ...back()];
      const next: Record<string, string> = {};
      const changed: El[] = [];
      const gone: string[] = [];
      for (const e of els) {
        const json = JSON.stringify(e);
        next[e.id] = json;
        const kind = e.type + (e.width ? "/w" : ""); // a type, or a scrolling width, cannot change in place
        if (shownType[e.id] !== undefined && shownType[e.id] !== kind) gone.push(e.id);
        if (shown[e.id] !== json) changed.push(e);
      }
      for (const id in shown) if (next[id] === undefined) gone.push(id);
      if (gone.length > 0) {
        await device.DisplayClear({ application_name: APP, element_ids: gone } as never);
        for (const id of gone) {
          delete shown[id];
          delete shownType[id];
        }
      }
      if (changed.length > 0) {
        await device.DisplayDraw({ application_name: APP, priority: 50, elements: changed } as never);
        for (const e of changed) {
          shown[e.id] = next[e.id];
          shownType[e.id] = e.type + (e.width ? "/w" : "");
        }
      }
    } while (pending);
  } finally {
    drawing = false;
  }
}

// --- App --------------------------------------------------------------------------------------------
function main(): void {
  const report = (err: unknown) => console.error(`${APP}: ${err instanceof Error ? err.message : String(err)}`);
  let stopped = false;
  let peekTimer: ReturnType<typeof setTimeout> | null = null;
  let confirmTimer: ReturnType<typeof setTimeout> | null = null;
  let spyTimer: ReturnType<typeof setTimeout> | null = null;

  const redraw = () => {
    if (!stopped) void draw().catch(report);
  };
  const clearPeek = () => {
    if (peekTimer !== null) clearTimeout(peekTimer);
    peekTimer = null;
  };
  const clearConfirm = () => {
    if (confirmTimer !== null) clearTimeout(confirmTimer);
    confirmTimer = null;
  };
  const clearSpy = () => {
    if (spyTimer !== null) clearTimeout(spyTimer);
    spyTimer = null;
  };
  const clearAll = () => {
    clearSpy();
    clearPeek();
    clearConfirm();
  };

  const go = (mode: Mode) => {
    state.mode = mode;
    state.hint = false;
    redraw();
  };

  const toMenu = () => {
    clearAll();
    state.roles = [];
    go("menu");
  };

  const toCount = () => {
    state.count = Math.max(minPlayers(state.game), state.count);
    go("count");
  };

  const startDeal = () => {
    clearAll();
    deal();
    go("call");
  };

  const peek = (player: number, back: Mode) => {
    state.turn = player;
    state.backTo = back;
    state.peekHidden = false;
    clearPeek();
    peekTimer = setTimeout(() => {
      peekTimer = null;
      state.peekHidden = true; // a role left on the front hides itself
      redraw();
    }, PEEK_MS);
    go("peek");
  };

  const startPlay = () => {
    state.step = 0;
    if (state.game === "spy" && state.endAt === 0) {
      state.endAt = Date.now() + state.spyMinutes * 60000;
      clearSpy();
      spyTimer = setTimeout(() => {
        spyTimer = null;
        state.timeUp = true;
        redraw();
      }, state.spyMinutes * 60000);
    }
    go("play");
  };

  /** After a player has looked: the next one, or the game once everyone has seen their role. */
  const donePeek = () => {
    clearPeek();
    if (state.backTo !== "call") {
      state.mode = state.backTo; // back from a recall
      state.hint = false;
      redraw();
      return;
    }
    if (state.turn + 1 < state.count) {
      state.turn++;
      go("call");
    } else {
      state.endAt = 0;
      startPlay();
    }
  };


  /** Undercover and Wink Murder: shows the winner, or goes back to the game. */
  const endOrPlay = () => {
    state.winner = findWinner();
    if (state.winner) {
      clearAll();
      go("over");
    } else go("play");
  };

  const openPick = (what: PickFor) => {
    state.pickFor = what;
    state.sel = 0;
    if (choices().length === 0) return; // nobody to pick: nothing happens
    go("pick");
  };

  /** OK on a pick: the vote, the victim or the accusation is applied. */
  const confirmPick = () => {
    const i = picked();
    if (i < 0) return;
    state.lastOut = i;
    if (state.pickFor === "accuse") {
      state.verdict = state.roles[i] === "murderer";
      if (!state.verdict) state.guesses--;
      go("verdict");
      return;
    }
    state.alive[i] = false;
    go("out");
  };

  const quit = () => {
    stopped = true;
    clearAll();
    clearInterval(settingsTimer);
    clearInterval(hintTimer);
    void device.DisplayClear({ application_name: APP } as never).catch(report);
    setTimeout(unbind, 0);
  };

  restore();
  redraw();

  // Settings: read at start, then every 30 s while the menu shows. At start the settings language always wins;
  // later, a language newly chosen there replaces the
  // one picked with OK; the names set the number of players when there are enough of them.
  let lastNames = "";
  const applySettings = () =>
    loadValues()
      .then((values) => {
        if (stopped) return;
        const v = values ?? {};
        state.names = parseNames(typeof v.players === "string" ? v.players : "");
        const namesKey = state.names.join(",");
        if (namesKey !== lastNames) {
          // new names in the settings: as many players as names, when there are enough of them
          if (state.names.length >= MIN_PLAYERS) state.count = state.names.length;
          lastNames = namesKey;
        }
        state.impostorHint = v.impostor_hint !== false;
        state.whiteOn = v.undercover_white !== false;
        const mins = parseInt(String(v.spy_minutes ?? "8"), 10);
        state.spyMinutes = mins >= 1 && mins <= 30 ? mins : 8;
        const lang = typeof v.language === "string" ? v.language : "";
        if ((LANGS as readonly string[]).indexOf(lang) >= 0 && lang !== settingLang) {
          settingLang = lang;
          state.lang = lang as Lang;
        }
        save();
        if (state.mode === "menu" || state.mode === "rules" || state.mode === "count") redraw();
      })
      .catch(report);
  void applySettings();
  const settingsTimer = setInterval(() => {
    if (state.mode === "menu") void applySettings();
  }, 30000);
  // the front's second line alternates between two short hints, each fitting the width
  const hintTimer = setInterval(() => {
    const m: string = state.mode;
    if (m === "menu" || m === "rules" || m === "count" || m === "play" || m === "recall" || m === "pick" || m === "witch" || m === "out") {
      state.hint = !state.hint;
      redraw();
    }
  }, HINT_MS);

  const unbind = listen("input", (event) => {
    if (stopped) return;
    const isShort = "action" in event && event.action === "short";
    const key = event.key;
    if (key !== "encoder" && !isShort) return; // long presses belong to the firmware
    const turn = key === "encoder" ? event.delta : 0;
    switch (state.mode) {
      case "menu":
        if (key === "encoder") {
          state.game = GAMES[wrapN(GAMES.indexOf(state.game) + turn, GAMES.length)]; // one game in Werewolf
          save();
          redraw();
        } else if (key === "ok") {
          state.step = 0;
          go("rules");
        } else if (key === "start") toCount();
        else if (key === "back") quit();
        break;
      case "rules":
        if (key === "encoder") {
          const max = Math.max(0, ruleLines().length - RULE_ROWS);
          state.step = Math.max(0, Math.min(max, state.step + turn));
          redraw();
        } else if (key === "ok") {
          state.lang = LANGS[wrapN(LANGS.indexOf(state.lang) + 1, LANGS.length)];
          state.step = 0;
          save();
          redraw();
        } else if (key === "start") toCount();
        else if (key === "back") go("menu");
        break;
      case "count":
        if (key === "encoder") {
          state.count = Math.max(minPlayers(state.game), Math.min(MAX_PLAYERS, state.count + turn));
          save();
          redraw();
        } else if (key === "start" || key === "ok") startDeal();
        else if (key === "back") go("menu");
        break;
      case "call":
        if (key === "start" || key === "ok") peek(state.turn, "call");
        else if (key === "back") {
          if (state.turn > 0) {
            state.turn--; // someone was skipped: call them again
            redraw();
          } else go("count");
        }
        break;
      case "peek":
        if (key === "ok" || key === "start") donePeek();
        else if (key === "back") {
          clearPeek();
          if (state.backTo === "call") go("call");
          else go(state.backTo);
        }
        break;
      case "play":
        if ((state.game === "undercover" || state.game === "wink") && key !== "back") {
          if (key === "ok") openPick(state.game === "wink" ? "dead" : "vote");
          else if (key === "start" && state.game === "wink") openPick("accuse");
          else if (key === "encoder") {
            state.pick = 0;
            go("recall");
            break;
          }
          if (key !== "start" || state.game === "wink") break;
        }
        if (key === "ok") {
          state.pick = 0;
          go("recall");
        } else if (key === "start") {
          clearConfirm();
          confirmTimer = setTimeout(() => {
            confirmTimer = null;
            if (state.mode === "confirm") go("play");
          }, CONFIRM_MS);
          go("confirm");
        } else if (key === "back") toMenu();
        break;
      case "recall":
        if (key === "encoder") {
          state.pick = wrapN(state.pick + turn, state.count);
          redraw();
        } else if (key === "start" || key === "ok") peek(state.pick, "play");
        else if (key === "back") go("play");
        break;
      case "confirm":
        if (key === "start") {
          clearConfirm();
          clearSpy();
          state.step = 0;
          go("reveal");
        } else if (key === "back" || key === "ok") {
          clearConfirm();
          go("play");
        }
        break;
      case "pick":
        if (key === "encoder") {
          state.sel += turn;
          redraw();
        } else if (key === "ok") confirmPick();
        else if (key === "back") go("play");
        break;
      case "out":
        if (key === "ok" || key === "start") {
          if (state.game === "undercover" && state.roles[state.lastOut] === "white") {
            state.guessRight = false;
            go("guess");
          } else endOrPlay();
        }
        break;
      case "guess":
        if (key === "encoder") {
          state.guessRight = turn > 0; // follows the wheel's direction, however many notches
          redraw();
        } else if (key === "ok") {
          if (state.guessRight) {
            state.winner = "white";
            clearAll();
            go("over");
          } else endOrPlay();
        }
        break;
      case "verdict":
        if (key === "ok" || key === "start") endOrPlay();
        break;
      case "over":
        if (key === "start") {
          state.step = 0;
          go("reveal");
        } else if (key === "ok" || key === "back") toMenu();
        break;
      case "reveal":
        if (key === "start") startDeal();
        else if (key === "ok" || key === "back") toMenu();
        break;
    }
  });
}

main();
