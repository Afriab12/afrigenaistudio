import { useEffect, useState } from 'react';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer, type LegalRoute } from './components/Footer';
import { Hero } from './components/Hero';
import { LegalPage } from './components/LegalPage';
import { Navbar } from './components/Navbar';
import { Portfolio } from './components/Portfolio';
import { Products } from './components/Products';
import { Services } from './components/Services';
import { WhyWorkWithUs } from './components/WhyWorkWithUs';

type ActiveRoute = 'home' | LegalRoute;

function resolveRouteFromPath(pathname: string): ActiveRoute {
  if (pathname === '/privacy-policy') return 'privacy';
  if (pathname === '/terms-of-service') return 'terms';
  return 'home';
}

export function App() {
  const [route, setRoute] = useState<ActiveRoute>(() =>
    resolveRouteFromPath(window.location.pathname),
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (route === 'privacy') {
      document.title = 'Privacy Policy | AfriGen AI Studio';
    } else if (route === 'terms') {
      document.title = 'Terms of Service | AfriGen AI Studio';
    } else {
      document.title =
        'AfriGen AI Studio | Custom Software Development & AI Business Solutions';
    }
  }, [route]);

  const openLegalPage = (page: LegalRoute) => {
    const targetPath = page === 'privacy' ? '/privacy-policy' : '/terms-of-service';
    window.history.pushState({}, '', targetPath);
    setRoute(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToSection = (hash: string) => {
    if (route !== 'home') {
      window.history.pushState({}, '', `/${hash}`);
      setRoute('home');
      requestAnimationFrame(() => {
        const el = document.querySelector(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      return;
    }

    const el = document.querySelector(hash);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBackHome = () => {
    window.history.pushState({}, '', '/');
    setRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-navy-950">
      <Navbar onSectionNavigate={navigateToSection} />
      <main className="flex-1">
        {route === 'home' ? (
          <>
            <Hero />
            <About />
            <Services />
            <Products />
            <Portfolio />
            <WhyWorkWithUs />
            <Contact />
          </>
        ) : (
          <LegalPage page={route} onBackHome={handleBackHome} />
        )}
      </main>
      <Footer
        onSectionNavigate={navigateToSection}
        onOpenLegalPage={openLegalPage}
      />
    </div>
  );
}

export default App;
