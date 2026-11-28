"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-svh place-items-center bg-pale px-6 py-16 text-center text-text">
      <div className="max-w-lg rounded-2xl border border-azure/25 bg-white p-8 shadow-[0_20px_48px_rgba(11,127,209,0.16)]">
        <p className="font-display text-sm font-extrabold tracking-widest text-azure uppercase">
          Unexpected error
        </p>
        <h1 className="big mt-2 text-[clamp(2.4rem,6vw,3.8rem)] text-text">
          Something went wrong
        </h1>
        <p className="mt-3 text-slate">
          We hit an unexpected snag while loading this page. You can try again
          or return to the home page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex min-h-[46px] -skew-x-12 items-center bg-azure px-6 py-2.5 font-bold text-white transition-colors hover:bg-text"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[46px] -skew-x-12 items-center border border-azure bg-white px-6 py-2.5 font-bold text-azure transition-colors hover:bg-pale"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
