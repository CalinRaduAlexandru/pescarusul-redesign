const motion = matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('[data-scene]')];
const bird = document.querySelector('.bird');
let frame, previousScroll = scrollY, velocity = 0, phase = 0;

function draw() {
  frame = undefined;
  if (motion.matches) return;
  const delta = scrollY - previousScroll;
  previousScroll = scrollY;
  velocity = Math.min(20, Math.abs(delta) + velocity * .78);
  phase += Math.min(.38, velocity * .016);
  for (const scene of scenes) {
    const rect = scene.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) continue;
    const distance = rect.top + rect.height / 2 - innerHeight / 2;
    const drift = Math.max(-18, Math.min(18, distance * .055));
    scene.style.setProperty('--drift', `${drift}px`);
  }
  const hero = scenes[0];
  const rect = hero.getBoundingClientRect();
  if (rect.bottom > 0) {
    const progress = Math.max(0, Math.min(1, scrollY / (rect.height + 100)));
    bird.style.setProperty('--bird-x', `${progress * rect.width * .43}px`);
    bird.style.setProperty('--bird-y', `${Math.sin(progress * Math.PI) * rect.height * .11}px`);
    bird.style.setProperty('--bank', `${-8 + progress * 10}deg`);
    bird.style.setProperty('--flap', String(1 - Math.abs(Math.sin(phase)) * Math.min(.52, velocity * .027)));
  }
  if (velocity > .15) frame = requestAnimationFrame(draw);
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
