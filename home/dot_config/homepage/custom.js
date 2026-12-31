(() => {
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const switchControl = () => document.querySelector("#theme svg.cursor-pointer");

  // Use Homepage's own switch so icons, color scheme and saved theme stay in sync.
  function syncTheme() {
    const opposite = dark.matches ? "light" : "dark";
    if (root.classList.contains(opposite)) {
      switchControl()?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  }

  dark.addEventListener("change", syncTheme);
  window.addEventListener("pageshow", syncTheme);

  // The custom script can load before Homepage has mounted its theme switch.
  function onReady() {
    if (!switchControl() || !root.matches(".light, .dark")) return;
    observer.disconnect();
    requestAnimationFrame(syncTheme);
  }

  const observer = new MutationObserver(onReady);
  observer.observe(document, { childList: true, subtree: true });
  observer.observe(root, { attributes: true, attributeFilter: ["class"] });
  onReady();
})();
