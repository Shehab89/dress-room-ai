# dress-room-ai
AI personalized clothes market
# dress-room-ai
AI personalized clothes market
dress-room-ai/
├── .env.example
├── web/                           # Next.js 15+ Frontend & Edge Logic
│   ├── app/                       # App Router
│   │   ├── (auth)/                # Login/Signup flows
│   │   ├── onboarding/            # Multi-step biometric capture
│   │   ├── stylist/               # Service A: AI Fashion Stylist
│   │   ├── mirror/                # Service B: Smart Try-On
│   │   └── marketplace/           # Service C: Affiliate Marketplace
│   ├── components/
│   │   ├── ui/                    # Shadcn/UI components
│   │   ├── forms/                 # Biometric & style input forms
│   │   └── interactive/           # Animated body shape selectors
│   ├── lib/
│   │   ├── supabase/              # Client & Server DB instances
│   │   └── utils.ts               # Tailwind merge, formatting
│   ├── services/
│   │   ├── gemini.ts              # Gemini 1.5 Pro styling logic
│   │   └── banana.ts              # Nano Banana 2 image synthesis API calls
│   └── types/                     # Shared TypeScript interfaces
├── ai-engine/                     # Python FastAPI Backend
│   ├── main.py                    # API entry point
│   ├── core/
│   │   ├── mediapipe_utils.py     # Body landmark extraction
│   │   └── image_processing.py    # Background removal & masking
│   ├── routes/
│   │   ├── biometrics.py          # Endpoints for pose analysis
│   │   └── tryon.py               # Orchestration of image synthesis
│   └── requirements.txt           # Python dependencies (mediapipe, fastapi, etc.)
└── supabase/                      # Database migrations & local config
    ├── migrations/
    └── seed.sql
