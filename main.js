const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('[data-scene]')];
const bird = document.querySelector('.bird');
const wingCanvas = bird.querySelector('canvas');
const wingContext = wingCanvas.getContext('2d');
const wingFrames = new Image();
const frameWidth = wingCanvas.width;
const frameHeight = wingCanvas.height;
const frameCount = 8;
const glide = 2;
const frameDuration = 74;
let frame, previousScroll = scrollY, flightStart, lastScroll, renderedPose;

function paintWings(pose) {
  if (!wingFrames.complete || !wingFrames.naturalWidth || pose === renderedPose) return;
  wingContext.clearRect(0, 0, frameWidth, frameHeight);
  wingContext.drawImage(wingFrames,
    (pose % 4) * frameWidth, Math.floor(pose / 4) * frameHeight, frameWidth, frameHeight,
    0, 0, frameWidth, frameHeight);
  renderedPose = pose;
  wingCanvas.hidden = false;
  bird.classList.add('sprite-ready');
}

wingFrames.addEventListener('load', () => paintWings(glide));
wingFrames.src = 'assets/pescarus-zbor.webp';

function draw(now) {
  frame = undefined;
  if (motion.matches) {
    previousScroll = scrollY;
    flightStart = lastScroll = undefined;
    paintWings(glide);
    return;
  }
  const moving = scrollY !== previousScroll;
  previousScroll = scrollY;
  if (moving) {
    flightStart ??= now;
    lastScroll = now;
  }
  for (const scene of scenes) {
    const rect = scene.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) continue;
    const distance = rect.top + rect.height / 2 - innerHeight / 2;
    const drift = Math.max(-18, Math.min(18, distance * .055));
    scene.style.setProperty('--drift', `${drift}px`);
  }
  const rect = scenes[0].getBoundingClientRect();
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
      target.classList.add('reveal');
      observer.unobserve(target);
    }
  }, { threshold: .12 });
  for (const group of document.querySelectorAll('.grid, .issues, .quotes')) {
    [...group.children].forEach((item, index) => {
      item.style.setProperty('--delay', `${index * 65}ms`);
      observer.observe(item);
    });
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
if (recent && controls) {
  function updateCarousel() {
    const end = recent.scrollWidth - recent.clientWidth;
    controls.hidden = end < 3;
    controls.querySelector('[data-step="-1"]').disabled = recent.scrollLeft < 3;
    controls.querySelector('[data-step="1"]').disabled = recent.scrollLeft > end - 3;
  }
  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => recent.scrollBy({
      left: recent.clientWidth * .82 * Number(button.dataset.step),
      behavior: motion.matches ? 'instant' : 'smooth',
    }));
  }
  recent.addEventListener('scroll', updateCarousel, { passive: true });
  new ResizeObserver(updateCarousel).observe(recent);
}
