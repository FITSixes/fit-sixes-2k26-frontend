import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Intro from "@/components/Intro";
import Stats from "@/components/Stats";
import Gallery from "@/components/Gallery";
import Winners from "@/components/Winners";
import Partners from "@/components/Partners";
import Cta from "@/components/Cta";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="home">
        <Hero />
        <Intro />
        <Stats />
        <Gallery />
        <Winners />
        <Partners />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
