"use client";

import dynamic from "next/dynamic";

// The form reads the saved profile from localStorage, so it renders in the browser only.
const OnboardingForm = dynamic(() => import("./onboarding-form"), { ssr: false });

export default function OnboardingPage() {
    return <OnboardingForm />;
}
