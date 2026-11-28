import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center bg-[linear-gradient(180deg,#020b1b_0%,#05203f_55%,#0a4476_100%)] px-6 py-16 text-center text-white">
      <div className="max-w-lg rounded-2xl border border-ice/25 bg-deep/75 p-8 shadow-[0_24px_60px_rgba(2,11,27,0.5)] backdrop-blur-sm">
        <p className="font-display text-7xl leading-none font-black text-sky">404</p>
        <h1 className="big mt-2 text-[clamp(2.4rem,6vw,4rem)] text-white">
          Clean bowled
        </h1>
        <p className="mt-3 text-ice/90">
          The page you are looking for could not be found or has been moved.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[46px] -skew-x-12 items-center bg-white px-6 py-2.5 font-bold text-azure transition-colors hover:bg-ice"
          >
            Back to home
          </Link>
          <Link
            href="/how-to-register"
            className="inline-flex min-h-[46px] -skew-x-12 items-center border border-white/60 bg-night/40 px-6 py-2.5 font-bold text-white transition-colors hover:bg-white/15"
          >
            How to register
          </Link>
        </div>
      </div>
    </main>
  );
}
