const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
    cb(null, cleanName);
  },
});
const upload = multer({ storage });

// Upload & Transcribe
app.post("/api/upload-and-transcribe", upload.single("video"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: "No video file was uploaded." });
  }

  const videoPath = req.file.path;
  const videoName = req.file.filename;
  const baseName = path.parse(videoName).name;
  const jsonPath = path.join(uploadsDir, `${baseName}.json`);

  // Detect whether the script is transcribe.py or transcribe.py.py
  let scriptName = "transcribe.py";
  if (!fs.existsSync(path.join(__dirname, "transcribe.py")) && fs.existsSync(path.join(__dirname, "transcribe.py.py"))) {
    scriptName = "transcribe.py.py";
  }

  console.log(`Video saved: ${videoPath}`);
  console.log(`Running Python Whisper (${scriptName})...`);

  const cmd = `python "${path.join(__dirname, scriptName)}" "${videoPath}" "${jsonPath}"`;

  exec(cmd, (error, stdout, stderr) => {
    if (error) {
      console.error(`Whisper Execution Error: ${stderr || error.message}`);
      return res.status(500).json({ success: false, error: stderr || error.message });
    }

    console.log(stdout);

    try {
      const transcriptData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
      res.json({
        success: true,
        videoFileName: `uploads/${videoName}`,
        jsonFileName: `uploads/${baseName}.json`,
        transcript: transcriptData,
      });
    } catch (e) {
      res.status(500).json({ success: false, error: "Failed to read generated JSON transcript." });
    }
  });
});

// Render MP4
app.post("/api/render-video", (req, res) => {
  const { transcript, videoFileName } = req.body;

  if (transcript && videoFileName) {
    const baseName = path.parse(videoFileName).name;
    const jsonPath = path.join(__dirname, "public", "uploads", `${baseName}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(transcript, null, 4));
  }

  console.log("Rendering MP4 on GPU...");
  exec("npx remotion render MyCaptions out/final_video.mp4 --overwrite", (error, stdout, stderr) => {
    if (error) {
      console.error(`Render Error: ${stderr}`);
      return res.status(500).json({ success: false, error: stderr });
    }
    res.json({ success: true, downloadUrl: "http://localhost:5000/download" });
  });
});

app.get("/download", (req, res) => {
  const file = path.join(__dirname, "out", "final_video.mp4");
  res.download(file);
});

app.listen(5000, () => {
  console.log("Captik Studio Backend running at http://localhost:5000");
});