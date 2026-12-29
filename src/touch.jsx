// Thumb pad for Walk Mode on phones and tablets. Push gently to stroll, all the way to walk fast.
import { useRef, useState } from 'react';

const REACH = 44; // how far the knob travels, in pixels
export function ThumbPad({ control }) {
  const finger = useRef(null), [knob, setKnob] = useState([0, 0]);
  const aim = (e) => {
    const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y), k = d > REACH ? REACH / d : 1;
    setKnob([x * k, y * k]);
    const m = Math.min(1, d / REACH), live = m < 0.14 ? 0 : (m - 0.14) / 0.86; // small dead zone in the middle
    control.current.stick = d ? { x: (x / d) * live, y: (-y / d) * live } : null;
  };
  const release = (e) => { if (finger.current !== e.pointerId) return; finger.current = null; control.current.stick = null; setKnob([0, 0]); };
  return (
    <div className="pad" role="application" aria-label="Walking pad: push in the direction to walk"
      onPointerDown={(e) => { if (finger.current !== null) return; finger.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); aim(e); }}
      onPointerMove={(e) => { if (finger.current === e.pointerId) aim(e); }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      <i style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} />
    </div>
  );
}
