import React, { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import HeroSection from "../sections/hero/HeroSection";
import HeroSilkTransition from "../sections/hero/HeroSilkTransition";
import EndingScene from "../sections/contact/EndingScene";
import About from "../sections/about/About";
import Experience from "../sections/experience/Experience";
import Projects from "../sections/projects/Projects";
import { getShowcaseReturn } from "../sections/projects/projectNavigation";
import Skills from "../sections/skills/Skills";
import Contact from "../sections/contact/Contact";
import Footer from "../layout/Footer/Footer";
const Homepage = () => {
  const location = useLocation();
  const navType = useNavigationType();
  const showcaseReturn = navType === 'POP' ? getShowcaseReturn(location.key) : null;

  useLayoutEffect(() => {
    if (showcaseReturn) {
      window.scrollTo({ top: showcaseReturn.top, behavior: 'instant' });
      document.getElementById('showcase-explore')?.focus({ preventScroll: true });
      return;
    }
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Scroll smoothly to section based on hash (e.g. #about)
    if (location.hash) {
      const section = document.getElementById(location.hash.slice(1));
      if (section) {
        const timer = setTimeout(() => {
          if (location.state?.commandFocus) {
            section.setAttribute('tabindex', '-1');
            section.focus({ preventScroll: true });
          }
          section.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
        }, 60);
        return () => clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
    }
  }, [location, showcaseReturn]);

  return (
    <main id="main-content" tabIndex={-1}>
      {/* Normal-flow sibling of #home — visually taller than Hero via a
          self-cancelling negative margin (see heroSilkTransition.css),
          not position:absolute, so it needs no positioned ancestor and
          can't disturb <main>'s own layout/scroll height. */}
      <HeroSilkTransition />
      <div id="home">
        <HeroSection />
      </div>
      <section id="about">
        <About />
      </section>
      <section id="experience">
        <Experience />
      </section>
      <section id="projects">
        <Projects initialSlug={showcaseReturn?.slug} />
      </section>
      <EndingScene skills={<section id="skills"><Skills /></section>}>
        <section id="contact">
          <Contact />
        </section>
        <Footer />
      </EndingScene>
    </main>
  );
};

export default Homepage;
