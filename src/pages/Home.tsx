import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/src/lib/supabase';
import { PostCard } from '@/src/components/PostCard';
import { Loader2, TrendingUp, Clock, AlertCircle, MapPin, Search, ChevronRight, Compass, Shield } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { cn } from '@/src/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { PANIPAT_PLACES, calculateDistance } from '@/src/constants';
import { useLocation } from '@/src/components/LocationProvider';

export function Home() {
  const navigate = useNavigate();
  const { userCoords } = useLocation();
  const [posts, setPosts] = useState<any[]>([]);
  const [dynamicPlaces, setDynamicPlaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'latest' | 'trending'>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'feed' | 'explore'>('feed');

  const fetchPosts = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('posts')
        .select('*')
        .eq('is_hidden', false)
        .gt('expires_at', new Date().toISOString());

      if (sortBy === 'latest') {
        query = query.order('created_at', { ascending: false });
      } else {
        query = query.order('likes_count', { ascending: false });
      }

      const { data, error } = await query;
      if (error) throw error;
      setPosts(data || []);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlaces = async () => {
    try {
      const { data, error } = await supabase
        .from('places')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      setDynamicPlaces(data || []);
    } catch (err) {
      console.error('Fetch places error:', err);
    }
  };

  useEffect(() => {
    setSearchQuery('');
  }, [viewMode]);

  useEffect(() => {
    fetchPosts();
    fetchPlaces();

    const channel = supabase
      .channel('public:posts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => {
        fetchPosts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sortBy]);

  const filteredPosts = useMemo(() => {
    if (!searchQuery) return posts;
    return posts.filter(post => 
      post.place_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.content_text?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [posts, searchQuery]);

  const sortedPlaces = useMemo(() => {
    // Combine hardcoded places with dynamic ones from search
    let allPlaces = [
      ...PANIPAT_PLACES,
      ...dynamicPlaces.filter(dp => !PANIPAT_PLACES.some(pp => pp.id === dp.id))
    ];

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      allPlaces = allPlaces.filter(p => 
        p.name.toLowerCase().includes(query) || 
        p.address.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    }

    if (userCoords) {
      return [...allPlaces].sort((a, b) => {
        const distA = calculateDistance(userCoords.lat, userCoords.lng, a.lat, a.lon || (a as any).lng);
        const distB = calculateDistance(userCoords.lat, userCoords.lng, b.lat, b.lon || (b as any).lng);
        return distA - distB;
      });
    }
    return allPlaces;
  }, [userCoords, dynamicPlaces, searchQuery]);

  return (
    <div className="relative min-h-screen">
      <Helmet>
        <title>Panipat Confessions | Anonymous Hyper-Local Feed & Reviews</title>
        <meta name="description" content="The #1 anonymous platform for Panipat. Read and share honest, temporary experiences about schools, cafes, and places in Panipat, Haryana. Unfiltered and real." />
        <meta property="og:title" content="Panipat Confessions | Anonymous Hyper-Local Feed" />
        <meta property="og:description" content="Unfiltered stories from the heart of Haryana. Anonymous, Real, and Temporary." />
      </Helmet>

      {/* Animated Background Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="blob w-[500px] h-[500px] bg-blue-500/10 -top-20 -left-20" />
        <div className="blob w-[400px] h-[400px] bg-purple-500/10 top-1/2 -right-20" />
        <div className="blob w-[600px] h-[600px] bg-indigo-500/5 -bottom-40 left-1/3" />
      </div>

      {/* Hero / Intro */}
      <div className="text-center space-y-6 py-20 relative">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <h1 className="text-6xl sm:text-8xl font-black tracking-tighter font-display leading-none">
            Panipat <span className="text-blue-600 drop-shadow-[0_0_20px_rgba(59,130,246,0.2)]">Confessions</span>
          </h1>
          <p className="text-zinc-500 max-w-lg mx-auto text-lg sm:text-xl font-medium tracking-tight px-4">
            Unfiltered stories from the heart of Haryana. 
            <span className="block text-blue-500 font-bold mt-2 uppercase tracking-[0.2em] text-xs">Anonymous • Real • Temporary</span>
          </p>
        </motion.div>
      </div>

      {/* View Switcher */}
      <div className="flex items-center justify-center gap-2 p-1.5 glass w-fit mx-auto mb-16">
        <button
          onClick={() => setViewMode('feed')}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-2xl text-sm font-bold transition-all duration-500 relative",
            viewMode === 'feed' ? "text-blue-600" : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          )}
        >
          <Clock size={18} />
          Feed
          {viewMode === 'feed' && <motion.div layoutId="view-glow" className="absolute inset-0 bg-blue-500/10 rounded-2xl -z-10 shadow-lg shadow-blue-500/5" />}
        </button>
        <button
          onClick={() => setViewMode('explore')}
          className={cn(
            "flex items-center gap-2 px-8 py-3 rounded-2xl text-sm font-bold transition-all duration-500 relative",
            viewMode === 'explore' ? "text-blue-600" : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
          )}
        >
          <Compass size={18} />
          Explore
          {viewMode === 'explore' && <motion.div layoutId="view-glow" className="absolute inset-0 bg-blue-500/10 rounded-2xl -z-10 shadow-lg shadow-blue-500/5" />}
        </button>
      </div>

      {viewMode === 'explore' ? (
        <div className="space-y-12 px-4">
          {/* Search for Explore */}
          <div className="relative w-full max-w-xl mx-auto group flex items-center">
            <Search className="absolute left-5 text-zinc-400 group-focus-within:text-blue-500 transition-colors flex-shrink-0" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search schools, hospitals, or areas..."
              className="glass-input w-full pl-14 pr-6 py-4 font-bold text-lg shadow-2xl shadow-blue-500/5 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
            />
          </div>

          {/* Places Nearby */}
          <div className="space-y-8">
            <h2 className="text-3xl font-black tracking-tighter font-display flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
                <MapPin size={20} />
              </div>
              {searchQuery ? `Results for "${searchQuery}"` : "Explore Panipat"}
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence mode="popLayout">
                {sortedPlaces.length > 0 ? (
                  sortedPlaces.map((place) => (
                    <motion.button
                      key={place.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      onClick={() => navigate(`/panipat/${encodeURIComponent(place.name)}`)}
                      className="glass-card p-6 sm:p-8 text-left group hover:border-blue-500/40 min-w-0 w-full overflow-hidden"
                    >
                      <div className="flex items-start justify-between mb-6 gap-4 min-w-0">
                        <div className={cn(
                          "flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-xl",
                          place.source === 'preset' 
                            ? "bg-blue-600 text-white shadow-blue-600/30" 
                            : "bg-blue-500/10 text-blue-500 group-hover:bg-blue-600 group-hover:text-white group-hover:shadow-blue-600/30"
                        )}>
                          {place.source === 'preset' ? <Shield size={28} strokeWidth={1.5} /> : <MapPin size={28} strokeWidth={1.5} />}
                        </div>
                        <div className="flex flex-col items-end gap-3 flex-shrink-0">
                          <ChevronRight size={24} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-blue-500 transition-all" />
                          {place.source === 'preset' && (
                            <span className="text-[9px] bg-blue-600 text-white px-2 py-1 rounded-lg font-black uppercase tracking-widest shadow-lg shadow-blue-600/20">Verified</span>
                          )}
                        </div>
                      </div>
                      
                      <h3 className="font-bold text-xl sm:text-2xl tracking-tight mb-2 font-display text-zinc-900 dark:text-zinc-100 line-clamp-2 min-w-0 break-words">
                        {place.name}
                      </h3>
                      
                      <div className="flex flex-wrap items-center gap-2 mb-6 min-w-0">
                        <span className="text-[10px] font-black bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 px-2 py-1 rounded-lg uppercase tracking-widest flex-shrink-0">
                          {place.category}
                        </span>
                        <p className="text-xs text-zinc-500 font-medium truncate flex-1 min-w-0">{place.address}</p>
                      </div>
                      
                      {userCoords && (
                        <div className="flex items-center gap-2 text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest bg-blue-500/5 w-fit px-4 py-1.5 rounded-full border border-blue-500/10">
                          <Compass size={12} />
                          {calculateDistance(userCoords.lat, userCoords.lng, place.lat, place.lon || (place as any).lng).toFixed(1)} km away
                        </div>
                      )}
                    </motion.button>
                  ))
                ) : (
                  <div className="col-span-full text-center py-20 glass rounded-[40px] border-dashed border-2">
                    <AlertCircle size={48} className="mx-auto text-zinc-300 mb-4" />
                    <p className="text-zinc-500 font-bold text-xl">No places found matching "{searchQuery}"</p>
                    <p className="text-zinc-400 text-sm mt-2">Try searching for a school, hospital, or area name.</p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Sorting Tabs (Feed Only) */}
          <div className="flex items-center justify-center gap-2 p-1.5 glass rounded-2xl w-fit mx-auto">
            <SortTab 
              active={sortBy === 'latest'} 
              onClick={() => setSortBy('latest')} 
              icon={<Clock size={18} />} 
              label="Latest" 
            />
            <SortTab 
              active={sortBy === 'trending'} 
              onClick={() => setSortBy('trending')} 
              icon={<TrendingUp size={18} />} 
              label="Trending" 
            />
          </div>

          {/* Feed */}
          <div className="space-y-8 max-w-2xl mx-auto px-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-6">
                <Loader2 className="animate-spin text-blue-600" size={48} />
                <p className="text-zinc-500 font-bold uppercase tracking-widest text-xs">Fetching Panipat's tea...</p>
              </div>
            ) : filteredPosts.length > 0 ? (
              filteredPosts.map(post => (
                <PostCard key={post.id} post={post} />
              ))
            ) : (
              <div className="text-center py-24 space-y-6 liquid-glass rounded-3xl p-12">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center text-blue-400 mx-auto">
                  <AlertCircle size={40} />
                </div>
                <h3 className="text-2xl font-bold">No confessions found</h3>
                <p className="text-zinc-500">Try changing your filters or be the first to share!</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SortTab({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all duration-300",
        active ? "text-blue-600" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
      )}
    >
      {icon}
      {label}
      {active && (
        <motion.div 
          layoutId="sort-glow"
          className="absolute inset-0 bg-blue-500/10 rounded-xl -z-10 shadow-[0_0_15px_rgba(59,130,246,0.2)]"
        />
      )}
    </button>
  );
}
