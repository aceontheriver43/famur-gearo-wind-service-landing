// Punkt wejścia dla wtyczki WordPress (npm run build:wp): style + skrypt strony w jednym pakiecie.
// W wersji Astro te same pliki są dołączane przez layouts/Landing.astro i components/LandingPage.astro.
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/blocks.css';
import './styles/deck.css';
import './scripts/main';
