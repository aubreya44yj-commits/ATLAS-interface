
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
function logActivity(message) {
  const feed = document.getElementById("activity-feed");

  if (!feed) return;

  const entry = document.createElement("div");
  entry.className = "activity-entry";

  const time = document.createElement("span");
  time.className = "activity-time";
  time.textContent = new Date().toLocaleTimeString("en-US", {
    hour12: false
  });

  const text = document.createElement("span");
  text.className = "activity-message";
  text.textContent = message;

  entry.appendChild(time);
  entry.appendChild(text);

  feed.prepend(entry);

  while (feed.children.length > 8) {
    feed.removeChild(feed.lastChild);
  }
}
// ATLAS SYSTEM DIAGNOSTICS

function updateDiagnostics() {
  const network = document.getElementById("diag-network");
  const voice = document.getElementById("diag-voice");
  const memory = document.getElementById("diag-memory");
  const core = document.getElementById("diag-core");
  const time = document.getElementById("diag-time");

  if (network) {
    network.textContent = navigator.onLine ? "CONNECTED" : "OFFLINE";
  }

  if (voice) {
    voice.textContent = "STANDBY";
  }

  if (memory) {
    memory.textContent = Array.isArray(conversationHistory)
      ? "ONLINE"
      : "UNAVAILABLE";
  }

  if (core) {
    core.textContent = "ONLINE";
  }

  if (time) {
    time.textContent = new Date().toLocaleTimeString("en-US", {
      hour12: false
    });
  }
}

updateDiagnostics();
setInterval(updateDiagnostics, 5000);

logActivity("ATLAS INTERFACE INITIALIZED");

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
recognition.continuous = true;
recognition.interimResults = false;

let atlasAwake = false;
let isProcessing = false;
let manuallyStopped = false;

  activateButton.addEventListener("click", () => {
  manuallyStopped = false;
  atlasAwake = false;

  transcript.textContent = 'ATLAS: AWAITING "HEY ATLAS"...';
  activateButton.textContent = "ATLAS ACTIVE";
  setStatus("STANDBY");

  recognition.start();
});
  
const armButton = document.getElementById("atlas-arm-button");

armButton.addEventListener("click", () => {
  activateButton.click();
  armButton.textContent = "MICROPHONE ACTIVE";
});

  recognition.onresult = async (event) => {
    const spokenText =
      event.results[event.results.length - 1][0].transcript.trim();

if (!atlasAwake) {
  if (spokenText.toLowerCase().includes("atlas wake up")) {
    atlasAwake = true;
    logActivity("ATLAS WAKE-UP SEQUENCE INITIATED");
    document.getElementById("atlas-boot-screen")
  .classList.add("booting");

    transcript.textContent = "ATLAS: INITIALIZING SYSTEMS.";
    setStatus("THINKING");

    const bootStatus = document.querySelector(".boot-status");
    const bootPrompt = document.querySelector(".boot-prompt");

    bootPrompt.textContent = "ACTIVATION COMMAND DETECTED";
    bootStatus.textContent = "INITIALIZING NEURAL CORE";

  const bootSteps = [
  "SYSTEMS ONLINE"
];

    let step = 0;

    function runBootSequence() {
      if (step < bootSteps.length) {
        bootStatus.textContent = bootSteps[step];
        step++;
        setTimeout(runBootSequence, 1200);
      } else {
        bootPrompt.textContent = "GOOD AFTERNOON. HOW MAY I ASSIST?";
        setTimeout(() => {
          document.getElementById("atlas-boot-screen")
            .classList.add("boot-complete");

          setStatus("LISTENING");
          transcript.textContent = "ATLAS: I'M LISTENING.";
          logActivity("ATLAS SYSTEMS ONLINE — LISTENING");
        }, 1200);
      }
    }

    setTimeout(runBootSequence, 500);
  }
  return;
}

    if (spokenText.toLowerCase().includes("stand down")) {
      atlasAwake = false;
      logActivity("ATLAS ENTERING DORMANT MODE");
      transcript.textContent = 'ATLAS: STANDING BY. SAY "HEY ATLAS" TO REACTIVATE.';
      setStatus("STANDBY");
      return;
    }

    transcript.textContent = "YOU: " + spokenText;
    logActivity("VOICE COMMAND RECEIVED: " + spokenText);
    isProcessing = true;
    recognition.stop();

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
      logActivity("RESPONSE GENERATED SUCCESSFULLY");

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

  isProcessing = false;
  setStatus("LISTENING");
  activateButton.textContent = "ATLAS ACTIVE";

  setTimeout(() => {
    try {
      recognition.start();
    } catch (error) {
      console.log("ATLAS microphone restart pending.");
    }
  }, 500);
};

      await audio.play();

    } catch (error) {
  transcript.textContent = "ATLAS ERROR: " + error.message;

  isProcessing = false;
  setStatus("STANDBY");
  activateButton.textContent = "ATLAS ACTIVE";

  try {
    recognition.start();
  } catch (restartError) {
    console.log("ATLAS microphone restart pending.");
  }
}
  };

 recognition.onend = () => {
  if (!manuallyStopped && !isProcessing) {
    setTimeout(() => {
      try {
        recognition.start();
        setStatus(atlasAwake ? "LISTENING" : "STANDBY");
      } catch (error) {
        console.log("ATLAS microphone restart pending.");
      }
    }, 500);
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
