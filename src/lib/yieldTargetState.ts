/** Keep the current analysis target in the URL, including across page restarts. */
export function readYieldTarget(params: URLSearchParams): number {
  const raw = params.get('yield');
  if (raw === null || raw.trim() === '') return 5;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 1 && value <= 10 && Number.isInteger(value * 2)
    ? value
    : 5;
}

export function withYieldTarget(params: URLSearchParams, value: number): URLSearchParams {
  const next = new URLSearchParams(params);
  next.set('yield', value.toFixed(1));
  return next;
}