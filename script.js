
function updateClock() {
  const now = new Date();

  const time = now.toLocaleTimeString("en-US", {
    hour12: false
  });

  document.getElementById("clock").textContent = time;
}

function setStatus(status) {
  const statusElement = document.getElementById("status");
  const waveform = document.getElementById("waveform");
  const voiceStatus = document.getElementById("voice-status");

  statusElement.textContent = "SYSTEM " + status.toUpperCase();
  statusElement.className = status.toLowerCase();

  document.querySelector(".core").className = "core " + status.toLowerCase();

  waveform.className = "waveform " + status.toLowerCase();
  voiceStatus.textContent =
  status.toLowerCase() === "listening" ? "LISTENING" : "STANDBY";
}

updateClock();
setInterval(updateClock, 1000);

// Default state
setStatus("STANDBY");

// ATLAS VOICE INPUT

const activateButton = document.getElementById("activate-button");
const transcript = document.getElementById("transcript");
const conversationHistory = JSON.parse(
  localStorage.getItem("ATLAS_CONVERSATION") || "[]"
);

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
  message: spokenText,
  history: conversationHistory
})
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Connection failed");
      }
      conversationHistory.push({
  role: "user",
  content: spokenText
});

conversationHistory.push({
  role: "assistant",
  content: data.reply
});

if (conversationHistory.length > 10) {
  conversationHistory.splice(0, conversationHistory.length - 10);
}
      localStorage.setItem(
  "ATLAS_CONVERSATION",
  JSON.stringify(conversationHistory)
);

      // DISPLAY ATLAS RESPONSE
      transcript.textContent = "ATLAS: " + data.reply;

      // GENERATE ATLAS VOICE
      setStatus("SPEAKING");
      activateButton.textContent = "ATLAS SPEAKING...";

      const speechResponse = await fetch(
        "https://atlas-brain.aubreya44yj.workers.dev",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: "speak",
            text: data.reply
          })
        }
      );

      if (!speechResponse.ok) {
        throw new Error("ATLAS voice generation failed.");
      }

      const audioBlob = await speechResponse.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setStatus("STANDBY");
        activateButton.textContent = "INITIALIZE ATLAS";
      };

      await audio.play();

    } catch (error) {
      transcript.textContent = "ATLAS ERROR: " + error.message;
      setStatus("STANDBY");
      activateButton.textContent = "INITIALIZE ATLAS";
    }
  };

  recognition.onend = () => {
    if (document.getElementById("status").className === "listening") {
      setStatus("STANDBY");
      activateButton.textContent = "INITIALIZE ATLAS";
    }
  };

  recognition.onerror = (event) => {
    transcript.textContent = "VOICE ERROR: " + event.error;
    setStatus("STANDBY");
    activateButton.textContent = "INITIALIZE ATLAS";
  };

} else {
  activateButton.addEventListener("click", () => {
    transcript.textContent = "VOICE RECOGNITION NOT SUPPORTED";
  });
}
