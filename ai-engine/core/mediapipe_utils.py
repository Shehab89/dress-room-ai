import mediapipe as mp
import numpy as np
from PIL import Image
import io

# ==========================================
# MediaPipe Pose Initialization
# ==========================================
# We load the machine learning model into memory once to optimize processing speed.
# static_image_mode=True is used because we are processing isolated images, not a video stream.
mp_pose = mp.solutions.pose
pose = mp_pose.Pose(static_image_mode=True, min_detection_confidence=0.5)

def extract_body_metrics(image_bytes: bytes) -> dict:
    """
    Analyzes a user's master photo to extract geometric body proportions.
    Returns a dictionary containing relative widths and an estimated body shape.
    """
    
    # 1. Convert the raw binary image data into a readable format for the AI
    # We convert it to an RGB numpy array because MediaPipe requires this specific matrix format.
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        image_np = np.array(image)
    except Exception as e:
        return {"error": f"Failed to process image file: {str(e)}"}

    # 2. Execute the computer vision model to find the 33 skeletal landmarks
    results = pose.process(image_np)

    # Return an error if no human body is detected in the image
    if not results.pose_landmarks:
        return {"error": "No human body detected in the provided image."}

    landmarks = results.pose_landmarks.landmark

    # 3. Extract the spatial coordinates for the shoulders and hips
    # MediaPipe returns normalized coordinates (between 0.0 and 1.0) relative to image dimensions.
    left_shoulder = landmarks[mp_pose.PoseLandmark.LEFT_SHOULDER.value]
    right_shoulder = landmarks[mp_pose.PoseLandmark.RIGHT_SHOULDER.value]
    left_hip = landmarks[mp_pose.PoseLandmark.LEFT_HIP.value]
    right_hip = landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value]

    # 4. Calculate relative distances using the Euclidean distance formula (Pythagorean theorem)
    # Distance = square_root((x2 - x1)^2 + (y2 - y1)^2)
    shoulder_width = np.sqrt((left_shoulder.x - right_shoulder.x)**2 + (left_shoulder.y - right_shoulder.y)**2)
    hip_width = np.sqrt((left_hip.x - right_hip.x)**2 + (left_hip.y - right_hip.y)**2)

    # 5. Determine the mathematical ratio between shoulders and hips
    # We add 0.0001 to prevent a mathematical "division by zero" error.
    ratio = shoulder_width / (hip_width + 0.0001)
    
    # 6. Apply logic to classify the geometric body shape based on the ratio
    body_shape = "Rectangle"
    if ratio > 1.05:
        body_shape = "Inverted Triangle"
    elif ratio < 0.95:
        body_shape = "Pear"
    elif 0.95 <= ratio <= 1.05:
        body_shape = "Hourglass" 

    # Return the structured data back to the FastAPI router
    return {
        "shoulder_width_relative": round(shoulder_width, 4),
        "hip_width_relative": round(hip_width, 4),
        "shoulder_to_hip_ratio": round(ratio, 4),
        "estimated_body_shape": body_shape
    }