import { ThemeToggle } from './ThemeToggle';
import './AppHeader.css';

export function AppHeader() {
  return (
    <header className="app-header band">
      <div className="wrap app-header__row">
        <h1>יומן הצלחת</h1>
        <ThemeToggle />
      </div>
    </header>
  );
}
