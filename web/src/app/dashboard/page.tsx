"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Sparkles, SlidersHorizontal, ShoppingBag, ArrowRight, User, Image as ImageIcon } from "lucide-react";

// ==========================================
// Dress Room AI - Core Workspace & Marketplace
// Implements F-Pattern Navigation and Z-Pattern Affiliate Cards
// ==========================================

export default function Dashboard() {
    // State management for the UI interactions
    const [activeTab, setActiveTab] = useState<"try-on" | "feed">("try-on");
    const [isScanning, setIsScanning] = useState(false);
    const [sliderValue, setSliderValue] = useState(50);
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);

    // Mockup data for the affiliate storefront
    const affiliateItems = [
        { id: 1, brand: "ASOS", name: "Tailored Navy Blazer", price: "$120", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500&q=80" },
        { id: 2, brand: "Nordstrom", name: "Minimalist Silk Blouse", price: "$85", image: "https://images.unsplash.com/photo-1598522325026-b844f21db265?w=500&q=80" },
        { id: 3, brand: "Zara", name: "High-Waist Trousers", price: "$60", image: "https://images.unsplash.com/photo-1584370848010-d7fe6bc767ec?w=500&q=80" },
        { id: 4, brand: "H&M", name: "Classic Trench Coat", price: "$150", image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&q=80" }
    ];

    // Simulates the AI rendering process
    const handleTryOn = () => {
        setIsScanning(true);
        setTimeout(() => setIsScanning(false), 3000); // 3 seconds fake loading
    };

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] font-sans flex flex-col">
            
            {/* 1. The Sticky Navigation Bar (Minimal & High Contrast) */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-[#1A2E4C]/10 px-6 py-4 flex items-center justify-between">
                {/* Logo Area */}
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-[#1A2E4C] rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold" style={{ fontFamily: 'var(--font-montserrat)' }}>DR</span>
                    </div>
                    <span className="text-xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-montserrat)' }}>
                        Dress Room <span className="text-[#FF7F50]">AI</span>
                    </span>
                </div>

                {/* Center Navigation Links (F-Pattern start) */}
                <div className="hidden md:flex items-center gap-8 font-medium text-sm text-[#636E72]">
                    <button className="text-[#1A2E4C] font-semibold border-b-2 border-[#1A2E4C] pb-1">Workspace</button>
                    <button className="hover:text-[#1A2E4C] transition-colors">Explore</button>
                    <button className="hover:text-[#1A2E4C] transition-colors">Saved Looks</button>
                </div>

                {/* Right Badge/CTA */}
                <div className="flex items-center gap-4">
                    <div className="hidden md:flex items-center gap-2 bg-[#F4F7F6] px-3 py-1.5 rounded-full text-xs font-semibold border border-[#1A2E4C]/10">
                        <Sparkles className="w-3 h-3 text-[#FF7F50]" />
                        <span>15 Credits</span>
                    </div>
                    <button className="bg-[#FF7F50] text-white px-5 py-2 rounded-full text-sm font-semibold hover:shadow-lg hover:-translate-y-0.5 transition-all">
                        Upgrade Pro
                    </button>
                </div>
            </nav>

            {/* Main Application Layout - Split Screen on Large Devices */}
            <main className="flex-grow p-4 lg:p-6 flex flex-col lg:flex-row gap-6 max-w-[1600px] mx-auto w-full">
                
                {/* ========================================================= */}
                {/* LEFT PANEL: The AI Try-On Workspace & Digital Twin        */}
                {/* ========================================================= */}
                <section className="w-full lg:w-1/2 xl:w-5/12 bg-white rounded-[2rem] shadow-sm border border-[#1A2E4C]/5 p-6 flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-montserrat)' }}>Your Studio</h2>
                        <button className="text-[#636E72] hover:text-[#1A2E4C]"><SlidersHorizontal className="w-5 h-5" /></button>
                    </div>

                    {/* Before/After Interactive Viewer */}
                    <div className="relative flex-grow bg-[#F4F7F6] rounded-2xl overflow-hidden min-h-[500px] flex items-center justify-center border border-[#1A2E4C]/10 group">
                        
                        {!uploadedImage ? (
                            // Empty State / Upload Area
                            <div className="text-center p-8">
                                <User className="w-16 h-16 text-[#636E72]/30 mx-auto mb-4" />
                                <p className="text-[#1A2E4C] font-medium mb-2">Upload your Master Photo</p>
                                <button className="bg-white border border-[#1A2E4C]/20 px-4 py-2 rounded-lg text-sm font-medium hover:border-[#1A2E4C] transition-colors" onClick={() => setUploadedImage("ready")}>
                                    Select Image
                                </button>
                            </div>
                        ) : (
                            // Active Try-On State
                            <div className="absolute inset-0 w-full h-full">
                                {/* Base Image (Before) */}
                                <div className="absolute inset-0 bg-slate-300 bg-center bg-cover" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80)' }} />
                                
                                {/* Generated Image (After) - Clipped by the slider */}
                                <div 
                                    className="absolute inset-0 bg-slate-400 bg-center bg-cover border-r-2 border-white" 
                                    style={{ 
                                        backgroundImage: 'url(https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&q=80)',
                                        clipPath: `inset(0 ${100 - sliderValue}% 0 0)` 
                                    }} 
                                />

                                {/* AI Scanning Effect (Visible only during processing) */}
                                <AnimatePresence>
                                    {isScanning && (
                                        <motion.div 
                                            initial={{ top: '0%' }}
                                            animate={{ top: '100%' }}
                                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                            className="absolute left-0 right-0 h-1 bg-[#FF7F50] shadow-[0_0_15px_#FF7F50] z-20"
                                        />
                                    )}
                                </AnimatePresence>

                                {/* The Slider Controller */}
                                <input 
                                    type="range" 
                                    min="0" max="100" 
                                    value={sliderValue} 
                                    onChange={(e) => setSliderValue(Number(e.target.value))}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
                                />
                                
                                {/* Custom Slider Handle UI */}
                                <div 
                                    className="absolute top-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center pointer-events-none z-20 transition-transform group-hover:scale-110"
                                    style={{ left: `calc(${sliderValue}% - 16px)` }}
                                >
                                    <ArrowRight className="w-4 h-4 text-[#1A2E4C]" />
                                </div>
                            </div>
                        )}
                        
                        {/* Try-On Action Overlay */}
                        {uploadedImage && !isScanning && (
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40">
                                <button 
                                    onClick={handleTryOn}
                                    className="bg-[#1A2E4C] text-white px-8 py-3 rounded-full font-semibold shadow-xl flex items-center gap-2 hover:bg-[#1A2E4C]/90 hover:scale-105 transition-all"
                                >
                                    <Sparkles className="w-4 h-4 text-[#FF7F50]" /> Try Look
                                </button>
                            </div>
                        )}
                    </div>
                </section>

                {/* ========================================================= */}
                {/* RIGHT PANEL: The Wardrobe & Affiliate Feed                */}
                {/* ========================================================= */}
                <section className="w-full lg:w-1/2 xl:w-7/12 flex flex-col gap-6">
                    
                    {/* Search & Tabs */}
                    <div className="bg-white rounded-[2rem] p-4 flex flex-col sm:flex-row gap-4 shadow-sm border border-[#1A2E4C]/5">
                        <div className="relative flex-grow">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#636E72]" />
                            <input 
                                type="text" 
                                placeholder="Search styles, brands, or colors..." 
                                className="w-full bg-[#F4F7F6] pl-12 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A2E4C]/20 transition-all text-sm font-medium"
                            />
                        </div>
                        <div className="flex gap-2 bg-[#F4F7F6] p-1 rounded-xl">
                            <button onClick={() => setActiveTab("try-on")} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "try-on" ? 'bg-white shadow-sm text-[#1A2E4C]' : 'text-[#636E72] hover:text-[#1A2E4C]'}`}>
                                Wardrobe
                            </button>
                            <button onClick={() => setActiveTab("feed")} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "feed" ? 'bg-white shadow-sm text-[#1A2E4C]' : 'text-[#636E72] hover:text-[#1A2E4C]'}`}>
                                AI Feed
                            </button>
                        </div>
                    </div>

                    {/* Masonry / Structured Grid for Products */}
                    <div className="flex-grow bg-white rounded-[2rem] p-6 shadow-sm border border-[#1A2E4C]/5 overflow-y-auto">
                        <h3 className="text-lg font-bold mb-4" style={{ fontFamily: 'var(--font-montserrat)' }}>
                            {activeTab === "try-on" ? "Select item to try" : "Curated Affiliate Looks"}
                        </h3>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                            {affiliateItems.map((item) => (
                                // Card Anatomy (Z-Pattern reading flow)
                                <div key={item.id} className="group flex flex-col gap-3">
                                    {/* Image Container with Hover Micro-interaction */}
                                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F4F7F6] cursor-pointer">
                                        <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                        
                                        {/* Hover Overlay Actions */}
                                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-[2px]">
                                            <button onClick={handleTryOn} className="bg-white text-[#1A2E4C] w-12 h-12 rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg">
                                                <ImageIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </div>
                                    
                                    {/* Card Metadata */}
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="text-xs font-bold text-[#636E72] uppercase tracking-wider">{item.brand}</p>
                                            <p className="text-sm font-semibold text-[#1A2E4C] mt-0.5">{item.name}</p>
                                        </div>
                                        <p className="font-bold text-[#1A2E4C]">{item.price}</p>
                                    </div>

                                    {/* High Contrast Outbound CTA */}
                                    <button className="w-full py-2.5 bg-[#F4F7F6] text-[#1A2E4C] text-sm font-semibold rounded-xl group-hover:bg-[#1A2E4C] group-hover:text-white transition-colors flex items-center justify-center gap-2">
                                        <ShoppingBag className="w-4 h-4" /> Shop This Look
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
                
            </main>
        </div>
    );
}