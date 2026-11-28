export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading FIT Sixes"
      className="grid min-h-svh place-items-center bg-pale px-6 py-16 text-center text-text"
    >
      <div className="flex flex-col items-center gap-4">
        <div
          aria-hidden="true"
          className="size-12 animate-spin rounded-full border-4 border-azure/25 border-t-azure"
        />
        <p className="font-display text-2xl font-extrabold tracking-wide text-azure uppercase">
          Loading FIT Sixes...
        </p>
      </div>
    </main>
  );
}
