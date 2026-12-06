import { SoundEngine } from './audio/soundEngine.js';
import { GameEngine } from './engine/gameEngine.js';
import { UIController } from './ui/uiController.js';

const canvas = document.getElementById('game-canvas');
const audio = new SoundEngine();

let ui = null;

const engine = new GameEngine(canvas, audio, {
  onFirstInteraction: () => ui?.onFirstInteraction(),
  onTick: (snap) => ui?.onTick(snap),
  onStateChange: () => ui?.syncStaticUI(),
  onSpellCutIn: (char) => ui?.onSpellCutIn(char),
});

ui = new UIController(engine, audio);
ui.syncStaticUI();
engine.start();
