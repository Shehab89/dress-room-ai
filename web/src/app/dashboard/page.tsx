"use client";

import dynamic from "next/dynamic";

// The workspace reads the saved profile from localStorage, so it renders in the browser only.
const Workspace = dynamic(() => import("./workspace"), { ssr: false });

export default function Dashboard() {
    return <Workspace />;
}
