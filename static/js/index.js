for (const gallery of document.querySelectorAll('.gallery')) {
  const slides = Array.from(gallery.querySelectorAll(':scope > figure'));
  if (slides.length < 2) continue;

  const viewport = document.createElement('div');
  viewport.className = 'gallery-viewport';
  const track = document.createElement('div');
  track.className = 'gallery-track is-instant';

  // Infinite directional sliding: [clone of last, ...slides, clone of first]
  const makeClone = slide => {
    const clone = slide.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    for (const el of clone.querySelectorAll('a, button, input, [tabindex]')) {
      el.setAttribute('tabindex', '-1');
    }
    return clone;
  };

  track.append(makeClone(slides[slides.length - 1]), ...slides, makeClone(slides[0]));
  viewport.append(track);
  gallery.prepend(viewport);

  // Preload and decode every slide (and clone) upfront so clicking slides smoothly with zero flash.
  for (const img of track.querySelectorAll('img')) {
    img.loading = 'eager';
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  }

  let current = 0; // real slide index: 0 .. slides.length - 1
  let trackIndex = 1; // index inside track: 0 (cloneLast), 1..N (real), N+1 (cloneFirst)
  let animating = false;

  const controls = document.createElement('div');
  controls.className = 'gallery-controls';
  const dotsWrap = document.createElement('div');
  dotsWrap.className = 'gallery-dots';
  const counter = document.createElement('output');
  counter.setAttribute('aria-live', 'polite');

  const dots = slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'gallery-dot';
    dot.setAttribute('aria-label', 'Go to example ' + (i + 1));
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.append(dot);
    return dot;
  });

  function syncUI() {
    counter.textContent = (current + 1) + ' / ' + slides.length;
    dots.forEach((dot, i) => {
      if (i === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    slides.forEach((slide, i) => {
      const inactive = i !== current;
      slide.setAttribute('aria-hidden', String(inactive));
      for (const el of slide.querySelectorAll('a, button')) {
        if (inactive) el.setAttribute('tabindex', '-1');
        else el.removeAttribute('tabindex');
      }
    });
  }

  function applyTransform(instant) {
    if (instant) track.classList.add('is-instant');
    else track.classList.remove('is-instant');
    track.style.transform = 'translate3d(' + (-trackIndex * 100) + '%, 0, 0)';
    if (instant) void track.offsetWidth; // flush layout so subsequent animated transition triggers cleanly
  }

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function settleWrap() {
    animating = false;
    if (trackIndex === 0) {
      trackIndex = slides.length;
      applyTransform(true);
    } else if (trackIndex === slides.length + 1) {
      trackIndex = 1;
      applyTransform(true);
    }
  }

  function step(delta) {
    if (animating) settleWrap();
    const instant = reducedMotion();
    animating = !instant;
    trackIndex += delta;
    current = (current + delta + slides.length) % slides.length;
    applyTransform(instant);
    if (instant) settleWrap();
    syncUI();
  }

  function goTo(index) {
    if (index === current) return;
    if (animating) settleWrap();
    const instant = reducedMotion();
    animating = !instant;
    current = index;
    trackIndex = index + 1;
    applyTransform(instant);
    syncUI();
  }

  track.addEventListener('transitionend', event => {
    if (event.target !== track || event.propertyName !== 'transform') return;
    settleWrap();
  });

  function arrowButton(label, glyph, delta) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'gallery-arrow';
    control.setAttribute('aria-label', label + ' example');
    control.textContent = glyph;
    control.addEventListener('click', () => step(delta));
    return control;
  }

  gallery.setAttribute('role', 'region');
  controls.append(arrowButton('Previous', '‹', -1), dotsWrap, counter, arrowButton('Next', '›', 1));
  gallery.append(controls);

  // Keyboard navigation
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
      if (slides.some(slide => slide.contains(event.target))) {
        slides[current].querySelector('a')?.focus({ preventScroll: true });
      }
    }
  });

  // Touch swipe navigation
  let startX = null;
  let startY = null;
  viewport.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, { passive: true });
  viewport.addEventListener('touchend', event => {
    if (startX === null) return;
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    startX = startY = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Initialize position without animation
  applyTransform(true);
  syncUI();
}
