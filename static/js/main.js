import UI from './ui.js';
import { renderHeroBoard, initLearnDiagrams } from './modules/diagrams.js';
import { getSavedLang } from './modules/i18n.js';

document.addEventListener('DOMContentLoaded', () => {
    const lang = getSavedLang();
    window.app = new UI();

    const heroBoardEl = document.getElementById('hero-board-svg');
    if (heroBoardEl) {
        renderHeroBoard(heroBoardEl);
    }

    initLearnDiagrams(lang);
});
