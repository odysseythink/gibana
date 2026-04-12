// Parses Dev Tools Console syntax: "METHOD /path\n{body}" (multi-request separated by blank lines)

export interface ConsoleRequest {
  method: string;
  path: string;
  body: string;
  lineStart: number;
  lineEnd: number;
}

export function parseRequests(text: string): ConsoleRequest[] {
  const lines = text.split('\n');
  const requests: ConsoleRequest[] = [];
  let current: ConsoleRequest | null = null;
  let bodyLines: string[] = [];

  const methodPattern = /^(GET|POST|PUT|DELETE|HEAD|PATCH)\s+(\S+)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(methodPattern);
    if (m) {
      if (current) {
        current.body = bodyLines.join('\n').trim();
        current.lineEnd = i - 1;
        requests.push(current);
      }
      current = {
        method: m[1].toUpperCase(),
        path: m[2].startsWith('/') ? m[2] : '/' + m[2],
        body: '',
        lineStart: i,
        lineEnd: i,
      };
      bodyLines = [];
    } else if (current) {
      bodyLines.push(line);
    }
  }

  if (current) {
    current.body = bodyLines.join('\n').trim();
    current.lineEnd = lines.length - 1;
    requests.push(current);
  }

  return requests;
}

export function findRequestAtLine(requests: ConsoleRequest[], line: number): ConsoleRequest | null {
  for (const req of requests) {
    if (line >= req.lineStart && line <= req.lineEnd) {
      return req;
    }
  }
  return null;
}
