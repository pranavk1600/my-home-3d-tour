// Thumb pad for Walk Mode on phones and tablets. Push gently to stroll, all the way to walk fast.
import { useRef } from 'react';

const REACH = 44; // how far the knob travels, in pixels
export function ThumbPad({ control }) {
  // The knob is moved directly: a finger reports up to 120 times a second, too often to rebuild anything
  const finger = useRef(null), knob = useRef(null), centre = useRef([0, 0]);
  const place = (x, y) => { knob.current.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
  const aim = (e) => {
    const x = e.clientX - centre.current[0], y = e.clientY - centre.current[1], d = Math.hypot(x, y), k = d > REACH ? REACH / d : 1;
    place(x * k, y * k);
    const m = Math.min(1, d / REACH), live = m < 0.14 ? 0 : (m - 0.14) / 0.86; // small dead zone in the middle
    control.current.stick = live ? { x: (x / d) * live, y: (-y / d) * live } : null; control.current.kick?.();
  };
  const release = (e) => { if (finger.current !== e.pointerId) return; finger.current = null; control.current.stick = null; if (knob.current) place(0, 0); };
  return (
    <div className="pad" role="application" aria-label="Walking pad: push in the direction to walk" onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => { if (finger.current !== null) return; finger.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); const b = e.currentTarget.getBoundingClientRect(); centre.current = [b.left + b.width / 2, b.top + b.height / 2]; aim(e); }}
      onPointerMove={(e) => { if (finger.current === e.pointerId) aim(e); }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <i ref={knob} />
    </div>
  );
}
