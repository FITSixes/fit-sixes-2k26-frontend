import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Intro from "@/components/Intro";
import Stats from "@/components/Stats";
import Gallery from "@/components/Gallery";
import Winners from "@/components/Winners";
import Partners from "@/components/Partners";
import Cta from "@/components/Cta";
import Footer from "@/components/Footer";
import { fetchLandingData } from "@/lib/api";

export default async function Home() {
  const { eventConfig, stats, gallery, ringPhotos, winners, partners } =
    await fetchLandingData();

  return (
    <>
      <Nav />
      <main id="home">
        <Hero
          eventStartAt={eventConfig.eventStartAt}
          heroBadgeText={eventConfig.heroBadgeText}
        />
        <Intro ringPhotos={ringPhotos} />
        <Stats stats={stats} />
        <Gallery gallery={gallery} />
        <Winners winners={winners} />
        <Partners
          partners={partners}
          partnerSectionLabel={eventConfig.partnerSectionLabel}
        />
        <Cta
          teamCounts={eventConfig.teamCounts}
          divisions={eventConfig.divisionsConfig}
        />
      </main>
      <Footer eventConfig={eventConfig} />
    </>
  );
}
