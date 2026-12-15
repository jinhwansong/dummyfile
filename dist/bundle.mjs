import { generate } from './core.mjs?v=sampledeck-6';
import { writeZip } from './zip.mjs?v=sampledeck-6';
export { archiveSize } from './zip.mjs?v=sampledeck-6';

export function buildZip(entries, options) {
  return writeZip(entries, options, (item, write) =>
    generate({ ...item, signal: options.signal, write }));
}
