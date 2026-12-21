import { AppHeader } from '../components/AppHeader';
import { HealthDisclaimer } from '../components/HealthDisclaimer';

export function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        דילוג לתוכן
      </a>
      <AppHeader />
      <main id="main" tabIndex={-1}>
        <section className="band">
          <div className="wrap">
            <div className="card">
              <h2>ברוכים הבאים</h2>
              <p>האפליקציה בבנייה. בקרוב: רישום ארוחות, צלחת שמתמלאת, מעקב מים ועוד.</p>
            </div>
          </div>
        </section>
      </main>
      <HealthDisclaimer />
    </>
  );
}
