// UI controls and helpers

export function bindInfoPanel() {
  window.closeInfoPanel = function () {
    document.getElementById('infoPanel').classList.remove('visible');
    window.__selectedPlanet = null;
  };
}

export function setupLoadingScreen() {
  let progress = 0;
  const interval = setInterval(() => {
    progress += 5;
    document.getElementById('loadingProgress').style.width = `${progress}%`;
    if (progress >= 100) {
      clearInterval(interval);
      setTimeout(() => document.getElementById('loadingScreen').classList.add('hidden'), 500);
    }
  }, 100);
}

export function bindMusicControl() {
  let isMusicPlaying = false;
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  let oscillator = null;
  window.toggleMusic = function () {
    const musicControl = document.getElementById('musicControl');
    if (isMusicPlaying) {
      if (oscillator) { oscillator.stop(); oscillator = null; }
      musicControl.innerHTML = '🎵 Space Ambience: OFF';
      isMusicPlaying = false;
    } else {
      oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(60, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start();
      musicControl.innerHTML = '🎵 Space Ambience: ON';
      isMusicPlaying = true;
    }
  }
}