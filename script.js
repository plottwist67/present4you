(() => {
  'use strict';

  /**
   * НАСТРОЙКА ФОНОВОГО БИТА:
   * Положи файл beat.mp3 рядом с index.html (или укажи другой путь/формат ниже).
   */
  const BEAT_CONFIG = {
    src: 'beat.mp3',
    volume: 0.55
  };

  const CAT_IMAGES = [
    'images/cat-paw.jpg',
    'images/cat-smol.jpg',
    'images/cat-squint.jpg',
    'images/cat-wet.jpg',
    'images/cat-dance.jpg',
    'images/cat-smile.jpg'
  ];

  // --- 1. Генерация множества мелких повёрнутых котов на фоне ---
  const catsBgEl = document.getElementById('cats-bg');
  const bgCatNodes = [];

  function buildBackgroundCats() {
    if (!catsBgEl) return;
    catsBgEl.innerHTML = '';
    bgCatNodes.length = 0;

    const isMobile = window.innerWidth < 680;
    const cols = isMobile ? 5 : 8;
    const rows = isMobile ? 8 : 5;
    const total = cols * rows;

    // Детерминированный псевдослучайный разброс, чтобы композиция была ровной и без куч
    let seed = 19;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const gridImgs = new Array(total).fill(-1);
    const usageCount = new Array(CAT_IMAGES.length).fill(0);

    for (let i = 0; i < total; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);

      // Исключаем совпадения с соседями слева, сверху и по диагоналям сверху
      const forbidden = new Set();
      if (col > 0) forbidden.add(gridImgs[i - 1]);
      if (row > 0) {
        forbidden.add(gridImgs[i - cols]);
        if (col > 0) forbidden.add(gridImgs[i - cols - 1]);
        if (col < cols - 1) forbidden.add(gridImgs[i - cols + 1]);
      }

      const candidates = [];
      for (let idx = 0; idx < CAT_IMAGES.length; idx++) {
        if (!forbidden.has(idx)) candidates.push(idx);
      }

      // Сортируем кандидатов по редкости использования, чтобы все 6 фото встречались равномерно
      candidates.sort((a, b) => usageCount[a] - usageCount[b]);
      const minUsage = usageCount[candidates[0]];
      const rarest = candidates.filter((idx) => usageCount[idx] === minUsage);
      const chosenIdx = rarest[Math.floor(rand() * rarest.length)];

      gridImgs[i] = chosenIdx;
      usageCount[chosenIdx] += 1;

      const cellW = 100 / cols;
      const cellH = 100 / rows;

      const x = col * cellW + cellW * (0.14 + rand() * 0.72);
      const y = row * cellH + cellH * (0.14 + rand() * 0.72);
      const size = (isMobile ? 52 : 62) + Math.round(rand() * (isMobile ? 22 : 34));
      const rot = Math.round((rand() - 0.5) * 48); // от -24 до +24 градусов
      const depth = 0.5 + rand() * 1.4; // глубина параллакса
      const opacity = 0.74 + rand() * 0.22;

      const wrap = document.createElement('div');
      wrap.className = 'bg-cat';
      wrap.style.left = `${x}%`;
      wrap.style.top = `${y}%`;
      wrap.style.width = `${size}px`;
      wrap.style.height = `${size}px`;
      wrap.style.opacity = opacity.toFixed(2);

      const img = document.createElement('img');
      img.src = CAT_IMAGES[chosenIdx];
      img.alt = '';
      img.loading = 'lazy';

      wrap.appendChild(img);
      catsBgEl.appendChild(wrap);

      bgCatNodes.push({ el: wrap, rot, depth });
    }
  }

  buildBackgroundCats();
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildBackgroundCats, 180);
  });

  // --- 2. 3D-наклон открытки, блик и параллакс фона ---
  const postcard = document.getElementById('postcard');
  const glare = document.getElementById('postcard-glare');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let targetX = 0; // -1..1
  let targetY = 0; // -1..1
  let currentX = 0;
  let currentY = 0;
  let pointerInside = false;

  if (!reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerInside = true;

      if (postcard && glare) {
        const rect = postcard.getBoundingClientRect();
        const gx = ((e.clientX - rect.left) / rect.width) * 100;
        const gy = ((e.clientY - rect.top) / rect.height) * 100;
        glare.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.08) 38%, transparent 70%)`;
      }
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
      pointerInside = false;
    });

    function animate3D(time) {
      // Если курсор не двигается / мобилка — лёгкое плавное дыхание в 3D
      const idleX = Math.sin(time * 0.0008) * 0.22;
      const idleY = Math.cos(time * 0.0006) * 0.18;

      const goalX = pointerInside ? targetX : idleX;
      const goalY = pointerInside ? targetY : idleY;

      currentX += (goalX - currentX) * 0.08;
      currentY += (goalY - currentY) * 0.08;

      if (postcard) {
        const rotY = currentX * 9;
        const rotX = -currentY * 8;
        postcard.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      }

      for (const node of bgCatNodes) {
        const dx = -currentX * 16 * node.depth;
        const dy = -currentY * 14 * node.depth;
        node.el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${node.rot}deg)`;
      }

      requestAnimationFrame(animate3D);
    }

    requestAnimationFrame(animate3D);
  } else {
    for (const node of bgCatNodes) {
      node.el.style.transform = `translate(-50%, -50%) rotate(${node.rot}deg)`;
    }
  }

  // --- 3. Деликатный антарктический снег ---
  const snowCanvas = document.getElementById('snow-canvas');
  const snowCtx = snowCanvas ? snowCanvas.getContext('2d') : null;
  let flakes = [];

  function resizeSnow() {
    if (!snowCanvas || !snowCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    snowCanvas.width = window.innerWidth * dpr;
    snowCanvas.height = window.innerHeight * dpr;
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(45, Math.floor((window.innerWidth * window.innerHeight) / 26000));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.8 + 0.8,
      vy: Math.random() * 0.55 + 0.25,
      vx: (Math.random() - 0.5) * 0.35,
      alpha: Math.random() * 0.45 + 0.25
    }));
  }

  function stepSnow() {
    if (!snowCanvas || !snowCtx || reduceMotion) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    snowCtx.clearRect(0, 0, w, h);

    for (const f of flakes) {
      f.y += f.vy;
      f.x += f.vx;
      if (f.y > h + 6) {
        f.y = -6;
        f.x = Math.random() * w;
      }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;

      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      snowCtx.fill();
    }

    requestAnimationFrame(stepSnow);
  }

  if (!reduceMotion && snowCanvas && snowCtx) {
    window.addEventListener('resize', resizeSnow);
    resizeSnow();
    requestAnimationFrame(stepSnow);
  }

  // --- 4. Фоновый бит без отдельного плеера (включён изначально) ---
  const audio = document.getElementById('bg-beat');
  const toggleBtn = document.getElementById('sound-toggle');
  const labelEl = document.getElementById('sound-label');

  if (!audio) return;

  if (BEAT_CONFIG.src) audio.src = BEAT_CONFIG.src;
  audio.volume = BEAT_CONFIG.volume;
  audio.autoplay = true;

  let audioAvailable = false;
  let userMuted = false;

  function updateUI(playing, blocked = false) {
    if (!toggleBtn || !labelEl) return;
    toggleBtn.setAttribute('aria-pressed', String(playing));
    if (playing) {
      labelEl.textContent = 'звук вкл';
    } else if (blocked && !userMuted) {
      labelEl.textContent = 'включить звук';
    } else {
      labelEl.textContent = 'звук выкл';
    }
  }

  async function tryStartAudio() {
    if (userMuted || !audio.paused) return;
    try {
      await audio.play();
      audioAvailable = true;
      if (toggleBtn) toggleBtn.classList.remove('is-hidden');
      updateUI(true);
      removeUnlockListeners();
    } catch {
      // Если браузер блокирует автозапуск со звуком до первого касания, запустим при первом действии
      updateUI(false, true);
    }
  }

  function onFirstInteraction() {
    tryStartAudio();
  }

  function removeUnlockListeners() {
    window.removeEventListener('pointerdown', onFirstInteraction);
    window.removeEventListener('touchstart', onFirstInteraction);
    window.removeEventListener('click', onFirstInteraction);
    window.removeEventListener('keydown', onFirstInteraction);
    window.removeEventListener('wheel', onFirstInteraction);
  }

  audio.addEventListener('loadeddata', () => {
    audioAvailable = true;
    if (toggleBtn) toggleBtn.classList.remove('is-hidden');
    tryStartAudio();
  });

  audio.addEventListener('canplay', () => {
    audioAvailable = true;
    if (toggleBtn) toggleBtn.classList.remove('is-hidden');
    tryStartAudio();
  });

  audio.addEventListener('error', () => {
    audioAvailable = false;
    if (toggleBtn) toggleBtn.classList.add('is-hidden');
  });

  window.addEventListener('pointerdown', onFirstInteraction, { passive: true });
  window.addEventListener('touchstart', onFirstInteraction, { passive: true });
  window.addEventListener('click', onFirstInteraction, { passive: true });
  window.addEventListener('keydown', onFirstInteraction, { passive: true });
  window.addEventListener('wheel', onFirstInteraction, { passive: true });

  // Пробуем запустить сразу при загрузке скрипта
  tryStartAudio();

  if (toggleBtn) {
    toggleBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!audioAvailable) return;

      if (audio.paused) {
        userMuted = false;
        try {
          await audio.play();
          updateUI(true);
          removeUnlockListeners();
        } catch {
          updateUI(false, true);
        }
      } else {
        userMuted = true;
        audio.pause();
        updateUI(false);
      }
    });
  }
})();
