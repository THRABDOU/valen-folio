import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const root = "https://ike-folio.vercel.app/";
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const json = (value) =>
  '<script type="application/ld+json">' +
  JSON.stringify({ "@context": "https://schema.org", ...value }).replaceAll(
    "<",
    "\\u003c",
  ) +
  "</script>";
export function publishPages(dir, { artworks, meta }) {
  const template = readFileSync(join(dir, "index.html"), "utf8");
  const artist = { "@type": "Person", name: meta.name, url: root };
  const pages = artworks.map((a) => {
    if (!/^[\w-]+$/.test(a.id)) throw Error("Invalid artwork id");
    const path = "work/" + a.id + ".html";
    return { a, path, url: root + path };
  });
  mkdirSync(join(dir, "work"), { recursive: true });
  const list = pages
    .map(
      ({ a, path }) =>
        '<li><a href="/' + path + '">' + escape(a.title) + "</a></li>",
    )
    .join("");
  const home = template
    .replace(
      "</head>",
      () =>
        json({
          "@type": "CollectionPage",
          url: root,
          name: meta.name,
          creator: artist,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: pages.map(({ a, url }, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: a.title,
              url,
            })),
          },
        }) + "</head>",
    )
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root"><noscript><h1>' +
        escape(meta.name) +
        "</h1><ul>" +
        list +
        "</ul></noscript></div>",
    );
  writeFileSync(join(dir, "index.html"), home);
  for (const { a, path, url } of pages) {
    const title = a.title + " — " + meta.name;
    const description =
      [a.format, a.year, a.medium, a.description?.trim()]
        .filter(Boolean)
        .join(" · ") || title;
    const image = new URL(a.imageUrl, root).href;
    const tags = {
      "og:title": title,
      "og:type": "website",
      "og:url": url,
      "og:image": image,
      "og:image:alt": a.title,
      "og:description": description,
    };
    const head = [
      "<title>" + escape(title) + "</title>",
      '<link rel="canonical" href="' + url + '">',
      '<meta name="description" content="' + escape(description) + '">',
      ...Object.entries(tags).map(
        ([key, value]) =>
          '<meta property="' + key + '" content="' + escape(value) + '">',
      ),
      json({
        "@type": "VisualArtwork",
        name: a.title,
        creator: artist,
        image,
        url,
        description,
        artform: a.format,
        artMedium: a.medium || undefined,
        dateCreated: a.year ? String(a.year) : undefined,
        keywords: a.tags,
      }),
    ].join("\n");
    const content =
      '<noscript><main><a href="/">' +
      escape(meta.name) +
      " / Index</a><h1>" +
      escape(a.title) +
      "</h1><p>" +
      escape(description) +
      '</p><img style="max-width:100%" src="' +
      escape(a.imageUrl) +
      '" alt="' +
      escape(a.title) +
      '"></main></noscript>';
    const html = template
      .replace(
        /<title>[^<]*<\/title>|<meta\s+(?:name="description"|property="og:[^"]+")[^>]*>|<link\s+rel="canonical"[^>]*>|<link\s+rel="preload"\s+as="image"[^>]*>/g,
        "",
      )
      .replace("</head>", () => head + "\n</head>")
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + content + "</div>",
      );
    writeFileSync(join(dir, path), html);
  }
  const locations = [root, ...pages.map((p) => p.url)].map(
    (url) => "<url><loc>" + url + "</loc></url>",
  );
  writeFileSync(
    join(dir, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      locations.join("\n") +
      "</urlset>\n",
  );
}
