"use client";

import React, { useState, useRef } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Camera, Ruler, Palette, ChevronRight, ChevronLeft, Check, Sparkles } from "lucide-react";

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

export default function OnboardingPage() {
    const [step, setStep] = useState(1);
    const [selectedShape, setSelectedShape] = useState<string | null>(null);
    
    // States for functional image upload
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Functional DOM logic to handle file selection
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const previewUrl = URL.createObjectURL(file);
            setImagePreview(previewUrl);
        }
    };

    const handleNext = () => { if (step < 3) setStep(step + 1); };
    const handleBack = () => { if (step > 1) setStep(step - 1); };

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
            <div className="w-full max-w-2xl bg-white border border-slate-200/60 rounded-[2rem] p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative z-10">
                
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
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Full Name</label>
                                    <input 
                                        type="text" 
                                        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 focus:bg-white transition-all text-slate-900 placeholder-slate-400" 
                                        placeholder="Enter your name" 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Master Photo</label>
                                    
                                    <input 
                                        type="file" 
                                        accept="image/jpeg, image/png"
                                        ref={fileInputRef}
                                        onChange={handleImageUpload}
                                        className="hidden" 
                                    />

                                    {/* Light Interactive Dropzone */}
                                    <div 
                                        onClick={() => fileInputRef.current?.click()}
                                        className="relative group cursor-pointer border-2 border-dashed border-slate-200 bg-slate-50/50 rounded-2xl h-56 flex flex-col items-center justify-center overflow-hidden transition-all hover:border-slate-400 hover:bg-slate-50"
                                    >
                                        {imagePreview && (
                                            <motion.img 
                                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                                src={imagePreview} 
                                                alt="Master Photo Preview" 
                                                className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-70 transition-opacity"
                                            />
                                        )}
                                        
                                        <div className="z-10 flex flex-col items-center bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm border border-slate-100">
                                            {imagePreview ? <Check className="w-8 h-8 mb-2 text-slate-900" /> : <Camera className="w-8 h-8 mb-2 text-slate-400 group-hover:text-slate-600 transition-colors" />}
                                            <span className="text-sm font-medium text-slate-700">
                                                {imagePreview ? "Photo captured. Click to replace." : "Upload your full-body photo"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Step 2: Biometrics */}
                        {step === 2 && (
                            <motion.div key="step2" variants={slideVariants} initial="hidden" animate="visible" exit="exit" className="space-y-6">
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Height (CM)</label>
                                        <input type="number" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900 placeholder-slate-400" placeholder="175" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Weight (KG)</label>
                                        <input type="number" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900 placeholder-slate-400" placeholder="70" />
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Ruler className="w-4 h-4" /> Body Geometry
                                    </label>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                        {['Hourglass', 'Pear', 'Rectangle', 'Apple', 'Inverted Triangle'].map((shape) => (
                                            <button 
                                                key={shape}
                                                onClick={() => setSelectedShape(shape)}
                                                className={`p-4 rounded-xl border text-sm font-medium transition-all duration-300 ${
                                                    selectedShape === shape 
                                                    ? 'border-slate-900 bg-slate-900 text-white shadow-md scale-[1.02]' 
                                                    : 'border-slate-200 text-slate-600 bg-white hover:border-slate-300 hover:bg-slate-50'
                                                }`}
                                            >
                                                {shape}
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
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Palette className="w-4 h-4" /> Aesthetic Profile
                                    </label>
                                    <select className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 focus:bg-white text-slate-900">
                                        <option>Minimalist & Clean</option>
                                        <option>Dark Streetwear</option>
                                        <option>High Fashion / Avant-Garde</option>
                                        <option>Classic Elegance</option>
                                    </select>
                                </div>
                                <div className="space-y-3">
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Skin Undertone</label>
                                    <div className="flex gap-4">
                                        {['Cool', 'Warm', 'Neutral'].map((tone) => (
                                            <label key={tone} className="flex-1 flex items-center justify-center p-4 border border-slate-200 bg-white rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                                                <input type="radio" name="undertone" className="mr-2 accent-slate-900 w-4 h-4" />
                                                <span className="text-sm font-medium text-slate-700">{tone}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Footer Navigation */}
                <div className="flex items-center justify-between mt-10 pt-6 border-t border-slate-100">
                    <button 
                        onClick={handleBack}
                        disabled={step === 1}
                        className={`flex items-center px-4 py-2 text-sm font-medium transition-colors ${
                            step === 1 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Back
                    </button>
                    
                    <button 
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