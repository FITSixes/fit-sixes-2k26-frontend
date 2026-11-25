"use client";

import { useRef } from "react";
import { useNearViewport } from "@/lib/hooks";

export default function Cta() {
  const ref = useRef<HTMLElement>(null);
  // Fetch the background photo shortly before the section scrolls into view.
  const near = useNearViewport(ref);

  return (
    <section
      ref={ref}
      id="register"
      className="bg-sea bg-cover bg-[center_30%] py-[clamp(60px,8vw,104px)] text-center text-white"
      style={{
        backgroundImage: `linear-gradient(rgba(11,127,209,0.66), rgba(11,127,209,0.76))${
          near ? ", url(/images/players-setting-the-field.webp)" : ""
        }`,
        backgroundBlendMode: "normal, luminosity",
      }}
    >
      <div className="wrap">
        <h2 className="big text-[clamp(4.2rem,13vw,13rem)]">Bring your squad</h2>
        <a
          href="#register"
          className="mt-[22px] inline-flex min-h-[54px] -skew-x-12 items-center bg-white px-[30px] py-3 text-[1.12rem] font-bold text-azure"
        >
          Register your team
        </a>
      </div>
    </section>
  );
}
