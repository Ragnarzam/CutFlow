import {Timeline, initial, duration} from "./Timeline";
import {Composition} from "remotion";
import {MyComposition} from "./Composition";

export const RemotionRoot: React.FC = () => (
  <>
    <MyComposition />
    <Composition
      id="CutFlowTimeline"
      component={Timeline}
      defaultProps={initial}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={90}
      calculateMetadata={({props}) => ({
        width: props.width,
        height: props.height,
        fps: props.fps,
        durationInFrames: duration(props.scenes),
      })}
    />
  </>
);
