import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function analyze() {
    if (!file) return;
    setBusy(true);
    setError("");
    setResult(null);

    const form = new FormData();
    form.append("file", file);

    try {
      const response = await fetch("http://localhost:8000/analyze", {
        method: "POST",
        body: form,
      });
      if (!response.ok) throw new Error(`API error: ${response.status}`);
      setResult(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="dashboard">
      <p className="eyebrow">COMPUTER VISION</p>
      <h1>AutoVision AI</h1>

      <section className="upload-panel">
        <label className="upload-button">
          Choose car photo
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setResult(null);
              setError("");
            }}
          />
        </label>

        {preview && (
          <>
            {result ? (
              <svg
                className="detection-image"
                viewBox={`0 0 ${result.width} ${result.height}`}
                role="img"
                aria-label="Vehicle detection"
              >
                <image
                  href={preview}
                  width={result.width}
                  height={result.height}
                />
                {result.detections.map((d, i) => {
                  const [x1, y1, x2, y2] = d.box;
                  const fontSize = Math.max(18, result.width / 35);
                  return (
                    <g key={i}>
                      <rect
                        x={x1}
                        y={y1}
                        width={x2 - x1}
                        height={y2 - y1}
                        fill="none"
                        stroke="#5eead4"
                        strokeWidth={Math.max(3, result.width / 250)}
                      />
                      <text
                        x={x1 + 5}
                        y={y1 + fontSize + 5}
                        fontSize={fontSize}
                        fill="#102a30"
                        stroke="#5eead4"
                        strokeWidth={fontSize / 3}
                        paintOrder="stroke"
                      >
                        {d.label} {d.confidence}%
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <img className="preview" src={preview} alt="Selected car" />
            )}
            <p>{file?.name}</p>
            <button disabled={busy} onClick={analyze}>
              {busy ? "Analyzing..." : "Analyze car"}
            </button>
          </>
        )}

        {error && <p role="alert">{error}</p>}

        {result && (
          <div>
            <h2>Detection results</h2>
            {result.detections.length === 0 ? (
              <p>No vehicles detected.</p>
            ) : (
              result.detections.map((d, i) => (
                <p key={i}>
                  {d.label} — {d.confidence}%
                  {d.colour && ` · Estimated colour: ${d.colour}`}
                </p>
              ))
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;