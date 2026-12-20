import {createInput} from './input.js';
const loading = document.getElementById('loading');
try {
  if (!window.Phaser) throw new Error('Phaser could not be loaded. Check your connection and reload.');
  const {CityScene} = await import('../scenes/city.js');
  const response = await fetch(new URL('../data/maps/the-heart.json',import.meta.url));
  if (!response.ok) throw new Error('The neighbourhood map could not be loaded.');
  const map = await response.json();
  let scene;
  const input = createInput(()=>scene?.resetVehicle());
  scene = new CityScene(map,input);
  const game = new Phaser.Game({
    type:Phaser.CANVAS, parent:'game', backgroundColor:'#414d3e',
    width:960,height:540,
    scale:{mode:Phaser.Scale.RESIZE},
    render:{antialias:true,roundPixels:false},
    scene:[scene],audio:{noAudio:true}
  });
  // Read-only snapshot for automated engine diagnostics.
  window.hazardCity = Object.freeze({snapshot:()=>scene.snapshot()});
  new ResizeObserver(()=>game.scale.refresh()).observe(document.getElementById('game'));
} catch (error) {
  console.error(error);
  loading.textContent = 'ENGINE START FAILED — '+error.message;
}
