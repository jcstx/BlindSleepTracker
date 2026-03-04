@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Outfit:wght@400;500;600&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Outfit", sans-serif;
  
  --color-sleep-1: #ef4444;
  --color-sleep-2: #f97316;
  --color-sleep-3: #facc15;
  --color-sleep-4: #a3e635;
  --color-sleep-5: #22c55e;
}

body {
  @apply bg-stone-50 text-stone-900 font-sans antialiased;
}

.card {
  @apply bg-white rounded-3xl shadow-sm border border-stone-200/60 p-6;
}

.btn-primary {
  @apply bg-stone-900 text-white px-6 py-3 rounded-2xl font-medium transition-all hover:bg-stone-800 active:scale-95 disabled:opacity-50 disabled:pointer-events-none;
}

.btn-secondary {
  @apply bg-white text-stone-900 border border-stone-200 px-6 py-3 rounded-2xl font-medium transition-all hover:bg-stone-50 active:scale-95;
}
