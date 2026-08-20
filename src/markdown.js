// markdown.js — a deliberately small, safe Markdown-to-HTML renderer used only
// for the live preview pane. It is NOT a general-purpose Markdown engine; it
// supports exactly the subset ReadmeKit itself emits: headings, blockquotes,
// bullet lists, tables, fenced code blocks, inline code, bold, images and
// links.
//
// Security: every piece of user text is HTML-escaped BEFORE any markup is
// applied, so raw HTML in a project field can never execute. This module is
// pure (no DOM) and therefore unit-testable under node.

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Inline formatting: images, links, bold, inline code. Input MUST be escaped. */
export function renderInline(escaped) {
  let s = escaped;
  // images: ![alt](url)
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, url) => {
    return `<img src="${sanitizeUrl(url)}" alt="${alt}" loading="lazy">`;
  });
  // links: [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text, url) => {
    return `<a href="${sanitizeUrl(url)}" rel="noopener noreferrer">${text}</a>`;
  });
  // inline code: `code`
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // bold: **text**
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s;
}

/** Only allow http(s), protocol-relative, anchors and mailto in preview urls. */
export function sanitizeUrl(url) {
  const u = String(url).trim();
  if (/^(https?:)?\/\//i.test(u)) return u;
  if (/^(#|mailto:|\/)/.test(u)) return u;
  return '#';
}

/** Render the ReadmeKit Markdown subset to an HTML string. */
export function renderMarkdown(md) {
  const lines = String(md ?? '').split('\n');
  const html = [];
  let i = 0;

  const flushList = (buf) => {
    if (buf.length) {
      html.push('<ul>' + buf.map((x) => `<li>${x}</li>`).join('') + '</ul>');
      buf.length = 0;
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fence = line.match(/^(`{3,})(.*)$/);
    if (fence) {
      const marker = fence[1];
      const body = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(marker)) {
        body.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      html.push(`<pre><code>${escapeHtml(body.join('\n'))}</code></pre>`);
      continue;
    }

    // Table (header row followed by a separator row of dashes)
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const header = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|')) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      let t = '<table><thead><tr>';
      t += header.map((c) => `<th>${renderInline(escapeHtml(c))}</th>`).join('');
      t += '</tr></thead><tbody>';
      for (const r of rows) {
        t += '<tr>' + r.map((c) => `<td>${renderInline(escapeHtml(c))}</td>`).join('') + '</tr>';
      }
      t += '</tbody></table>';
      html.push(t);
      continue;
    }

    // Headings
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      html.push(`<h${level}>${renderInline(escapeHtml(h[2]))}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${renderInline(escapeHtml(buf.join(' ')))}</blockquote>`);
      continue;
    }

    // Bullet list (supports GitHub task-list checkboxes: `- [ ]` / `- [x]`)
    if (/^[-*]\s+/.test(line)) {
      const buf = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        const item = lines[i].replace(/^[-*]\s+/, '');
        const task = item.match(/^\[([ xX])\]\s+(.*)$/);
        if (task) {
          const checked = task[1].toLowerCase() === 'x';
          buf.push(
            `<label class="task"><input type="checkbox" disabled${checked ? ' checked' : ''}> ${renderInline(escapeHtml(task[2]))}</label>`
          );
        } else {
          buf.push(renderInline(escapeHtml(item)));
        }
        i++;
      }
      flushList(buf);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        buf.push(renderInline(escapeHtml(lines[i].replace(/^\d+\.\s+/, ''))));
        i++;
      }
      html.push('<ol>' + buf.map((x) => `<li>${x}</li>`).join('') + '</ol>');
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Paragraph (consume consecutive non-structural lines)
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,6}\s|>\s?|[-*]\s|\d+\.\s|`{3,})/.test(lines[i])
    ) {
      para.push(lines[i]);
      i++;
    }
    html.push(`<p>${renderInline(escapeHtml(para.join(' ')))}</p>`);
  }

  return html.join('\n');
}

function splitRow(line) {
  let s = line.trim();
  s = s.replace(/^\|/, '').replace(/\|$/, '');
  // split on unescaped pipes
  return s.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim());
}
