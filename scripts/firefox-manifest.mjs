/**
 * Turn the Chrome manifest into a Firefox one. Firefox runs the background
 * script as an event page instead of a service worker, and needs an add-on ID
 * for signing and for storage.sync. Version 140 is the first that understands
 * `data_collection_permissions`, which addons.mozilla.org requires.
 */
export function firefoxManifest(chromeManifest) {
  const { background, ...manifest } = chromeManifest;
  delete manifest.minimum_chrome_version;
  return {
    ...manifest,
    background: { scripts: [background.service_worker], type: background.type },
    browser_specific_settings: {
      gecko: {
        id: "excalidraw-github-viewer@extension.local",
        strict_min_version: "140.0",
        data_collection_permissions: { required: ["none"] },
      },
    },
  };
}
