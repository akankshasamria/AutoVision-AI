from io import BytesIO

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO

app = FastAPI(title="AutoVision AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model = YOLO("yolo11n.pt")

@app.get("/")
def home():
    return {"message": "AutoVision AI backend is running"}

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    data = await file.read(10 * 1024 * 1024 + 1)
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Image must be under 10 MB")

    try:
        image = Image.open(BytesIO(data)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Please upload a valid image")

    result = model.predict(image, classes=[2, 3, 5, 7], verbose=False)[0]
    detections = []
    for box in result.boxes:
        detections.append({
            "label": result.names[int(box.cls.item())],
            "confidence": round(float(box.conf.item()) * 100, 1),
            "box": box.xyxy[0].tolist(),
        })

    return {
        "width": image.width,
        "height": image.height,
        "detections": detections,
    }