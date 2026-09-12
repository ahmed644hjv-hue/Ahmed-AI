const input = document.getElementById("userInput");
const chat = document.getElementById("chat");
const sendButton = document.getElementById("sendButton");

let isThinking = false;
let selectedFile = null;


// ==========================================
// SEND MESSAGE
// TEXT + FILE
// ==========================================

async function sendMessage() {

    if (isThinking) {
        return;
    }


    const text =
        input.value.trim();


    if (
        text === "" &&
        !selectedFile
    ) {
        return;
    }


    isThinking = true;


    // ======================================
    // SHOW USER MESSAGE
    // ======================================

    if (selectedFile) {

        let fileText =
            "📎 " +
            selectedFile.name;


        if (text) {

            fileText +=
                "\n" + text;

        }


        addMessage(
            fileText,
            "user"
        );

    } else {

        addMessage(
            text,
            "user"
        );

    }


    input.value = "";


    showTyping();


    if (sendButton) {
        sendButton.disabled = true;
    }


    try {

        const formData =
            new FormData();


        formData.append(
            "message",
            text
        );


        if (selectedFile) {

            formData.append(
                "file",
                selectedFile
            );

        }


        const response =
            await fetch(
                "/ask",
                {
                    method: "POST",
                    body: formData
                }
            );


        const data =
            await response.json();


        removeTyping();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Server error"
            );

        }


        addMessage(
            data.answer,
            "ai"
        );


        // Clear selected file
        selectedFile = null;


    } catch (error) {

        console.error(
            "Ahmed AI Error:",
            error
        );


        removeTyping();


        addMessage(
            "❌ Ahmed AI could not process your request.",
            "ai"
        );


    } finally {

        isThinking = false;


        if (sendButton) {

            sendButton.disabled =
                false;

        }


        input.focus();

    }

}


// ==========================================
// ENTER KEY
// ==========================================

input.addEventListener(
    "keydown",
    function(event) {

        if (
            event.key === "Enter"
        ) {

            event.preventDefault();

            sendMessage();

        }

    }
);


// ==========================================
// ADD MESSAGE
// ==========================================

function addMessage(
    text,
    type
) {

    const welcome =
        document.querySelector(
            ".welcome"
        );


    if (welcome) {
        welcome.remove();
    }


    const message =
        document.createElement(
            "div"
        );


    message.className =
        "message " + type;


    const avatar =
        document.createElement(
            "div"
        );


    avatar.className =
        "avatar";


    avatar.textContent =
        type === "ai"
            ? "🤖"
            : "👤";


    const bubble =
        document.createElement(
            "div"
        );


    bubble.className =
        "bubble";


    const name =
        document.createElement(
            "strong"
        );


    name.textContent =
        type === "ai"
            ? "Ahmed AI"
            : "You";


    const paragraph =
        document.createElement(
            "p"
        );


    paragraph.textContent =
        text;


    bubble.appendChild(
        name
    );


    bubble.appendChild(
        paragraph
    );


    message.appendChild(
        avatar
    );


    message.appendChild(
        bubble
    );


    chat.appendChild(
        message
    );


    chat.scrollTop =
        chat.scrollHeight;

}


// ==========================================
// THINKING
// ==========================================

function showTyping() {

    if (
        document.getElementById(
            "typing"
        )
    ) {
        return;
    }


    const typing =
        document.createElement(
            "div"
        );


    typing.id =
        "typing";


    typing.className =
        "message ai";


    typing.innerHTML = `
        <div class="avatar">
            🤖
        </div>

        <div class="bubble">
            <strong>
                Ahmed AI
            </strong>

            <p>
                Thinking...
            </p>
        </div>
    `;


    chat.appendChild(
        typing
    );


    chat.scrollTop =
        chat.scrollHeight;

}


// ==========================================
// REMOVE THINKING
// ==========================================

function removeTyping() {

    const typing =
        document.getElementById(
            "typing"
        );


    if (typing) {
        typing.remove();
    }

}


// ==========================================
// QUICK QUESTIONS
// ==========================================

function askQuestion(
    question
) {

    if (isThinking) {
        return;
    }


    input.value =
        question;


    sendMessage();

}


// ==========================================
// NEW CHAT
// ==========================================

function newChat() {

    if (isThinking) {
        return;
    }


    chat.innerHTML = `
        <div class="welcome">

            <div class="welcome-icon">
                🤖
            </div>

            <h1>
                Welcome to Ahmed AI
            </h1>

            <p>
                Your personal AI assistant.
                Ask me anything!
            </p>

        </div>
    `;


    input.value = "";


    selectedFile = null;


    const fileInput =
        document.getElementById(
            "fileInput"
        );


    if (fileInput) {
        fileInput.value = "";
    }


    input.focus();

}


// ==========================================
// CLEAR CHAT
// ==========================================

function clearChat() {

    newChat();

}


// ==========================================
// SIDEBAR
// ==========================================

function toggleSidebar() {

    const sidebar =
        document.getElementById(
            "sidebar"
        );


    if (sidebar) {

        sidebar.classList.toggle(
            "open"
        );

    }

}


// ==========================================
// CHAT HISTORY
// ==========================================

function loadChat(name) {

    if (isThinking) {
        return;
    }


    newChat();


    addMessage(
        "You selected " +
        name +
        ". What would you like to learn?",
        "ai"
    );

}


// ==========================================
// SETTINGS
// ==========================================

function showSettings() {

    const popup =
        document.getElementById(
            "settingsPopup"
        );


    if (popup) {
        popup.style.display = "flex";
    }

}


function closePopup() {

    const popup =
        document.getElementById(
            "settingsPopup"
        );


    if (popup) {
        popup.style.display = "none";
    }

}


// ==========================================
// ABOUT
// ==========================================

function showAbout() {

    alert(
        "Ahmed AI 🤖\n\n" +
        "Your personal AI assistant.\n" +
        "Powered by Gemini."
    );

}


// ==========================================
// UPLOAD MENU
// ==========================================

function toggleUploadMenu() {

    const menu =
        document.getElementById(
            "uploadMenu"
        );


    if (menu) {

        menu.classList.toggle(
            "show"
        );

    }

}


// ==========================================
// SELECT FILE
// ==========================================

function selectFile(type) {

    const fileInput =
        document.getElementById(
            "fileInput"
        );


    if (!fileInput) {
        return;
    }


    fileInput.accept =
        type;


    fileInput.click();


    const menu =
        document.getElementById(
            "uploadMenu"
        );


    if (menu) {

        menu.classList.remove(
            "show"
        );

    }

}


// ==========================================
// HANDLE SELECTED FILE
// ==========================================

function handleFileSelect(
    event
) {

    const file =
        event.target.files[0];


    if (!file) {
        return;
    }


    selectedFile =
        file;


    // Put the file name into
    // the input so the user knows
    // what is selected.

    input.placeholder =
        "Ask Ahmed AI about " +
        file.name;


    // Automatically send the file
    // if there is no question.

    if (
        input.value.trim() === ""
    ) {

        input.value =
            "Please analyze this file.";

    }


    // Send automatically

    sendMessage();


    event.target.value = "";

}


// ==========================================
// DARK / LIGHT THEME
// ==========================================

function toggleTheme() {

    document.body.classList.toggle(
        "light-mode"
    );

}


// ==========================================
// VOICE DICTATION
// ==========================================

function startDictation() {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;


    if (!SpeechRecognition) {

        alert(
            "Voice dictation is not supported in this browser."
        );

        return;

    }


    const recognition =
        new SpeechRecognition();


    recognition.lang =
        "en-IN";


    recognition.continuous =
        false;


    recognition.interimResults =
        false;


    recognition.onstart =
        function() {

            const voiceButton =
                document.getElementById(
                    "voiceButton"
                );


            if (voiceButton) {
                voiceButton.textContent =
                    "🔴";
            }

        };


    recognition.onresult =
        function(event) {

            const text =
                event.results[0][0]
                    .transcript;


            input.value +=
                (input.value
                    ? " "
                    : "") +
                text;

        };


    recognition.onerror =
        function() {

            alert(
                "I couldn't hear you. Please try again."
            );

        };


    recognition.onend =
        function() {

            const voiceButton =
                document.getElementById(
                    "voiceButton"
                );


            if (voiceButton) {
                voiceButton.textContent =
                    "🎤";
            }

        };


    recognition.start();

}


// ==========================================
// THEME OPTIONS
// ==========================================

function showThemeOptions() {

    const options =
        document.getElementById(
            "themeOptions"
        );


    if (!options) {
        return;
    }


    options.style.display =
        options.style.display === "none"
            ? "block"
            : "none";

}


// ==========================================
// SURFACE COLORS
// ==========================================

function showSurfaceColors() {

    const colors =
        document.getElementById(
            "surfaceColors"
        );


    if (!colors) {
        return;
    }


    colors.style.display =
        colors.style.display === "none"
            ? "flex"
            : "none";

}


// ==========================================
// SET THEME
// ==========================================

function setTheme(theme) {

    if (theme === "dark") {

        document.body.classList.add(
            "dark-mode"
        );


        document.body.classList.remove(
            "light-mode"
        );


        localStorage.setItem(
            "ahmedAITheme",
            "dark"
        );

    }


    else if (theme === "light") {

        document.body.classList.add(
            "light-mode"
        );


        document.body.classList.remove(
            "dark-mode"
        );


        localStorage.setItem(
            "ahmedAITheme",
            "light"
        );

    }

}


// ==========================================
// SET SURFACE COLOR
// ==========================================

function setSurfaceColor(color) {

    const colors = [
        "blue",
        "purple",
        "green",
        "orange",
        "red",
        "pink"
    ];


    colors.forEach(
        function(item) {

            document.body.classList.remove(
                "surface-" + item
            );

        }
    );


    document.body.classList.add(
        "surface-" + color
    );


    localStorage.setItem(
        "ahmedAISurface",
        color
    );

}


// ==========================================
// RESTORE SETTINGS
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    function() {

        const savedColor =
            localStorage.getItem(
                "ahmedAISurface"
            );


        if (savedColor) {

            setSurfaceColor(
                savedColor
            );

        }


        const savedTheme =
            localStorage.getItem(
                "ahmedAITheme"
            );


        if (savedTheme) {

            setTheme(
                savedTheme
            );

        }

    }
);