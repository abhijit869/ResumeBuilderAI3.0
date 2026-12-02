const invalidJson = () => Response.json({ error: 'Expected a JSON object.' }, { status: 400 });
const tooLarge = () => Response.json({ error: 'Request body is too large.' }, { status: 413 });

export async function readRequestJson(request: Request, maxBytes: number): Promise<Record<string, unknown> | Response> {
  if (Number(request.headers.get('content-length')) > maxBytes) return tooLarge();
  const reader = request.body?.getReader();
  if (!reader) return invalidJson();

  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        return tooLarge();
      }
      text += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== 'object' || Array.isArray(body)) return invalidJson();
    return body as Record<string, unknown>;
  } catch {
    return invalidJson();
  } finally {
    reader.releaseLock();
  }
}
