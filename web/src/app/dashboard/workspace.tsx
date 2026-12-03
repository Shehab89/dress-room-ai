"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search, Sparkles, ShoppingBag, ArrowLeftRight, User, Image as ImageIcon,
    Loader2, AlertCircle, Download, X, Upload,
} from "lucide-react";
import { generateTryOn, AiEngineError, type BodyShape } from "@/lib/ai-engine";
import { dataUrlToBlob, fileToDataUrl, loadProfile, saveProfile } from "@/lib/profile";

// ==========================================
// Dress Room AI - Core Workspace & Marketplace
// Implements F-Pattern Navigation and Z-Pattern Affiliate Cards
// ==========================================

interface WardrobeItem {
    id: number;
    brand: string;
    name: string;
    price: string;
    image: string;
    // What the try-on engine is asked to render.
    prompt: string;
    shopUrl: string;
    // Body shapes this cut is commonly recommended for (drives the AI Feed).
    goodFor: BodyShape[];
    // Search keywords (colours, categories).
    tags: string[];
}

// Mockup data for the affiliate storefront
const WARDROBE: WardrobeItem[] = [
    {
        id: 1, brand: "ASOS", name: "Tailored Navy Blazer", price: "$120",
        image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500&q=80",
        prompt: "a tailored single-breasted navy wool blazer, worn open",
        shopUrl: "https://www.asos.com/search/?q=navy+blazer",
        goodFor: ["Pear", "Rectangle", "Hourglass"], tags: ["navy", "blue", "jacket", "workwear"],
    },
    {
        id: 2, brand: "Nordstrom", name: "Minimalist Silk Blouse", price: "$85",
        image: "https://images.unsplash.com/photo-1598522325026-b844f21db265?w=500&q=80",
        prompt: "a minimalist ivory silk blouse with a relaxed fit",
        shopUrl: "https://www.nordstrom.com/sr?keyword=silk+blouse",
        goodFor: ["Inverted Triangle", "Apple", "Hourglass"], tags: ["ivory", "white", "cream", "top", "shirt"],
    },
    {
        id: 3, brand: "Zara", name: "High-Waist Trousers", price: "$60",
        image: "https://images.unsplash.com/photo-1584370848010-d7fe6bc767ec?w=500&q=80",
        prompt: "high-waisted straight-leg tailored trousers in charcoal grey",
        shopUrl: "https://www.zara.com/search?searchTerm=high+waist+trousers",
        goodFor: ["Hourglass", "Rectangle", "Inverted Triangle", "Apple"], tags: ["grey", "gray", "charcoal", "pants", "bottoms"],
    },
    {
        id: 4, brand: "H&M", name: "Classic Trench Coat", price: "$150",
        image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&q=80",
        prompt: "a classic beige double-breasted trench coat with a belt",
        shopUrl: "https://www2.hm.com/en_us/search-results.html?q=trench+coat",
        goodFor: ["Hourglass", "Pear", "Rectangle"], tags: ["beige", "camel", "coat", "outerwear"],
    },
];

const MAX_PHOTO_MB = 10;

export default function Workspace() {
    const [profile] = useState(() => loadProfile());
    const [photo, setPhoto] = useState<string | null>(profile?.photo ?? null);

    const [activeTab, setActiveTab] = useState<"try-on" | "feed">("try-on");
    const [query, setQuery] = useState("");
    const [selectedItem, setSelectedItem] = useState<WardrobeItem | null>(null);

    const [isGenerating, setIsGenerating] = useState(false);
    const [resultUrl, setResultUrl] = useState<string | null>(null);
    const [resultItem, setResultItem] = useState<WardrobeItem | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [sliderValue, setSliderValue] = useState(50);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const abortRef = useRef<AbortController | null>(null);

    // Free the generated image's memory when it is replaced or the page closes.
    useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);
    useEffect(() => () => abortRef.current?.abort(), []);

    const filteredItems = useMemo(() => {
        const q = query.trim().toLowerCase();
        const shape = profile?.bodyShape;
        let items = WARDROBE;
        if (activeTab === "feed" && shape) items = items.filter((item) => item.goodFor.includes(shape));
        if (!q) return items;
        return items.filter((item) =>
            [item.brand, item.name, item.prompt, ...item.tags].some((field) => field.toLowerCase().includes(q)),
        );
    }, [query, activeTab, profile]);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setError("Please choose a JPEG or PNG image.");
            return;
        }
        if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
            setError(`That photo is over ${MAX_PHOTO_MB} MB. Please choose a smaller one.`);
            return;
        }
        try {
            const dataUrl = await fileToDataUrl(file);
            setPhoto(dataUrl);
            setResultUrl(null);
            setResultItem(null);
            setError(null);
            if (profile) saveProfile({ ...profile, photo: dataUrl });
        } catch {
            setError("That image couldn't be opened. Please try another photo.");
        }
    };

    const handleTryOn = async (item: WardrobeItem | null = selectedItem) => {
        if (!photo) {
            setError("Add your photo first.");
            return;
        }
        if (!item) {
            setError("Pick an item from the wardrobe to try on.");
            return;
        }

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setSelectedItem(item);
        setIsGenerating(true);
        setError(null);

        try {
            const blob = await generateTryOn(await dataUrlToBlob(photo), item.prompt, controller.signal);
            setResultUrl(URL.createObjectURL(blob));
            setResultItem(item);
            setSliderValue(50);
        } catch (err) {
            if ((err as Error).name === "AbortError") return;
            setError(err instanceof AiEngineError ? err.message : "Something went wrong while generating your look.");
        } finally {
            if (abortRef.current === controller) setIsGenerating(false);
        }
    };

    const cancelTryOn = () => {
        abortRef.current?.abort();
        setIsGenerating(false);
    };

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] font-sans flex flex-col">

            {/* 1. The Sticky Navigation Bar (Minimal & High Contrast) */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-[#1A2E4C]/10 px-4 sm:px-6 py-4 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-[#1A2E4C] rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold" style={{ fontFamily: 'var(--font-montserrat)' }}>DR</span>
                    </div>
                    <span className="text-xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-montserrat)' }}>
                        Dress Room <span className="text-[#FF7F50]">AI</span>
                    </span>
                </Link>

                <div className="flex items-center gap-4">
                    <Link
                        href="/onboarding"
                        className="flex items-center gap-2 bg-[#F4F7F6] px-3 py-1.5 rounded-full text-xs font-semibold border border-[#1A2E4C]/10 hover:border-[#1A2E4C]/30 transition-colors"
                    >
                        <User className="w-3.5 h-3.5" />
                        <span className="max-w-[40vw] truncate">{profile ? `${profile.name}${profile.bodyShape ? ` · ${profile.bodyShape}` : ""}` : "Build your profile"}</span>
                    </Link>
                </div>
            </nav>

            {/* Main Application Layout - Split Screen on Large Devices */}
            <main className="flex-grow p-4 lg:p-6 flex flex-col lg:flex-row gap-6 max-w-[1600px] mx-auto w-full">

                {/* LEFT PANEL: The AI Try-On Workspace & Digital Twin */}
                <section className="w-full lg:w-1/2 xl:w-5/12 bg-white rounded-[2rem] shadow-sm border border-[#1A2E4C]/5 p-6 flex flex-col">
                    <div className="flex justify-between items-center mb-6 gap-4">
                        <div>
                            <h2 className="text-xl font-bold" style={{ fontFamily: 'var(--font-montserrat)' }}>Your Studio</h2>
                            <p className="text-sm text-[#636E72] mt-0.5">
                                {selectedItem ? `Selected: ${selectedItem.name}` : "Pick an item from the wardrobe"}
                            </p>
                        </div>
                        {photo && (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-1.5 text-sm font-medium text-[#636E72] hover:text-[#1A2E4C]"
                            >
                                <Upload className="w-4 h-4" /> Change photo
                            </button>
                        )}
                    </div>

                    <input type="file" accept="image/jpeg,image/png" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" />

                    {/* Before/After Interactive Viewer */}
                    <div className="relative flex-grow bg-[#F4F7F6] rounded-2xl overflow-hidden min-h-[420px] sm:min-h-[500px] flex items-center justify-center border border-[#1A2E4C]/10 group">

                        {!photo ? (
                            <div className="text-center p-8">
                                <User className="w-16 h-16 text-[#636E72]/30 mx-auto mb-4" />
                                <p className="text-[#1A2E4C] font-medium mb-1">Upload your Master Photo</p>
                                <p className="text-sm text-[#636E72] mb-4">Full body, facing the camera.</p>
                                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                                    <button
                                        type="button"
                                        className="bg-white border border-[#1A2E4C]/20 px-4 py-2 rounded-lg text-sm font-medium hover:border-[#1A2E4C] transition-colors"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        Select Image
                                    </button>
                                    <Link href="/onboarding" className="px-4 py-2 rounded-lg text-sm font-medium text-[#636E72] hover:text-[#1A2E4C]">
                                        Or build your full profile
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div className="absolute inset-0 w-full h-full">
                                {/* Base Image (Before) */}
                                <div className="absolute inset-0 bg-center bg-contain bg-no-repeat" style={{ backgroundImage: `url(${photo})` }} role="img" aria-label="Your photo" />

                                {/* Generated Image (After) - Clipped by the slider */}
                                {resultUrl && (
                                    <div
                                        className="absolute inset-0 bg-[#F4F7F6] bg-center bg-contain bg-no-repeat"
                                        style={{ backgroundImage: `url(${resultUrl})`, clipPath: `inset(0 ${100 - sliderValue}% 0 0)` }}
                                        role="img"
                                        aria-label={`You wearing ${resultItem?.name ?? "the selected item"}`}
                                    />
                                )}

                                {/* AI Scanning Effect (Visible only during processing) */}
                                <AnimatePresence>
                                    {isGenerating && (
                                        <motion.div
                                            initial={{ top: '0%' }}
                                            animate={{ top: '100%' }}
                                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                            className="absolute left-0 right-0 h-1 bg-[#FF7F50] shadow-[0_0_15px_#FF7F50] z-20"
                                        />
                                    )}
                                </AnimatePresence>

                                {resultUrl && !isGenerating && (
                                    <>
                                        {/* Divider line */}
                                        <div className="absolute top-0 bottom-0 w-0.5 bg-white pointer-events-none z-20" style={{ left: `${sliderValue}%` }} />
                                        {/* The Slider Controller: a real range input, so it works with keyboard and touch */}
                                        <input
                                            type="range"
                                            min="0" max="100"
                                            value={sliderValue}
                                            onChange={(e) => setSliderValue(Number(e.target.value))}
                                            aria-label="Compare your photo with the generated look"
                                            className="peer absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
                                        />
                                        <div
                                            className="absolute top-1/2 -translate-y-1/2 w-9 h-9 bg-white rounded-full shadow-lg flex items-center justify-center pointer-events-none z-20 transition-transform group-hover:scale-110 peer-focus-visible:ring-2 peer-focus-visible:ring-[#FF7F50]"
                                            style={{ left: `calc(${sliderValue}% - 18px)` }}
                                        >
                                            <ArrowLeftRight className="w-4 h-4 text-[#1A2E4C]" />
                                        </div>
                                        <span className="absolute top-4 left-4 z-20 bg-white/90 text-xs font-semibold px-2 py-1 rounded-md pointer-events-none">Try-on</span>
                                        <span className="absolute top-4 right-4 z-20 bg-white/90 text-xs font-semibold px-2 py-1 rounded-md pointer-events-none">Original</span>
                                        <a
                                            href={resultUrl}
                                            download={`dress-room-${resultItem?.name.toLowerCase().replace(/\s+/g, "-") ?? "look"}.jpg`}
                                            className="absolute top-4 left-1/2 -translate-x-1/2 z-40 bg-white/90 hover:bg-white p-2 rounded-full shadow"
                                            aria-label="Download this look"
                                        >
                                            <Download className="w-4 h-4" />
                                        </a>
                                    </>
                                )}
                            </div>
                        )}

                        {/* Try-On Action Overlay */}
                        {photo && (
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2">
                                {isGenerating ? (
                                    <>
                                        <div className="bg-[#1A2E4C] text-white px-6 py-3 rounded-full font-semibold shadow-xl flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin" /> Generating your look…
                                        </div>
                                        <button type="button" onClick={cancelTryOn} aria-label="Cancel" className="bg-white text-[#1A2E4C] w-11 h-11 rounded-full shadow-xl flex items-center justify-center hover:scale-105 transition-transform">
                                            <X className="w-4 h-4" />
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => handleTryOn()}
                                        disabled={!selectedItem}
                                        className="bg-[#1A2E4C] text-white px-8 py-3 rounded-full font-semibold shadow-xl flex items-center gap-2 hover:bg-[#1A2E4C]/90 hover:scale-105 transition-all disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-not-allowed whitespace-nowrap"
                                    >
                                        <Sparkles className="w-4 h-4 text-[#FF7F50]" />
                                        {resultItem && resultItem.id === selectedItem?.id ? "Try Again" : "Try Look"}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {error && (
                        <div role="alert" className="mt-4 flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl p-3">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            <span className="flex-grow">{error}</span>
                            <button type="button" onClick={() => setError(null)} aria-label="Dismiss" className="shrink-0"><X className="w-4 h-4" /></button>
                        </div>
                    )}
                </section>

                {/* RIGHT PANEL: The Wardrobe & Affiliate Feed */}
                <section className="w-full lg:w-1/2 xl:w-7/12 flex flex-col gap-6">

                    {/* Search & Tabs */}
                    <div className="bg-white rounded-[2rem] p-4 flex flex-col sm:flex-row gap-4 shadow-sm border border-[#1A2E4C]/5">
                        <div className="relative flex-grow">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#636E72]" />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                aria-label="Search the wardrobe"
                                placeholder="Search styles, brands, or colors..."
                                className="w-full bg-[#F4F7F6] pl-12 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A2E4C]/20 transition-all text-sm font-medium"
                            />
                        </div>
                        <div role="tablist" className="flex gap-2 bg-[#F4F7F6] p-1 rounded-xl">
                            <button type="button" role="tab" aria-selected={activeTab === "try-on"} onClick={() => setActiveTab("try-on")} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "try-on" ? 'bg-white shadow-sm text-[#1A2E4C]' : 'text-[#636E72] hover:text-[#1A2E4C]'}`}>
                                Wardrobe
                            </button>
                            <button type="button" role="tab" aria-selected={activeTab === "feed"} onClick={() => setActiveTab("feed")} className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "feed" ? 'bg-white shadow-sm text-[#1A2E4C]' : 'text-[#636E72] hover:text-[#1A2E4C]'}`}>
                                AI Feed
                            </button>
                        </div>
                    </div>

                    {/* Structured Grid for Products */}
                    <div className="flex-grow bg-white rounded-[2rem] p-6 shadow-sm border border-[#1A2E4C]/5 overflow-y-auto">
                        <h3 className="text-lg font-bold mb-4" style={{ fontFamily: 'var(--font-montserrat)' }}>
                            {activeTab === "try-on" ? "Select item to try" : profile?.bodyShape ? `Picked for your ${profile.bodyShape} shape` : "Curated Affiliate Looks"}
                        </h3>
                        {activeTab === "feed" && !profile?.bodyShape && (
                            <p className="text-sm text-[#636E72] -mt-2 mb-4">
                                <Link href="/onboarding" className="underline">Add your body shape</Link> to see picks that flatter you.
                            </p>
                        )}

                        {filteredItems.length === 0 ? (
                            <p className="text-sm text-[#636E72] py-12 text-center">
                                {query ? <>Nothing matches “{query}”. <button type="button" className="underline" onClick={() => setQuery("")}>Clear search</button></> : "No picks for your shape yet."}
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                                {filteredItems.map((item) => {
                                    const isSelected = selectedItem?.id === item.id;
                                    return (
                                        // Card Anatomy (Z-Pattern reading flow)
                                        <div key={item.id} className="group flex flex-col gap-3">
                                            <div className={`relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F4F7F6] ring-offset-2 transition-shadow ${isSelected ? "ring-2 ring-[#FF7F50]" : ""}`}>
                                                {/* eslint-disable-next-line @next/next/no-img-element -- remote catalogue images, not yet on an optimised host */}
                                                <img src={item.image} alt={item.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />

                                                {/* Select / try-on actions: visible on hover and keyboard focus, always on touch */}
                                                <div className="absolute inset-0 bg-black/20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity duration-300 flex items-end sm:items-center justify-center gap-3 p-3 sm:p-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSelectedItem(item); setError(null); }}
                                                        aria-pressed={isSelected}
                                                        className="bg-white/95 text-[#1A2E4C] px-3 py-2 rounded-full text-xs font-semibold shadow-lg hover:scale-105 transition-transform"
                                                    >
                                                        {isSelected ? "Selected" : "Select"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTryOn(item)}
                                                        disabled={isGenerating}
                                                        aria-label={`Try on ${item.name}`}
                                                        className="bg-white text-[#1A2E4C] w-10 h-10 rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg disabled:opacity-60"
                                                    >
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
                                            <a
                                                href={item.shopUrl}
                                                target="_blank"
                                                rel="noopener noreferrer sponsored"
                                                className="w-full py-2.5 bg-[#F4F7F6] text-[#1A2E4C] text-sm font-semibold rounded-xl group-hover:bg-[#1A2E4C] group-hover:text-white transition-colors flex items-center justify-center gap-2"
                                            >
                                                <ShoppingBag className="w-4 h-4" /> Shop This Look
                                            </a>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>

            </main>
        </div>
    );
}
