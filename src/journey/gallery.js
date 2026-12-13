import './gallery.css';

// Keep the journey running when storage is unavailable or has been cleared.
const key = 'kelione.chapter.v1';
export function remember(n) {
  try { localStorage.setItem(key, String(n)); } catch {}
}
function bookmark() {
  try { return Number(localStorage.getItem(key)); } catch { return 0; }
}

export function createGallery({story, input, hud, pause, finish, styles}) {
  const panel = document.getElementById('gallery');
  const menu = document.getElementById('menu');
  const call = document.getElementById('call');
  const resume = document.getElementById('resume');
  const saved = bookmark();
  const select = panel.querySelector('select');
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
    const current = story.waiting ? saved : story.level;
    [...list.children].forEach((el, i) => el.setAttribute('aria-current', String(i === current)));
    panel.querySelector('p').textContent = story.waiting
      ? 'Choose a painting to begin your journey.'
      : 'Choose a painting to start it from the beginning.';
    panel.querySelector('.back').textContent = story.waiting ? 'Back to title' : 'Resume';
    panel.showModal();
  }
  panel.onclose = () => {
    resetInput();
    if (document.activeElement?.matches('.journey')) document.activeElement.blur();
    story.pauseMusic(false);
    pause(false);
  };
  function visit(i) {
    if (story.waiting) hud.begin();
    story.visit(i);
    if (panel.open) panel.close();
    resume.hidden = true;
  }
  story.chapters.forEach(({title, name}, i) => {
    const button = document.createElement('button');
    button.innerHTML = `<img alt="" src="./paintings/${i}.webp"><span>${title}</span><em>${name}</em>`;
    button.onclick = () => visit(i);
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
