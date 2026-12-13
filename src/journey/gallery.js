import './gallery.css';

// Keep the journey running when storage is unavailable or has been cleared.
const key = 'kelione.chapter.v1';
export function remember(n) {
  try { localStorage.setItem(key, String(n)); } catch {}
}
function bookmark() {
  try { return Number(localStorage.getItem(key)); } catch { return 0; }
}

export function createGallery({story, input, hud, pause, performanceMode, finish, styles}) {
  const panel = document.getElementById('gallery');
  const menu = document.getElementById('menu');
  const call = document.getElementById('call');
  const resume = document.getElementById('resume');
  const saved = bookmark();
  const select = panel.querySelector('#finish');
  const mode = panel.querySelector('#mode');
  const lite = panel.querySelector('#lite');
  lite.onclick = () => {
    const on = lite.getAttribute('aria-pressed') !== 'true';
    lite.setAttribute('aria-pressed', String(on));
    performanceMode(on);
  };
  const list = panel.querySelector('nav');
  styles.forEach((name, i) => select.add(new Option(name, i)));
  select.onchange = () => { finish.value = Number(select.value); };

  function resetInput() {
    input.keys.clear();
    input.pressed.clear();
    input.clicks.length = 0;
    input.cursor.inside = false;
    input.press = null;
    Object.assign(input.mouse, { x: 0, y: 0, wheel: 0, middle: false, right: false });
    document.exitPointerLock?.();
  }
  function toggle() {
    if (panel.open) { panel.close(); return; }
    resetInput();
    pause(true);
    story.pauseMusic(true);
    select.value = String(finish.value);
    mode.value = story.dream ? 'dream' : 'journey';
    const current = story.waiting ? saved : story.level;
    [...list.children].forEach((el, i) => el.setAttribute('aria-current', String(i === current)));
    const back = panel.querySelector('.back');
    mode.onchange = () => {
      const changing = (mode.value === 'dream') !== story.dream;
      back.textContent = changing ? 'Start ' + (mode.value === 'dream' ? 'Dream' : 'Journey') : story.waiting ? 'Back to title' : 'Resume';
      back.onclick = changing ? () => visit(story.level, mode.value === 'dream') : toggle;
      panel.querySelector('p').textContent = mode.value === 'dream'
        ? 'Select a painting for an automatic tour. Drag to look around. Press P or tap the top left to leave.'
        : 'Choose a painting to begin on foot, in the water or in flight.';
    };
    mode.onchange();
    panel.showModal();
  }
  panel.onclose = () => {
    resetInput();
    if (document.activeElement?.matches('.journey')) document.activeElement.blur();
    story.pauseMusic(false);
    pause(false);
  };
  function visit(i, tour = false) {
    if (story.waiting) hud.begin();
    story.visit(i, tour);
    if (panel.open) panel.close();
    resume.hidden = true;
  }
  story.chapters.forEach(({title, name}, i) => {
    const button = document.createElement('button');
    button.innerHTML = `<img alt="" src="./paintings/${i}.webp"><span>${title}</span><em>${name}</em>`;
    button.onclick = () => visit(i, mode.value === 'dream');
    list.append(button);
  });
  if (story.waiting && saved > 0 && story.chapters[saved]) {
    resume.textContent = 'Continue · ' + story.chapters[saved].name;
    resume.hidden = false;
    resume.onclick = () => visit(saved);
  }
  panel.querySelector('.back').onclick = toggle;
  menu.hidden = false;
  menu.onclick = toggle;
  const dream = document.getElementById('dream');
  dream.hidden = !story.waiting;
  dream.onclick = () => visit(0, true);
  call.onclick = () => { story.call(); call.blur(); };
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) toggle();
    } else if (panel.open || e.code === 'Tab' || e.target.closest?.('button')) {
      e.stopImmediatePropagation();
    } else if (e.code === 'KeyG' && !story.waiting && !e.repeat) {
      story.call();
    }
  }, true);
}
