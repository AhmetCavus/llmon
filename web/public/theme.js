// Applies the remembered theme before the first paint, so the page never flashes the other one.
try {
  var stored = localStorage.getItem("llmon-theme");
  if (stored === "light" || stored === "dark") {
    document.documentElement.dataset.theme = stored;
  } else if (matchMedia("(prefers-color-scheme: light)").matches) {
    document.documentElement.dataset.theme = "light";
  }
} catch (error) {
  /* Storage is unavailable: keep the dark default. */
}
