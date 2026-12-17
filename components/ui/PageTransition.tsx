"use client";

import { motion } from "framer-motion";

// Slides the page in without fading it: content stays opaque in the server
// HTML, so the browser can paint the text and hero photo straight away instead
// of waiting for JavaScript to load and run the animation (a fade from
// opacity 0 held back First/Largest Contentful Paint on every page).
export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ y: 8 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
