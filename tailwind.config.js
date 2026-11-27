/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#0B131E',
          900: '#101C2C', // Midnight Navy
          800: '#17283B', // Deep Navy
          700: '#1F344D',
          600: '#2A4565',
        },
        dark: {
          bg: '#030907',          // Primary background
          secondary: '#07130F',   // Secondary background
          surface: '#0B1712',     // Deep surface
          card: '#0D1B15',
          cardHover: '#11221B',
          border: 'rgba(255, 255, 255, 0.1)',
          borderSubtle: 'rgba(255, 255, 255, 0.06)',
          text: {
            primary: '#FFFFFF',
            secondary: '#A2AEA8',
            muted: '#75827B',
          }
        },
        emerald: {
          glow: '#16D6A0',
          soft: '#9BE6C0',
          DEFAULT: '#10B981',
        },
        teal: {
          DEFAULT: '#20B8A5', // Primary Teal
          hover: '#159B8B',   // Teal Hover
          50: '#F0FDFB',
          100: '#E6FAF7',
          200: '#C2F3EC',
          300: '#8AE6D8',
          400: '#4ED3C0',
          500: '#20B8A5',
          600: '#159B8B',
          700: '#0F7669',
          800: '#115E55',
          900: '#134E47',
        },
        surface: {
          bg: '#F4F6F8',     // Main Background
          card: '#FFFFFF',   // Card Background
          subtle: '#F8FAFC',
          hover: '#F1F5F9',
        },
        content: {
          primary: '#17212F',   // Primary Text
          secondary: '#718096', // Secondary Text
          muted: '#94A3B8',
          light: '#F8FAFC',
        },
        border: {
          DEFAULT: '#E5EAF0', // Borders
          subtle: '#EEF2F6',
          strong: '#CBD5E1',
        },
        brand: {
          success: '#16A37A',
          warning: '#E6A23C',
          error: '#E05D5D',
          info: '#2B6CB0',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(16, 28, 44, 0.04), 0 1px 2px -1px rgba(16, 28, 44, 0.04)',
        'card-hover': '0 4px 12px 0 rgba(16, 28, 44, 0.08), 0 2px 4px -2px rgba(16, 28, 44, 0.04)',
        'dropdown': '0 10px 25px -5px rgba(16, 28, 44, 0.12), 0 8px 10px -6px rgba(16, 28, 44, 0.06)',
        'drawer': '-4px 0 24px rgba(16, 28, 44, 0.12)',
        'teal-sm': '0 2px 8px rgba(32, 184, 165, 0.25)',
        'emerald-glow': '0 0 35px rgba(22, 214, 160, 0.25), 0 0 80px rgba(32, 184, 165, 0.12)',
        'emerald-button': '0 0 20px rgba(22, 214, 160, 0.35)',
        'mockup-glow': '0 -15px 60px rgba(22, 214, 160, 0.15), 0 25px 60px rgba(0, 0, 0, 0.8)',
      },
      borderRadius: {
        'card': '10px',
      }
    },
  },
  plugins: [],
}
