import { readFileSync, readdirSync } from 'node:fs';

export function loadChunks() {
  const dir = new URL('./docs/', import.meta.url);
  const chunks = [];
  for (const source of readdirSync(dir).filter(name => name.endsWith('.md')).sort()) {
    const markdown = readFileSync(new URL(source, dir), 'utf8');
    const headings = [];
    let lines = [];
    let sequence = 0;
    function flush() {
      const body = lines.join('\n').trim();
      lines = [];
      if (!body || headings.length < 2) return;
      const title = headings.join(' / ');
      chunks.push({
        id: `${source}:${++sequence}`,
        input: `title: ${title} | text: ${body}`,
        metadata: { source, text: `${title}\n${body}` },
      });
    }
    for (const line of markdown.split(/\r?\n/)) {
      const heading = /^(#{1,3})\s+(.+)$/.exec(line);
      if (!heading) lines.push(line);
      else {
        flush();
        headings.length = heading[1].length - 1;
        headings.push(heading[2].trim());
      }
    }
    flush();
  }
  return chunks;
}
