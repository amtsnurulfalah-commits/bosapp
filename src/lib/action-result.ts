export type ActionErrorCode =
  | "VALIDATION"
  | "PROFILE_REQUIRED"
  | "AUTH"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNKNOWN"
  | "TRANSPORT";

export interface ActionError {
  code: ActionErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;
}

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError };

export function okResult<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function errResult(
  code: ActionErrorCode,
  message: string,
  fieldErrors?: Record<string, string>
): ActionResult<never> {
  return {
    ok: false,
    error: fieldErrors ? { code, message, fieldErrors } : { code, message },
  };
}
