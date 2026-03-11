from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# تهيئة التطبيق الأساسي
app = FastAPI(
    title="Dress Room AI Engine",
    description="Backend engine for biometric analysis and image synthesis",
    version="1.0.0"
)

# إعداد CORS (Cross-Origin Resource Sharing)
# هذا الإعداد ضروري جداً للسماح للواجهة الأمامية (Next.js) بالتواصل مع هذا الخادم بأمان
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], # رابط Next.js المحلي (سنضيف رابط الإنتاج لاحقاً)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# نقطة فحص أساسية للتأكد من أن الخادم يعمل بكفاءة (Health Check)
@app.get("/")
async def root():
    return {
        "status": "online", 
        "message": "Dress Room AI Engine is running perfectly",
        "system": "FastAPI"
    }

# ملاحظة: سنقوم في الملفات القادمة بإنشاء مسارات (Routes) 
# لتحليل قياسات الجسم (MediaPipe) وتوليد الصور (Nano Banana 2) وربطها هنا.


@app.get("/")
async def root():
    return {
        "status": "online", 
        "message": "Dress Room AI Engine is running perfectly",
        "system": "FastAPI"
    }

# --- الأسطر الجديدة التي يجب إضافتها في نهاية الملف ---
from routes import biometrics
app.include_router(biometrics.router)


from routes import tryon
app.include_router(tryon.router)