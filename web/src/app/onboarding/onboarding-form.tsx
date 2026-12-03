"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Camera, Ruler, Palette, ChevronRight, ChevronLeft, Check, Sparkles, Loader2, AlertCircle } from "lucide-react";
import { analyzeBody, AiEngineError, type BodyShape } from "@/lib/ai-engine";
import { fileToDataUrl, loadProfile, saveProfile, type Profile } from "@/lib/profile";

const BODY_SHAPES: BodyShape[] = ["Hourglass", "Pear", "Rectangle", "Apple", "Inverted Triangle"];
const AESTHETICS = ["Minimalist & Clean", "Dark Streetwear", "High Fashion / Avant-Garde", "Classic Elegance"];
const UNDERTONES = ["Cool", "Warm", "Neutral"] as const;
const MAX_PHOTO_MB = 10;

// ==========================================
// Light Minimalist Onboarding (Apple / High-Fashion Aesthetic)
// ==========================================

// Custom SVG Logo Component for Dress Room AI
const DressRoomLogo = () => (
    <div className="flex items-center gap-3 mb-8">
        <div className="relative flex items-center justify-center w-12 h-12 bg-slate-900 rounded-2xl shadow-md overflow-hidden">
            {/* Minimalist Hanger icon intertwined with AI Sparkles */}
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-white absolute">
                <path d="M12 4V2M12 4C10.8954 4 10 4.89543 10 6C10 7.10457 10.8954 8 12 8C13.1046 8 14 7.10457 14 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12 8L4 14C3.44772 14.4142 3 15.1458 3 16C3 17.1046 3.89543 18 5 18H19C20.1046 18 21 17.1046 21 16C21 15.1458 20.5523 14.4142 20 14L12 8Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <Sparkles className="w-3 h-3 text-amber-300 absolute top-2 right-2 animate-pulse" />
        </div>
        <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">Dress Room</h1>
            <p className="text-[10px] font-semibold text-slate-500 tracking-[0.2em] uppercase">AI Stylist</p>
        </div>
    </div>
);

export default function OnboardingForm() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    // Resume a saved profile so users can edit it instead of starting over.
    // (This component only renders in the browser, so localStorage is available.)
    const [saved] = useState(() => loadProfile());
    const [name, setName] = useState(saved?.name ?? "");
    const [heightCm, setHeightCm] = useState(saved?.heightCm?.toString() ?? "");
    const [weightKg, setWeightKg] = useState(saved?.weightKg?.toString() ?? "");
    const [selectedShape, setSelectedShape] = useState<BodyShape | null>(saved?.bodyShape ?? null);
    const [aesthetic, setAesthetic] = useState(saved?.aesthetic || AESTHETICS[0]);
    const [undertone, setUndertone] = useState<Profile["undertone"]>(saved?.undertone ?? null);

    // Photo + AI analysis state
    const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(saved?.photo ?? null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [analysis, setAnalysis] = useState<"idle" | "running" | "done" | "failed">("idle");
    const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);
    const [detectedShape, setDetectedShape] = useState<BodyShape | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const analysisAbort = useRef<AbortController | null>(null);

    useEffect(() => () => analysisAbort.current?.abort(), []);

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ""; // allow re-selecting the same file
        if (!file) return;

        setPhotoError(null);
        setError(null);
        if (!file.type.startsWith("image/")) {
            setPhotoError("Please choose a JPEG or PNG image.");
            return;
        }
        if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
            setPhotoError(`That photo is over ${MAX_PHOTO_MB} MB. Please choose a smaller one.`);
            return;
        }

        try {
            setPhotoDataUrl(await fileToDataUrl(file));
        } catch {
            setPhotoError("That image couldn't be opened. Please try another photo.");
            return;
        }

        // Detect body shape in the background while the user carries on.
        analysisAbort.current?.abort();
        const controller = new AbortController();
        analysisAbort.current = controller;
        setAnalysis("running");
        setAnalysisMessage(null);
        setDetectedShape(null);
        try {
            const metrics = await analyzeBody(file, controller.signal);
            setDetectedShape(metrics.estimated_body_shape);
            setSelectedShape(metrics.estimated_body_shape);
            setAnalysis("done");
        } catch (err) {
            if ((err as Error).name === "AbortError") return;
            setAnalysis("failed");
            setAnalysisMessage(
                err instanceof AiEngineError ? err.message : "We couldn't analyse this photo.",
            );
        }
    };

    const parseNumber = (value: string) => (value.trim() === "" ? null : Number(value));

    const validateStep = (): string | null => {
        if (step === 1) {
            if (!name.trim()) return "Please enter your name.";
            if (!photoDataUrl) return "Please upload a full-body photo.";
        }
        if (step === 2) {
            const h = parseNumber(heightCm);
            const w = parseNumber(weightKg);
            if (h !== null && (Number.isNaN(h) || h < 100 || h > 250)) return "Height should be between 100 and 250 cm.";
            if (w !== null && (Number.isNaN(w) || w < 30 || w > 300)) return "Weight should be between 30 and 300 kg.";
            if (!selectedShape) return "Please choose your body shape.";
        }
        return null;
    };

    const handleNext = () => {
        const problem = validateStep();
        setError(problem);
        if (problem) return;

        if (step < 3) {
            setStep(step + 1);
            return;
        }

        const saved = saveProfile({
            name: name.trim(),
            photo: photoDataUrl!,
            heightCm: parseNumber(heightCm),
            weightKg: parseNumber(weightKg),
            bodyShape: selectedShape,
            aesthetic,
            undertone,
        });
        if (!saved) {
            setError("Your browser blocked saving your profile. Check that site storage is allowed.");
            return;
        }
        router.push("/dashboard");
    };

    const handleBack = () => {
        setError(null);
        if (step > 1) setStep(step - 1);
    };

    // Physics-based animation configuration
    const slideVariants: Variants = {
        hidden: { opacity: 0, y: 20, scale: 0.98 },
        visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
        exit: { opacity: 0, y: -20, scale: 0.98, transition: { duration: 0.3 } }
    };

    return (
        // Clean, bright background focusing on typography and shadows
        <div className="min-h-screen bg-[#FBFBFD] text-slate-900 flex flex-col items-center justify-center p-4 font-sans overflow-hidden">
            
            {/* Main Premium White Card */}
            <div className="w-full max-w-2xl bg-white border border-slate-200/60 rounded-[2rem] p-6 sm:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative z-10">
                
                <DressRoomLogo />
                
                {/* Progress Header */}
                <div className="flex items-center justify-between mb-10 pb-6 border-b border-slate-100">
                    <div>
                        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Your Digital Twin</h2>
                        <p className="text-sm text-slate-500 mt-1">
                            Step 0{step} <span className="mx-2">•</span> {step === 1 ? "Identity & Scan" : step === 2 ? "Body Geometry" : "Style Matrix"}
                        </p>
                    </div>
                    {/* Animated Step Dots */}
                    <div className="flex space-x-2">
                        {[1, 2, 3].map((i) => (
                            <motion.div 
                                key={i} 
                                initial={false}
                                animate={{ 
                                    width: step === i ? 32 : 8, 
                                    backgroundColor: step >= i ? "#0F172A" : "#E2E8F0" 
                                }}
                                className="h-2 rounded-full"
                            />
                        ))}
                    </div>
                </div>

                {/* Form Content */}
                <div className="min-h-[320px]">
                    <AnimatePresence mode="wait">
                        
                        {/* Step 1: Functional Upload */}
                        {step === 1 && (
                            <motion.div key="step1" variants={slideVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6">
                                <div className="space-y-2">
                                    <label htmlFor="name" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Full Name</label>
                                    <input 
                                        id="name"
                                        type="text" 
                                        value={name}
                                        onChange={(e) => { setName(e.target.value); setError(null); }}
                                        autoComplete="name"
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 focus:bg-white transition-all text-slate-900 placeholder-slate-400" 
                                        placeholder="Enter your name" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <p className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Master Photo</p>
                                    <p className="text-xs text-slate-400">Full body, facing the camera, arms slightly away from your sides, plain background.</p>
                                    
                                    <input 
                                        type="file" 
                                        accept="image/jpeg, image/png"
                                        ref={fileInputRef}
                                        onChange={handleImageUpload}
                                        className="hidden" 
                                    />

                                    {/* Light Interactive Dropzone */}
                                    <button 
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="w-full relative group cursor-pointer border-2 border-dashed border-slate-200 bg-slate-50/50 rounded-2xl h-56 flex flex-col items-center justify-center overflow-hidden transition-all hover:border-slate-400 hover:bg-slate-50"
                                    >
                                        {photoDataUrl && (
                                            <motion.img 
                                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                                src={photoDataUrl} 
                                                alt="Master Photo Preview" 
                                                className="absolute inset-0 w-full h-full object-contain opacity-90 group-hover:opacity-70 transition-opacity"
                                            />
                                        )}
                                        
                                        <div className="z-10 flex flex-col items-center bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm border border-slate-100">
                                            {photoDataUrl ? <Check className="w-8 h-8 mb-2 text-slate-900" /> : <Camera className="w-8 h-8 mb-2 text-slate-400 group-hover:text-slate-600 transition-colors" />}
                                            <span className="text-sm font-medium text-slate-700">
                                                {photoDataUrl ? "Photo added. Click to replace." : "Upload your full-body photo"}
                                            </span>
                                        </div>
                                    </button>
                                    {photoError && <p role="alert" className="text-sm text-red-600">{photoError}</p>}
                                    {analysis === "running" && (
                                        <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Analysing your proportions…</p>
                                    )}
                                    {analysis === "done" && detectedShape && (
                                        <p className="flex items-center gap-2 text-sm text-slate-700"><Sparkles className="w-4 h-4 text-amber-500" /> Detected body shape: <strong>{detectedShape}</strong>. You can change it in the next step.</p>
                                    )}
                                    {analysis === "failed" && analysisMessage && (
                                        <p className="flex items-center gap-2 text-sm text-amber-700"><AlertCircle className="w-4 h-4" /> {analysisMessage} You can still pick your shape manually.</p>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {/* Step 2: Biometrics */}
                        {step === 2 && (
                            <motion.div key="step2" variants={slideVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label htmlFor="height" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Height (CM)</label>
                                        <input id="height" type="number" inputMode="numeric" min={100} max={250} value={heightCm} onChange={(e) => { setHeightCm(e.target.value); setError(null); }} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900 placeholder-slate-400" placeholder="175" />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="weight" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Weight (KG)</label>
                                        <input id="weight" type="number" inputMode="numeric" min={30} max={300} value={weightKg} onChange={(e) => { setWeightKg(e.target.value); setError(null); }} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900 placeholder-slate-400" placeholder="70" />
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Ruler className="w-4 h-4" /> Body Geometry
                                    </p>
                                    <div role="radiogroup" aria-label="Body shape" className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                        {BODY_SHAPES.map((shape) => (
                                            <button 
                                                key={shape}
                                                type="button"
                                                role="radio"
                                                aria-checked={selectedShape === shape}
                                                onClick={() => { setSelectedShape(shape); setError(null); }}
                                                className={`p-4 rounded-xl border text-sm font-medium transition-all duration-300 ${
                                                    selectedShape === shape 
                                                    ? 'border-slate-900 bg-slate-900 text-white shadow-md scale-[1.02]' 
                                                    : 'border-slate-200 text-slate-600 bg-white hover:border-slate-300 hover:bg-slate-50'
                                                }`}
                                            >
                                                {shape}
                                                {detectedShape === shape && <span className="block text-[10px] uppercase tracking-wider opacity-70 mt-1">AI detected</span>}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 3: Style DNA */}
                        {step === 3 && (
                            <motion.div key="step3" variants={slideVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6">
                                <div className="space-y-2">
                                    <label htmlFor="aesthetic" className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Palette className="w-4 h-4" /> Aesthetic Profile
                                    </label>
                                    <select id="aesthetic" value={aesthetic} onChange={(e) => setAesthetic(e.target.value)} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900">
                                        {AESTHETICS.map((a) => <option key={a}>{a}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-3">
                                    <p className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Skin Undertone</p>
                                    <div className="flex gap-4">
                                        {UNDERTONES.map((tone) => (
                                            <label key={tone} className={`flex-1 flex items-center justify-center p-4 border bg-white rounded-xl cursor-pointer hover:bg-slate-50 transition-colors ${undertone === tone ? "border-slate-900" : "border-slate-200"}`}>
                                                <input type="radio" name="undertone" value={tone} checked={undertone === tone} onChange={() => setUndertone(tone)} className="mr-2 accent-slate-900 w-4 h-4" />
                                                <span className="text-sm font-medium text-slate-700">{tone}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {error && (
                    <p role="alert" className="mt-6 flex items-center gap-2 text-sm text-red-600"><AlertCircle className="w-4 h-4" /> {error}</p>
                )}

                {/* Footer Navigation */}
                <div className="flex items-center justify-between mt-10 pt-6 border-t border-slate-100">
                    <button 
                        type="button"
                        onClick={handleBack}
                        disabled={step === 1}
                        className={`flex items-center px-4 py-2 text-sm font-medium transition-colors ${
                            step === 1 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Back
                    </button>
                    
                    <button 
                        type="button"
                        onClick={handleNext}
                        className="group flex items-center px-8 py-3 bg-slate-900 text-white text-sm font-medium rounded-full hover:bg-slate-800 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
                    >
                        {step === 3 ? "Initialize AI" : "Next Phase"}
                        <ChevronRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </button>
                </div>

            </div>
        </div>
    );
}