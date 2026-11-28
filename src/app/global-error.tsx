"use client";

import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="en">
      <body className="m-0 grid min-h-svh place-items-center bg-[#04162e] px-6 py-16 font-sans text-white">
        <div className="max-w-md rounded-2xl border border-[#58c7f7]/30 bg-[#072a52] p-8 text-center shadow-2xl">
          <h1 className="m-0 text-3xl font-extrabold uppercase tracking-tight">
            Something went wrong
          </h1>
          <p className="mt-3 text-sm text-[#c9f1ff]">
            A critical application error occurred. Please try reloading this
            view.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center border-0 bg-white px-6 py-2.5 text-sm font-bold text-[#0b7fd1]"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
