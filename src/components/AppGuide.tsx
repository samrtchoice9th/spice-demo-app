import { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Pause, Play, X, LayoutDashboard, ShoppingCart, Users, Package, Truck, BookText, BarChart3 } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';

const DURATION = 7000;

const steps = [
  { icon: LayoutDashboard, title: 'Dashboard', sub: 'Your shop at a glance', path: '/dashboard',
    points: ["See today's sales and money owed", 'Tap any card to open that page', 'Start the day here'] },
  { icon: ShoppingCart, title: 'Sales Counter', sub: 'Make a bill in seconds', path: '/sales',
    points: ['Pick a customer — their dues show below', 'Search a spice and enter quantity', 'Save, then print or send on WhatsApp'] },
  { icon: Users, title: 'Customers & Suppliers', sub: 'Know who owes what', path: '/customers',
    points: ['Add contacts with phone numbers', 'Open a name to see every past bill', 'Record payments when money comes in'] },
  { icon: Package, title: 'Inventory', sub: 'Keep spice stock right', path: '/inventory',
    points: ['Add items with buying and selling price', 'Stock drops automatically on each sale', 'Adjust stock after a count'] },
  { icon: Truck, title: 'Purchases', sub: 'Bring new stock in', path: '/purchase',
    points: ['Choose the supplier', 'Enter what you bought', 'Stock goes up and supplier due is tracked'] },
  { icon: BookText, title: 'Day Book', sub: 'Close the day cleanly', path: '/day-book',
    points: ['Note cash in and out, and expenses', 'Check cash in hand', 'Match it with the drawer before closing'] },
  { icon: BarChart3, title: 'Reports', sub: 'See how the shop is doing', path: '/report',
    points: ['Sales and purchases by date', 'Top selling spices', 'Profit summary'] },
];

export function AppGuide() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const next = () => { setI((v) => (v + 1) % steps.length); setTick(0); };
  const prev = () => { setI((v) => (v - 1 + steps.length) % steps.length); setTick(0); };

  useEffect(() => {
    if (!open || !playing) return;
    const t = setInterval(() => setTick((v) => {
      if (v + 100 >= DURATION) { setI((x) => (x + 1) % steps.length); return 0; }
      return v + 100;
    }), 100);
    return () => clearInterval(t);
  }, [open, playing]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const s = steps[i] ?? steps[0]!;
  const Icon = s.icon;

  return (
    <>
      <button
        onClick={() => { setI(0); setTick(0); setPlaying(true); setOpen(true); }}
        className="w-full mb-4 p-3 rounded-lg border-2 border-primary text-primary flex items-center justify-center gap-2 font-semibold hover:bg-primary/10"
      >
        <BookOpen className="h-5 w-5" /> App Launch Guide & Tour
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-foreground/90 flex items-center justify-center p-4">
          <div className="relative w-full max-w-3xl aspect-video min-h-[360px] rounded-xl overflow-hidden shadow-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
            <div className="absolute top-3 inset-x-4 flex gap-1">
              {steps.map((_, k) => (
                <div key={k} className="h-1 flex-1 rounded-full bg-primary-foreground/30 overflow-hidden">
                  <div className="h-full bg-primary-foreground" style={{ width: k < i ? '100%' : k === i ? `${(tick / DURATION) * 100}%` : '0%' }} />
                </div>
              ))}
            </div>
            <div key={i} className="absolute inset-0 p-6 sm:p-10 pt-10 flex flex-col sm:flex-row gap-6 items-center animate-fade-in">
              <div className="shrink-0 h-24 w-24 sm:h-36 sm:w-36 rounded-3xl bg-primary-foreground/15 flex items-center justify-center animate-scale-in">
                <Icon className="h-12 w-12 sm:h-20 sm:w-20" />
              </div>
              <div className="flex-1">
                <p className="text-xs uppercase tracking-widest opacity-80">Step {i + 1} of {steps.length}</p>
                <h2 className="text-2xl sm:text-4xl font-bold mt-1">{s.title}</h2>
                <p className="opacity-90 mt-1">{s.sub}</p>
                <ol className="mt-4 space-y-2 text-sm sm:text-base">
                  {s.points.map((p, k) => (
                    <li key={k} className="flex gap-2 animate-fade-in" style={{ animationDelay: `${300 + k * 400}ms`, animationFillMode: 'both' }}>
                      <span className="h-6 w-6 shrink-0 rounded-full bg-primary-foreground text-primary text-xs font-bold flex items-center justify-center">{k + 1}</span>{p}
                    </li>
                  ))}
                </ol>
                <button onClick={() => { setOpen(false); navigate(s.path); }}
                  className="mt-5 px-4 py-2 rounded-lg bg-primary-foreground text-primary font-semibold hover:opacity-90">
                  Try {s.title} now →
                </button>
              </div>
            </div>
            <div className="absolute bottom-3 right-3 flex gap-2">
              <button aria-label="Previous" onClick={prev} className="p-2 rounded-full bg-primary-foreground/20"><ChevronLeft className="h-5 w-5" /></button>
              <button aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying((p) => !p)} className="p-2 rounded-full bg-primary-foreground/20">{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
              <button aria-label="Next" onClick={next} className="p-2 rounded-full bg-primary-foreground/20"><ChevronRight className="h-5 w-5" /></button>
            </div>
            <button aria-label="Close" onClick={() => setOpen(false)} className="absolute right-3 top-6 p-2 rounded-full bg-primary-foreground/20"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}
    </>
  );
}
