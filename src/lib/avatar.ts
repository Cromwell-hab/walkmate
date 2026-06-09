import type { Character, ImageMood } from "../types";

const expressions: Record<ImageMood, { eyes: string; mouth: string; extra: string }> = {
  idle: {
    eyes: '<circle cx="78" cy="92" r="6" fill="#222834"/><circle cx="142" cy="92" r="6" fill="#222834"/>',
    mouth: '<path d="M101 117 Q110 124 119 117" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round"/>',
    extra: "",
  },
  walking: {
    eyes: '<path d="M70 92 Q78 84 86 92" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round"/><path d="M134 92 Q142 84 150 92" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round"/>',
    mouth: '<path d="M99 115 Q110 128 121 115" fill="#ff889b" stroke="#222834" stroke-width="4" stroke-linejoin="round"/>',
    extra: '<path d="M45 64 L32 52 M175 64 L188 52" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>',
  },
  active: {
    eyes: '<path d="M70 92 Q78 83 86 92" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round"/><path d="M134 92 Q142 83 150 92" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round"/>',
    mouth: '<path d="M97 113 Q110 132 123 113" fill="#ff889b" stroke="#222834" stroke-width="4" stroke-linejoin="round"/>',
    extra: '<path d="M35 70 L22 66 M185 70 L198 66 M43 46 L34 35 M177 46 L186 35" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>',
  },
  goal: {
    eyes: '<path d="M69 91 L77 86 L85 91" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M135 91 L143 86 L151 91" fill="none" stroke="#222834" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    mouth: '<path d="M95 112 Q110 134 125 112" fill="#ff889b" stroke="#222834" stroke-width="4" stroke-linejoin="round"/>',
    extra: '<path d="M39 39 L43 49 L54 51 L45 58 L47 69 L39 63 L30 69 L33 58 L24 51 L35 49 Z M181 35 L185 45 L196 47 L187 54 L189 65 L181 59 L172 65 L175 54 L166 47 L177 45 Z" fill="#fff3a5"/>',
  },
};

export function createAvatar(accent: string, mood: ImageMood) {
  const face = expressions[mood];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${accent}"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs>
    <circle cx="110" cy="110" r="94" fill="url(#g)" opacity=".22"/>
    ${face.extra}
    <path d="M63 70 Q60 35 86 48 Q110 36 134 48 Q160 35 157 70" fill="${accent}" stroke="#222834" stroke-width="6" stroke-linejoin="round"/>
    <rect x="47" y="54" width="126" height="122" rx="58" fill="#fffaf3" stroke="#222834" stroke-width="6"/>
    <path d="M61 70 Q79 48 110 57 Q141 48 159 70" fill="${accent}" opacity=".78"/>
    ${face.eyes}
    ${face.mouth}
    <circle cx="69" cy="111" r="9" fill="#ffb9bf" opacity=".65"/><circle cx="151" cy="111" r="9" fill="#ffb9bf" opacity=".65"/>
    <path d="M76 173 L67 198 M144 173 L153 198" stroke="#222834" stroke-width="7" stroke-linecap="round"/>
    <path d="M48 133 L25 150 M172 133 L195 150" stroke="#222834" stroke-width="7" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function makeCharacter(id: string, name: string, accent: string, lines: Character["dialogues"]): Character {
  return {
    id,
    name,
    accent,
    images: {
      idle: createAvatar(accent, "idle"),
      walking: createAvatar(accent, "walking"),
      active: createAvatar(accent, "active"),
      goal: createAvatar(accent, "goal"),
    },
    dialogues: lines,
  };
}

export const defaultCharacters: Character[] = [
  makeCharacter("lumi", "루미", "#c7b9ff", {
    start: "오늘의 산책, 같이 시작해 볼까?",
    walking: "좋아! 우리 리듬이 딱 맞아.",
    active: "페이스가 아주 좋은걸? 이대로 가자!",
    goal: "목표 달성! 오늘도 정말 멋졌어.",
    inactive: "잠시 쉬는 중이야? 천천히 다시 가자.",
  }),
  makeCharacter("mori", "모리", "#a8e6b1", {
    start: "바깥 공기가 우리를 기다리고 있어.",
    walking: "한 걸음마다 기분이 맑아지는 중!",
    active: "오늘 에너지 정말 좋은데?",
    goal: "해냈다! 나도 덩달아 신나!",
    inactive: "쉬어 가도 괜찮아. 준비되면 알려줘.",
  }),
  makeCharacter("podo", "포도", "#ffbc9f", {
    start: "신발 끈 묶었지? 출발!",
    walking: "왼발, 오른발, 아주 좋아!",
    active: "이 속도라면 어디든 갈 수 있겠어.",
    goal: "짜잔! 오늘의 목표를 완성했어!",
    inactive: "물 한 잔 마시고 다시 걸어볼까?",
  }),
];
