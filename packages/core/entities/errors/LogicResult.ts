export type LogicResult<T = undefined> =
  | { ok: true; code: string; data?: T }
  | { ok: false; code: string; data?: never };

export function ok<T = undefined>(code: string, data?: T): LogicResult<T> {
  return data !== undefined ? { ok: true, code, data } : { ok: true, code };
}

export function fail(code: string): LogicResult<never> {
  return { ok: false, code };
}
