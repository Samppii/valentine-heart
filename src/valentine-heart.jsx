import { useState, useRef, useEffect, useCallback } from "react";

const SQRT3 = Math.sqrt(3);
const K_MAX = 74.73;
const PIXEL = "'Press Start 2P', monospace";
const INIT_SCREEN = new URLSearchParams(window.location.search).has("yay") ? "yay" : "slider";

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');
  @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body, #root { height: 100%; background: #0a0a0a; }
  input[type="range"] {
    -webkit-appearance: none; appearance: none;
    width: 100%; height: 4px; border-radius: 0; outline: none; cursor: pointer; touch-action: none;
  }
  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none; width: 28px; height: 28px; border-radius: 0;
    background: #c0392b; border: 2px solid rgba(255,200,200,0.4);
    cursor: pointer; box-shadow: 0 0 10px rgba(232,68,68,0.3);
  }
  input[type="range"]::-moz-range-thumb {
    width: 28px; height: 28px; border-radius: 0;
    background: #c0392b; border: 2px solid rgba(255,200,200,0.4); cursor: pointer;
  }
  .music-btn {
    position: fixed; top: 16px; right: 16px; z-index: 150;
    width: 40px; height: 40px; border-radius: 0;
    border: 2px solid rgba(255,100,100,0.2); background: rgba(255,255,255,0.04);
    color: rgba(255,180,180,0.5); font-size: 16px; font-family: ${PIXEL};
    cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;
  }
  .music-btn:hover { border-color: rgba(255,100,100,0.4); background: rgba(255,255,255,0.06); }
  .no-btn {
    font-family: ${PIXEL}; font-size: 11px; padding: 12px 28px; border-radius: 0;
    border: 2px solid rgba(255,100,100,0.25); background: rgba(255,255,255,0.06);
    color: rgba(255,180,180,0.6); cursor: pointer;
    transition: background 0.2s, border-color 0.2s, color 0.2s, transform 0.4s cubic-bezier(0.34,1.56,0.64,1);
  }
  .no-btn:hover { border-color: rgba(255,100,100,0.4); color: rgba(255,180,180,0.8); background: rgba(255,255,255,0.08); }
  .yes-btn {
    font-family: ${PIXEL}; font-size: 11px; padding: 12px 36px; border-radius: 0;
    border: 2px solid rgba(255,100,100,0.3); background: linear-gradient(135deg, #8a1c1c, #b03030);
    color: #fff; cursor: pointer; transition: all 0.2s;
  }
  .yes-btn:hover { transform: scale(1.04); box-shadow: 0 0 20px rgba(232,68,68,0.25); }
  @media (max-width: 600px) {
    .formula-box { font-size: 7px !important; padding: 10px 12px !important; }
    .formula-divider { display: none !important; }
    .formula-constraint { display: block !important; margin-top: 6px; }
  }
`;

function drawHeart(canvas, k) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.width / dpr;
  const H = canvas.height / dpr;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(dpr, dpr);

  const xMin = -2.4, xMax = 2.4, yMin = -2.0, yMax = 2.8;
  const toX = (x) => ((x - xMin) / (xMax - xMin)) * W;
  const toY = (y) => H - ((y - yMin) / (yMax - yMin)) * H;

  ctx.strokeStyle = "rgba(255,255,255,0.05)"; ctx.lineWidth = 0.5;
  for (let v = -2; v <= 2; v++) {
    ctx.beginPath(); ctx.moveTo(toX(v), toY(yMin)); ctx.lineTo(toX(v), toY(yMax)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(toX(xMin), toY(v)); ctx.lineTo(toX(xMax), toY(v)); ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(toX(xMin + 0.05), toY(0)); ctx.lineTo(toX(xMax - 0.05), toY(0)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(toX(0), toY(yMin + 0.05)); ctx.lineTo(toX(0), toY(yMax - 0.05)); ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.moveTo(toX(xMax - 0.05), toY(0)); ctx.lineTo(toX(xMax - 0.18), toY(0.07)); ctx.lineTo(toX(xMax - 0.18), toY(-0.07)); ctx.fill();
  ctx.beginPath(); ctx.moveTo(toX(0), toY(yMax - 0.05)); ctx.lineTo(toX(-0.06), toY(yMax - 0.2)); ctx.lineTo(toX(0.06), toY(yMax - 0.2)); ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.font = `11px "Press Start 2P", monospace`;
  ctx.textAlign = "center";
  [-2, -1, 1, 2].forEach((v) => {
    ctx.beginPath(); ctx.moveTo(toX(v), toY(-0.05)); ctx.lineTo(toX(v), toY(0.05)); ctx.stroke();
    ctx.fillText(v, toX(v), toY(0) + 18);
  });
  ctx.textAlign = "right";
  [-1, 1, 2].forEach((v) => {
    ctx.beginPath(); ctx.moveTo(toX(-0.04), toY(v)); ctx.lineTo(toX(0.04), toY(v)); ctx.stroke();
    ctx.fillText(v, toX(0) - 8, toY(v) + 4);
  });

  const N = 2500; ctx.beginPath(); let started = false;
  for (let i = 0; i <= N; i++) {
    const x = -SQRT3 + (2 * SQRT3 * i) / N;
    const inner = 3 - x * x; if (inner < 0) continue;
    const y = Math.pow(Math.abs(x), 2 / 3) + 0.9 * Math.sin(k * x) * Math.sqrt(inner);
    const cx = toX(x), cy = toY(y);
    if (!started) { ctx.moveTo(cx, cy); started = true; } else ctx.lineTo(cx, cy);
  }

  ctx.save(); ctx.globalAlpha = 0.1; ctx.filter = "blur(6px)"; ctx.strokeStyle = "#e84444"; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();

  const grad = ctx.createLinearGradient(toX(-SQRT3), 0, toX(SQRT3), 0);
  grad.addColorStop(0, "rgba(180,50,50,0.65)"); grad.addColorStop(0.5, "rgba(232,68,68,0.95)"); grad.addColorStop(1, "rgba(180,50,50,0.65)");
  ctx.strokeStyle = grad; ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.stroke();
  ctx.restore();
}

const page = { height: "100dvh", background: "#0a0a0a", color: "#fff", fontFamily: PIXEL, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" };

export default function App() {
  // One screen at a time: "slider" | "overlay" | "yay"
  const [screen, setScreen] = useState(INIT_SCREEN);
  const [k, setK] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const yayAudioRef = useRef(null);
  const triggered = useRef(false);
  const musicStarted = useRef(false);

  // Preload audio
  useEffect(() => {
    if (audioRef.current) { audioRef.current.preload = "auto"; audioRef.current.load(); }
    if (yayAudioRef.current) { yayAudioRef.current.preload = "auto"; yayAudioRef.current.load(); }
  }, []);

  // Autoplay BGM on first interaction (not on yay screen)
  useEffect(() => {
    if (INIT_SCREEN === "yay") return;
    const go = () => {
      if (musicStarted.current || !audioRef.current) return;
      musicStarted.current = true;
      audioRef.current.play().then(() => setMusicPlaying(true)).catch(() => {});
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("touchstart", go);
      window.removeEventListener("keydown", go);
    };
    window.addEventListener("pointerdown", go);
    window.addEventListener("touchstart", go);
    window.addEventListener("keydown", go);
    return () => { window.removeEventListener("pointerdown", go); window.removeEventListener("touchstart", go); window.removeEventListener("keydown", go); };
  }, []);

  // Canvas setup (only when on slider screen)
  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    drawHeart(canvas, k);
  }, []);

  useEffect(() => {
    if (screen !== "slider") return;
    setupCanvas();
    window.addEventListener("resize", setupCanvas);
    return () => window.removeEventListener("resize", setupCanvas);
  }, [setupCanvas, screen]);

  useEffect(() => {
    if (screen === "slider") drawHeart(canvasRef.current, k);
  }, [k, screen]);

  // Trigger overlay at 100%
  useEffect(() => {
    if (k >= K_MAX && !triggered.current) {
      triggered.current = true;
      setTimeout(() => setScreen("overlay"), 500);
    }
  }, [k]);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (musicPlaying) { audioRef.current.pause(); } else { audioRef.current.play().catch(() => {}); }
    setMusicPlaying(!musicPlaying);
  };

  const handleYes = () => {
    // Stop BGM
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    setMusicPlaying(false);
    // Play yay sound starting at 0.05s
    if (yayAudioRef.current) { yayAudioRef.current.currentTime = 0.05; yayAudioRef.current.play().catch(() => {}); }
    // Switch to yay screen
    setScreen("yay");
  };

  const pct = k / K_MAX;
  const isComplete = k >= K_MAX;

  return (
    <>
      <style>{STYLES}</style>
      <audio ref={audioRef} src="/music.mp3" preload="auto" loop />
      <audio ref={yayAudioRef} src="/yay.mp3" preload="auto" />

      {/* ─── SLIDER SCREEN ─── */}
      {screen === "slider" && (
        <div style={page}>
          <button className="music-btn" onClick={toggleMusic}>{musicPlaying ? "♫" : "♪"}</button>
          <div style={{ width: "100%", maxWidth: 480, padding: "0 20px", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <p style={{
              fontFamily: PIXEL, fontSize: "clamp(8px, 2.2vw, 11px)", color: "rgba(255,180,180,0.4)",
              marginBottom: 18, textAlign: "center", letterSpacing: "0.05em", animation: "fadeUp 0.8s ease-out both",
            }}>slide the slider below</p>

            <div style={{ width: "100%", maxWidth: 400, animation: "fadeUp 0.8s ease-out 0.15s both" }}>
              <canvas ref={canvasRef} style={{ width: "100%", aspectRatio: "1", display: "block" }} />
            </div>

            <div className="formula-box" style={{
              marginTop: 16, padding: "12px 18px", background: "rgba(255,255,255,0.02)",
              border: "2px solid rgba(255,255,255,0.04)", fontFamily: PIXEL,
              fontSize: "clamp(7px, 1.6vw, 9px)", color: "rgba(255,200,200,0.45)",
              letterSpacing: "0.02em", animation: "fadeUp 0.8s ease-out 0.3s both",
              textAlign: "center", lineHeight: 2.2, width: "100%",
            }}>
              <span style={{ color: "rgba(255,200,200,0.28)" }}>y = </span>
              x^(2/3) + 0.9*sin(<span style={{ color: "rgba(232,100,100,0.7)" }}>k</span>x)*sqrt(3 - x^2)
              <span className="formula-divider" style={{ display: "inline-block", margin: "0 10px", color: "rgba(255,255,255,0.1)" }}>|</span>
              <span className="formula-constraint" style={{ color: "rgba(255,200,200,0.3)" }}>
                x:[-sqrt3,sqrt3] <span style={{ color: "rgba(232,100,100,0.5)" }}>k</span>:[0,74.73]
              </span>
            </div>

            <div style={{ marginTop: 20, width: "100%", animation: "fadeUp 0.8s ease-out 0.45s both" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12, padding: "0 2px" }}>
                <span style={{ fontFamily: PIXEL, fontSize: 9, color: "rgba(255,180,180,0.35)" }}>
                  k={" "}<span style={{ color: isComplete ? "rgba(232,68,68,0.9)" : "rgba(232,100,100,0.65)", fontSize: 13, transition: "color 0.3s" }}>{k.toFixed(2)}</span>
                </span>
                <span style={{ fontFamily: PIXEL, fontSize: 9, color: isComplete ? "rgba(232,68,68,0.5)" : "rgba(255,150,150,0.2)", transition: "color 0.3s" }}>
                  {Math.round(pct * 100)}%
                </span>
              </div>
              <input type="range" min="0" max={K_MAX} step="0.01" value={k}
                onChange={(e) => setK(parseFloat(e.target.value))}
                style={{ background: `linear-gradient(to right, rgba(200,50,50,0.5) ${pct * 100}%, rgba(255,255,255,0.06) ${pct * 100}%)` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ─── OVERLAY SCREEN ─── */}
      {screen === "overlay" && (
        <div style={{ ...page, animation: "fadeIn 0.5s ease-out both", padding: 24 }}>
          <button className="music-btn" onClick={toggleMusic}>{musicPlaying ? "♫" : "♪"}</button>
          <div style={{ width: "100%", maxWidth: 320, marginBottom: 24, animation: "fadeUp 0.8s ease-out 0.2s both" }}>
            <img src="/valentine.gif" alt="Valentine" style={{ width: "100%", height: "auto", display: "block" }} />
          </div>
          <div style={{
            fontFamily: PIXEL, fontSize: "clamp(10px, 3vw, 14px)",
            color: "#c44", textAlign: "center", lineHeight: 2,
            animation: "fadeUp 0.8s ease-out 0.4s both",
          }}>thanks for completing the curve :3</div>
          <div style={{ marginTop: 28, animation: "fadeUp 0.8s ease-out 0.7s both" }}>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
              <button className="yes-btn" onClick={handleYes}>Yes</button>
              <button className="no-btn" onClick={(e) => {
                const dx = (Math.random() - 0.5) * 240;
                const dy = (Math.random() - 0.5) * 140;
                e.currentTarget.style.transform = `translate(${dx}px, ${dy}px)`;
                setTimeout(() => { if (e.currentTarget) e.currentTarget.style.transform = ""; }, 600);
              }}>No</button>
            </div>
          </div>
        </div>
      )}

      {/* ─── YAY SCREEN ─── */}
      {screen === "yay" && (
        <div style={{ ...page, animation: "fadeIn 0.6s ease-out both", padding: 24, gap: 24 }}>
          <div style={{ width: "100%", maxWidth: 360, animation: "fadeUp 0.8s ease-out 0.2s both" }}>
            <img src="/yay.gif" alt="Yay!" style={{ width: "100%", height: "auto", display: "block" }} />
          </div>
          <p style={{
            fontFamily: PIXEL, fontSize: "clamp(10px, 3vw, 14px)",
            color: "rgba(232,100,100,0.65)", textAlign: "center", lineHeight: 2,
            animation: "fadeUp 0.8s ease-out 0.6s both",
          }}>Happy Valentine's Day</p>
        </div>
      )}
    </>
  );
}
