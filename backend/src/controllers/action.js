import { check } from "../utils/errors.js";
import { z } from "zod";
const empty = z.strictObject({});
export function action(schema, handler, status = 200) {
  return async (req, res) => {
    const parsed = z
      .strictObject({
        body: schema.body ?? empty,
        query: schema.query ?? empty,
        params: schema.params ?? empty,
      })
      .safeParse({
        body: req.body === undefined ? {} : req.body,
        params: req.params,
        query: req.query,
      });
    check(parsed.success, 422, "INVALID_INPUT");
    const result = await handler({
      ...parsed.data,
      user: req.user,
      file: req.file,
      key: req.get("Idempotency-Key"),
    });
    if (status === 204) return res.status(204).end();
    if (result?.meta) return res.json(result);
    res
      .status(result?.replay ? 200 : status)
      .json({ data: result?.replay ? result.order : result });
  };
}
