import ArabicDisplay from '../../i18n/ArabicDisplay';
import { useTranslation } from 'react-i18next';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { heroPaths, sectionDestination, sectionFocus } from '../../components/commands/commandRegistry';
import Lanyard from '../../components/ui/Lanyard/Lanyard';
import PixelArrow from '../../components/ui/PixelAction/PixelArrow';
import { openToOpportunities } from '../../app/professionalProfile';
import './HeroSection.css';

export default function HeroSection() {
  const { t } = useTranslation();
  const hero = useRef(null);
  const frame = useRef(null);
  return <section ref={hero} className="identity-hero" aria-labelledby="hero-name">
    <div ref={frame} className="identity-hero-stage">
      <Lanyard
        frontImage="/ME.jpeg"
        frontImagePosition={[0.44, 0.22]}
        frontImageScale={1.06}
        imageFit="cover"
        orientation="portrait"
        finish="satin"
        cornerRadius={0.3}
        cardColor="#ffffff"
        anchor="center"
        interactionRef={hero}
        frameRef={frame}
        strapColor="#1a1a1a"
        strapLength={0.58}
        strapWidth={0.46}
        metal="graphite"
        gravity={1}
        damping={0.65}
        elasticity={0.45}
        breeze={0.06}
        flipLabel={t('hero.flipLabel')}
        identityFirst
        hintId="hero-card-identity hero-card-hint"
      />
    </div>
    <div className="identity-hero-copy">
      <p id="hero-card-hint" className="identity-hero-hint">
        <span className="identity-hint-fine">{t('hero.hintFine')}</span>
        <span className="identity-hint-coarse">{t('hero.hintCoarse')}</span>
      </p>
      <h1 id="hero-name" className="visually-hidden">{t('hero.name')}</h1>
      <p id="hero-card-identity" className="visually-hidden">{t('hero.name')} — {t('hero.positioning')}. {t('hero.statement')}</p>
      <nav className="hero-paths" aria-labelledby="hero-path-label">
        <h2 id="hero-path-label"><ArabicDisplay>{t('hero.paths.label')}</ArabicDisplay></h2>
        <ul>{heroPaths.map(({ id, section, download }) => {
          const content = <>
            <code dir="ltr">./{download ? 'resume' : section}</code>
            <span className="hero-path-title"><ArabicDisplay>{t(`hero.paths.${id}.title`)}</ArabicDisplay></span>
            <span className="hero-path-summary">{t(`hero.paths.${id}.description`)}</span>
            <PixelArrow className="hero-path-arrow" />
          </>;
          return <li key={id}>{download
            ? <a className="pixel-action hero-path" href={download.href} download={download.filename}>{content}</a>
            : <Link className="pixel-action hero-path" to={sectionDestination(section)} state={sectionFocus}>{content}</Link>}
          </li>;
        })}</ul>
      </nav>
      {openToOpportunities && <p className="identity-hero-availability"><span className="identity-availability-dot" aria-hidden="true" /><ArabicDisplay>{t('hero.availability')}</ArabicDisplay></p>}
    </div>
  </section>;
}
