export async function onRequestGet(context) {
  const { request, env, params } = context;
  const slug = String(params.slug || "").toLowerCase().trim();
  const url = new URL(request.url);

  // स्टॅटिक फाईल्स किंवा राखीव राऊट्स सोडून द्या
  if (!slug || slug.includes(".") || ["admin", "index", "page", "data", "assets"].includes(slug)) {
    return context.next();
  }

  // त्या slug ची JSON फाईल अस्तित्वात आहे का ते तपासा
  const [pageJsonRes, settingsRes, templateRes] = await Promise.all([
    env.ASSETS.fetch(new URL(`/data/pages/${slug}.json`, url.origin)),
    env.ASSETS.fetch(new URL("/data/settings.json", url.origin)),
    env.ASSETS.fetch(new URL("/page.html", url.origin)),
  ]);

  if (!pageJsonRes.ok) {
    return new Response("404 - Page Not Found", { status: 404 });
  }

  const pageData = await pageJsonRes.json();
  const settings = settingsRes.ok ? await settingsRes.json() : {};
  const siteTitle = settings.siteTitle || "College Website";
  const plainDesc = (pageData.content || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 155);

  const fullTitle = `${pageData.title} | ${siteTitle}`;

  return new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(fullTitle); } })
    .on('meta[name="description"]', { element(el) { if (plainDesc) el.setAttribute("content", plainDesc); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute("content", fullTitle); } })
    .on('meta[property="og:description"]', { element(el) { if (plainDesc) el.setAttribute("content", plainDesc); } })
    .on('link#dyn-canonical', { element(el) { el.setAttribute("href", url.toString()); } })
    .transform(templateRes);
}