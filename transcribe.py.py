import whisper
import json
import sys
import os

if len(sys.argv) < 3:
    print("Usage: python transcribe.py <input_video_path> <output_json_path>")
    sys.exit(1)

input_video = sys.argv[1]
output_json = sys.argv[2]

if not os.path.exists(input_video):
    print(f"Error: Input video '{input_video}' does not exist.")
    sys.exit(1)

print(f"Loading Whisper AI model on GPU...")
model = whisper.load_model("base")

print(f"Transcribing: {input_video}")
result = model.transcribe(input_video, word_timestamps=True)

words_data = []
for segment in result["segments"]:
    for word in segment["words"]:
        words_data.append({
            "word": word["word"].strip(),
            "start": round(word["start"], 3),
            "end": round(word["end"], 3)
        })

with open(output_json, "w", encoding="utf-8") as f:
    json.dump(words_data, f, indent=4, ensure_ascii=False)

print(f"Success! Generated: {output_json}")