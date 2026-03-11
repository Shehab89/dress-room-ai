from fastapi import APIRouter, UploadFile, File, HTTPException
from core.mediapipe_utils import extract_body_metrics

# ==========================================
# Biometrics API Router Setup
# ==========================================
# We isolate these routes into their own module to keep the architecture clean and scalable.
router = APIRouter(
    prefix="/api/biometrics",
    tags=["Biometrics"]
)

@router.post("/analyze")
async def analyze_body_shape(file: UploadFile = File(...)):
    """
    Endpoint: POST /api/biometrics/analyze
    Receives an image file from the client, validates it, reads it into RAM,
    and processes it through the computer vision extraction utility.
    """
    
    # 1. Validate the file type to ensure it is actually an image
    # This prevents malicious files from crashing our AI engine
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400, 
            detail="Invalid file type. Please upload a valid image file (JPEG, PNG)."
        )

    try:
        # 2. Read the image directly into memory as bytes for maximum performance
        # We avoid saving to disk to eliminate I/O bottlenecks
        image_bytes = await file.read()
        
        # 3. Pass the binary data to our mathematical computer vision utility
        metrics = extract_body_metrics(image_bytes)
        
        # 4. Handle cases where the utility fails (e.g., no human body detected)
        if "error" in metrics:
            raise HTTPException(status_code=400, detail=metrics["error"])
            
        # 5. Return the successful biometric data payload to the frontend
        return {
            "success": True,
            "filename": file.filename,
            "data": metrics
        }
        
    except Exception as e:
        # Catch any unexpected server crashes and return a clean error message
        raise HTTPException(
            status_code=500, 
            detail=f"Internal server error during biometric analysis: {str(e)}"
        )