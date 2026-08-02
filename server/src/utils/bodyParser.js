const querystring = require('querystring');

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const MAX = 25 * 1024 * 1024; // 25MB cap
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

// Parses a single multipart/form-data body buffer into { fields, files }
// files: [{ fieldName, fileName, contentType, buffer }]
function parseMultipart(buffer, boundary) {
  const fields = {};
  const files = [];
  const boundaryBuf = Buffer.from(`--${boundary}`);
  let start = buffer.indexOf(boundaryBuf);
  while (start !== -1) {
    const next = buffer.indexOf(boundaryBuf, start + boundaryBuf.length);
    if (next === -1) break;
    // part is between start+boundary.length and next, trim leading/trailing CRLF
    let part = buffer.slice(start + boundaryBuf.length, next);
    // strip leading CRLF
    if (part.slice(0, 2).toString() === '\r\n') part = part.slice(2);
    // strip trailing CRLF before next boundary
    if (part.slice(-2).toString() === '\r\n') part = part.slice(0, -2);

    if (part.length > 0) {
      const headerEnd = part.indexOf('\r\n\r\n');
      if (headerEnd !== -1) {
        const rawHeaders = part.slice(0, headerEnd).toString('utf-8');
        const content = part.slice(headerEnd + 4);
        const dispositionMatch = rawHeaders.match(/Content-Disposition:\s*form-data;\s*name="([^"]+)"(?:;\s*filename="([^"]*)")?/i);
        const typeMatch = rawHeaders.match(/Content-Type:\s*([^\r\n]+)/i);
        if (dispositionMatch) {
          const fieldName = dispositionMatch[1];
          const fileName = dispositionMatch[2];
          if (fileName !== undefined) {
            files.push({
              fieldName,
              fileName,
              contentType: typeMatch ? typeMatch[1].trim() : 'application/octet-stream',
              buffer: content
            });
          } else {
            fields[fieldName] = content.toString('utf-8');
          }
        }
      }
    }
    start = next;
  }
  return { fields, files };
}

async function parseBody(req) {
  const contentType = req.headers['content-type'] || '';
  const raw = await readRawBody(req);

  if (contentType.includes('application/json')) {
    if (raw.length === 0) return { body: {}, files: [] };
    try {
      return { body: JSON.parse(raw.toString('utf-8')), files: [] };
    } catch (e) {
      throw new Error('Invalid JSON body');
    }
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    return { body: querystring.parse(raw.toString('utf-8')), files: [] };
  }

  if (contentType.includes('multipart/form-data')) {
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    const boundary = boundaryMatch ? (boundaryMatch[1] || boundaryMatch[2]) : null;
    if (!boundary) return { body: {}, files: [] };
    const { fields, files } = parseMultipart(raw, boundary);
    return { body: fields, files };
  }

  return { body: {}, files: [] };
}

module.exports = { parseBody };
