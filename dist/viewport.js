// Viewport transforms are deliberately independent of project geometry and undo.
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const ZOOM_MIN = .25;
export const ZOOM_MAX = 2.5;
export const clampZoom = value => clamp(value, ZOOM_MIN, ZOOM_MAX);
export function zoomFromWheel(scale, delta, mode = 0) {
  const factor = mode === 2 ? 240 : mode === 1 ? 16 : 1;
  return clampZoom(scale * Math.exp(-clamp(delta * factor, -480, 480) / 520));
}
export function locateAnchor(rect, x, y) {
  return { x: (x - rect.left) / (rect.width || 1), y: (y - rect.top) / (rect.height || 1) };
}
export function anchorCorrection(rect, anchor, x, y) {
  return { x: x - (rect.left + rect.width * anchor.x), y: y - (rect.top + rect.height * anchor.y) };
}
export const keepPanBounded = ({x,y}) => ({ x: clamp(x,-48000,48000), y: clamp(y,-48000,48000) });
