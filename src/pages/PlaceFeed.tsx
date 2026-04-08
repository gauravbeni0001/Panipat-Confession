import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/src/lib/supabase';
import { PostCard } from '@/src/components/PostCard';
import { Loader2, MapPin, ChevronLeft, AlertCircle, Compass, School, GraduationCap, Hospital, ShoppingBag } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { PANIPAT_PLACES, CATEGORIES, calculateDistance } from '@/src/constants';
import { useLocation } from '@/src/components/LocationProvider';
import { motion } from 'motion/react';

export function PlaceFeed() {
  const { placeName } = useParams<{ placeName: string }>();
  const { userCoords } = useLocation();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const placeInfo = useMemo(() => {
    return PANIPAT_PLACES.find(p => p.name === placeName);
  }, [placeName]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('place_name', placeName)
        .eq('is_hidden', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPosts(data || []);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [placeName]);

  const getCategoryIcon = (iconName: string, size = 18) => {
    switch (iconName) {
      case 'School': return <School size={size} />;
      case 'GraduationCap': return <GraduationCap size={size} />;
      case 'Hospital': return <Hospital size={size} />;
      case 'ShoppingBag': return <ShoppingBag size={size} />;
      default: return <MapPin size={size} />;
    }
  };

  return (
    <div className="relative min-h-screen">
      <Helmet>
        <title>{placeName} Reviews & Confessions | Panipat, Haryana</title>
        <meta name="description" content={`Read honest, anonymous reviews and real experiences about ${placeName} in Panipat. See what people are saying about ${placeName} anonymously.`} />
        <meta property="og:title" content={`${placeName} | Panipat Confessions`} />
        <meta property="og:description" content={`Unfiltered experiences at ${placeName}, Panipat. Read and share anonymously.`} />
      </Helmet>

      {/* Animated Background Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="blob w-[400px] h-[400px] bg-blue-500/10 top-20 -right-20" />
        <div className="blob w-[300px] h-[300px] bg-indigo-500/10 bottom-20 -left-10" />
      </div>

      <div className="max-w-2xl mx-auto space-y-12 px-4">
        <div className="flex items-center gap-6 overflow-hidden">
          <Link to="/" className="flex-shrink-0 w-14 h-14 flex items-center justify-center glass hover:bg-white/10 dark:hover:bg-black/10 rounded-2xl transition-all hover:scale-110 shadow-xl">
            <ChevronLeft size={28} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter font-display leading-tight text-zinc-900 dark:text-white break-words line-clamp-2">{placeName}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <p className="text-blue-600 dark:text-blue-400 text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2 flex-shrink-0">
                <MapPin size={14} /> Panipat, Haryana
              </p>
              {placeInfo && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-widest border border-blue-500/10 flex-shrink-0">
                  {getCategoryIcon(CATEGORIES.find(c => c.id === placeInfo.category)?.icon || 'MapPin', 12)}
                  {placeInfo.category}
                </div>
              )}
            </div>
          </div>
        </div>

        {placeInfo && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-8 relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[80px] -mr-32 -mt-32 group-hover:bg-blue-600/10 transition-all duration-700" />
            <div className="space-y-2 relative min-w-0 flex-1">
              <p className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em]">Location Details</p>
              <p className="text-base sm:text-lg font-bold text-zinc-600 dark:text-zinc-300 tracking-tight break-words">{placeInfo.address}</p>
            </div>
            {userCoords && (
              <div className="flex items-center gap-4 px-6 sm:px-8 py-4 rounded-2xl bg-blue-600 text-white shadow-2xl shadow-blue-600/30 w-fit relative group-hover:scale-105 transition-transform duration-500 flex-shrink-0">
                <Compass size={24} strokeWidth={1.5} />
                <div className="text-xs sm:text-sm font-black uppercase tracking-[0.2em]">
                  {calculateDistance(userCoords.lat, userCoords.lng, placeInfo.lat, placeInfo.lng).toFixed(1)} km away
                </div>
              </div>
            )}
          </motion.div>
        )}

        <div className="space-y-8">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-2xl font-black tracking-tighter font-display text-zinc-900 dark:text-white">Confessions</h2>
            <div className="h-px flex-1 mx-8 bg-gradient-to-r from-zinc-200 dark:from-zinc-800 to-transparent" />
            <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{posts.length} Stories</span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-32 gap-6">
              <Loader2 className="animate-spin text-blue-600" size={48} />
              <p className="text-zinc-500 font-black uppercase tracking-widest text-[10px]">Loading experiences...</p>
            </div>
          ) : posts.length > 0 ? (
            <div className="grid grid-cols-1 gap-8">
              {posts.map(post => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="text-center py-32 space-y-10 glass p-12 rounded-[40px] border-dashed border-2">
              <div className="w-24 h-24 bg-blue-500/10 rounded-[32px] flex items-center justify-center text-blue-500 mx-auto shadow-inner">
                <AlertCircle size={48} strokeWidth={1.5} />
              </div>
              <div className="space-y-3">
                <h3 className="text-3xl font-black tracking-tighter font-display">No stories yet</h3>
                <p className="text-zinc-500 font-medium text-lg">Be the first to share your experience here!</p>
              </div>
              <Link 
                to="/post" 
                className="glass-button-primary inline-flex px-10 py-4"
              >
                Start a Confession
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
