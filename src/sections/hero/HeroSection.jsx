import { useTranslation } from 'react-i18next';
import { useRef } from 'react';
import Lanyard from '../../components/ui/Lanyard/Lanyard';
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
        finish="matte"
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
        hintId="hero-card-hint"
      />
    </div>
    <div className="identity-hero-copy">
      <p id="hero-card-hint" className="identity-hero-hint">
        <span className="identity-hint-fine">{t('hero.hintFine')}</span>
        <span className="identity-hint-coarse">{t('hero.hintCoarse')}</span>
      </p>
      <h1 id="hero-name">{t('hero.name')}</h1>
      <p className="identity-hero-role">{t('hero.positioning')}</p>
      <p className="identity-hero-statement">{t('hero.statement')}</p>
      {openToOpportunities && <p className="identity-hero-availability"><span aria-hidden="true">▪</span> {t('hero.availability')}</p>}
    </div>
  </section>;
}
