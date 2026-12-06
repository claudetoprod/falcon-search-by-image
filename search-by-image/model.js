const SearchModel = (() => {
  "use strict";

  const providers = [
    {
      id: "google",
      name: "Google Lens",
      description: "Similar images, subjects, and pages",
      url: "https://images.google.com/",
      method: "savePng",
      instructions: "Click the camera icon in Google Images. Choose Upload a file and select the PNG you saved."
    },
    {
      id: "bing",
      name: "Bing Visual Search",
      description: "Similar images and related pages",
      url: "https://www.bing.com/visualsearch",
      method: "copyImage",
      instructions: "Click Paste image or URL in Bing Visual Search and paste the image."
    },
    {
      id: "yandex",
      name: "Yandex Images",
      description: "Matching images and visual variations",
      url: "https://www.yandex.com/images",
      method: "savePng",
      instructions: "Click the camera icon in Yandex Images. Choose the PNG you saved."
    },
    {
      id: "tineye",
      name: "TinEye",
      description: "Copies and edited versions",
      url: "https://tineye.com/",
      method: "copyImage",
      instructions: "Paste the image on the TinEye search page."
    },
    {
      id: "saucenao",
      name: "SauceNAO",
      description: "Sources for artwork and illustrations",
      url: "https://saucenao.com/",
      method: "copyImage",
      instructions: "Paste the image in the upload area on SauceNAO."
    }
  ];

  const outputTypes = new Set(["jpg", "jpeg", "png"]);
  const previewTypes = new Set(["jpg", "jpeg", "png", "gif", "webp", "bmp", "tif", "tiff", "avif", "heic", "heif"]);
  const format = new Intl.NumberFormat();

  function extension(item) {
    return typeof item?.ext === "string" ? item.ext.toLowerCase().replace(/^\./, "") : "";
  }

  function select(items, bound) {
    if (typeof bound?.id === "string" && bound.id) return { kind: "bound", item: bound };
    const visible = (Array.isArray(items) ? items : [])
      .filter(item => item?.id && !item.isDeleted && !item.isLocked);
    if (!visible.length) return { kind: "empty" };
    if (visible.length !== 1) return { kind: "multiple" };
    const [item] = visible;
    const ext = extension(item);
    if (!previewTypes.has(ext)) return { kind: "unsupported", item };
    return { kind: outputTypes.has(ext) ? "ready" : "raster", item };
  }

  function name(item) {
    const ext = extension(item);
    const filename = typeof item.name === "string" && item.name ? item.name : "Untitled Image";
    return !ext || filename.toLowerCase().endsWith(`.${ext}`) ? filename : `${filename}.${ext}`;
  }

  function detail(item) {
    const parts = [];
    const ext = extension(item);
    if (ext) parts.push(ext === "jpg" ? "JPEG" : ext.toUpperCase());
    if (item.width > 0 && item.height > 0) {
      parts.push(`${format.format(item.width)} × ${format.format(item.height)}`);
    }
    return parts.join(" · ");
  }

  function previewSource(value) {
    if (typeof value !== "string") return "";
    return /^(file:\/\/|data:image\/(png|jpeg|webp|gif|bmp|avif);base64,)/i.test(value) ? value : "";
  }

  return { providers, select, name, detail, previewSource };
})();
