import { defineMiddleware } from "astro:middleware";
import { isAdmin } from "@/lib/auth";

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const ok = await isAdmin(context.request);
    if (!ok) {
      return context.redirect("/admin/login");
    }
  }

  return next();
});
