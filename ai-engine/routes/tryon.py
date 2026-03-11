from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Response
from core.image_synthesis import generate_virtual_tryon

# ==========================================
# Virtual Try-On API Router Setup
# ==========================================
# We create a dedicated router for the image generation service.
router = APIRouter(
    prefix="/api/tryon",
    tags=["Virtual Try-On"]
)

@router.post("/generate")
async def process_virtual_tryon(
    file: UploadFile = File(...),
    garment_prompt: str = Form(...) # We use Form to accept the text description alongside the image file
):
    """
    Endpoint: POST /api/tryon/generate
    Receives the user's base image and a text prompt describing the clothing.
    Calls the Nano Banana 2 integration and returns the synthesized image directly to the client.
    """
    
    # 1. Basic validation to ensure the uploaded file is an image
    if not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400, 
            detail="Invalid file type. Please upload a valid image file."
        )
        
    # 2. Validate that the garment prompt is not empty
    # The AI engine needs a description to know what to generate
    if not garment_prompt or len(garment_prompt.strip()) == 0:
        raise HTTPException(
            status_code=400,
            detail="Garment prompt cannot be empty. Please describe the clothing."
        )

    try:
        # 3. Read the image from the HTTP request into memory (RAM)
        user_image_bytes = await file.read()
        
        # 4. Pass the data to our synthesis core to interact with the AI model
        generated_image_bytes = generate_virtual_tryon(user_image_bytes, garment_prompt)
        
        # 5. Return the raw image directly as an HTTP Response
        # We set the media_type to 'image/jpeg' so the frontend browser renders it immediately as a picture
        return Response(content=generated_image_bytes, media_type="image/jpeg")
        
    except HTTPException as http_exc:
        # If the image_synthesis logic raised an HTTP error (like a quota issue), we pass it through
        raise http_exc
    except Exception as e:
        # Catch unexpected crashes
        raise HTTPException(
            status_code=500, 
            detail=f"An unexpected error occurred during image synthesis: {str(e)}"
        )