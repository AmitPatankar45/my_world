export function LoadingSanctuary() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-obsidian">
      <div className="animate-sanctuary-pulse h-14 w-14 rounded-full border border-amberGlow/45 bg-amberGlow/10 shadow-glow flex items-center justify-center">
        <div className="h-2.5 w-2.5 rounded-full bg-amberGlow" />
      </div>
      <p className="mt-6 font-serif text-2xl font-light tracking-wide text-parchment">
        Opening Your World…
      </p>
      <p className="mt-2 text-[11px] uppercase tracking-[0.28em] text-sand/65">
        Gathering photographs & stories
      </p>
    </div>
  );
}
