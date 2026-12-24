import {Vector3} from 'three';

const arrows = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);

// Move both ends of the orbit along the ground, relative to the current heading.
export function pan(controls, keys, seconds, fast) {
  const right = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
  const down = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'));
  if (!right && !down) return;
  const angle = controls.getAzimuthalAngle();
  const c = Math.cos(angle), s = Math.sin(angle);
  const distance = controls.getDistance() * seconds * (fast ? 1.05 : .35);
  const delta = new Vector3(right*c + down*s, 0, down*c - right*s).setLength(distance);
  controls.object.position.add(delta);
  controls.target.add(delta);
}

export function keyboardPan(controls) {
  const held = new Set();
  let last, fast = false;
  const stop = () => held.clear();
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  document.addEventListener('focusin',stop);
  window.addEventListener('keydown',event=>{
    if (controls.enabled===false) return;
    if (event.key === 'Shift') fast = true;
    if (!arrows.has(event.key) || event.defaultPrevented || event.metaKey ||
        event.ctrlKey || event.altKey || document.querySelector('dialog[open]') ||
        event.target.closest?.('input,textarea,select,[contenteditable]')) return;
    event.preventDefault();
    if (event.repeat || held.has(event.key)) return;
    fast = event.shiftKey;
    if (!held.size) last = performance.now();
    held.add(event.key);
    // A short tap must move even when released between two animation frames.
    pan(controls,held,.045,fast);
  });
  window.addEventListener('keyup',event=>{
    if (event.key === 'Shift') fast = false;
    held.delete(event.key);
  });
  return time=>{
    if (!held.size || time <= last) return;
    pan(controls,held,Math.min(time-last,60)/1000,fast);
    last = time;
  };
}
