# Falcon Search by Image

Search by Image is an optional Falcon plugin. It opens a browser search for one image from the library. The plugin prepares a local PNG or copies the image to the clipboard, depending on the provider.

## Installation

Extract the project first if you download it as a ZIP file. In a Falcon build with image handoff support, open **Plugins** and select **Import Local Project…**. Choose the `search-by-image` folder that contains `manifest.json`.

Falcon remembers the source folder. To update the plugin, replace the files in that folder and restart Falcon. To move the project, remove it with **Remove Local Project**, then import the folder at its new location.

## Image Search

Right-click one raster image in Falcon and select **Search by Image**. Check the image in the preview, then choose a provider.

For Bing Visual Search, TinEye, or SauceNAO, select **Copy Image and Open Browser**. Paste the copied image into the provider’s image search page. [Bing Visual Search](https://www.bing.com/visualsearch) · [TinEye Search Tutorial](https://help.tineye.com/article/265-tineye-tutorial) · [SauceNAO](https://saucenao.com/)

For Google Lens or Yandex Images, select **Save PNG and Open Browser**. Save the PNG, then use the provider’s image upload control to select that file. [Google Lens Image Search](https://support.google.com/websearch/answer/1325808?co=genie.platform%3Ddesktop) · [Yandex Images](https://www.yandex.com/images)

The provider receives the image when you paste or upload it on its website. The plugin prepares the image locally.

## Eagle Compatibility

In Eagle, open **Plugin** → **Developer options...** → **Import Local Project** and choose the same folder. Select one PNG or JPEG in the library, then open **Search by Image** from Eagle’s Plugin panel. Use a new filename when saving a PNG.

The Eagle adapter uses the documented Clipboard, Dialog, and Shell APIs. Headless tests use simulated Eagle APIs. [Eagle Clipboard API](https://developer.eagle.cool/plugin-api/api/clipboard) · [Eagle Dialog API](https://developer.eagle.cool/plugin-api/api/dialog) · [Eagle Shell API](https://developer.eagle.cool/plugin-api/api/shell)

## Development

Edit the HTML, CSS, and JavaScript in `search-by-image/`. Run `node --test tests/model.test.cjs` from the project root.

## License

You may use the project under either license. [MIT license](LICENSE-MIT) · [Apache License 2.0](LICENSE-APACHE)
