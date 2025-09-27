/** @type {import("plasmo").Config} */
module.exports = {
  contentScripts: [
    {
      matches: ["<all_urls>"],
      js: ["contents/auto-detect.js"]
    }
  ]
}
