"use client";

import React, { useState } from "react";
import { Camera, Ruler, Palette, ChevronRight, ChevronLeft, Check } from "lucide-react";

// ==========================================
// Biometric Onboarding Multi-Step Form
// ==========================================
// We use client-side state (useState) to manage the multi-step navigation without reloading the page.
export default function OnboardingPage() {
    const [step, setStep] = useState(1);
    const [selectedShape, setSelectedShape] = useState<string | null>(null);

    // Handlers for navigating between form steps smoothly
    const handleNext = () => {
        if (step < 3) setStep(step + 1);
    };

    const handleBack = () => {
        if (step > 1) setStep(step - 1);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
            {/* Main Form Container - Minimalist white card with subtle shadows */}
            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
                
                {/* Progress Header */}
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
                    <div>
                        <h1 className="text-2xl font-semibold text-slate-900">Your Digital Twin</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Step {step} of 3: {step === 1 ? "Basic Info" : step === 2 ? "Biometrics" : "Style DNA"}
                        </p>
                    </div>
                    {/* Animated Step Indicators */}
                    <div className="flex space-x-2">
                        {[1, 2, 3].map((i) => (
                            <div 
                                key={i} 
                                className={`h-2 w-8 rounded-full transition-colors duration-300 ${step >= i ? 'bg-slate-900' : 'bg-slate-100'}`} 
                            />
                        ))}
                    </div>
                </div>

                {/* Step 1: Basic Info & Master Photo Upload */}
                {step === 1 && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-700">Full Name</label>
                            <input 
                                type="text" 
                                className="w-full p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-all" 
                                placeholder="Enter your name" 
                            />
                        </div>
                        <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-700">Master Photo</label>
                            {/* Drag & Drop Area Mockup */}
                            <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer group">
                                <Camera className="w-8 h-8 mb-3 text-slate-400 group-hover:text-slate-600 transition-colors" />
                                <span className="text-sm font-medium text-slate-700">Click to upload a full-body photo</span>
                                <span className="text-xs text-slate-400 mt-1">JPEG or PNG. High resolution preferred.</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 2: Biometrics & Geometry Analysis */}
                {step === 2 && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-slate-700">Height (cm)</label>
                                <input type="number" className="w-full p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900" placeholder="175" />
                            </div>
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-slate-700">Weight (kg)</label>
                                <input type="number" className="w-full p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900" placeholder="70" />
                            </div>
                        </div>

                        <div className="space-y-4 pt-4">
                            <label className="block text-sm font-medium text-slate-700 flex items-center gap-2">
                                <Ruler className="w-4 h-4" /> Select Body Shape
                            </label>
                            {/* Interactive shape selector buttons */}
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {['Hourglass', 'Pear', 'Rectangle', 'Apple', 'Inverted Triangle'].map((shape) => (
                                    <button 
                                        key={shape}
                                        onClick={() => setSelectedShape(shape)}
                                        className={`p-4 rounded-xl border text-sm font-medium transition-all duration-200 ${
                                            selectedShape === shape 
                                            ? 'border-slate-900 bg-slate-900 text-white shadow-md scale-[1.02]' 
                                            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        {shape}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 3: Style DNA & Subjective Preferences */}
                {step === 3 && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-700 flex items-center gap-2">
                                <Palette className="w-4 h-4" /> Primary Aesthetic
                            </label>
                            <select className="w-full p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 bg-white">
                                <option>Minimalist</option>
                                <option>Streetwear</option>
                                <option>Classic Elegance</option>
                                <option>Avant-Garde</option>
                            </select>
                        </div>
                        <div className="space-y-4">
                            <label className="block text-sm font-medium text-slate-700">Skin Undertone</label>
                            <div className="flex gap-6 p-2">
                                {['Cool', 'Warm', 'Neutral'].map((tone) => (
                                    <label key={tone} className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="undertone" className="w-4 h-4 text-slate-900 focus:ring-slate-900" />
                                        <span className="text-sm font-medium text-slate-700">{tone}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation Footer */}
                <div className="flex items-center justify-between mt-10 pt-6 border-t border-slate-100">
                    <button 
                        onClick={handleBack}
                        disabled={step === 1}
                        className={`flex items-center px-4 py-2 text-sm font-medium transition-colors ${
                            step === 1 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Back
                    </button>
                    
                    <button 
                        onClick={handleNext}
                        className="flex items-center px-6 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-all shadow-sm active:scale-95"
                    >
                        {step === 3 ? (
                            <>Complete Setup <Check className="w-4 h-4 ml-2" /></>
                        ) : (
                            <>Next Step <ChevronRight className="w-4 h-4 ml-2" /></>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}