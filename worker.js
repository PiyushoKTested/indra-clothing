
const CATEGORIES = ["Hoodies","Sweatshirts","Sweaters","Jackets","T-shirts","Dry Fit","Shirts","Jeans","Pants","Lowers"];
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;

function cors(origin, env) {
  const allowed = env.ALLOWED_ORIGIN || origin || "*";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-Admin-Password",
    "Vary": "Origin"
  };
}

function json(data, status = 200, origin, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...cors(origin, env)
    }
  });
}

function safePath(path) {
  if (
    typeof path !== "string" ||
    !path.startsWith("images/") ||
    path.includes("..") ||
    path.startsWith("/") ||
    !IMAGE_EXT.test(path)
  ) return false;

  const parts = path.split("/");
  return parts.length >= 3 &&
    CATEGORIES.includes(parts[1]) &&
    parts.length <= 4;
}

// GitHub Contents API
async function gh(env, path, options = {}) {
  if (!env.GITHUB_REPO || !env.GITHUB_TOKEN) {
    throw new Error("Missing GITHUB_REPO or GITHUB_TOKEN Cloudflare secret.");
  }

  const response = await fetch(
    "https://api.github.com/repos/" +
    env.GITHUB_REPO +
    "/contents/" +
    path.split("/").map(encodeURIComponent).join("/"),
    {
      ...options,
      headers: {
        "Authorization": "Bearer " + env.GITHUB_TOKEN,
        "User-Agent": "indra-clothing-cloudflare",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    }
  );

  const raw = await response.text();
  let data = {};

  try {
    data = JSON.parse(raw);
  } catch (e) {}

  if (!response.ok) {
    throw new Error(
      "GitHub HTTP " + response.status +
      " | " + (data.message || raw.slice(0, 500) || "Unknown error")
    );
  }

  return data;
}

// GitHub repository tree
async function tree(env) {
  if (!env.GITHUB_REPO || !env.GITHUB_TOKEN) {
    throw new Error("Missing GITHUB_REPO or GITHUB_TOKEN Cloudflare secret.");
  }

  const response = await fetch(
    "https://api.github.com/repos/" +
    env.GITHUB_REPO +
    "/git/trees/main?recursive=1",
    {
      headers: {
        "Authorization": "Bearer " + env.GITHUB_TOKEN,
        "User-Agent": "indra-clothing-cloudflare",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      }
    }
  );

  const raw = await response.text();
  let data = {};

  try {
    data = JSON.parse(raw);
  } catch (e) {}

  if (!response.ok) {
    throw new Error(
      "GitHub tree HTTP " + response.status +
      " | " + (data.message || raw.slice(0, 500) || "Unknown error")
    );
  }

  return (data.tree || []).filter(x => x.type === "blob");
}

function slug(s) {
  return s.replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase();
}

// Generate product data from images
function makePhotos(files, productSizes = {}) {
  const items = {};
  const covers = {};
  const subcovers = {};
  let homeBanner = "";

  for (const f of files) {
    if (!f.path.startsWith("images/") || !IMAGE_EXT.test(f.path)) continue;

    if (f.path.startsWith("images/banners/")) {
      if (!homeBanner || f.path.includes("homepage.")) {
        homeBanner = f.path.split("/").map(encodeURIComponent).join("/") + "?v=" + f.sha;
      }
      continue;
    }

    const p = f.path.split("/");
    if (p.length < 3 || !CATEGORIES.includes(p[1])) continue;

    const cat = p[1];
    const sub = p.length > 3 ? p[2] : "";
    const stem = p[p.length - 1].replace(/\.[^.]+$/, "");
    const url = p.map(encodeURIComponent).join("/");

    if (stem.toLowerCase() === "cover") {
      if (sub) {
        (subcovers[cat] ??= {})[sub] = url;
      } else {
        covers[cat] = url;
      }
      continue;
    }

    const base = stem.replace(/_\d$/, "");
    const m = base.match(/^(.*?)\s*[_-]\s*(\d+)$/);

    if (!m) continue;

    const name = m[1];
    const price = Number(m[2]);
    const key = cat + "/" + sub + "/" + base;

    if (!items[key]) {
      items[key] = {
        code: slug(key),
        name,
        category: cat,
        sub,
        price,
        sizes: (cat === "Jeans" || cat === "Pants")
          ? ["28", "30", "32", "34", "36"]
          : ["S", "M", "L", "XL"],
        images: [],
        art: "",
        isNew: true
      };
    }

    if (Array.isArray(productSizes[key])) items[key].sizes = productSizes[key];
    items[key].images.push(url);
  }

  for (const cat of CATEGORIES) {
    const first = Object.values(items).filter(p => p.category === cat);

    if (first.length && !covers[cat]) {
      covers[cat] = first[0].images[0];
    }

    const subgroups = {};

    for (const product of first) {
      if (product.sub) {
        (subgroups[product.sub] ??= []).push(product);
      }
    }

    for (const [sub, products] of Object.entries(subgroups)) {
      if (!subcovers[cat]?.[sub]) {
        (subcovers[cat] ??= {})[sub] = products[0].images[0];
      }
    }
  }

  return "// Generated dynamically from the INDRA image library.\n" +
    "window.COVERS = " + JSON.stringify(covers) + ";\n" +
    "window.SUBCOVERS = " + JSON.stringify(subcovers) + ";\n" +
    "window.HOME_BANNER = " + JSON.stringify(homeBanner) + ";\n" +
    "const REAL = " + JSON.stringify(Object.values(items)) + ";\n" +
    "window.PRODUCTS = REAL;\n";
}

async function api(request, env, url) {
  const origin = request.headers.get("Origin") || "";

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: cors(origin, env)
    });
  }

  if (url.pathname === "/catalog.js" && request.method === "GET") {
    try {
      const file = await gh(env, "catalog.js");
      const source = decodeURIComponent(
        escape(atob(file.content.replace(/\s/g, "")))
      );

      return new Response(source, {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    } catch (e) {
      return new Response(
        "console.error(" + JSON.stringify(e.message) + ");",
        {
          status: 502,
          headers: { "Content-Type": "application/javascript" }
        }
      );
    }
  }

  if (url.pathname === "/photos.js" && request.method === "GET") {
    try {
      let productSizes = {};
      try {
        const metadata = await gh(env, "product-sizes.json");
        productSizes = JSON.parse(decodeURIComponent(escape(atob(metadata.content.replace(/\s/g, "")))));
      } catch (e) {
        if (!String(e.message).includes("Not Found")) throw e;
      }
      return new Response(makePhotos(await tree(env), productSizes), {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    } catch (e) {
      return new Response(
        "console.error(" + JSON.stringify(e.message) + ");",
        {
          status: 502,
          headers: { "Content-Type": "application/javascript" }
        }
      );
    }
  }

  if (!url.pathname.startsWith("/api/")) return null;

  if (request.headers.get("X-Admin-Password") !== env.ADMIN_PASSWORD) {
    return json({ error: "Incorrect owner password." }, 401, origin, env);
  }

  try {
    if (url.pathname === "/api/categories" && request.method === "GET") {
      const file = await gh(env, "catalog.js");
      const source = decodeURIComponent(
        escape(atob(file.content.replace(/\s/g, "")))
      );

      const match = source.match(/window\.CATEGORIES\s*=\s*(\[[^;]*\])/);
      const subMatch = source.match(/window\.SUBCATEGORIES\s*=\s*(\{[^;]*\})/);

      if (!match) throw new Error("Could not read category list from catalog.js.");

      return json({
        categories: match[1].match(/\'([^\']*)\'/g).map(x => x.slice(1, -1)),
        subcategories: subMatch ? JSON.parse(subMatch[1]) : {}
      }, 200, origin, env);
    }

    if (url.pathname === "/api/categories/delete" && request.method === "POST") {
      const body = await request.json();
      const category = String(body.category || "");

      if (!CATEGORIES.includes(category)) {
        return json({ error: "Unknown category." }, 400, origin, env);
      }

      const files = await tree(env);
      const targets = files.filter(f => f.path.startsWith("images/" + category + "/"));

      for (const file of targets) {
        await gh(env, file.path, {
          method: "DELETE",
          body: JSON.stringify({
            message: "Admin: delete category " + category,
            sha: file.sha
          })
        });
      }

      const catalog = await gh(env, "catalog.js");
      let source = decodeURIComponent(
        escape(atob(catalog.content.replace(/\s/g, "")))
      );

      const catLine = source.match(/window\.CATEGORIES\s*=\s*(\[[^;]*\])/);
      const subLine = source.match(/window\.SUBCATEGORIES\s*=\s*(\{[^;]*\})/);

      if (!catLine) throw new Error("Could not update catalog.js category list.");

      const cats = catLine[1].match(/\'([^\']*)\'/g).map(x => x.slice(1, -1)).filter(c => c !== category);
      const subs = subLine ? JSON.parse(subLine[1]) : {};

      delete subs[category];

      source = source.replace(
        catLine[0],
        "window.CATEGORIES = " + JSON.stringify(cats)
      );

      if (subLine) {
        source = source.replace(
          subLine[0],
          "window.SUBCATEGORIES = " + JSON.stringify(subs)
        );
      }

      await gh(env, "catalog.js", {
        method: "PUT",
        body: JSON.stringify({
          message: "Admin: remove category " + category,
          content: btoa(unescape(encodeURIComponent(source))),
          sha: catalog.sha
        })
      });

      return json({
        message: category + " and " + targets.length +
          " image file(s) permanently deleted. Storefront category list updated."
      }, 200, origin, env);
    }

    if (url.pathname === "/api/images" && request.method === "GET") {
      const files = await tree(env);

      return json({
        images: files.filter(f =>
          f.path.startsWith("images/") &&
          !f.path.startsWith("images/banners/") &&
          IMAGE_EXT.test(f.path)
        ).map(f => ({ path: f.path, sha: f.sha }))
      }, 200, origin, env);
    }

    if (url.pathname === "/api/banner" && request.method === "GET") {
      const files = await tree(env);
      const banner = files.find(f =>
        f.path.startsWith("images/banners/") &&
        IMAGE_EXT.test(f.path)
      );

      return json({
        banner: banner ? { path: banner.path, sha: banner.sha } : null
      }, 200, origin, env);
    }

    if (url.pathname === "/api/banner" && request.method === "POST") {
      const body = await request.json();
      const ext = String(body.extension || "").toLowerCase();

      if (
        !["jpg", "jpeg", "png", "webp"].includes(ext) ||
        typeof body.contentBase64 !== "string"
      ) {
        return json({ error: "Choose a JPG, PNG or WebP banner." }, 400, origin, env);
      }

      if (body.contentBase64.length > 11_200_000) {
        return json({ error: "Banner must be 8 MB or smaller." }, 413, origin, env);
      }

      const path = "images/banners/homepage." + ext;
      let existing = null;

      try {
        existing = await gh(env, path);
      } catch (e) {
        if (!String(e.message).includes("Not Found")) throw e;
      }

      const result = await gh(env, path, {
        method: "PUT",
        body: JSON.stringify({
          message: "Admin: update homepage banner",
          content: body.contentBase64,
          ...(existing?.sha ? { sha: existing.sha } : {})
        })
      });

      const files = await tree(env);

      for (const old of files.filter(f =>
        f.path.startsWith("images/banners/") &&
        f.path !== path &&
        IMAGE_EXT.test(f.path)
      )) {
        await gh(env, old.path, {
          method: "DELETE",
          body: JSON.stringify({
            message: "Admin: replace homepage banner",
            sha: old.sha
          })
        });
      }

      return json({
        message: "Homepage banner saved to GitHub.",
        banner: { path, sha: result.content?.sha }
      }, 200, origin, env);
    }

    if (url.pathname === "/api/banner" && request.method === "DELETE") {
      const files = await tree(env);

      for (const old of files.filter(f =>
        f.path.startsWith("images/banners/") &&
        IMAGE_EXT.test(f.path)
      )) {
        await gh(env, old.path, {
          method: "DELETE",
          body: JSON.stringify({
            message: "Admin: remove homepage banner",
            sha: old.sha
          })
        });
      }

      return json({
        message: "Homepage banner removed. The default campaign image will show again."
      }, 200, origin, env);
    }


    if (url.pathname === "/api/videos" && request.method === "GET") {
      const files = await tree(env);
      const videos = {};
      for (const name of ["First Video.mp4", "Hoodies.mp4"]) {
        const file = files.find(f => f.path === "videos/" + name);
        if (file) videos[name] = { path: file.path, sha: file.sha };
      }
      return json({ videos }, 200, origin, env);
    }

    if (url.pathname === "/api/videos" && request.method === "POST") {
      const body = await request.json();
      const name = String(body.name || "");
      const ext = String(body.extension || "").toLowerCase();
      if (!["First Video.mp4", "Hoodies.mp4"].includes(name) ||
          !["mp4", "webm", "mov"].includes(ext) ||
          typeof body.contentBase64 !== "string") {
        return json({ error: "Choose a valid collection video." }, 400, origin, env);
      }
      if (body.contentBase64.length > 35_000_000) {
        return json({ error: "Video must be 25 MB or smaller." }, 413, origin, env);
      }
      const path = "videos/" + name;
      let existing = null;
      try { existing = await gh(env, path); }
      catch (e) { if (!String(e.message).includes("Not Found")) throw e; }
      const result = await gh(env, path, {
        method: "PUT",
        body: JSON.stringify({
          message: "Admin: upload collection video " + name,
          content: body.contentBase64,
          ...(existing?.sha ? { sha: existing.sha } : {})
        })
      });
      const files = await tree(env);
      const videos = {};
      for (const n of ["First Video.mp4", "Hoodies.mp4"]) {
        const f = files.find(x => x.path === "videos/" + n) || (n === name ? {path,sha:result.content?.sha}:null);
        if (f) videos[n] = {path:f.path,sha:f.sha};
      }
      return json({message:"Collection video saved.",videos},200,origin,env);
    }

    if (url.pathname === "/api/videos" && request.method === "DELETE") {
      const body = await request.json();
      const name = String(body.name || "");
      if (!["First Video.mp4", "Hoodies.mp4"].includes(name)) {
        return json({error:"Unknown collection video."},400,origin,env);
      }
      const path = "videos/" + name;
      let existing = null;
      try { existing = await gh(env,path); }
      catch(e) { if (!String(e.message).includes("Not Found")) throw e; }
      if (existing?.sha) await gh(env,path,{method:"DELETE",body:JSON.stringify({message:"Admin: remove collection video "+name,sha:existing.sha})});
      const files = await tree(env);
      const videos = {};
      for (const n of ["First Video.mp4","Hoodies.mp4"]) {
        const f = files.find(x => x.path === "videos/" + n);
        if (f) videos[n] = {path:f.path,sha:f.sha};
      }
      return json({message:"Collection video removed.",videos},200,origin,env);
    }

    if (url.pathname === "/api/images/upload" && request.method === "POST") {
      const body = await request.json();
      const paths = Array.isArray(body.files) ? body.files : [body];

      if (!paths.length || paths.length > 10) {
        return json({ error: "Upload up to 10 images at a time." }, 400, origin, env);
      }

      const results = [];

      for (const item of paths) {
        if (!safePath(item.path) || typeof item.contentBase64 !== "string") {
          return json({ error: "Invalid image path or file data." }, 400, origin, env);
        }

        if (item.contentBase64.length > 11_200_000) {
          return json({ error: "Each image must be 8 MB or smaller." }, 413, origin, env);
        }

        let existing = null;

        try {
          existing = await gh(env, item.path);
        } catch (e) {
          if (!String(e.message).includes("Not Found")) throw e;
        }

        const result = await gh(env, item.path, {
          method: "PUT",
          body: JSON.stringify({
            message: "Admin: upload " + item.path,
            content: item.contentBase64,
            ...(existing?.sha ? { sha: existing.sha } : {})
          })
        });

        results.push({
          path: item.path,
          sha: result.content?.sha
        });
      }

      if (body.productSizes && typeof body.productSizes === "object") {
        let metadata = {};
        let existingMeta = null;
        try {
          existingMeta = await gh(env, "product-sizes.json");
          metadata = JSON.parse(decodeURIComponent(escape(atob(existingMeta.content.replace(/\s/g, "")))));
        } catch (e) {
          if (!String(e.message).includes("Not Found")) throw e;
        }
        for (const [key, sizes] of Object.entries(body.productSizes)) {
          if (!Array.isArray(sizes) || !sizes.length || sizes.some(s => !["S","M","L","XL","28","30","32","34","36"].includes(String(s)))) {
            return json({ error: "Invalid product sizes." }, 400, origin, env);
          }
          metadata[key] = sizes.map(String);
        }
        await gh(env, "product-sizes.json", {
          method: "PUT",
          body: JSON.stringify({ message: "Admin: update product sizes", content: btoa(unescape(encodeURIComponent(JSON.stringify(metadata, null, 2)))), ...(existingMeta?.sha ? { sha: existingMeta.sha } : {}) })
        });
      }
      return json({
        message: "Images uploaded. The live product catalogue refreshes from GitHub automatically.",
        results
      }, 200, origin, env);
    }

    if (url.pathname === "/api/images/delete" && request.method === "POST") {
      const body = await request.json();

      if (!safePath(body.path)) {
        return json({ error: "Invalid image path." }, 400, origin, env);
      }

      const existing = await gh(env, body.path);

      await gh(env, body.path, {
        method: "DELETE",
        body: JSON.stringify({
          message: "Admin: delete " + body.path,
          sha: existing.sha
        })
      });

      return json({
        message: "Image deleted.",
        path: body.path
      }, 200, origin, env);
    }

    return json({ error: "Not found." }, 404, origin, env);

  } catch (e) {
    return json({
      error: e.message || "Request failed."
    }, 500, origin, env);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (
      url.pathname === "/catalog.js" ||
      url.pathname === "/photos.js" ||
      url.pathname.startsWith("/api/") ||
      request.method === "OPTIONS"
    ) {
      const response = await api(request, env, url);
      if (response) return response;
    }

    return env.ASSETS.fetch(request);
  }
};
