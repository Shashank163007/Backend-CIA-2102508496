export function check(ok, status = 404, code = "NOT_FOUND") {
  if (!ok) throw Object.assign(new Error(code), { http: status, code });
  return ok;
}
