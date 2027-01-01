/**
 * Purely elapsed-time, shift-invariant behavioral benchmark curve calibrated to
 * published high-baseline intensive lifestyle clinical trials:
 * - Goodpaster et al., JAMA (2010): -12.1 kg at 12 mo (diet + activity), -9.9 kg (diet-first)
 * - Unick et al. / Look AHEAD, Diabetes Care (2011): -11.2 kg at 12 mo
 *
 * Depends ONLY on elapsed weeks (never on any individual's absolute weight).
 */
export function avgDieterDeltaAtWeek(wk: number): number {
  if (wk <= 0) return 0;
  const loss = -14.2 * (1 - Math.exp(-wk / 12.5));
  const regain = wk > 24 ? 0.1 * (wk - 24) : 0;
  return Math.round(Math.min(0, loss + regain) * 100) / 100;
}
