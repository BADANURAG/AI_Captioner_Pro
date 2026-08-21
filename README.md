# Caption Studio

A small Remotion-based caption editor that uploads a video, runs Whisper transcription, and exports a captioned video.

## Requirements

Before running the app, install:

- Node.js 18+
- npm
- Python 3
- FFmpeg
- Python package: `openai-whisper`

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Install Node dependencies:

```bash
npm install
```

Install FFmpeg:

- macOS: `brew install ffmpeg`
- Ubuntu/Debian: `sudo apt install ffmpeg`
- Windows: install FFmpeg and add it to PATH

## Run the app

Start the backend server:

```bash
node server.js
```

Then in a second terminal, start the frontend:

```bash
npm run dev
```

Open the app in the browser and upload a video. The app will save the uploaded file, run Whisper transcription, and generate caption data.

## How it works

1. Upload a video from the UI.
2. The backend saves it under the public uploads folder.
3. Python runs Whisper to extract word timings.
4. The app displays the captions and lets you edit them.
5. You can render/export the final video with Remotion.

## Notes

- Generated upload files and rendered output are ignored by Git via [.gitignore](.gitignore).
- The app expects FFmpeg to be installed on the system, not just as a Python package.
- If the transcription script is missing or Python is not installed correctly, the upload-transcribe step will fail.
