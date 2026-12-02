import PhotoRing from "./PhotoRing";
import type { MediaItem } from "@/lib/types";

export default function Intro({ ringPhotos }: { ringPhotos: MediaItem[] }) {
  return (
    <section id="about" className="relative overflow-hidden bg-white pt-[clamp(96px,8vw,116px)] pb-[clamp(72px,8vw,112px)] text-text">
      <div aria-hidden="true" className="mb-[clamp(8px,2vw,24px)] overflow-hidden whitespace-nowrap">
        <div className="inline-flex animate-run">
          {Array.from({ length: 4 }, (_, i) => (
            <span
              key={i}
              className="pr-[0.35em] font-display text-[clamp(6rem,17vw,16rem)] leading-[0.95] font-black text-pale uppercase"
            >
              Cricket fiesta 2K26
            </span>
          ))}
        </div>
      </div>

      <div className="wrap grid grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] items-center gap-[clamp(32px,6vw,88px)] phone:grid-cols-1">
        <div>
          <h2 className="big text-[clamp(3.5rem,7vw,7rem)] text-azure">Where campus meets the industry</h2>
          <p className="mt-[22px] max-w-[58ch] text-[clamp(1.14rem,1.55vw,1.42rem)]">
            The annual six-a-side cricket tournament of the Faculty of Information Technology, University of
            Moratuwa. Undergraduates take on industry giants in a day of friendly rivalry, mini-games, fun
            activities and an after-party celebration.
          </p>
        </div>
        <PhotoRing photos={ringPhotos} />
      </div>
    </section>
  );
}
