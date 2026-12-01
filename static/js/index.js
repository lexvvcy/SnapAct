for (const gallery of document.querySelectorAll('.gallery')) {
  const slides = Array.from(gallery.querySelectorAll('figure'));
  let current = 0;
  const controls = document.createElement('div');
  controls.className = 'gallery-controls';
  const counter = document.createElement('output');
  counter.setAttribute('aria-live', 'polite');

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    counter.textContent = (current + 1) + ' / ' + slides.length;
  }

  function button(label, glyph, increment) {
    const control = document.createElement('button');
    control.type = 'button';
    control.setAttribute('aria-label', label + ' example');
    control.textContent = glyph;
    control.addEventListener('click', () => show(current + increment));
    return control;
  }

  gallery.setAttribute('role', 'region');
  controls.append(button('Previous', '‹', -1), counter, button('Next', '›', 1));
  gallery.append(controls);
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
      if (slides.some(slide => slide.contains(event.target))) {
        slides[current].querySelector('a').focus();
      }
    }
  });
  show(0);
}
