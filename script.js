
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

    transcript.textContent = "ATLAS: INITIALIZING SYSTEMS.";
    setStatus("THINKING");

    const bootStatus = document.querySelector(".boot-status");
    const bootPrompt = document.querySelector(".boot-prompt");

    bootPrompt.textContent = "ACTIVATION COMMAND DETECTED";
    bootStatus.textContent = "INITIALIZING NEURAL CORE";

    const bootSteps = [
      "NEURAL CORE ONLINE",
      "MEMORY CONNECTED",
      "VOICE INTERFACE ACTIVE",
      "SYSTEMS ONLINE"
    ];

    let step = 0;

    function runBootSequence() {
      if (step < bootSteps.length) {
        bootStatus.textContent = bootSteps[step];
        step++;
        setTimeout(runBootSequence, 900);
      } else {
        bootPrompt.textContent = "GOOD AFTERNOON. HOW MAY I ASSIST?";
        setTimeout(() => {
          document.getElementById("atlas-boot-screen")
            .classList.add("boot-complete");

          setStatus("LISTENING");
          transcript.textContent = "ATLAS: I'M LISTENING.";
        }, 1200);
      }
    }

    setTimeout(runBootSequence, 900);
  }
  return;
}

    }

    if (spokenText.toLowerCase().includes("stand down")) {
      atlasAwake = false;
      transcript.textContent = 'ATLAS: STANDING BY. SAY "HEY ATLAS" TO REACTIVATE.';
      setStatus("STANDBY");
      return;
    }

    transcript.textContent = "YOU: " + spokenText;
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
