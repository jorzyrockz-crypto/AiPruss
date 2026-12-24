/* Local development only.
   On localhost, 127.0.0.1 or a local file, load assets/dev-keys.local.js
   before bundle-13.js starts. That file is ignored by git and holds your own
   development tokens. The published site is not local, so it never asks for
   the file and never carries a key. */
(function () {
  try {
    var host = location.hostname;
    var local = location.protocol === "file:" || host === "localhost" ||
      host === "127.0.0.1" || host === "[::1]" || host === "::1";
    if (!local) return;
    document.write('<script src="assets/dev-keys.local.js"><\/script>');
  } catch (_) {}
})();
