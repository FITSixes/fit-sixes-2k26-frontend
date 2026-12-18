"use client";

import { useEffect, useRef, useState } from "react";
import type { GroupDrawState } from "@/lib/types";
import {
  KnockoutFinals,
  KnockoutGroups,
} from "@/components/admin/KnockoutBracket";

const IMAGE_WIDTH = 2000;
/** Each pixel of the layout becomes 2 × 2 pixels in the file: 4000 px wide. */
const PIXEL_RATIO = 2;
const FILE_NAME = "fit-sixes-2k26-mens-knockout-draw.png";

/** Saves the men's knockout draw as a high resolution PNG. It only reads the draw. */
export function DownloadDrawImage({
  state,
  className,
}: {
  state: GroupDrawState;
  className: string;
}) {
  const imageRef = useRef<HTMLDivElement>(null);
  const [isMaking, setIsMaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isMaking) return;
    let cancelled = false;

    const makeImage = async () => {
      try {
        const node = imageRef.current;
        if (!node) return;
        await document.fonts.ready;
        const { toPng } = await import("html-to-image");
        const dataUrl = await toPng(node, {
          pixelRatio: PIXEL_RATIO,
          width: IMAGE_WIDTH,
          cacheBust: true,
        });
        if (cancelled) return;
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = FILE_NAME;
        link.click();
      } catch {
        if (!cancelled) setError("The image could not be made. Try again.");
      } finally {
        if (!cancelled) setIsMaking(false);
      }
    };

    void makeImage();
    return () => {
      cancelled = true;
    };
  }, [isMaking]);

  return (
    <>
      <button
        type="button"
        disabled={isMaking}
        onClick={() => {
          setError(null);
          setIsMaking(true);
        }}
        className={className}
      >
        {isMaking ? "Making image..." : "Download image"}
      </button>
      {error && (
        <span role="alert" className="text-sm font-semibold text-rose-300">
          {error}
        </span>
      )}

      {/* Drawn off screen only while the image is made, at a fixed width so the file looks the same on every screen. */}
      {isMaking && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-[-10000px]"
        >
          <div
            ref={imageRef}
            style={{ width: IMAGE_WIDTH }}
            className="space-y-6 bg-night bg-[radial-gradient(circle_at_30%_0%,#0c5fa8_0%,#072a52_38%,#04162e_75%)] p-10 text-white"
          >
            <div className="flex items-end justify-between gap-6">
              <div>
                <p className="text-lg font-semibold text-ice">FIT Sixes 2K26</p>
                <p className="big text-6xl">Men&apos;s Knockout Draw</p>
              </div>
              <p className="text-lg text-ice">
                {state.drawn.length} teams · 4 grounds
              </p>
            </div>
            <KnockoutGroups
              state={state}
              highlightPlace={null}
              disabled
              onUndo={() => undefined}
              showUndo={false}
            />
            <KnockoutFinals />
          </div>
        </div>
      )}
    </>
  );
}
