const TRIVIA_QUESTIONS = [
  {
    question: '¿En qué año se inauguró el emblemático Pabellón Central Art Déco de la UNI?',
    options: ['1876', '1945', '2016'],
    correctIndex: 1,
    explanation: 'Fue inaugurado el 19 de julio de 1945 bajo el diseño del arquitecto Roberto Haaker Fort.',
  },
  {
    question: '¿Quién fundó la antigua Escuela de Ingenieros del Perú y da nombre al museo?',
    options: ['Roberto Haaker Fort', 'Eduardo J. de Habich', 'Fernando de Szyszlo'],
    correctIndex: 1,
    explanation: 'El ingeniero polaco Eduardo Juan de Habich fundó la Escuela de Ingenieros en 1876.',
  },
  {
    question: '¿Qué tres colecciones principales integran el Museo de Artes y Ciencias de la UNI?',
    options: [
      'Pinacoteca, Cerámica Prehispánica e Instrumentos de Ingeniería',
      'Astronomía, Robótica y Numismática',
      'Botánica, Pintura Europea y Escultura Griega',
    ],
    correctIndex: 0,
    explanation: 'El museo reúne arte peruano (siglos XIX–XX), arqueología prehispánica e instrumentos científicos históricos.',
  },
  {
    question: '¿Qué figura escultórica destaca en la vitrina "Fertilidad" de la Sala de Arqueología?',
    options: ['Cuchimilco de la cultura Chancay', 'Estela Raimondi', 'Lanzón Monolítico'],
    correctIndex: 0,
    explanation: 'El Cuchimilco Chancay (1000–1400 d. C.) representa rituales de fertilidad con sus brazos abiertos.',
  },
  {
    question: '¿Qué ingeniero del Ferrocarril Central es homenajeado en el mural junto al Pabellón Central?',
    options: ['Ernest Malinowski', 'Pedro Paulet', 'Santiago Antúnez de Mayolo'],
    correctIndex: 0,
    explanation: 'Ernest Malinowski fue diseñador del Ferrocarril Central del Perú y colaborador cercano de Eduardo de Habich.',
  },
];

/**
 * Interactive UNI Cultural Trivia modal awarding the digital ambassador badge.
 */
export function createTriviaController(sfx, onClose) {
  const modal = document.getElementById('trivia-modal');
  const closeBtn = document.getElementById('trivia-close');
  const bodyEl = document.getElementById('trivia-body');

  let currentIdx = 0;
  let score = 0;

  closeBtn.addEventListener('click', () => {
    close();
    onClose();
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      close();
      onClose();
    }
  });

  function renderQuestion() {
    if (currentIdx >= TRIVIA_QUESTIONS.length) {
      const passed = score >= 2;
      if (passed) sfx.playSuccess();
      bodyEl.innerHTML = `
        <div class="trivia-result">
          <div class="badge">${passed ? 'INSIGNIA DESBLOQUEADA' : 'INTENTA DE NUEVO'}</div>
          <h3>${passed ? 'Embajador Cultural UNI' : 'Sigue explorando el Museo'}</h3>
          <p>Obtuviste <strong>${score} de ${TRIVIA_QUESTIONS.length}</strong> respuestas correctas.</p>
          <p class="fact">${
            passed
              ? '¡Felicitaciones! Demostraste conocer la historia del Pabellón Central y el patrimonio del Museo Eduardo J. de Habich.'
              : 'Recorre las salas o usa el Tour Guiado para conocer más datos del museo y vuelve a intentarlo.'
          }</p>
          <button id="trivia-restart" class="primary-btn" type="button">Volver a jugar</button>
        </div>
      `;
      document.getElementById('trivia-restart').addEventListener('click', () => {
        currentIdx = 0;
        score = 0;
        renderQuestion();
      });
      return;
    }

    const q = TRIVIA_QUESTIONS[currentIdx];
    bodyEl.innerHTML = `
      <p class="meta">Pregunta ${currentIdx + 1} de ${TRIVIA_QUESTIONS.length}</p>
      <h3 class="trivia-q">${q.question}</h3>
      <div class="trivia-options">
        ${q.options
          .map((opt, idx) => `<button type="button" class="trivia-opt" data-idx="${idx}">${opt}</button>`)
          .join('')}
      </div>
      <p id="trivia-feedback" class="fact hidden"></p>
    `;

    const buttons = Array.from(bodyEl.querySelectorAll('.trivia-opt'));
    const feedback = document.getElementById('trivia-feedback');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.idx);
        buttons.forEach((b) => (b.disabled = true));

        if (chosen === q.correctIndex) {
          score += 1;
          btn.classList.add('correct');
          sfx.playSuccess();
        } else {
          btn.classList.add('wrong');
          buttons[q.correctIndex].classList.add('correct');
          sfx.playError();
        }

        feedback.textContent = q.explanation;
        feedback.classList.remove('hidden');

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'primary-btn';
        nextBtn.style.marginTop = '12px';
        nextBtn.textContent =
          currentIdx + 1 < TRIVIA_QUESTIONS.length ? 'Siguiente pregunta' : 'Ver resultado';
        nextBtn.addEventListener('click', () => {
          currentIdx += 1;
          renderQuestion();
        });
        bodyEl.appendChild(nextBtn);
      });
    });
  }

  function open() {
    currentIdx = 0;
    score = 0;
    renderQuestion();
    document.getElementById('start-overlay')?.classList.add('hidden');
    modal.classList.remove('hidden');
  }

  function close() {
    modal.classList.add('hidden');
  }

  function isOpen() {
    return !modal.classList.contains('hidden');
  }

  return { open, close, isOpen };
}
