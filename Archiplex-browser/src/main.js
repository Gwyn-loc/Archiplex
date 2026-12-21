
import Phaser from 'phaser';
import './style.css';
import config from './game/config.js';
<<<<<<< Updated upstream

=======
import './game/systems/AudioManager.js';
import PixelRadioWidget from './game/ui/PixelRadioWidget.js';
import SettingsOverlay from './game/ui/SettingsOverlay.js';

new PixelRadioWidget();
new SettingsOverlay();
>>>>>>> Stashed changes
const game = new Phaser.Game(config);

export default game;
