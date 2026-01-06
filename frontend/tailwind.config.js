/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        v1: {
          teal: '#008080',
          dark: '#2c3e50',
          light: '#f8f9fa',
          conflict: '#ffebee', // Light red bg for rows
        }
      }
    },
  },
  plugins: [],
}