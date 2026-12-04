import { redirect, type LoaderFunctionArgs } from "react-router-dom";
import { restoreSession } from "./session";
import type { Role } from "../../shared/layout/roleMenus";

// A child loader can start before its parent renders. Guard the data request too.
export function guard<T>(
  role: Role,
  load?: (args: LoaderFunctionArgs) => Promise<T>,
) {
  return async (args: LoaderFunctionArgs) => {
    const user = await restoreSession();
    const url = new URL(args.request.url);
    if (!user)
      throw redirect(
        "/login?next=" + encodeURIComponent(url.pathname + url.search),
      );
    if (user.area !== role) throw redirect("/access-denied");
    return load ? load(args) : null;
  };
}
