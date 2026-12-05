const scenes = [...document.querySelectorAll('.scene')];
const sceneLinks = [...document.querySelectorAll('.scene-nav a')];
const progress = document.querySelector('.progress-line span');
const motionToggle = document.querySelector('#motion-toggle');
const motionLabel = document.querySelector('.motion-label');
const narrationAudio = document.querySelector('#scene-narration');
const narrationSource = document.querySelector('#scene-narration-source');
const narrationToggle = document.querySelector('#narration-toggle');
const narrationLabel = narrationToggle.querySelector('.narration-label');
const narrationIcon = narrationToggle.querySelector('.narration-icon');
const narrationStatus = document.querySelector('#narration-status');
const tobeToggle = document.querySelector('#tobe-toggle');
const tobeDetails = document.querySelector('#tobe-details');
const riversToggle = document.querySelector('#rivers-toggle');
const riversDetails = document.querySelector('#rivers-details');
const foodToggle = document.querySelector('#food-toggle');
const foodDetails = document.querySelector('#food-details');
const hospitalityToggle = document.querySelector('#hospitality-toggle');
const hospitalityDetails = document.querySelector('#hospitality-details');
const scene7Song = document.querySelector('#scene-7-song');
const scene7SongStatus = document.querySelector('#scene-7-song-status');
const videoSoundControls = ['scene-2', 'scene-3', 'scene-4', 'scene-5', 'scene-6', 'scene-8'].map(sceneId => {
  const video = document.querySelector(`#${sceneId}-video`);
  const button = document.querySelector(`#${sceneId}-sound-toggle`);
  button.addEventListener('click', () => {
    video.muted = !video.muted;
    const soundEnabled = !video.muted;
    button.setAttribute('aria-pressed', String(soundEnabled));
    button.textContent = soundEnabled ? 'Mute video music' : 'Enable video music';
  });
  return { sceneId, video, button };
});
const narrationSources = new Map(
  scenes.map((scene, index) => [scene.id, `Audacity/narr${index + 1}.mp3`])
);
const playedNarrations = new Set();
const pendingNarrations = new Set();
let activeNarrationScene = scenes.length ? scenes[0].id : null;
let narrationEnabled = false;

if (scenes[0]) scenes[0].classList.add('active');

tobeToggle.addEventListener('click', () => {
  const expanded = tobeToggle.getAttribute('aria-expanded') === 'true';
  tobeToggle.setAttribute('aria-expanded', String(!expanded));
  tobeToggle.textContent = expanded ? 'Discover the Sudanese Tobe' : 'Hide Tobe details';
  tobeDetails.hidden = expanded;
});

riversToggle.addEventListener('click', () => {
  const expanded = riversToggle.getAttribute('aria-expanded') === 'true';
  riversToggle.setAttribute('aria-expanded', String(!expanded));
  riversToggle.textContent = expanded ? 'Discover Where My Roots Begin' : 'Hide River details';
  riversDetails.hidden = expanded;
});

foodToggle.addEventListener('click', () => {
  const expanded = foodToggle.getAttribute('aria-expanded') === 'true';
  foodToggle.setAttribute('aria-expanded', String(!expanded));
  foodToggle.textContent = expanded ? 'Discover the Taste of Home' : 'Hide food details';
  foodDetails.hidden = expanded;
});

hospitalityToggle.addEventListener('click', () => {
  const expanded = hospitalityToggle.getAttribute('aria-expanded') === 'true';
  hospitalityToggle.setAttribute('aria-expanded', String(!expanded));
  hospitalityToggle.textContent = expanded ? 'Discover Sudanese Hospitality' : 'Hide hospitality details';
  hospitalityDetails.hidden = expanded;
});

scene7Song.addEventListener('error', () => {
  if (!scene7Song.error) return;
  scene7SongStatus.hidden = false;
  scene7SongStatus.textContent = scene7Song.error.code === 4
    ? 'The song file could not be decoded. Please export it as a standard MP3 or WAV.'
    : 'The song could not be loaded. Check that Audacity/song.mp3 is available.';
  console.error('Scene 7 song failed to load.', scene7Song.error);
});

const initialNarrationSource = narrationSources.get(activeNarrationScene);
if (initialNarrationSource) {
  narrationSource.src = initialNarrationSource;
  narrationAudio.load();
}

function updateNarrationButton() {
  const isPlaying = !narrationAudio.paused && !narrationAudio.ended;
  const label = isPlaying ? 'Pause narration' : 'Play narration';
  const sceneLabel = activeNarrationScene
    ? activeNarrationScene.replace('scene-', 'Scene ')
    : 'the current scene';
  narrationToggle.setAttribute('aria-pressed', String(isPlaying));
  narrationToggle.setAttribute('aria-label', `${label} for ${sceneLabel}`);
  narrationLabel.textContent = label;
  narrationIcon.textContent = isPlaying ? 'Ⅱ' : '▶';
}

function showNarrationError(sceneId, error) {
  if (sceneId !== activeNarrationScene) return;
  if (error.name === 'AbortError' && narrationAudio.paused) {
    updateNarrationButton();
    return;
  }

  const sceneLabel = sceneId.replace('scene-', 'Scene ');
  const autoplayBlocked = error.name === 'NotAllowedError';
  const invalidAudioFormat = narrationAudio.error && narrationAudio.error.code === 4;
  narrationStatus.hidden = false;
  if (autoplayBlocked) {
    narrationStatus.textContent = `Your browser blocked automatic playback for ${sceneLabel}. Select Play narration to hear it.`;
  } else if (invalidAudioFormat) {
    narrationStatus.textContent = `${sceneLabel} narration could not be decoded. Check that its audio file is valid and supported.`;
  } else {
    narrationStatus.textContent = `${sceneLabel} narration could not be played. Select Play narration to try again.`;
  }
  if (!autoplayBlocked) console.error(`${sceneLabel} narration failed to play.`, error);
  updateNarrationButton();
}

function playSceneNarrationOnce(sceneId) {
  if (playedNarrations.has(sceneId) || pendingNarrations.has(sceneId)) return;
  startSceneNarration(sceneId);
}

function startSceneNarration(sceneId) {
  if (pendingNarrations.has(sceneId)) return;
  pendingNarrations.add(sceneId);
  narrationAudio.play().catch(error => {
    pendingNarrations.delete(sceneId);
    if (error.name === 'NotAllowedError') narrationEnabled = false;
    if (error.name === 'AbortError' && sceneId !== activeNarrationScene) {
      return;
    }
    showNarrationError(sceneId, error);
  });
}

function selectSceneNarration(sceneId) {
  const source = narrationSources.get(sceneId);
  if (!source) return;

  if (activeNarrationScene !== sceneId) {
    narrationAudio.pause();
    narrationAudio.currentTime = 0;
    activeNarrationScene = sceneId;
    narrationSource.src = source;
    narrationAudio.load();
    narrationStatus.hidden = true;
    updateNarrationButton();
  }

  if (narrationEnabled) playSceneNarrationOnce(sceneId);
}

narrationAudio.addEventListener('play', updateNarrationButton);
narrationAudio.addEventListener('error', () => {
  if (!activeNarrationScene || !narrationAudio.error) return;
  narrationAudio.pause();
  pendingNarrations.delete(activeNarrationScene);
  narrationEnabled = false;
  showNarrationError(activeNarrationScene, narrationAudio.error);
});
narrationAudio.addEventListener('pause', () => {
  if (activeNarrationScene && !playedNarrations.has(activeNarrationScene)) {
    pendingNarrations.delete(activeNarrationScene);
  }
  updateNarrationButton();
});
narrationAudio.addEventListener('ended', updateNarrationButton);
narrationAudio.addEventListener('playing', () => {
  if (activeNarrationScene) {
    playedNarrations.add(activeNarrationScene);
    pendingNarrations.delete(activeNarrationScene);
  }
  narrationStatus.hidden = true;
});
updateNarrationButton();

narrationToggle.addEventListener('click', () => {
  if (!activeNarrationScene) return;
  const sceneId = activeNarrationScene;
  narrationStatus.hidden = true;
  if (!narrationAudio.paused && !narrationAudio.ended) {
    narrationAudio.pause();
    return;
  }
  if (narrationAudio.ended) narrationAudio.currentTime = 0;
  narrationEnabled = true;
  startSceneNarration(sceneId);
});

const sceneObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    scenes.forEach(scene => scene.classList.toggle('active', scene === entry.target));
    videoSoundControls.forEach(({ sceneId, video, button }) => {
      if (entry.target.id === sceneId || video.muted) return;
      video.muted = true;
      button.setAttribute('aria-pressed', 'false');
      button.textContent = 'Enable video music';
    });
    selectSceneNarration(entry.target.id);
    const index = scenes.indexOf(entry.target);
    sceneLinks.forEach((link, i) => {
      const active = i === index;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  });
}, { threshold: 0.55 });

scenes.forEach(scene => sceneObserver.observe(scene));

function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const amount = max > 0 ? window.scrollY / max : 0;
  progress.style.transform = `scaleX(${Math.min(1, Math.max(0, amount))})`;
}

window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

motionToggle.addEventListener('click', () => {
  const paused = document.documentElement.classList.toggle('paused');
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionLabel.textContent = paused ? 'Play motion' : 'Pause motion';
});

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({
      behavior: document.documentElement.classList.contains('paused') ? 'auto' : 'smooth'
    });
  });
});
