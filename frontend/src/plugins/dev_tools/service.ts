export interface ProxyResponse {
  status: number;
  body: string;
  contentType: string;
}

export async function sendConsoleRequest(method: string, path: string, body: string): Promise<ProxyResponse> {
  const res = await window.fetch('/api/console/proxy', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'kbn-xsrf': 'true',
    },
    body: JSON.stringify({ method, path, body }),
  });

  const text = await res.text();
  return {
    status: res.status,
    body: text,
    contentType: res.headers.get('Content-Type') || 'text/plain',
  };
}
