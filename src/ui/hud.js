/**
 * Manages DOM HUD elements: start overlay, crosshair hint, 360° exhibit modal,
 * room navigation, time-of-day toggle, passport progress, and guided tour banner.
 */
export function createHud({
  totalExhibits,
  onStart,
  onStartTour,
  onSelectZone,
  onSelectTime,
  onOpenTrivia,
  onModalClose,
  onToggleInspectRotate,
  onToggleInspectLight,
  tourCallbacks,
}) {
  const startOverlay = document.getElementById('start-overlay');
  const startBtn = document.getElementById('start-btn');
  const startTourBtn = document.getElementById('start-tour-btn');
  const tourBtn = document.getElementById('tour-btn');
  const triviaBtn = document.getElementById('trivia-btn');

  const crosshair = document.getElementById('crosshair');
  const interactHint = document.getElementById('interact-hint');
  const interactTitle = document.getElementById('interact-title');

  const passportCount = document.getElementById('passport-count');
  const passportBar = document.getElementById('passport-bar');

  const modal = document.getElementById('exhibit-modal');
  const modalClose = document.getElementById('modal-close');
  const modalCategory = document.getElementById('modal-category');
  const modalTitle = document.getElementById('modal-title');
  const modalMeta = document.getElementById('modal-meta');
  const modalDesc = document.getElementById('modal-description');
  const modalFact = document.getElementById('modal-fact');
  const inspectRotateBtn = document.getElementById('inspect-rotate-btn');
  const inspectLightBtn = document.getElementById('inspect-light-btn');

  const tourBanner = document.getElementById('tour-banner');
  const tourStepBadge = document.getElementById('tour-step-badge');
  const tourTitle = document.getElementById('tour-title');
  const tourNarration = document.getElementById('tour-narration');
  const tourPause = document.getElementById('tour-pause');
  const tourMute = document.getElementById('tour-mute');
  const tourNext = document.getElementById('tour-next');
  const tourExit = document.getElementById('tour-exit');

  const roomButtons = Array.from(document.querySelectorAll('#room-nav button'));
  const timeButtons = Array.from(document.querySelectorAll('.time-toggle button'));

  startBtn.addEventListener('click', () => onStart());
  startTourBtn.addEventListener('click', () => {
    startOverlay.classList.add('hidden');
    onStartTour();
  });
  tourBtn.addEventListener('click', () => {
    startOverlay.classList.add('hidden');
    onStartTour();
  });
  triviaBtn.addEventListener('click', () => onOpenTrivia());

  modalClose.addEventListener('click', () => {
    hideExhibit();
    onModalClose();
  });

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      hideExhibit();
      onModalClose();
    }
  });

  inspectRotateBtn.addEventListener('click', () => {
    const rotating = onToggleInspectRotate();
    inspectRotateBtn.textContent = `Auto-rotar: ${rotating ? 'ON' : 'OFF'}`;
  });

  inspectLightBtn.addEventListener('click', () => {
    const bright = onToggleInspectLight();
    inspectLightBtn.textContent = bright ? 'Luz Estudio' : 'Luz Dramática';
  });

  tourPause.addEventListener('click', () => tourCallbacks.onPause());
  tourMute.addEventListener('click', () => tourCallbacks.onMute());
  tourNext.addEventListener('click', () => tourCallbacks.onNext());
  tourExit.addEventListener('click', () => tourCallbacks.onExit());

  roomButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const zoneId = btn.dataset.zone;
      startOverlay.classList.add('hidden');
      setActiveZone(zoneId);
      onSelectZone(zoneId);
    });
  });

  timeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.time;
      timeButtons.forEach((b) => b.classList.toggle('active', b.dataset.time === mode));
      onSelectTime(mode);
    });
  });

  function setActiveZone(zoneId) {
    roomButtons.forEach((b) => b.classList.toggle('active', b.dataset.zone === zoneId));
  }

  function updatePassport(count) {
    passportCount.textContent = `${count} / ${totalExhibits}`;
    const pct = Math.round((count / totalExhibits) * 100);
    passportBar.style.width = `${pct}%`;
  }

  function updateTourState(state) {
    if (!state.active) {
      tourBanner.classList.add('hidden');
      return;
    }
    tourBanner.classList.remove('hidden');
    startOverlay.classList.add('hidden');
    tourStepBadge.textContent = `PARADA ${state.stepIndex + 1} / ${state.totalSteps}`;
    tourTitle.textContent = state.title;
    tourNarration.textContent = state.narration;
    tourPause.textContent = state.paused ? 'Reanudar' : 'Pausar';
    tourMute.textContent = `Audio: ${state.muted ? 'OFF' : 'ON'}`;
  }

  function setLocked(locked, tourActive, triviaOpen) {
    if (locked || tourActive || triviaOpen) {
      startOverlay.classList.add('hidden');
    } else if (modal.classList.contains('hidden')) {
      startOverlay.classList.remove('hidden');
    }
  }

  function setHoveredExhibit(exhibit) {
    if (exhibit) {
      crosshair.classList.add('active');
      interactTitle.textContent = exhibit.title;
      interactHint.classList.remove('hidden');
    } else {
      crosshair.classList.remove('active');
      interactHint.classList.add('hidden');
    }
  }

  function showExhibit(exhibit) {
    modalCategory.textContent = exhibit.category;
    modalTitle.textContent = exhibit.title;
    modalMeta.textContent = exhibit.meta;
    modalDesc.textContent = exhibit.description;
    modalFact.textContent = `Dato UNI: ${exhibit.fact}`;
    modal.classList.remove('hidden');
    startOverlay.classList.add('hidden');
  }

  function hideExhibit() {
    modal.classList.add('hidden');
  }

  function isModalOpen() {
    return !modal.classList.contains('hidden');
  }

  return {
    setActiveZone,
    updatePassport,
    updateTourState,
    setLocked,
    setHoveredExhibit,
    showExhibit,
    hideExhibit,
    isModalOpen,
  };
}
