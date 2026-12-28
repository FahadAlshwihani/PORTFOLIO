import React, { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();

  useLayoutEffect(() => {
    if (showcaseReturn) {
      window.scrollTo({ top: showcaseReturn.top, behavior: 'instant' });
      document.getElementById('showcase-explore')?.focus({ preventScroll: true });
      return;
    }
    // Scroll smoothly to section based on hash (e.g. #about)
    if (location.hash) {
      const section = document.getElementById(location.hash.slice(1));
      if (section) {
        const timer = setTimeout(() => {
          if (location.state?.commandFocus) {
            section.setAttribute('tabindex', '-1');
            section.focus({ preventScroll: true });
          }
          const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          section.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
        }, 60);
        return () => clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location, showcaseReturn]);

  return (
    <main>
      {/* The site's one semantic <h1> — the visual design has no "big page
          title" moment (Hero is a terminal animation, the name badge on
          Lanyard is a canvas texture, not real text), so there's nowhere
          to add a real H1 without altering the UI. Visually hidden, not
          removed from the accessibility tree or crawlable content —
          see .visually-hidden's own comment for why that's not the same
          as display:none. Every H2 below it (Skills, Projects, and now
          About/Experience/Contact) nests correctly underneath it. */}
      <h1 className="visually-hidden">{t("seo.h1")}</h1>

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
