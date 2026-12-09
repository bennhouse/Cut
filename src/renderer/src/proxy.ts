// Cut: proxy files. Like DaVinci Resolve, Cut looks for a lighter copy of the opened file and can
// play that instead of the original; cutting, exporting and snapshots always use the original.
// Where a proxy is looked for, in this order:
//  1. a "Proxy" folder next to the original, with a file of the same name (any extension):
//     Clips/C0605.MP4 → Clips/Proxy/C0605.mov (Blackmagic Proxy Generator, Resolve's own proxies);
//  2. Sony cameras: the proxy the camera records in M4ROOT/SUB with the suffix S03:
//     M4ROOT/CLIP/C0605.MP4 → M4ROOT/SUB/C0605S03.MP4, also found when SUB (or the S03 file
//     itself) was copied next to the clip.
// A proxy is used only if it lasts as long as the original (see isProxyUsable).

const { readdir } = window.require('node:fs/promises');
const { join, dirname, basename, extname } = window.require('node:path');

const mediaExtensions = new Set(['.mov', '.mp4', '.m4v', '.mxf', '.mkv', '.avi', '.mts', '.m2ts', '.webm']);

async function listDir(dir: string): Promise<string[]> {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
}

/** The entry of `dir` whose name matches `name` ignoring case (folders and files on macOS are usually case-insensitive, but not always). */
async function findEntry(dir: string, test: (entry: string) => boolean) {
  const entries = await listDir(dir);
  const found = entries.find((entry) => !entry.startsWith('.') && test(entry));
  return found != null ? join(dir, found) : undefined;
}

export async function findProxy(filePath: string): Promise<string | undefined> {
  const dir = dirname(filePath);
  const name = basename(filePath, extname(filePath));
  const lowerName = name.toLowerCase();
  const isMedia = (entry: string) => mediaExtensions.has(extname(entry).toLowerCase());
  const sameName = (entry: string) => isMedia(entry) && basename(entry, extname(entry)).toLowerCase() === lowerName;
  const sonyName = (entry: string) => isMedia(entry) && basename(entry, extname(entry)).toLowerCase() === `${lowerName}s03`;

  // 1. Proxy/<name>.*
  const proxyDir = await findEntry(dir, (entry) => entry.toLowerCase() === 'proxy');
  if (proxyDir != null) {
    const found = await findEntry(proxyDir, sameName);
    if (found != null) return found;
  }

  // 2. Sony: ../SUB/<name>S03.*, SUB/<name>S03.*, <name>S03.* (never the file itself)
  for (const subParent of [dirname(dir), dir]) {
    // eslint-disable-next-line no-await-in-loop
    const subDir = await findEntry(subParent, (entry) => entry.toLowerCase() === 'sub');
    if (subDir == null) continue;
    // eslint-disable-next-line no-await-in-loop
    const found = await findEntry(subDir, sonyName);
    if (found != null) return found;
  }
  return findEntry(dir, sonyName);
}

/** A proxy must show the same span of time as the original: same duration within a frame or two (or 1%). */
export function isProxyUsable(originalDuration: number | undefined, proxyDuration: number | undefined) {
  if (originalDuration == null || proxyDuration == null || !Number.isFinite(originalDuration) || !Number.isFinite(proxyDuration)) return false;
  return Math.abs(originalDuration - proxyDuration) <= Math.max(0.1, originalDuration * 0.01);
}
