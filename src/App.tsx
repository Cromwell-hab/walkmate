import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  ChevronDown,
  CirclePause,
  CirclePlay,
  Clock3,
  Edit3,
  Flame,
  Footprints,
  Gauge,
  ImagePlus,
  MapPin,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createAvatar } from "./lib/avatar";
import { localDateKey } from "./lib/date";
import { useWalkStore } from "./store/useWalkStore";
import type { Character, CharacterMood, ImageMood } from "./types";

const koreanDays = ["일", "월", "화", "수", "목", "금", "토"];

function number(value: number) {
  return new Intl.NumberFormat("ko-KR").format(Math.round(value));
}

function time(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function moodLabel(mood: CharacterMood) {
  return {
    idle: "산책 준비 중",
    walking: "기분 좋게 걷는 중",
    active: "에너지 최고조",
    goal: "오늘 목표 달성",
    inactive: "잠시 쉬는 중",
  }[mood];
}

function useMood(steps: number, goal: number, lastMovementAt: number | null): CharacterMood {
  if (steps >= goal) return "goal";
  if (lastMovementAt && Date.now() - lastMovementAt >= 30 * 60 * 1000) return "inactive";
  if (steps >= 1000) return "active";
  if (steps >= 100) return "walking";
  return "idle";
}

function App() {
  const store = useWalkStore();
  const [showSettings, setShowSettings] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorCharacter, setEditorCharacter] = useState<Character | null>(null);
  const [sensorMessage, setSensorMessage] = useState("센서 대기 중");

  const distance = (store.steps * store.strideCm) / 100000;
  const remaining = Math.max(0, store.goal - store.steps);
  const calories = distance * store.weightKg * 0.72;
  const averageSpeed = store.activeSeconds > 0 ? distance / (store.activeSeconds / 3600) : 0;
  const progress = Math.min(100, (store.steps / store.goal) * 100);
  const mood = useMood(store.steps, store.goal, store.lastMovementAt);
  const character = store.characters.find((item) => item.id === store.selectedCharacterId) ?? store.characters[0];
  const visualMood: ImageMood = mood === "inactive" ? "idle" : mood;
  const dialogue =
    mood === "idle"
      ? character.dialogues.start
      : mood === "walking"
        ? character.dialogues.walking
        : character.dialogues[mood];

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = localDateKey(date);
      const saved = store.records[key];
      return {
        label: koreanDays[date.getDay()],
        steps: key === store.currentDate ? store.steps : saved?.steps ?? 0,
        goal: store.goal,
      };
    });
  }, [store.currentDate, store.goal, store.records, store.steps]);

  useEffect(() => {
    store.ensureToday();
  }, []);

  useEffect(() => {
    if (!store.isTracking) return;
    const interval = window.setInterval(() => useWalkStore.getState().tick(), 1000);
    return () => window.clearInterval(interval);
  }, [store.isTracking]);

  useEffect(() => {
    if (!store.isTracking || !("DeviceMotionEvent" in window)) return;

    let lastPeak = 0;
    const handleMotion = (event: DeviceMotionEvent) => {
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration) return;
      const magnitude = Math.sqrt(
        (acceleration.x ?? 0) ** 2 + (acceleration.y ?? 0) ** 2 + (acceleration.z ?? 0) ** 2,
      );
      const now = Date.now();
      if (magnitude > 12.2 && now - lastPeak > 340) {
        lastPeak = now;
        useWalkStore.getState().recordSteps(1);
      }
    };

    window.addEventListener("devicemotion", handleMotion);
    setSensorMessage("움직임 센서 연결됨");
    return () => window.removeEventListener("devicemotion", handleMotion);
  }, [store.isTracking]);

  async function handleStart() {
    try {
      const motion = DeviceMotionEvent as typeof DeviceMotionEvent & {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (typeof motion.requestPermission === "function") {
        const result = await motion.requestPermission();
        setSensorMessage(result === "granted" ? "움직임 센서 연결됨" : "센서 권한이 필요해요");
      } else {
        setSensorMessage("움직임 기록 중");
      }
    } catch {
      setSensorMessage("수동 걸음으로 기록 가능");
    }
    store.start();
  }

  function openCreate() {
    const accent = "#9fd9c4";
    setEditorCharacter({
      id: crypto.randomUUID(),
      name: "",
      accent,
      images: {
        idle: createAvatar(accent, "idle"),
        walking: createAvatar(accent, "walking"),
        active: createAvatar(accent, "active"),
        goal: createAvatar(accent, "goal"),
      },
      dialogues: {
        start: "오늘도 함께 걸어볼까?",
        walking: "좋아! 계속 가자!",
        active: "페이스가 아주 좋은걸?",
        goal: "목표 달성! 정말 대단해!",
        inactive: "잠시 쉬는 중이야?",
      },
    });
    setEditorOpen(true);
  }

  function openEdit() {
    setEditorCharacter(structuredClone(character));
    setEditorOpen(true);
  }

  function removeCharacter() {
    if (store.characters.length <= 1) {
      window.alert("캐릭터는 최소 한 명이 필요해요.");
      return;
    }
    if (window.confirm(`${character.name} 캐릭터를 삭제할까요?`)) {
      store.deleteCharacter(character.id);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Footprints size={22} strokeWidth={2.5} />
          </div>
          <div>
            <strong>WalkMate</strong>
            <span>매일 한 걸음, 함께</span>
          </div>
        </div>
        <div className="top-actions">
          <div className={`sensor-pill ${store.isTracking ? "live" : ""}`}>
            <span className="sensor-dot" />
            {store.isTracking ? sensorMessage : "기록 준비 완료"}
          </div>
          <button className="icon-button" onClick={() => setShowSettings((value) => !value)} aria-label="설정">
            <Settings2 size={20} />
          </button>
        </div>
      </header>

      <main className="dashboard">
        <section className="data-column">
          <div className="greeting-row">
            <div>
              <span className="eyebrow">오늘의 산책</span>
              <h1>가볍게, 나답게 걸어요.</h1>
            </div>
            <div className="date-chip">
              {new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "short" }).format(new Date())}
            </div>
          </div>

          <section className="step-hero">
            <div className="hero-copy">
              <div className="section-kicker">
                <Activity size={16} />
                오늘 걸음
              </div>
              <div className="step-count">
                {number(store.steps)}
                <span>걸음</span>
              </div>
              <p>
                목표까지 <strong>{number(remaining)}걸음</strong> 남았어요
              </p>
              <div className="progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
              <div className="progress-labels">
                <span>{Math.round(progress)}% 달성</span>
                <span>{number(store.goal)}</span>
              </div>
            </div>
            <div className="progress-orbit" style={{ "--progress": `${progress * 3.6}deg` } as React.CSSProperties}>
              <div className="orbit-center">
                <Footprints size={34} />
                <strong>{Math.round(progress)}%</strong>
                <span>오늘 목표</span>
              </div>
            </div>
            <div className="hero-spark spark-one"><Sparkles size={20} /></div>
            <div className="hero-spark spark-two"><Sparkles size={14} /></div>
          </section>

          <section className="metric-grid">
            <MetricCard icon={<MapPin size={19} />} label="걸은 거리" value={distance.toFixed(2)} unit="km" tone="mint" />
            <MetricCard icon={<Gauge size={19} />} label="현재 속도" value={store.currentSpeed.toFixed(1)} unit="km/h" tone="purple" />
            <MetricCard icon={<Zap size={19} />} label="평균 속도" value={averageSpeed.toFixed(1)} unit="km/h" tone="yellow" />
            <MetricCard icon={<Flame size={19} />} label="소모 칼로리" value={number(calories)} unit="kcal" tone="coral" />
          </section>

          <section className="controls-card">
            <div className="control-main">
              <button className={`start-button ${store.isTracking ? "pause" : ""}`} onClick={store.isTracking ? store.pause : handleStart}>
                {store.isTracking ? <CirclePause size={24} /> : <CirclePlay size={24} />}
                <span>
                  <strong>{store.isTracking ? "일시정지" : "산책 시작"}</strong>
                  <small>{store.isTracking ? "기록을 잠시 멈춰요" : "걸음 기록을 시작해요"}</small>
                </span>
              </button>
              <button className="secondary-control" onClick={() => store.recordSteps(100)}>
                <Plus size={18} />
                테스트 +100
              </button>
              <button className="secondary-control reset" onClick={store.resetToday}>
                <RotateCcw size={18} />
                초기화
              </button>
            </div>
            <div className="session-info">
              <Clock3 size={18} />
              <span>활동 시간</span>
              <strong>{time(store.activeSeconds)}</strong>
            </div>
            {showSettings && (
              <div className="quick-settings">
                <label>
                  <span>보폭</span>
                  <div><input type="range" min="40" max="100" value={store.strideCm} onChange={(event) => store.setStride(Number(event.target.value))} /><strong>{store.strideCm} cm</strong></div>
                </label>
                <label>
                  <span>오늘 목표</span>
                  <div><input type="range" min="1000" max="20000" step="500" value={store.goal} onChange={(event) => store.setGoal(Number(event.target.value))} /><strong>{number(store.goal)} 걸음</strong></div>
                </label>
              </div>
            )}
          </section>

          <section className="chart-card">
            <div className="card-heading">
              <div>
                <span className="eyebrow">최근 7일</span>
                <h2>나의 걸음 리듬</h2>
              </div>
              <div className="chart-summary"><Trophy size={17} /> 누적 {number(store.totalSteps)}걸음</div>
            </div>
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyData} margin={{ top: 10, right: 6, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="stepsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a999f7" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#a999f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#ececf0" strokeDasharray="4 4" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#888b95", fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#aaaeb7", fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#b7a9fb", strokeDasharray: "3 3" }} />
                  <Area type="monotone" dataKey="steps" stroke="#8875eb" strokeWidth={3} fill="url(#stepsGradient)" activeDot={{ r: 5, fill: "#8875eb", stroke: "#fff", strokeWidth: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </section>

        <aside className="character-column">
          <section className={`character-stage mood-${mood}`} style={{ "--accent": character.accent } as React.CSSProperties}>
            <div className="stage-top">
              <div className="state-badge"><span />{moodLabel(mood)}</div>
              <button className="stage-menu" aria-label="캐릭터 메뉴"><MoreHorizontal size={21} /></button>
            </div>
            <div className="speech-bubble">
              <span>“</span>
              <p>{dialogue}</p>
            </div>
            <div className="character-visual">
              <div className="halo halo-one" />
              <div className="halo halo-two" />
              <img src={character.images[visualMood]} alt={`${character.name} ${moodLabel(mood)}`} />
              <div className="ground-shadow" />
            </div>
            <div className="character-name">
              <div>
                <span>나의 워킹 메이트</span>
                <h2>{character.name}</h2>
              </div>
              <div className="mood-icon"><Sparkles size={20} /></div>
            </div>
          </section>

          <section className="roster-card">
            <div className="card-heading compact">
              <div>
                <span className="eyebrow">캐릭터</span>
                <h2>함께 걸을 친구</h2>
              </div>
              <button className="add-character" onClick={openCreate}><Plus size={17} /> 추가</button>
            </div>
            <div className="character-list">
              {store.characters.map((item) => (
                <button
                  key={item.id}
                  className={`character-chip ${item.id === character.id ? "selected" : ""}`}
                  onClick={() => store.selectCharacter(item.id)}
                >
                  <img src={item.images.idle} alt="" />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
            <div className="character-actions">
              <button onClick={openEdit}><Edit3 size={16} /> 캐릭터 수정</button>
              <button className="danger" onClick={removeCharacter}><Trash2 size={16} /> 삭제</button>
            </div>
          </section>

          <section className="tip-card">
            <div className="tip-icon"><Target size={19} /></div>
            <div>
              <strong>작은 목표부터 시작해요</strong>
              <p>매일 1,000걸음씩 늘리면 부담 없이 걷기 습관을 만들 수 있어요.</p>
            </div>
          </section>
        </aside>
      </main>

      {editorOpen && editorCharacter && (
        <CharacterEditor
          character={editorCharacter}
          onChange={setEditorCharacter}
          onClose={() => setEditorOpen(false)}
          onSave={() => {
            if (!editorCharacter.name.trim()) return;
            store.upsertCharacter({ ...editorCharacter, name: editorCharacter.name.trim() });
            setEditorOpen(false);
          }}
        />
      )}
    </div>
  );
}

function MetricCard({ icon, label, value, unit, tone }: { icon: React.ReactNode; label: string; value: string; unit: string; tone: string }) {
  return (
    <article className={`metric-card ${tone}`}>
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <div><strong>{value}</strong><small>{unit}</small></div>
    </article>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><span>{label}요일</span><strong>{number(payload[0].value)} 걸음</strong></div>;
}

function CharacterEditor({
  character,
  onChange,
  onClose,
  onSave,
}: {
  character: Character;
  onChange: (character: Character) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const imageMoods: Array<{ key: ImageMood; label: string }> = [
    { key: "idle", label: "기본" },
    { key: "walking", label: "걷는 중" },
    { key: "active", label: "활동 중" },
    { key: "goal", label: "목표 달성" },
  ];
  const dialogueFields: Array<{ key: keyof Character["dialogues"]; label: string }> = [
    { key: "start", label: "시작" },
    { key: "walking", label: "걷는 중" },
    { key: "active", label: "활동 중" },
    { key: "goal", label: "목표 달성" },
    { key: "inactive", label: "장시간 미활동" },
  ];

  function uploadImage(mood: ImageMood, file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...character, images: { ...character.images, [mood]: reader.result } });
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="editor-modal" onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">Walking mate</span>
            <h2>캐릭터 꾸미기</h2>
          </div>
          <button className="icon-button" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="editor-scroll">
          <label className="field">
            <span>캐릭터 이름</span>
            <input value={character.name} maxLength={20} placeholder="함께 걸을 친구의 이름" onChange={(event) => onChange({ ...character, name: event.target.value })} />
          </label>
          <div className="field">
            <span>상태별 이미지</span>
            <div className="image-upload-grid">
              {imageMoods.map((item) => (
                <label className="image-upload" key={item.key}>
                  <img src={character.images[item.key]} alt="" />
                  <div><ImagePlus size={15} /><span>{item.label}</span></div>
                  <input type="file" accept="image/*" onChange={(event) => uploadImage(item.key, event.target.files?.[0])} />
                </label>
              ))}
            </div>
          </div>
          <div className="field">
            <span>상태별 대사</span>
            <div className="dialogue-grid">
              {dialogueFields.map((item) => (
                <label key={item.key}>
                  <span>{item.label}</span>
                  <input
                    value={character.dialogues[item.key]}
                    onChange={(event) => onChange({ ...character, dialogues: { ...character.dialogues, [item.key]: event.target.value } })}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="modal-actions">
          <button className="cancel-button" onClick={onClose}>취소</button>
          <button className="save-button" disabled={!character.name.trim()} onClick={onSave}>저장하고 함께 걷기</button>
        </div>
      </div>
    </div>
  );
}

export default App;
