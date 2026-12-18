// PPTX geometry in points. PowerPoint may render the initial view without
// recalculating normAutofit. Choose a first font size before writing the XML.
export const slideLeft = 57.6;
const fullWidth = 960 - 2 * slideLeft;
let canvas;
function widths(lines, title) {
  if (canvas === undefined) {
    try { canvas = new OffscreenCanvas(1, 1).getContext('2d'); }
    catch { canvas = null; }
  }
  if (canvas) canvas.font = (title ? 'bold ' : '') + '100px Arial, sans-serif';
  const cache = new Map();
  return lines.map(line => (line.match(/\s+|\S+/gu) || []).map(word => {
    if (!cache.has(word)) {
      const text = word.replaceAll('\t', '        ');
      // Conservative estimate for workers without a text measurement API.
      const width = canvas ? canvas.measureText(text).width / 100 :
        Array.from(text).reduce((sum, ch) => sum + (/[a-z0-9 ]/.test(ch) ? .64 : 1.1), 0);
      cache.set(word, width);
    }
    return cache.get(word);
  }));
}

export function slideBox(value, title, decorated) {
  const top = title ? 65 : 166, height = title ? 95 : 325;
  const lines = value.split('\n'), runs = widths(lines, title);
  function textHeight(size, width) {
    const limit = width * .94 / size; // reserve space for font substitution
    let count = runs.length;
    for (const line of runs) {
      let used = 0;
      for (const word of line) {
        if (used && used + word > limit) { count++; used = 0; }
        const wraps = Math.max(0, Math.ceil(word / limit) - 1);
        count += wraps;
        used += word - wraps * limit;
      }
    }
    return count * size * 1.23;
  }
  let size = title ? 37 : 24;
  // If text reaches the corner art, leave the lower right quadrant clear.
  const width = !title && decorated && textHeight(size, fullWidth) > 190 ? 704 : fullWidth;
  while (size > 1 && textHeight(size, width) > height) size--;
  return {top, height, width, size};
}
