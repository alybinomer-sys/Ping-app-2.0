const app = document.getElementById("app");

app.innerHTML = `
  <section id="loading-screen">
    <div class="ping-logo">P</div>
    <h1>PING</h1>
    <p>CONNECT. CHAT. PING.</p>
  </section>
`;

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => {
        console.error("Ping service worker failed:", error);
      });
  });
}

