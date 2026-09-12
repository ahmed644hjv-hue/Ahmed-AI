const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");
const os = require("os");
const multer = require("multer");
const {
    GoogleGenAI,
    createPartFromUri
} = require("@google/genai");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use(express.static(__dirname));


// ==========================================
// FILE UPLOAD
// ==========================================

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 100 * 1024 * 1024
    }
});


// ==========================================
// GEMINI AI
// ==========================================

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});


// ==========================================
// ASK AHMED AI
// TEXT + PICTURE + VIDEO + FILE
// ==========================================

app.post("/ask", upload.single("file"), async (req, res) => {

    let temporaryFile = null;

    try {

        const message =
            req.body.message?.trim() || "";

        const file =
            req.file;


        if (!message && !file) {

            return res.status(400).json({
                error: "No message or file received."
            });

        }


        console.log("================================");
        console.log("Ahmed AI request");


        if (message) {
            console.log("User:", message);
        }


        if (file) {

            console.log(
                "File:",
                file.originalname
            );

            console.log(
                "Type:",
                file.mimetype
            );

            console.log(
                "Size:",
                Math.round(file.size / 1024),
                "KB"
            );

        }


        const startTime =
            Date.now();


        // ======================================
        // NORMAL TEXT MESSAGE
        // ======================================

        if (!file) {

            const response =
                await ai.models.generateContent({

                    model: "gemini-3.6-flash",

                    contents: `
You are Ahmed AI, a friendly AI assistant.

Rules:
- Answer clearly.
- Use simple language when helping students.
- For maths, show important steps.
- Keep normal answers concise.
- Be helpful and friendly.
- If the user asks for a detailed explanation, provide more detail.

User:
${message}
`

                });


            const answer =
                response.text;


            const time =
                Date.now() - startTime;


            console.log(
                `Ahmed AI responded in ${time} ms`
            );


            return res.json({
                answer: answer
            });

        }


        // ======================================
        // FILE MESSAGE
        // ======================================

        const tempDirectory =
            fs.mkdtempSync(
                path.join(
                    os.tmpdir(),
                    "ahmed-ai-"
                )
            );


        temporaryFile =
            path.join(
                tempDirectory,
                file.originalname
            );


        fs.writeFileSync(
            temporaryFile,
            file.buffer
        );


        console.log(
            "Uploading file to Gemini..."
        );


        const uploadedFile =
            await ai.files.upload({

                file: temporaryFile,

                config: {
                    displayName:
                        file.originalname,
                    mimeType:
                        file.mimetype
                }

            });


        console.log(
            "Gemini file uploaded:",
            uploadedFile.name
        );


        // ======================================
        // WAIT FOR VIDEO/DOCUMENT PROCESSING
        // ======================================

        let fileInfo = uploadedFile;


        if (
            fileInfo.state === "PROCESSING"
        ) {

            console.log(
                "Gemini is processing the file..."
            );


            while (
                fileInfo.state === "PROCESSING"
            ) {

                await new Promise(
                    resolve =>
                        setTimeout(
                            resolve,
                            1500
                        )
                );


                fileInfo =
                    await ai.files.get({

                        name:
                            uploadedFile.name

                    });

            }

        }


        if (
            fileInfo.state === "FAILED"
        ) {

            throw new Error(
                "Gemini could not process this file."
            );

        }


        // ======================================
        // CREATE FILE PART
        // ======================================

        const filePart =
            createPartFromUri(
                fileInfo.uri,
                fileInfo.mimeType
            );


        // ======================================
        // FILE QUESTION
        // ======================================

        const userQuestion =
            message ||
            "Please analyze this file and explain the important information clearly.";


        const response =
            await ai.models.generateContent({

                model: "gemini-3.6-flash",

                contents: [

                    `
You are Ahmed AI, a friendly AI assistant.

The user has uploaded a file.

Rules:
- Analyze the uploaded file carefully.
- Answer the user's question about the file.
- Use simple language.
- If it is a school document, explain it at a student-friendly level.
- If it is an image, describe and analyze what is visible.
- If it is a video, explain the important information from the video.
- If it is a document, use the information inside the document.
- Do not pretend you can see information that is not present.

User's question:
${userQuestion}
`,

                    filePart

                ]

            });


        const answer =
            response.text;


        const time =
            Date.now() - startTime;


        console.log(
            `Ahmed AI responded in ${time} ms`
        );


        console.log(
            "Answer:",
            answer
        );


        res.json({
            answer: answer,
            fileName: file.originalname
        });


    } catch (error) {

        console.error(
            "Gemini error:",
            error
        );


        res.status(500).json({

            error:
                "Sorry, Ahmed AI could not process your file."

        });


    } finally {

        // ======================================
        // DELETE TEMPORARY FILE
        // ======================================

        if (temporaryFile) {

            try {

                const directory =
                    path.dirname(
                        temporaryFile
                    );


                if (
                    fs.existsSync(
                        temporaryFile
                    )
                ) {

                    fs.unlinkSync(
                        temporaryFile
                    );

                }


                if (
                    fs.existsSync(
                        directory
                    )
                ) {

                    fs.rmSync(
                        directory,
                        {
                            recursive: true,
                            force: true
                        }
                    );

                }

            } catch (cleanupError) {

                console.error(
                    "Cleanup error:",
                    cleanupError
                );

            }

        }

    }

});


// ==========================================
// HOME PAGE
// ==========================================

app.get("/", (req, res) => {

    res.sendFile(
        path.join(
            __dirname,
            "index.html"
        )
    );

});


// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {

    console.log("");
    console.log(
        "🤖 Ahmed AI is running!"
    );

    console.log(
        `🌐 http://localhost:${PORT}`
    );

    console.log("");

});