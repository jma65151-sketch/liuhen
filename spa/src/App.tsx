import { useCallback, useEffect, useRef, useState } from "react";
import { FlowCanvas } from "@/components/flow-canvas";
import { StudioDock } from "@/components/studio-dock";
import { getPalette, randomSeed } from "@/lib/palettes";

const STORAGE_KEY = "liuhen.v1";
const DEFAULT_SEED = 0x51c0de17;

export function App() {
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [speed, setSpeed] = useState(0.92);
  const [trail, setTrail] = useState(0.82);
  const [paletteId, setPaletteId] = useState(getPalette("tide").id);
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(true);
  const [ready, setReady] = useState(false);
  const [exported, setExported] = useState(false);
  const exportFn = useRef<(() => void) | null>(null);
  const exportTimer = useRef(0);

  const registerExport = useCallback((fn: (() => void) | null) => {
    exportFn.current = fn;
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          speed?: number;
          trail?: number;
          paletteId?: string;
          open?: boolean;
        };
        if (typeof saved.speed === "number") setSpeed(Math.min(2.6, Math.max(0.2, saved.speed)));
        if (typeof saved.trail === "number") setTrail(Math.min(1, Math.max(0, saved.trail)));
        if (typeof saved.paletteId === "string") setPaletteId(getPalette(saved.paletteId).id);
        if (typeof saved.open === "boolean") setOpen(saved.open);
      }
    } catch {
      // ignore unreadable settings
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ speed, trail, paletteId, open })); } catch { /* file:// opaque origin */ }
  }, [ready, speed, trail, paletteId, open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("button, a, input, [role='slider'], [role='option']")
      ) {
        return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        setPaused((value) => !value);
      } else if (event.key === "r" || event.key === "R") {
        setSeed(randomSeed());
      } else if (event.key === "e" || event.key === "E") {
        exportFn.current?.();
        flashExported();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function flashExported() {
    setExported(true);
    window.clearTimeout(exportTimer.current);
    exportTimer.current = window.setTimeout(() => setExported(false), 1400);
  }

  return (
    <main className="fixed inset-0 overflow-hidden bg-bg text-fg">
      <FlowCanvas
        seed={seed}
        paletteId={paletteId}
        speed={speed}
        trail={trail}
        paused={paused}
        registerExport={registerExport}
      />
      <StudioDock
        seed={seed}
        speed={speed}
        trail={trail}
        paletteId={paletteId}
        paused={paused}
        open={open}
        exported={exported}
        onSpeed={setSpeed}
        onTrail={setTrail}
        onPalette={setPaletteId}
        onSeed={() => setSeed(randomSeed())}
        onTogglePause={() => setPaused((value) => !value)}
        onExport={() => {
          exportFn.current?.();
          flashExported();
        }}
        onToggleOpen={() => setOpen((value) => !value)}
      />
    </main>
  );
}
