import { useState, useEffect } from "react";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <main className="dashboard">
      <p className="eyebrow">COMPUTER VISION</p>
      <h1>AutoVision AI</h1>
      <p>Upload a car photo to start your vehicle analysis.</p>

      <section className="upload-panel">
        <label className="upload-button">
          Choose car photo
          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              setFile(event.target.files?.[0] ?? null)
            }
          />
        </label>

        {preview ? (
          <>
            <img className="preview" src={preview} alt="Selected car" />
            <p>{file.name}</p>
            <button onClick={() => setFile(null)}>Clear photo</button>
          </>
        ) : (
          <p>Choose a JPG, PNG or other image to preview it here.</p>
        )}
      </section>
    </main>
  );
}

export default App;