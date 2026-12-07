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
// ATLAS VOICE INPUT

const activateButton = document.getElementById("activate-button");
const transcript = document.getElementById("transcript");

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  activateButton.addEventListener("click", () => {
    transcript.textContent = "VOICE INPUT: LISTENING...";
    activateButton.textContent = "LISTENING...";
    setStatus("LISTENING");
    recognition.start();
  });

  recognition.onresult = async (event) => {
  const spokenText = event.results[0][0].transcript;

  transcript.textContent = "YOU: " + spokenText;

  setStatus("THINKING");
  activateButton.textContent = "ATLAS THINKING...";

  try {
    const response = await fetch(
      "https://atlas-brain.aubreya44yj.workers.dev",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: spokenText
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Connection failed");
    }

    transcript.textContent = "ATLAS: " + data.reply;

  } catch (error) {
    transcript.textContent = "ATLAS ERROR: " + error.message;
  }

  setStatus("STANDBY");
  activateButton.textContent = "INITIALIZE ATLAS";
};

  recognition.onend = () => {
    setStatus("STANDBY");
    activateButton.textContent = "INITIALIZE ATLAS";
  };

  recognition.onerror = (event) => {
    transcript.textContent = "VOICE ERROR: " + event.error;
  };

} else {
  activateButton.addEventListener("click", () => {
    transcript.textContent = "VOICE RECOGNITION NOT SUPPORTED";
  });
}
