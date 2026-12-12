import * as Slider from "@radix-ui/react-slider";
import { ChevronDown, Download, Pause, Play, Shuffle } from "lucide-react";
import { PALETTES, seedHex } from "@/lib/palettes";
import { cn } from "@/lib/cn";

type StudioDockProps = {
  seed: number;
  speed: number;
  trail: number;
  paletteId: string;
  paused: boolean;
  open: boolean;
  exported: boolean;
  onSpeed: (value: number) => void;
  onTrail: (value: number) => void;
  onPalette: (id: string) => void;
  onSeed: () => void;
  onTogglePause: () => void;
  onExport: () => void;
  onToggleOpen: () => void;
};

function Field({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted">{label}</span>
        <span className="font-mono text-xs text-fg tabular-nums">{value.toFixed(2)}</span>
      </div>
      <Slider.Root
        className="relative flex h-11 touch-none items-center select-none"
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(next) => {
          const n = next[0];
          if (typeof n === "number") onChange(n);
        }}
        aria-label={label}
      >
        <Slider.Track className="relative h-1 grow rounded-full bg-surface-2">
          <Slider.Range className="absolute h-full rounded-full bg-fg" />
        </Slider.Track>
        <Slider.Thumb className="block size-5 rounded-full border border-border bg-fg shadow-none outline-none focus-visible:ring-2 focus-visible:ring-fg/40" />
      </Slider.Root>
    </div>
  );
}

function IconSwap({ paused }: { paused: boolean }) {
  return (
    <span className="relative size-4">
      <Play
        aria-hidden
        className={cn(
          "absolute inset-0 size-4 transition-[opacity,filter,scale] duration-200 ease-out-smooth",
          paused ? "scale-100 opacity-100 blur-none" : "scale-[0.25] opacity-0 blur-[4px]",
        )}
      />
      <Pause
        aria-hidden
        className={cn(
          "absolute inset-0 size-4 transition-[opacity,filter,scale] duration-200 ease-out-smooth",
          paused ? "scale-[0.25] opacity-0 blur-[4px]" : "scale-100 opacity-100 blur-none",
        )}
      />
    </span>
  );
}

export function StudioDock({
  seed,
  speed,
  trail,
  paletteId,
  paused,
  open,
  exported,
  onSpeed,
  onTrail,
  onPalette,
  onSeed,
  onTogglePause,
  onExport,
  onToggleOpen,
}: StudioDockProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-3"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <section className="pointer-events-auto w-full max-w-lg rounded-xl border border-border bg-surface/95 p-4 text-fg shadow-dock">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-lg leading-tight">流痕</h1>
            <p className="font-mono text-xs text-muted tabular-nums">种子 {seedHex(seed)}</p>
          </div>
          <button
            type="button"
            className="flex size-11 items-center justify-center rounded-md border border-border text-fg transition-transform duration-150 ease-out outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-fg/40 active:scale-[0.96]"
            aria-expanded={open}
            aria-label={open ? "收起控制" : "展开控制"}
            onClick={onToggleOpen}
          >
            <ChevronDown
              className={cn(
                "size-5 transition-transform duration-200 ease-out-smooth",
                open && "rotate-180",
              )}
            />
          </button>
        </div>

        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out-smooth",
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col gap-4 pt-4">
              <Field label="速度" value={speed} min={0.2} max={2.6} step={0.01} onChange={onSpeed} />
              <Field label="轨迹" value={trail} min={0} max={1} step={0.01} onChange={onTrail} />
              <div className="flex flex-col gap-2">
                <span className="text-sm text-muted">配色</span>
                <div className="grid grid-cols-5 gap-2" role="listbox" aria-label="配色">
                  {PALETTES.map((palette) => {
                    const selected = palette.id === paletteId;
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => onPalette(palette.id)}
                        className={cn(
                          "flex h-14 flex-col items-center justify-center gap-1 rounded-md border text-xs transition-transform duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-fg/40 active:scale-[0.96]",
                          selected
                            ? "border-fg bg-surface-2 text-fg"
                            : "border-border text-muted hover:bg-surface-2",
                        )}
                      >
                        <span className="flex gap-0.5" aria-hidden>
                          {palette.stops.slice(0, 3).map((stop) => (
                            <span
                              key={stop.join("-")}
                              className="size-2 rounded-full"
                              style={{ backgroundColor: `rgb(${stop[0]},${stop[1]},${stop[2]})` }}
                            />
                          ))}
                        </span>
                        {palette.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs text-subtle">拖动画布可搅动流场。空格暂停。</p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onSeed}
            className="flex h-11 items-center justify-center gap-1.5 rounded-md border border-border text-sm text-fg transition-transform duration-150 ease-out outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-fg/40 active:scale-[0.96]"
          >
            <Shuffle className="size-4" aria-hidden />
            新种子
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={paused}
            className="flex h-11 items-center justify-center gap-1.5 rounded-md border border-border text-sm text-fg transition-transform duration-150 ease-out outline-none hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-fg/40 active:scale-[0.96]"
          >
            <IconSwap paused={paused} />
            {paused ? "继续" : "暂停"}
          </button>
          <button
            type="button"
            onClick={onExport}
            className="flex h-11 items-center justify-center gap-1.5 rounded-md bg-accent text-sm font-medium text-accent-fg transition-transform duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-fg/40 active:scale-[0.96]"
          >
            <Download className="size-4" aria-hidden />
            {exported ? "已保存" : "导出"}
          </button>
        </div>
      </section>
    </div>
  );
}
