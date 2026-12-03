"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Sparkles, Camera, ShoppingBag, ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";

// ==========================================
// Dress Room AI - High-Converting Landing Page (Stable Version)
// ==========================================

const BrandLogo = () => (
    <div className="flex items-center gap-2">
        <div className="relative w-10 h-10 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-10 h-10">
                <path d="M12 2C10.8954 2 10 2.89543 10 4C10 5.10457 10.8954 6 12 6C13.1046 6 14 6.89543 14 8V9L3 16C2.44772 16.4142 2.77614 17.5 3.55279 17.5H12" stroke="#1A2E4C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12 17.5H20.4472C21.2239 17.5 21.5523 16.4142 21 16L12 9" stroke="#A29BFE" strokeWidth="2" strokeLinejoin="round"/>
            </svg>
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-[#FF7F50] absolute top-0 right-0">
                <path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z" fill="currentColor"/>
            </svg>
        </div>
        <span className="text-2xl font-bold tracking-tight text-[#1A2E4C]" style={{ fontFamily: 'var(--font-montserrat)' }}>
            Dress Room <span className="text-[#FF7F50]">AI</span>
        </span>
    </div>
);

export default function LandingPage() {
    const [openFaq, setOpenFaq] = useState<number | null>(null);

    const fadeUp: Variants = {
        hidden: { opacity: 0, y: 30 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
    };

    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] font-sans overflow-x-hidden">
            
            <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-[#1A2E4C]/5">
                <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                    <BrandLogo />
                    <div className="hidden md:flex gap-8 font-medium text-sm text-[#636E72]">
                        <a href="#features" className="hover:text-[#1A2E4C] transition-colors">Features</a>
                        <a href="#pricing" className="hover:text-[#1A2E4C] transition-colors">Pricing</a>
                        <a href="#faq" className="hover:text-[#1A2E4C] transition-colors">FAQ</a>
                    </div>
                    <Link href="/onboarding">
                        <button className="bg-[#1A2E4C] text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#1A2E4C]/90 hover:shadow-md transition-all">
                            Try For Free
                        </button>
                    </Link>
                </div>
            </nav>

            <section className="pt-32 pb-20 px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
                <motion.div initial="hidden" animate="visible" variants={fadeUp} className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#A29BFE]/10 border border-[#A29BFE]/20 text-[#A29BFE] text-xs font-bold uppercase tracking-wider mb-6">
                        <Sparkles className="w-3.5 h-3.5" /> AI Fashion Expertise
                    </div>
                    <h1 className="text-5xl md:text-7xl font-bold text-[#1A2E4C] leading-tight mb-6" style={{ fontFamily: 'var(--font-montserrat)' }}>
                        Your AI Personal Stylist & <br/> Virtual Fitting Room
                    </h1>
                    <p className="text-lg md:text-xl text-[#636E72] mb-10 max-w-2xl mx-auto">
                        Experience clothes on your digital twin before you buy. Discover curated looks, find your perfect fit, and shop with absolute confidence.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/onboarding">
                            <button className="w-full sm:w-auto px-8 py-4 bg-[#FF7F50] text-white text-lg font-bold rounded-full hover:scale-105 transition-all flex items-center justify-center gap-2 shadow-lg">
                                Build Your Digital Twin <ArrowRight className="w-5 h-5" />
                            </button>
                        </Link>
                    </div>
                </motion.div>
                
                <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="mt-16 w-full max-w-5xl relative">
                    <div className="absolute inset-0 bg-gradient-to-t from-[#F4F7F6] to-transparent z-10 top-1/2" />
                    <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200&q=80" alt="App Mockup" className="rounded-t-[2rem] border-t-8 border-x-8 border-white shadow-2xl w-full object-cover h-[400px] opacity-90" />
                </motion.div>
            </section>

            <section id="features" className="py-24 bg-white px-6">
                <div className="max-w-7xl mx-auto text-center">
                    <h2 className="text-3xl md:text-4xl font-bold text-[#1A2E4C] mb-16" style={{ fontFamily: 'var(--font-montserrat)' }}>How It Works</h2>
                    <div className="grid md:grid-cols-3 gap-10">
                        {[
                            { icon: <Camera className="w-8 h-8 text-[#A29BFE]" />, title: "1. Upload Photo", desc: "Our AI maps your body geometry instantly." },
                            { icon: <Sparkles className="w-8 h-8 text-[#FF7F50]" />, title: "2. Virtual Try-On", desc: "See clothes rendered realistically on your digital twin." },
                            { icon: <ShoppingBag className="w-8 h-8 text-[#1A2E4C]" />, title: "3. Shop The Look", desc: "Buy directly through our trusted retail partners." }
                        ].map((feature, i) => (
                            <motion.div key={i} whileHover={{ y: -5 }} className="bg-[#F4F7F6]/50 p-8 rounded-3xl border border-[#1A2E4C]/5">
                                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">{feature.icon}</div>
                                <h3 className="text-xl font-bold text-[#1A2E4C] mb-3">{feature.title}</h3>
                                <p className="text-[#636E72]">{feature.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            <section id="faq" className="py-24 bg-white px-6">
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-bold text-[#1A2E4C] text-center mb-12" style={{ fontFamily: 'var(--font-montserrat)' }}>FAQ</h2>
                    <div className="space-y-4">
                        {[
                            { q: "Is my photo secure?", a: "Yes. Images are strictly used for the AI try-on rendering." },
                            { q: "How accurate is the fit?", a: "Our AI maps 33 body landmarks to ensure 95% accuracy." }
                        ].map((faq, i) => (
                            <div key={i} className="border border-[#1A2E4C]/10 rounded-2xl overflow-hidden">
                                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex justify-between items-center p-6 bg-[#F4F7F6]/30 hover:bg-[#F4F7F6] text-left">
                                    <span className="font-bold text-[#1A2E4C]">{faq.q}</span>
                                    <ChevronDown className={`w-5 h-5 text-[#636E72] transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                                </button>
                                <AnimatePresence>
                                    {openFaq === i && (
                                        // Added key here to prevent Turbopack panics!
                                        <motion.div key={`faq-content-${i}`} initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                                            <p className="p-6 pt-0 text-[#636E72]">{faq.a}</p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}