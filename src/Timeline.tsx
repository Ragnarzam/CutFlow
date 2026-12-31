import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Caption } from "@remotion/captions";

type Shot = {
  frames: number;
  title?: string;
  label?: string;
  src?: string;
  image?: boolean;
  trim?: number;
  muted?: boolean;
  transition?: string;
  enter?: number;
  sound?: string;
};
type Props = {
  width: number;
  height: number;
  fps: number;
  scenes: Shot[];
  font: string;
  palette: { background: string; text: string; accent: string };
  audio?: string;
  words?: Caption[];
  captionCss?: React.CSSProperties;
};
export const initial: Props = {
  width: 1080,
  height: 1920,
  fps: 30,
  font: "Arial",
  palette: { background: "#100B23", text: "#FAF8FF", accent: "#56FFCF" },
  scenes: [
    {
      frames: 90,
      title: "CutFlow",
      label: "STUDIO   /   01",
      enter: 12,
    },
  ],
};
export const duration = (shots: Shot[]) =>
  shots.reduce((n, s) => n + s.frames, 0);

const Scene: React.FC<{ shot: Shot; settings: Props; index: number }> = ({
  shot: s,
  settings: p,
  index,
}) => {
  const f = useCurrentFrame();
  const u = Math.min(p.width, p.height) / 1080;
  const t = s.enter
    ? Math.pow(1 - Math.min(1, f / Math.min(s.enter, s.frames)), 3)
    : 0;
  const colors = p.palette;
  const ink = s.src ? "white" : colors.text;
  const title = s.title || "";
  const size = Math.min(116 * u, (1.44 * p.width) / Math.max(1, title.length));
  const mediaStyle: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  };
  return (
    <AbsoluteFill
      style={{
        background: colors.background,
        fontFamily: p.font + ", Arial, sans-serif",
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          opacity: 1 - t,
          transform:
            s.transition === "slide"
              ? "translateX(" + -10 * t + "%)"
              : s.transition === "zoom"
                ? "scale(" + (1 + t * 0.15) + ")"
                : undefined,
        }}
      >
        {s.src ? (
          s.image ? (
            <Img src={staticFile(s.src)} style={mediaStyle} />
          ) : (
            <OffthreadVideo
              src={staticFile(s.src)}
              trimBefore={s.trim ?? 0}
              muted={!!p.audio || s.muted}
              style={mediaStyle}
            />
          )
        ) : (
          <AbsoluteFill
            style={{
              justifyContent: "center",
              alignItems: "center",
              transform: "rotate(" + (index * 42 + f * 0.23) + "deg)",
            }}
          >
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  width: (700 + i * 130) * u,
                  height: (1000 + i * 108) * u,
                  borderRadius: "50%",
                  border: 2 * u + "px solid " + colors.accent,
                  opacity: 0.34 - i * 0.07,
                  transform: "rotate(" + i * 14 + "deg)",
                }}
              />
            ))}
          </AbsoluteFill>
        )}
        {(title || s.label) && (
          <AbsoluteFill
            style={{
              background: s.src
                ? "linear-gradient(transparent 25%,rgba(0,0,0,.8) 78%)"
                : undefined,
              color: ink,
              justifyContent: "center",
              padding: "9%",
              paddingTop: s.src ? "24%" : "9%",
            }}
          >
            <div
              style={{
                width: 96 * u,
                height: 9 * u,
                background: s.src ? "white" : colors.accent,
                marginBottom: 34 * u,
              }}
            />
            <div
              style={{
                letterSpacing: 5 * u,
                fontSize: 30 * u,
                fontWeight: 700,
              }}
            >
              {s.label}
            </div>
            <div
              style={{
                fontWeight: 700,
                fontSize: size,
                lineHeight: 1.04,
                letterSpacing: -0.04 * size,
                overflowWrap: "anywhere",
                marginTop: 26 * u,
              }}
            >
              {title}
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
      {s.sound && <Audio src={staticFile(s.sound)} volume={0.45} />}
    </AbsoluteFill>
  );
};
export const Timeline: React.FC<Props> = (p) => {
  const ms = (useCurrentFrame() * 1000) / useVideoConfig().fps;
  const word = p.words?.find((w) => ms >= w.startMs && ms < w.endMs);
  let offset = 0;
  return (
    <AbsoluteFill>
      {p.scenes.map((s, i) => {
        const start = offset;
        offset += s.frames;
        return (
          <Sequence key={start} from={start} durationInFrames={s.frames}>
            <Scene shot={s} settings={p} index={i} />
          </Sequence>
        );
      })}
      {p.audio && <Audio src={staticFile(p.audio)} />}
      {word && (
        <div
          style={{
            position: "absolute",
            bottom: "17%",
            alignSelf: "center",
            maxWidth: "82%",
            overflowWrap: "anywhere",
            padding: "0.5em 0.8em",
            borderRadius: "0.3em",
            fontFamily: "Arial",
            fontSize: Math.min(p.width, p.height) * 0.054,
            ...p.captionCss,
          }}
        >
          {word.text}
        </div>
      )}
    </AbsoluteFill>
  );
};
