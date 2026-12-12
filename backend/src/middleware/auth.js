import { check } from "../utils/errors.js";
import { profile } from "../repositories/shop.js";
export const authorize =
  ({ auth, db }, role) =>
  async (req, res, next) => {
    const token = /^Bearer ([^\s]+)$/i.exec(
      req.get("authorization") || "",
    )?.[1];
    check(token, 401, "UNAUTHORIZED");
    const { data, error } = await auth.getUser(token);
    check(!error && data?.user?.email_confirmed_at, 401, "UNAUTHORIZED");
    const account = await profile(db, data.user.id);
    check(
      account?.accountStatus === "active" &&
        (role === "user" || role === account.role),
      403,
      "FORBIDDEN",
    );
    req.user = { ...account, email: data.user.email };
    next();
  };
