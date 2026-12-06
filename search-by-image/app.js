"use strict";

const $ = id => document.getElementById(id);
const host = window.eagle;
const eagleHandoff = typeof require === "function" && typeof host?.shell?.openExternal === "function"
  && typeof host?.clipboard?.writeImage === "function" && typeof host?.dialog?.showSaveDialog === "function";
const preview = $("preview");
const placeholder = $("preview-placeholder");
const action = $("open-provider");
const directions = $("directions");
let selection = { kind: "loading" };
let provider;
let working = false;
let revision = 0;
let boundLibrary;
let timer;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function showStatus(message = "", error = false) {
  const status = $("status");
  status.textContent = message;
  status.dataset.error = String(error);
  status.hidden = !message;
}

function renderControls() {
  $("providers").closest("fieldset").disabled = working;
  action.disabled = working || !provider || !["bound", "eagle"].includes(selection.kind);
  action.textContent = !provider ? "Choose a Provider"
    : provider.method === "copyImage" ? "Copy Image and Open Browser" : "Save PNG and Open Browser";

  directions.hidden = !provider;
  directions.textContent = provider
    ? `${provider.instructions} This sends the image to ${provider.name}.`
    : "";
}

function renderProviders() {
  for (const choice of SearchModel.providers) {
    const label = element("label");
    label.className = "provider";
    const radio = element("input");
    radio.type = "radio";
    radio.name = "provider";
    radio.value = choice.id;
    radio.addEventListener("change", () => {
      provider = choice;
      for (const row of $("providers").children) {
        row.dataset.chosen = String(row.querySelector("input").checked);
      }
      showStatus();
      renderControls();
    });
    const copy = element("span");
    copy.append(element("strong", choice.name), element("small", choice.description));
    label.append(radio, copy);
    $("providers").append(label);
  }
}

function renderSelection() {
  const { kind, item } = selection;
  let title = item ? SearchModel.name(item) : "Select One Image";
  let detail = item ? SearchModel.detail(item) : "";
  switch (kind) {
    case "loading":
      title = "Loading Selection";
      break;
    case "missing-host":
      title = "Plugin Host Required";
      detail = "Open Search by Image in Falcon.";
      break;
    case "unavailable":
      title = "Selection Unavailable";
      detail = "Open Search by Image again from the image’s item menu.";
      break;
    case "empty":
      detail = eagleHandoff ? "Select an image in Eagle, then open Search by Image again."
        : "Select an image in Falcon. Open Search by Image from its item menu.";
      break;
    case "multiple":
      title = "Select One Image";
      detail = eagleHandoff ? "Select a single image in Eagle, then open Search by Image again."
        : "Select a single image in Falcon, then open Search by Image from its item menu.";
      break;
    case "unsupported":
      detail = eagleHandoff ? "Choose a PNG or JPEG image in Eagle."
        : "Choose a raster image, such as a PNG or JPEG.";
      break;
    case "ready":
    case "raster":
      detail = "Open Search by Image from this image’s item menu in Falcon.";
      break;
    case "no-handoff":
      detail = "Open this project in a version of Falcon with image handoff support.";
      break;
  }
  $("selection-title").textContent = title;
  $("selection-title").title = item ? SearchModel.name(item) : "";
  $("selection-detail").textContent = detail;
  renderControls();
}

function clearPreview() {
  preview.hidden = true;
  placeholder.hidden = false;
  preview.removeAttribute("src");
}

function handoffForCurrentLibrary() {
  const handoff = host?.falcon?.imageHandoff;
  const path = host?.library?.path;
  if (boundLibrary !== undefined && boundLibrary !== path) return null;
  if (handoff?.item?.id && boundLibrary === undefined && path) boundLibrary = path;
  return handoff;
}

async function selectionInLibrary() {
  if (typeof host.item.countSelected === "function") {
    const count = await host.item.countSelected();
    if (count === 0) return { kind: "empty" };
    if (count > 1) return { kind: "multiple" };
  }
  return SearchModel.select(await host.item.getSelected());
}

async function localPreview(item, handoff) {
  if (handoff?.item?.id === item.id && typeof handoff.preview === "function") {
    return handoff.preview();
  }
  if (typeof host.item.getThumbnail === "function") return host.item.getThumbnail(item.id);
  return item.thumbnailURL;
}

async function refresh() {
  const current = ++revision;
  working = false;
  clearPreview();
  showStatus();
  selection = { kind: host ? "loading" : "missing-host" };
  renderSelection();
  if (!host) return;
  try {
    const handoff = handoffForCurrentLibrary();
    let next;
    if (handoff?.item) {
      next = SearchModel.select([], handoff.item);
    } else if (host.falcon?.imageHandoff) {
      next = { kind: "empty" };
    } else {
      next = await selectionInLibrary();
      if (eagleHandoff && next.kind === "ready") next = { ...next, kind: "eagle" };
      else if (eagleHandoff && next.kind === "raster") next = { ...next, kind: "unsupported" };
      else if (!handoff && boundLibrary === undefined && (next.kind === "ready" || next.kind === "raster")) {
        next = { ...next, kind: "no-handoff" };
      }
    }
    if (current !== revision) return;
    selection = next;
    renderSelection();
    if (!next.item || next.kind === "unsupported") return;
    const source = SearchModel.previewSource(await localPreview(next.item, handoff));
    if (source && current === revision) preview.src = source;
  } catch {
    if (current !== revision) return;
    if (selection.kind === "loading") {
      selection = { kind: "unavailable" };
      renderSelection();
    }
  }
}

function scheduleRefresh() {
  clearTimeout(timer);
  timer = setTimeout(refresh, 30);
}

async function openInEagle(item, choice) {
  const path = host.library?.path;
  const selected = await selectionInLibrary();
  if (selected.kind !== "ready" || selected.item.id !== item.id || path !== host.library?.path) {
    throw new Error("The selection changed.");
  }
  const { nativeImage } = require("electron");
  const image = nativeImage.createFromPath(selected.item.filePath);
  if (image.isEmpty()) throw new Error("The image is unavailable.");

  if (choice.method === "copyImage") {
    await host.clipboard.writeImage(image);
  } else {
    const filename = SearchModel.name(selected.item).replace(/\.[^.]+$/, "")
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, "_");
    const { canceled, filePath } = await host.dialog.showSaveDialog({
      title: "Save Image for Search",
      defaultPath: `${filename}-search.png`,
      filters: [{ name: "PNG image", extensions: ["png"] }]
    });
    if (canceled || !filePath) return false;
    await require("node:fs/promises").writeFile(filePath, image.toPNG(), { flag: "wx" });
  }
  await host.shell.openExternal(choice.url);
  return true;
}

preview.addEventListener("load", () => {
  preview.hidden = false;
  placeholder.hidden = true;
});
preview.addEventListener("error", clearPreview);

action.addEventListener("click", event => {
  if (!event.isTrusted || action.disabled) return;
  const handoff = handoffForCurrentLibrary();
  const isEagle = selection.kind === "eagle";
  if (!isEagle && handoff?.item?.id !== selection.item.id) {
    showStatus("This image is no longer available. Open Search by Image again.", true);
    return;
  }

  const current = revision;
  const choice = provider;
  working = true;
  showStatus(choice.method === "copyImage" ? "Preparing Image…" : "Waiting for Save…");
  renderControls();

  // The host checks this click while it is in progress.
  let result;
  try {
    result = isEagle ? openInEagle(selection.item, choice) : handoff.open(choice.id, event);
  } catch (error) {
    result = Promise.reject(error);
  }
  Promise.resolve(result).then(opened => {
    if (current !== revision) return;
    if (opened === false) {
      showStatus("Save canceled.");
    } else {
      showStatus(choice.method === "copyImage"
        ? `Image copied. Paste it in ${choice.name} to search.`
        : `PNG saved. Choose it in ${choice.name} to search.`);
    }
  }).catch(error => {
    if (current !== revision) return;
    const message = error?.code === "EEXIST" ? "Choose a new filename for the PNG."
      : "Could not prepare the image or open the browser. Try again.";
    showStatus(message, true);
  }).finally(() => {
    if (current !== revision) return;
    working = false;
    renderControls();
  });
});

function updateTheme(theme) {
  const value = theme?.toLowerCase();
  document.documentElement.dataset.theme = ["light", "lightgray"].includes(value) ? "light" : "dark";
}

renderProviders();
updateTheme(host?.app?.theme);
host?.onThemeChanged?.(updateTheme);
host?.onPluginCreate?.(scheduleRefresh);
host?.onPluginRun?.(scheduleRefresh);
host?.onPluginShow?.(scheduleRefresh);
host?.onLibraryChanged?.(() => {
  revision++;
  clearPreview();
  selection = { kind: "loading" };
  renderSelection();
  scheduleRefresh();
});
scheduleRefresh();
