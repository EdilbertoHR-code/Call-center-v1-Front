    /** @type {import('tailwindcss').Config} */
    export default {
      content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
      theme: {
        extend: {
          colors: {
            brand: {
              blue: "#2563EB",       // Azul principal (botones, acentos, gradientes principales)
              lightblue: "#60A5FA",  // Azul más claro (para gradientes, hover, secundarios)
              darkblue: "#1D4ED8",   // Azul oscuro (texto en botones blancos, sombras, hover más intenso)
              emerald: "#059669",    // Mantengo el verde éxito (alerts positivos, checks)
            },
            public: {
              bg: "#F0F9FF",         // Fondo principal muy claro con tinte azul cielo (predomina blanco-azul)
              main: "#0F172A",       // Texto principal negro oscuro
              muted: "#64748B",      // Texto secundario gris
            },
            obsidian: {
              950: "#020617",
              900: "#0F172A",
              800: "#1E293B",
            },
            success: "#059669",      // Verde éxito (alerts positivos)
            info: "#2563EB",         // Azul para alerts informativos / warnings
            error: "#EF4444",        // Rojo error
            border: "#E0E7FF",       // Borde muy claro con tinte azul (en lugar de gris oscuro)
          },
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
          },
          borderRadius: {
            '4xl': '2rem',
            '5xl': '3.5rem',
          }
        },
      },
      plugins: [],
    }   