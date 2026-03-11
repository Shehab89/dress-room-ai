import os
import requests
from fastapi import HTTPException
from dotenv import load_dotenv

# ==========================================
# Nano Banana 2 (Gemini 3 Flash Image) Integration
# ==========================================
# Load environment variables to securely access the API keys
load_dotenv()

NANO_BANANA_API_URL = os.getenv("NANO_BANANA_API_URL")

def generate_virtual_tryon(user_image_bytes: bytes, garment_prompt: str) -> bytes:
    """
    Orchestrates the image+text-to-image (editing/in-painting) process.
    Sends the user's base image and the desired clothing style to the Nano Banana 2 API.
    Returns the binary data of the newly generated image.
    """
    
    # 1. Security check to ensure the API URL is configured correctly
    if not NANO_BANANA_API_URL:
        raise HTTPException(
            status_code=500, 
            detail="Server configuration error: Nano Banana API URL is missing."
        )

    # 2. Construct the multipart payload for the external API request
    # We send the image as a binary file and the instructions as form data
    files = {
        'base_image': ('user_photo.jpg', user_image_bytes, 'image/jpeg')
    }
    data = {
        'prompt': garment_prompt,
        'mode': 'in-painting',
        'target_area': 'clothing' # Instructs the model to preserve the face and background
    }

    try:
        # 3. Execute the network request to the AI generation engine
        # We use a 30-second timeout because high-fidelity image synthesis takes time
        response = requests.post(
            NANO_BANANA_API_URL,
            files=files,
            data=data,
            timeout=30.0
        )
        
        # 4. Handle HTTP errors returned by the external API (e.g., quota exceeded, bad request)
        response.raise_for_status()
        
        # 5. Return the raw bytes of the generated image 
        # The FastAPI router will later send this directly to the Next.js frontend
        return response.content
        
    except requests.exceptions.RequestException as e:
        # Catch network timeouts, connection errors, or API rejections
        raise HTTPException(
            status_code=502, 
            detail=f"Failed to communicate with the image synthesis engine: {str(e)}"
        )