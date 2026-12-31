import { Composition, Easing, interpolate, useCurrentFrame } from "remotion";

type DemoProps = { title: string; subtitle: string };

export const MyComposition = () => (
  <Composition id="CutFlowDemo" component={CutFlowDemo} durationInFrames={150} fps={30} width={1080} height={1920} defaultProps={{ title: "CUTFLOW", subtitle: "AI video studio" }} />
);

export const CutFlowDemo: React.FC<DemoProps> = ({ title, subtitle }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const opacity = interpolate(frame, [0, 18, 120, 150], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ background: "#09090b", color: "#fafafa", fontFamily: "Arial, Helvetica, sans-serif", height: "100%", overflow: "hidden", padding: 88, position: "relative", width: "100%" }}>
      <div style={{ background: "radial-gradient(circle, #4f46e5 0%, transparent 68%)", filter: "blur(12px)", height: 900, opacity: 0.4, position: "absolute", right: -400, top: -260, width: 900 }} />
      <div style={{ opacity }}>
        <div style={{ color: "#a1a1aa", fontSize: 28, letterSpacing: 8 }}>REMOTION / CODEX / ANTIGRAVITY</div>
        <div style={{ fontSize: 148, fontWeight: 800, letterSpacing: -8, marginTop: 390, scale: progress, transformOrigin: "left center" }}>{title}</div>
        <div style={{ color: "#a78bfa", fontSize: 42, marginTop: 22 }}>{subtitle}</div>
        <div style={{ background: "#fafafa", height: 8, marginTop: 86, scale: `${progress} 1`, transformOrigin: "left center", width: 620 }} />
      </div>
    </div>
  );
};
