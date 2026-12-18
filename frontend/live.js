/* Booknest live sync — keeps every open device (PC, phone, tablet) up to date.
   Listens to /api/events (Server-Sent Events). On any "change" it calls the page's
   refresh hook. Pages set window.BOOKNEST_REFRESH = () => {...} before/after loading this. */
(function () {
  var online = 0, timer = null, source = null;

  function badge() {
    var els = document.querySelectorAll("[data-live-badge]");
    els.forEach(function (el) {
      el.classList.toggle("is-live", !!source && source.readyState === 1);
      el.textContent = source && source.readyState === 1
        ? "● Live · " + online + " device" + (online === 1 ? "" : "s") + " online"
        : "○ Reconnecting…";
    });
  }

  function scheduleRefresh() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (typeof window.BOOKNEST_REFRESH === "function") window.BOOKNEST_REFRESH();
    }, 250); // debounce bursts of changes
  }

  function connect() {
    if (!window.EventSource) return;
    source = new EventSource("/api/events");
    source.addEventListener("hello", function (e) { online = JSON.parse(e.data).online; badge(); });
    source.addEventListener("presence", function (e) { online = JSON.parse(e.data).online; badge(); });
    source.addEventListener("change", scheduleRefresh);
    source.onopen = function () { badge(); scheduleRefresh(); }; // resync after any reconnect
    source.onerror = badge; // EventSource retries automatically
  }

  document.addEventListener("DOMContentLoaded", function () { badge(); connect(); });
})();
