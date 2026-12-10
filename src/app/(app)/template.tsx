"use client";

import { motion } from "framer-motion";

/** Gentle fade between pages. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} className="h-full">
      {children}
    </motion.div>
  );
}
