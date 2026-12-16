import { Instrument_Sans, Playfair_Display, Inter } from "next/font/google";

export const instrumentSans = Instrument_Sans({
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

export const playfairDisplay = Playfair_Display({
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const inter = Inter({
  weight: ["300", "400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const fontVariables = `${instrumentSans.variable} ${playfairDisplay.variable} ${inter.variable}`;
