// Starts the live app demo inside the device frame. The bundle is large, so it loads only when asked for.
const startButton = document.getElementById("demo-start");
const frame = document.getElementById("demo-frame");
const restart = document.getElementById("demo-restart");

if (startButton && frame) {
  startButton.addEventListener("click", () => {
    frame.src = frame.dataset.src;
    frame.hidden = false;
    startButton.closest(".poster").hidden = true;
    if (restart) restart.hidden = false;
    frame.focus();
  });
}
if (restart && frame) {
  restart.addEventListener("click", () => { frame.src = frame.dataset.src; });
}
