export async function onRequest(context) {
  const { request, next, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  if (
    path.startsWith("/admin") ||
    path.startsWith("/data/") ||
    path.startsWith("/assets/") ||
    /\.(json|js|css|png|jpg|jpeg|webp|svg|ico|pdf|xml|txt)$/i.test(path)
  ) {
    return next();
  }

  const response = await next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;

  let settings = null;
  try {
    const res = await env.ASSETS.fetch(new URL("/data/settings.json", url.origin));
    if (res.ok) settings = await res.json();
  } catch {
    return response;
  }
  if (!settings) return response;

  const isHome = path === "/" || path === "/index.html";
  return new HTMLRewriter()
    .on("title#dyn-title", {
      element(el) {
        if (isHome && settings.siteTitle) {
          el.setInnerContent(`${settings.siteTitle}${settings.siteSlogan ? " | " + settings.siteSlogan : ""}`);
        }
      },
    })
    .on("meta#dyn-desc", {
      element(el) {
        if (isHome && (settings.siteSlogan || settings.instituteName)) {
          el.setAttribute("content", `${settings.siteTitle || ""} - ${settings.siteSlogan || settings.instituteName}`);
        }
      },
    })
    .on("link#dyn-favicon", {
      element(el) {
        if (settings.faviconUrl) el.setAttribute("href", settings.faviconUrl);
      },
    })
    .transform(response);
}
