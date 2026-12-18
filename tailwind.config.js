export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Arial", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          500: "#002C66",
          600: "#002C66",
          700: "#002C66",
          800: "#002C66",
          900: "#002C66",
        },
        ink: "#172033",
        active: "#158f39",
      },
      boxShadow: {
        panel: "0 2px 10px rgba(23,32,51,.045)",
        float: "0 16px 60px rgba(15,23,42,.13)",
      },
    },
  },
  plugins: [],
};
