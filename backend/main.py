from collections import Counter
from io import BytesIO

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO

app = FastAPI(title="AutoVision AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

model = YOLO("yolo11n.pt")


def estimate_colour(image, box):
    x1, y1, x2, y2 = (int(v) for v in box)
    crop = image.crop((x1, y1, x2, y2))
    if crop.width == 0 or crop.height == 0:
        return "Unknown"

    crop.thumbnail((80, 80))
    pixels = crop.quantize(colors=8).convert("RGB")
    counts = Counter(pixels.getdata())
    if not counts:
        return "Unknown"

    r, g, b = counts.most_common(1)[0][0]
    if max(r, g, b) < 55:
        return "Black"
    if max(r, g, b) - min(r, g, b) < 30:
        return "White" if min(r, g, b) > 205 else "Grey"
    if r > g * 1.3 and r > b * 1.3:
        return "Orange" if g > r * 0.45 else "Red"
    if b > r and b > g:
        return "Blue"
    if g > r and g > b:
        return "Green"
    return "Other"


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

    result = model.predict(
        image, classes=[2, 3, 5, 7], verbose=False
    )[0]

    detections = []
    for box in result.boxes:
        label = result.names[int(box.cls.item())]
        coords = box.xyxy[0].tolist()
        detections.append({
            "label": label,
            "confidence": round(float(box.conf.item()) * 100, 1),
            "box": coords,
            "colour": estimate_colour(image, coords)
            if label == "car" else None,
        })

    return {
        "width": image.width,
        "height": image.height,
        "detections": detections,
    }