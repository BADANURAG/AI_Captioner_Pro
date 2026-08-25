import { CalculateMetadataFunction, Composition } from "remotion";
import { CaptionVideo, CaptionVideoProps } from "./CaptionVideo";
import captions from "./captions.json";

type RemotionCaptionProps = CaptionVideoProps & Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<RemotionCaptionProps> = ({ props }) => {
  const words = props.transcript?.length ? props.transcript : captions;
  const lastWord = words[words.length - 1];
  return { durationInFrames: Math.max(1, Math.ceil((lastWord?.end || 10) * 30) + 1) };
};

export const Root = () => {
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
        calculateMetadata={calculateMetadata}
      />
    </>
  );
};