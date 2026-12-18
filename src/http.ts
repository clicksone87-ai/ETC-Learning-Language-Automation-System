// Keep the status and an optional deadline. Never retain response bodies or arbitrary headers.
export class ProviderHttpError extends Error {
  readonly status: number;
  readonly retryAt?: Date;

  constructor(status: number, retryAfter?: string | null, now = Date.now()) {
    super("HTTP " + status);
    this.status = status;
    if (status !== 429 && status !== 503) return;
    const value = retryAfter?.trim();
    if (!value || value.length > 29) return;
    // RFC 9110 delay-seconds or the standard GMT date. Round-trip dates to reject
    // ambiguous numeric formats, impossible days and permissive Date.parse guesses.
    const seconds = /^[0-9]+$/.test(value);
    const date = new Date(seconds ? now + Number(value) * 1000 : Date.parse(value));
    if (!(date.getTime() > now) || date.getUTCFullYear() > 9999) return;
    if (!seconds && date.toUTCString() !== value) return;
    this.retryAt = date;
  }
}

export function checkResponse(response: Response) {
  if (response.ok) return;
  void response.body?.cancel().catch(() => {});
  throw new ProviderHttpError(response.status, response.headers.get("retry-after"));
}
