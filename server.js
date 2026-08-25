const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors({ origin: true, methods: ["GET", "POST", "OPTIONS"], credentials: false }));
app.use((req, res, next) => {
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  next();
});
app.use(express.json());
const progressClients = new Map();

function reportProgress(jobId, progress, stage, detail) {
  const payload = `data: ${JSON.stringify({ progress, stage, detail })}\n\n`;
  for (const client of progressClients.get(jobId) || []) client.write(payload);
}

app.get("/api/progress/:jobId", (req, res) => {
  const { jobId } = req.params;
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  const clients = progressClients.get(jobId) || [];
  clients.push(res);
  progressClients.set(jobId, clients);
  req.on("close", () => {
    const remaining = (progressClients.get(jobId) || []).filter((client) => client !== res);
    if (remaining.length > 0) progressClients.set(jobId, remaining);
    else progressClients.delete(jobId);
  });
});

const uploadsDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(express.static(path.join(__dirname, "public"), {
  acceptRanges: true,
  setHeaders: (res, filePath) => {
    if (/\.(mp4|mov|webm|m4v|mp3|wav|json)$/i.test(filePath)) {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Accept-Ranges", "bytes");
    }
  },
}));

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
  const jobId = req.body.jobId || req.headers["x-job-id"];
  const baseName = path.parse(videoName).name;
  const jsonPath = path.join(uploadsDir, `${baseName}.json`);

  // Detect whether the script is transcribe.py or transcribe.py.py
  let scriptName = "transcribe.py";
  if (!fs.existsSync(path.join(__dirname, "transcribe.py")) && fs.existsSync(path.join(__dirname, "transcribe.py.py"))) {
    scriptName = "transcribe.py.py";
  }

  console.log(`Video saved: ${videoPath}`);
  reportProgress(jobId, 10, "extracting", "Video uploaded and audio extraction started");
  console.log(`Running Python Whisper (${scriptName})...`);
  reportProgress(jobId, 25, "transcribing", "Whisper is transcribing with word timestamps");

  const cmd = `python "${path.join(__dirname, scriptName)}" "${videoPath}" "${jsonPath}"`;

  exec(cmd, (error, stdout, stderr) => {
    if (error) {
      reportProgress(jobId, 0, "error", stderr || error.message);
      console.error(`Whisper Execution Error: ${stderr || error.message}`);
      return res.status(500).json({ success: false, error: stderr || error.message });
    }

    console.log(stdout);

    try {
      const transcriptData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
      reportProgress(jobId, 70, "aligning", "Word timestamps and caption alignment complete");
      reportProgress(jobId, 100, "complete", "Transcript is ready for the editor");
      res.json({
        success: true,
        videoFileName: `uploads/${videoName}`,
        jsonFileName: `uploads/${baseName}.json`,
        transcript: transcriptData,
      });
    } catch (e) {
      reportProgress(jobId, 0, "error", "Failed to read generated JSON transcript");
      res.status(500).json({ success: false, error: "Failed to read generated JSON transcript." });
    }
  });
});

// Render MP4
app.post("/api/render-video", (req, res) => {
  const { transcript, lines, styleConfig, videoFileName, exportTitle } = req.body;

  if (transcript && videoFileName) {
    const baseName = path.parse(videoFileName).name;
    const jsonPath = path.join(__dirname, "public", "uploads", `${baseName}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(transcript, null, 4));
  }

  const propsPath = path.join(__dirname, "out", "render-props.json");
  fs.mkdirSync(path.dirname(propsPath), { recursive: true });
  fs.writeFileSync(propsPath, JSON.stringify({ transcript, lines, styleConfig, videoSrc: videoFileName, exportTitle }));
  const jobId = req.headers["x-job-id"] || `render-${Date.now()}`;
  reportProgress(jobId, 15, "rendering", "Remotion composition is rendering frames");
  console.log(`Rendering MP4 with Remotion (job ${jobId})...`);
  exec(`npx remotion render MyCaptions out/final_video.mp4 --props="${propsPath}" --overwrite`, (error, stdout, stderr) => {
    if (error) {
      reportProgress(jobId, 0, "error", stderr || error.message);
      console.error(`Render Error: ${stderr}`);
      return res.status(500).json({ success: false, error: stderr });
    }
    reportProgress(jobId, 100, "complete", "MP4 export is ready");
    res.json({ success: true, downloadUrl: "http://localhost:5000/download", jobId });
  });
});

app.get("/download", (req, res) => {
  const file = path.join(__dirname, "out", "final_video.mp4");
  res.download(file);
});

app.listen(5000, () => {
  console.log("Captik Studio Backend running at http://localhost:5000");
});