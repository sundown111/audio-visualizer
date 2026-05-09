import { AudioManager } from './audioManager.js';
import { Visualizer } from './visualizer.js';
import GUI from 'lil-gui';

let audioManager, visualizer, gui;

const uiContainer = document.getElementById('ui-container');
const audioUpload = document.getElementById('audio-upload');
const micBtn = document.getElementById('mic-btn');
const playBtn = document.getElementById('play-btn');
const audioElement = document.getElementById('audio-element');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const controlsBtn = document.getElementById('controls-btn');

const progressBar = document.getElementById('progress-bar');
const timeCurrent = document.getElementById('time-current');
const timeTotal = document.getElementById('time-total');
const playerControls = document.getElementById('player-controls');
const inputGroup = document.querySelector('.input-group');

function init() {
  audioManager = new AudioManager();
  visualizer = new Visualizer();
  
  setupGUI();
  setupEventListeners();
  
  animate();
}

function setupGUI() {
  gui = new GUI({ title: 'Visualizer Settings' });
  
  gui.add(visualizer.settings, 'mode', [
    'Core Reactor', 
    'Liquid Ocean', 
    'Hyperspace', 
    'Stage Spectrogram', 
    'Pixel Dancer',
    'Neon Sphere',
    'Equalizer Grid',
    'Particle Tunnel',
    'Cyber Ring',
    'Fractal Wave'
  ]).onChange(value => {
    visualizer.setMode(value);
  });
  
  gui.addColor(visualizer.settings, 'color').name('Primary Color');
  gui.addColor(visualizer.settings, 'secondaryColor').name('Secondary Color');
  
  gui.add(visualizer.settings, 'intensity', 0.1, 5.0, 0.1).name('Reactivity');
  gui.add(visualizer.settings, 'rotationSpeed', 0.0, 3.0, 0.1).name('Speed');
  
  gui.domElement.style.display = 'none';
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function setupEventListeners() {
  audioUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      if (audioManager.isMic) {
        audioManager.disconnectCurrent();
      }
      
      const fileURL = URL.createObjectURL(file);
      audioElement.src = fileURL;
      audioElement.load();
      
      const label = document.querySelector('label[for="audio-upload"]');
      label.textContent = file.name.length > 15 ? file.name.substring(0, 15) + '...' : file.name;
      
      inputGroup.classList.add('hidden');
      playerControls.classList.remove('hidden');
      gui.domElement.style.display = 'block';
      
      audioManager.init(audioElement);
      audioElement.play();
      playBtn.textContent = 'Pause';
    }
  });

  const imageUpload = document.getElementById('image-upload');
  imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileURL = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        visualizer.setImage(img);
        // Force switch to Pixel Dancer mode
        visualizer.settings.mode = 'Pixel Dancer';
        gui.controllersRecursive().forEach(c => c.updateDisplay());
        visualizer.setMode('Pixel Dancer');
      };
      img.src = fileURL;
      
      const label = document.querySelector('label[for="image-upload"]');
      label.textContent = file.name.length > 15 ? file.name.substring(0, 15) + '...' : file.name;
    }
  });

  micBtn.addEventListener('click', async () => {
    audioElement.pause();
    const success = await audioManager.initMicrophone();
    if (success) {
      inputGroup.classList.add('hidden');
      gui.domElement.style.display = 'block';
      document.querySelector('.glass-panel h1').textContent = "Live Mic";
      document.querySelector('.glass-panel p').textContent = "Visualizing microphone input...";
    }
  });
  
  playBtn.addEventListener('click', () => {
    if (audioManager.audioContext && audioManager.audioContext.state === 'suspended') {
      audioManager.audioContext.resume();
    }
    
    if (audioElement.paused) {
      audioElement.play();
      playBtn.textContent = 'Pause';
    } else {
      audioElement.pause();
      playBtn.textContent = 'Play';
    }
  });

  audioElement.addEventListener('loadedmetadata', () => {
    progressBar.max = audioElement.duration;
    timeTotal.textContent = formatTime(audioElement.duration);
  });

  audioElement.addEventListener('timeupdate', () => {
    progressBar.value = audioElement.currentTime;
    timeCurrent.textContent = formatTime(audioElement.currentTime);
  });

  progressBar.addEventListener('input', () => {
    audioElement.currentTime = progressBar.value;
  });

  fullscreenBtn.addEventListener('click', () => {
    const docEl = document.documentElement;
    const requestFullScreen = docEl.requestFullscreen || docEl.mozRequestFullScreen || docEl.webkitRequestFullScreen || docEl.msRequestFullscreen;
    const cancelFullScreen = document.exitFullscreen || document.mozCancelFullScreen || document.webkitExitFullscreen || document.msExitFullscreen;

    if (!document.fullscreenElement && !document.mozFullScreenElement && !document.webkitFullscreenElement && !document.msFullscreenElement) {
      if (requestFullScreen) {
        requestFullScreen.call(docEl).catch(err => {
          console.error(`Error attempting to enable full-screen mode: ${err.message}`);
          alert("Fullscreen mode is blocked by the browser. Try opening in a new tab.");
        });
      }
    } else {
      if (cancelFullScreen) {
        cancelFullScreen.call(document);
      }
    }
  });
  
  controlsBtn.addEventListener('click', () => {
    uiContainer.classList.toggle('idle');
    const isHidden = uiContainer.classList.contains('idle');
    gui.domElement.style.display = isHidden ? 'none' : 'block';
  });
}

function animate() {
  requestAnimationFrame(animate);
  
  if ((audioElement && !audioElement.paused) || audioManager.isMic) {
    const audioData = audioManager.update();
    visualizer.update(audioData);
  } else {
    visualizer.update({ bass: 0, mid: 0, high: 0, raw: new Uint8Array(2048) });
  }
  
  visualizer.render();
}

document.addEventListener('DOMContentLoaded', init);
