function updateClock() {
  const now = new Date();

  const time = now.toLocaleTimeString("en-US", {
    hour12: false
  });

  document.getElementById("clock").textContent = time;
}

function setStatus(status) {
  const statusElement = document.getElementById("status");

  statusElement.textContent = "SYSTEM " + status.toUpperCase();
  statusElement.className = status.toLowerCase();

  document.querySelector(".core").className = "core " + status.toLowerCase();
}

updateClock();
setInterval(updateClock, 1000);

// Default state
setStatus("STANDBY");
// ATLAS ACTIVATION

const activateButton = document.getElementById("activate-button");

activateButton.addEventListener("click", () => {
  setStatus("LISTENING");
  activateButton.textContent = "LISTENING...";
});
