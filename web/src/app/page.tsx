"use client";

import React, { useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Sparkles, Camera, ShoppingBag, ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "@/components/brand-logo";
import { SiteFooter } from "@/components/site-footer";

// ==========================================
// Dress Room AI - High-Converting Landing Page (Stable Version)
// ==========================================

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
                        <a href="#faq" className="hover:text-[#1A2E4C] transition-colors">FAQ</a>
                    </div>
                    <Link href="/onboarding" className="bg-[#1A2E4C] text-white px-4 sm:px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-[#1A2E4C]/90 hover:shadow-md transition-all whitespace-nowrap">
                        Try For Free
                    </Link>
                </div>
            </nav>

            <section className="pt-32 pb-20 px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
                <motion.div initial="hidden" animate="visible" variants={fadeUp} className="max-w-3xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#A29BFE]/10 border border-[#A29BFE]/20 text-[#A29BFE] text-xs font-bold uppercase tracking-wider mb-6">
                        <Sparkles className="w-3.5 h-3.5" /> AI Fashion Expertise
                    </div>
                    <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-[#1A2E4C] leading-tight mb-6" style={{ fontFamily: 'var(--font-montserrat)' }}>
                        Your AI Personal Stylist & <br/> Virtual Fitting Room
                    </h1>
                    <p className="text-lg md:text-xl text-[#636E72] mb-10 max-w-2xl mx-auto">
                        Experience clothes on your digital twin before you buy. Discover curated looks, find your perfect fit, and shop with absolute confidence.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/onboarding" className="w-full sm:w-auto px-8 py-4 bg-[#FF7F50] text-white text-lg font-bold rounded-full hover:scale-105 transition-all flex items-center justify-center gap-2 shadow-lg">
                            Build Your Digital Twin <ArrowRight className="w-5 h-5" />
                        </Link>
                    </div>
                </motion.div>
                
                <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="mt-16 w-full max-w-5xl relative">
                    <div className="absolute inset-0 bg-gradient-to-t from-[#F4F7F6] to-transparent z-10 top-1/2" />
                    <Image src="https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200&q=80" alt="Clothing rail in a boutique" width={1200} height={400} priority sizes="(max-width: 1024px) 100vw, 1024px" className="rounded-t-[2rem] border-t-8 border-x-8 border-white shadow-2xl w-full object-cover h-[260px] sm:h-[400px] opacity-90" />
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
                            { q: "What happens to my photo?", a: "Your profile and photo are saved in your browser, not on our servers. To analyse your shape and render try-ons, the photo is sent to our AI engine and to Google's Gemini image model, and isn't stored by our engine. See our Privacy page for details." },
                            { q: "How accurate is the body shape?", a: "We estimate your shape from your silhouette in a front-facing, full-body photo. It's a starting point, not a tape measure: loose clothing, poses and camera angles affect it, so you can always change it yourself." },
                            { q: "How realistic are the try-ons?", a: "Try-ons are AI-generated previews of how an item could look on you. Colours, fit and details can differ from the real garment, so check the retailer's size guide before you buy." }
                        ].map((faq, i) => (
                            <div key={i} className="border border-[#1A2E4C]/10 rounded-2xl overflow-hidden">
                                <button type="button" aria-expanded={openFaq === i} onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex justify-between items-center p-6 bg-[#F4F7F6]/30 hover:bg-[#F4F7F6] text-left">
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
            <SiteFooter />
        </div>
    );
}