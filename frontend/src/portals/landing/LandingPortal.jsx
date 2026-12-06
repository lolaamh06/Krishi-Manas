import { useTranslation } from 'react-i18next';
import SkipLink from '../../app/layouts/SkipLink.jsx';
import { Calculator } from './components/Calculator.jsx';
import { Explainer } from './components/Explainer.jsx';
import { Footer } from './components/Footer.jsx';
import { Hero } from './components/Hero.jsx';
import { NotThis } from './components/NotThis.jsx';
import { Pilot } from './components/Pilot.jsx';
import { Portals } from './components/Portals.jsx';
import { Problem } from './components/Problem.jsx';
import { ScoreExplainer } from './components/ScoreExplainer.jsx';
import { TopBar } from './components/TopBar.jsx';
import { useSmoothScroll } from './hooks/useSmoothScroll.js';

/** The public landing page: ten sections, one scroll. */
export default function LandingPortal() {
  useTranslation();
  useSmoothScroll();
  return (
    <>
      <SkipLink />
      <TopBar />
      <main id="main">
        <Hero />
        <Problem />
        <Explainer />
        <ScoreExplainer />
        <Calculator />
        <Portals />
        <Pilot />
        <NotThis />
      </main>
      <Footer />
    </>
  );
}
