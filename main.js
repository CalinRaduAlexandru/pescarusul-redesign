const motion = matchMedia('(prefers-reduced-motion: reduce)');
const parallaxLayers = [...document.querySelectorAll('[data-depth]')].map(layer => ({
  layer,
  frame: layer.closest('[data-parallax-frame]') || layer.parentElement,
  depth: Math.max(0, Number(layer.dataset.depth) || 0),
}));
const hero = document.querySelector('.hero');
const bird = document.querySelector('.bird');
const birds = [...document.querySelectorAll('.bird')].map(element => {
  const canvas = element.querySelector('canvas');
  return { element, canvas, context: canvas?.getContext('2d'), pose: undefined };
});
const wingFrames = new Image();
const frameCount = 8;
const glide = 2;
const frameDuration = 74;
let frame, previousScroll = scrollY, flightStart, lastScroll;

function paintWings(pose, birdFrame = birds[0]) {
  if (!birdFrame?.context || !wingFrames.complete || !wingFrames.naturalWidth || pose === birdFrame.pose) return;
  const { element, canvas, context } = birdFrame;
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.drawImage(wingFrames,
    (pose % 4) * width, Math.floor(pose / 4) * height, width, height,
    0, 0, width, height);
  birdFrame.pose = pose;
  canvas.hidden = false;
  element.classList.add('sprite-ready');
}

if (birds.length) {
  wingFrames.addEventListener('load', () => birds.forEach(item => paintWings(glide, item)));
  wingFrames.src = 'assets/pescarus-zbor.webp';
}

function movePhotography() {
  const viewportHeight = window.innerHeight;
  const strength = window.innerWidth <= 600 ? .76 : 1;
  for (const { layer, frame, depth } of parallaxLayers) {
    const rect = frame.getBoundingClientRect();
    if (rect.height === 0 || rect.bottom < 0 || rect.top > viewportHeight) continue;

    // Measure the frame instead of the transformed image so scroll never feeds back into the offset.
    const progress = (viewportHeight - 2 * rect.top - rect.height) / (viewportHeight + rect.height);
    const travel = Math.min(depth * strength, rect.height * .13);
    const offset = Math.max(-1, Math.min(1, progress)) * travel;
    layer.style.setProperty('--parallax-offset', `${offset.toFixed(2)}px`);
    layer.style.setProperty('--parallax-cover', (1 + 2 * (travel + 1) / rect.height).toFixed(4));
  }
}

function draw(now) {
  frame = undefined;
  if (motion.matches) {
    previousScroll = scrollY;
    flightStart = lastScroll = undefined;
    birds.forEach(item => paintWings(glide, item));
    return;
  }
  movePhotography();
  if (!hero || !bird) return;

  const moving = scrollY !== previousScroll;
  previousScroll = scrollY;
  if (moving) {
    flightStart ??= now;
    lastScroll = now;
  }
  const rect = hero.getBoundingClientRect();
  const elapsed = flightStart === undefined ? 0 : now - flightStart;
  const flying = flightStart !== undefined && rect.bottom > 0 &&
    (now - lastScroll < 250 || elapsed % (frameCount * frameDuration) >= frameDuration);
  if (!flying) flightStart = lastScroll = undefined;
  if (rect.bottom > 0) {
    const progress = Math.max(0, Math.min(1, scrollY / (rect.height + 100)));
    bird.style.setProperty('--bird-x', `${progress * rect.width * .32}px`);
    bird.style.setProperty('--bird-y', `${Math.sin(progress * Math.PI) * rect.height * .07}px`);
    bird.style.setProperty('--bank', `${-8 + progress * 10}deg`);
    paintWings(flying ? (glide + Math.floor(elapsed / frameDuration)) % frameCount : glide);
    birds.slice(1).forEach((item, index) => {
      item.element.style.setProperty('--bird-x', `${progress * rect.width * (.045 - index * .014)}px`);
      const rise = rect.width <= 700 ? 4 : 12 + index * 6;
      item.element.style.setProperty('--bird-y', `${Math.sin(progress * Math.PI) * rise}px`);
      const tick = Math.floor(elapsed / (frameDuration + (index + 1) * 23));
      paintWings(flying ? (glide + tick + (index + 1) * 2) % frameCount : glide, item);
    });
  }
  if (flying) frame = requestAnimationFrame(draw);
}

function schedule() {
  if (frame === undefined) frame = requestAnimationFrame(draw);
}

addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
motion.addEventListener('change', schedule);
schedule();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (!motion.matches) target.classList.add('is-entering');
      observer.unobserve(target);
    }
  }, { rootMargin: '0px 0px -24px 0px', threshold: .03 });
  for (const item of document.querySelectorAll('[data-reveal]')) {
    const siblings = [...item.parentElement.children].filter(element => element.hasAttribute('data-reveal'));
    const requestedDelay = item.dataset.revealDelay ?? siblings.indexOf(item) * 70;
    const delay = Math.min(280, Math.max(0, Number(requestedDelay) || 0));
    item.style.setProperty('--reveal-delay', `${delay}ms`);
    observer.observe(item);
  }
}

for (const image of document.querySelectorAll('img[data-fallback]')) {
  const fallBack = () => {
    image.src = image.dataset.fallback;
    delete image.dataset.fallback;
  };
  if (image.complete && !image.naturalWidth) fallBack();
  else image.addEventListener('error', fallBack, { once: true });
}

const recent = document.querySelector('.recent');
const controls = document.querySelector('.carousel-controls');
const carouselDots = document.querySelector('.carousel-dots');
if (recent && controls) {
  const cards = [...recent.children];
  const dots = [...(carouselDots?.querySelectorAll('button[data-slide]') || [])];

  function slideOffset(index, end) {
    const first = cards[0].getBoundingClientRect().left;
    return Math.min(end, cards[index].getBoundingClientRect().left - first);
  }

  function updateCarousel() {
    const end = recent.scrollWidth - recent.clientWidth;
    controls.hidden = end < 3;
    if (carouselDots) carouselDots.hidden = end < 3;
    controls.querySelector('[data-step="-1"]').disabled = recent.scrollLeft < 3;
    controls.querySelector('[data-step="1"]').disabled = recent.scrollLeft > end - 3;
    let active = 0;
    let nearest = Infinity;
    for (const [index] of cards.entries()) {
      const distance = Math.abs(recent.scrollLeft - slideOffset(index, end));
      if (distance < nearest) {
        nearest = distance;
        active = index;
      }
    }
    for (const dot of dots) {
      if (Number(dot.dataset.slide) === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    }
  }
  for (const button of controls.querySelectorAll('button[data-step]')) {
    button.addEventListener('click', () => recent.scrollBy({
      left: recent.clientWidth * .82 * Number(button.dataset.step),
      behavior: motion.matches ? 'instant' : 'smooth',
    }));
  }
  for (const dot of dots) {
    const index = Number(dot.dataset.slide);
    if (!cards[index]) continue;
    dot.addEventListener('click', () => recent.scrollTo({
      left: slideOffset(index, recent.scrollWidth - recent.clientWidth),
      behavior: motion.matches ? 'instant' : 'smooth',
    }));
  }
  recent.addEventListener('scroll', updateCarousel, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(updateCarousel).observe(recent);
  else addEventListener('resize', updateCarousel);
  updateCarousel();
}

for (const signup of document.querySelectorAll('.signup')) {
  function checkSignup() {
    const form = signup.querySelector('iframe');
    if (!form) return;
    if (!form.title) form.title = 'Formular de abonare Pescărușul';
    if (form.dataset.bhvSized === 'true') {
      clearTimeout(signupTimeout);
      signupObserver.disconnect();
      // Let the iframe paint at the measured size before replacing the preview.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        signup.classList.add('form-ready');
        signup.removeAttribute('aria-busy');
      }));
    }
  }
  const signupObserver = new MutationObserver(checkSignup);
  const signupTimeout = setTimeout(() => {
    signup.classList.add('form-unavailable');
    signup.removeAttribute('aria-busy');
    signupObserver.disconnect();
  }, 6500);
  signupObserver.observe(signup, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-bhv-sized'] });
  checkSignup();
}
