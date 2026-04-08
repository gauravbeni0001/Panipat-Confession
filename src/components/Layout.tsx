import React, { useEffect, useState } from 'react';
import { Link, useLocation as useRouteLocation } from 'react-router-dom';
import { MapPin, Home, PlusCircle, Shield, Menu, X, Sun, Moon } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useLocation } from './LocationProvider';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const { isInPanipat } = useLocation();
  const [isBlurred, setIsBlurred] = useState(false);
  const routeLocation = useRouteLocation();

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [routeLocation.pathname]);

  // Screenshot protection: Blur on tab switch
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsBlurred(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Website Protection: Disable right-click, keyboard shortcuts, and drag
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    
    const handleKeyDown = (e: KeyboardEvent) => {
      // Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && e.key === 'u')
      ) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if ((e.target as HTMLElement).tagName === 'IMG') {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('dragstart', handleDragStart);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('dragstart', handleDragStart);
    };
  }, []);

  return (
    <div className={cn(
      "min-h-screen transition-all duration-500 relative",
      isBlurred && "blur-2xl scale-105"
    )}>
      {/* Background Elements */}
      <div className="noise" />
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="blob w-[500px] h-[500px] bg-blue-400/20 top-[-10%] left-[-10%]" />
        <div className="blob w-[400px] h-[400px] bg-sky-400/20 bottom-[-10%] right-[-10%] animate-blob [animation-delay:2s]" />
        <div className="blob w-[300px] h-[300px] bg-indigo-400/10 top-[40%] right-[20%] animate-blob [animation-delay:4s]" />
      </div>

      {/* Watermark */}
      <div className="fixed inset-0 pointer-events-none z-50 opacity-[0.01] flex items-center justify-center overflow-hidden select-none">
        <div className="rotate-[-45deg] text-8xl font-black whitespace-nowrap uppercase tracking-[3em]">
          PANIPAT CONFESSIONS • ANONYMOUS • PANIPAT CONFESSIONS • ANONYMOUS
        </div>
      </div>

      {/* Header - Floating Glass Navbar */}
      <header className="fixed top-6 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-4xl">
        <div className="glass px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-400 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20 group-hover:scale-110 transition-transform">
              <Shield size={22} />
            </div>
            <span className="font-black text-xl tracking-tighter italic hidden sm:block">
              Panipat <span className="text-blue-600">Confessions</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            <NavLink to="/" icon={<Home size={18} />} label="Feed" active={routeLocation.pathname === '/'} />
            <NavLink to="/post" icon={<PlusCircle size={18} />} label="Confess" active={routeLocation.pathname === '/post'} />
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest glass text-blue-600 dark:text-blue-400">
              <MapPin size={10} />
              Panipat
            </div>
            
            <button 
              onClick={toggleTheme}
              className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/10 dark:hover:bg-black/10 transition-all active:scale-90 relative overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={theme}
                  initial={{ y: 20, opacity: 0, rotate: -45 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  exit={{ y: -20, opacity: 0, rotate: 45 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="flex items-center justify-center"
                >
                  {theme === 'dark' ? (
                    <Moon size={20} className="text-blue-400 fill-blue-400/20" />
                  ) : (
                    <Sun size={20} className="text-orange-500 fill-orange-500/20" />
                  )}
                </motion.div>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 pt-32 pb-32 max-w-2xl select-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={routeLocation.pathname}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Sticky Bottom Navigation */}
      <nav className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-sm">
        <div className="glass p-2 flex items-center justify-around">
          <MobileNavLink to="/" icon={<Home size={24} />} active={routeLocation.pathname === '/'} />
          <MobileNavLink to="/post" icon={<PlusCircle size={24} />} active={routeLocation.pathname === '/post'} />
        </div>
      </nav>

      {/* Footer */}
      <footer className="py-12 text-center text-zinc-500 text-xs font-medium uppercase tracking-widest">
        <p>© 2026 Panipat Confessions. Premium Anonymous Experience.</p>
      </footer>
    </div>
  );
}

function NavLink({ to, icon, label, active, disabled }: { to: string, icon: React.ReactNode, label: string, active: boolean, disabled?: boolean }) {
  return (
    <Link 
      to={disabled ? "#" : to} 
      className={cn(
        "relative flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all duration-300",
        active ? "text-blue-600" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100",
        disabled && "opacity-30 cursor-not-allowed"
      )}
    >
      {icon}
      {label}
      {active && (
        <motion.div 
          layoutId="nav-glow"
          className="absolute inset-0 bg-blue-500/10 rounded-xl -z-10 shadow-[0_0_15px_rgba(59,130,246,0.2)]"
        />
      )}
    </Link>
  );
}

function MobileNavLink({ to, icon, active, disabled }: { to: string, icon: React.ReactNode, active: boolean, disabled?: boolean }) {
  return (
    <Link 
      to={disabled ? "#" : to} 
      className={cn(
        "relative w-12 h-12 flex items-center justify-center transition-all duration-300",
        active ? "text-blue-600" : "text-zinc-500",
        disabled && "opacity-30 cursor-not-allowed"
      )}
    >
      {icon}
      {active && (
        <motion.div 
          layoutId="mobile-nav-glow"
          className="absolute inset-0 bg-blue-500/10 rounded-xl -z-10 shadow-[0_0_15px_rgba(59,130,246,0.2)]"
        />
      )}
    </Link>
  );
}
