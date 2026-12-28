/** Pixels in one wheel event, whatever unit the browser reports. */
export function wheelPixels(event: WheelEvent) {
  return event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
}

/**
 * Tells a trackpad from a mouse wheel. A trackpad opens a gesture with small
 * movements and reports nearly every frame; a wheel sends large, even notches.
 */
export function createWheelReader() {
  let last = -Infinity;
  let previous = 0;
  let varied = 0;
  let trackpad = false;
  return (event: WheelEvent) => {
    const size = Math.abs(wheelPixels(event));
    const gap = event.timeStamp - last;
    if (gap > 180) {
      // After a short silence a strong movement is still the same trackpad: a
      // busy page can hold a swipe back and deliver the rest of it late.
      trackpad = event.deltaMode === 0 && (size < 50 || (trackpad && gap < 1500 && size !== 100 && size !== 120));
      varied = 0;
    } else if (!trackpad && event.deltaMode === 0 && gap < 32 && Math.abs(size - previous) > 1) {
      // A hard flick can open large; its uneven stream still gives it away.
      if (++varied >= 3) trackpad = true;
    }
    last = event.timeStamp;
    previous = size;
    return trackpad;
  };
}
