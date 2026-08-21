import { Composition } from "remotion";
import { CaptionVideo } from "./CaptionVideo";
import captions from "./captions.json";

export const Root = () => {
  // Automatically calculate the total video length from your last word
  const lastWord = captions[captions.length - 1];
  const totalFrames = Math.ceil((lastWord?.end || 10) * 30) + 30;

  return (
    <>
      <Composition
        id="MyCaptions"
        component={CaptionVideo}
        durationInFrames={totalFrames}
        fps={30}
        width={1080}
        height={1920} // Standard 9:16 Shorts/Reels ratio
      />
    </>
  );
};