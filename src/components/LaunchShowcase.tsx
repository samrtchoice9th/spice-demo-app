import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import video from '@/assets/videos/spice_launch.mp4.asset.json';

const slides = [
  { title: 'Welcome to Spice Pvt Ltd', text: 'Pure origin, premium Ceylon spices.' },
  { title: 'Farm to Counter', text: 'Handpicked cardamom, cinnamon quills and black pepper.' },
  { title: 'Freshly Processed', text: 'Full aroma, traditional grinding.' },
  { title: 'Modern Billing & Stock', text: 'Fast receipts, customer dues and day book in one place.' },
];

export function LaunchShowcase() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const next = () => setI((v) => (v + 1) % slides.length);
  const prev = () => setI((v) => (v - 1 + slides.length) % slides.length);

  useEffect(() => {
    if (!open) return;
    const t = setInterval(next, 4500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => { clearInterval(t); window.removeEventListener('keydown', onKey); };
  }, [open, i]);

  return (
    <>
      <button
        onClick={() => { setI(0); setOpen(true); }}
        className="w-full mb-4 p-3 rounded-lg bg-primary text-primary-foreground flex items-center justify-center gap-2 font-semibold hover:opacity-90"
      >
        <Sparkles className="h-5 w-5" /> View Launch Showcase
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-foreground/90 flex items-center justify-center p-4">
          <div className="relative w-full max-w-3xl aspect-video rounded-xl overflow-hidden shadow-2xl">
            <video src={video.url} autoPlay loop playsInline controls={false} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" />
            <div key={i} className="absolute bottom-0 inset-x-0 p-6 sm:p-10 text-background animate-fade-in">
              <h2 className="text-2xl sm:text-4xl font-bold">{slides[i]?.title}</h2>
              <p className="mt-2 text-sm sm:text-lg opacity-90">{slides[i]?.text}</p>
              <div className="flex gap-1.5 mt-4">
                {slides.map((_, k) => (
                  <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)}
                    className={`h-1.5 rounded-full transition-all ${k === i ? 'w-8 bg-background' : 'w-3 bg-background/50'}`} />
                ))}
              </div>
            </div>
            <button aria-label="Previous" onClick={prev} className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/30 text-background"><ChevronLeft /></button>
            <button aria-label="Next" onClick={next} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/30 text-background"><ChevronRight /></button>
            <button aria-label="Close" onClick={() => setOpen(false)} className="absolute right-2 top-2 p-2 rounded-full bg-background/30 text-background"><X /></button>
          </div>
        </div>
      )}
    </>
  );
}
