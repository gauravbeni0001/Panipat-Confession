import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import debounce from 'lodash.debounce';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Camera, X, MapPin, Send, Loader2, Shield, ChevronRight, Search, Info, Plus, Check } from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import { useLocation } from './LocationProvider';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { calculateDistance, CATEGORIES } from '@/src/constants';

// Fix Leaflet icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const PROFANITY_LIST = ['badword1', 'badword2']; // Placeholder
const RATE_LIMIT_MS = 60000; // 1 minute

interface NominatimPlace {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  boundingbox: string[];
  lat: string;
  lon: string;
  display_name: string;
  class: string;
  type: string;
  importance: number;
  address?: {
    school?: string;
    hospital?: string;
    shop?: string;
    road?: string;
    suburb?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
}

// Helper component to update map view
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
}

export function CreatePost() {
  const { isInPanipat, userCoords } = useLocation();
  const navigate = useNavigate();
  const [contentText, setContentText] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<{ id: string; name: string; category: string; address: string } | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isAddingManual, setIsAddingManual] = useState(false);
  const [manualPlace, setManualPlace] = useState({ name: '', category: 'other' });

  const searchPlaces = async (query: string) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }

    setIsSearching(true);
    try {
      // 1. Search in Supabase (Preset + User Added)
      const { data: dbPlaces, error: dbError } = await supabase
        .from('places')
        .select('*')
        .ilike('name', `%${query}%`)
        .order('source', { ascending: true }) // preset first, then user, then external
        .limit(10);

      let combinedResults = (dbPlaces || []).map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        address: p.address,
        lat: p.lat,
        lon: p.lon,
        source: p.source,
        isCached: true
      }));

      // 2. If results are few, fetch from Nominatim
      if (combinedResults.length < 5) {
        const viewbox = '76.8,29.5,77.2,29.2'; // Panipat region
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5&countrycodes=in&bounded=1&viewbox=${viewbox}`;
        
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'PanipatConfessions/1.0 (gauravbeni0001@gmail.com)'
          }
        });
        
        const externalData: NominatimPlace[] = await response.json();
        
        const externalResults = externalData
          .map(p => ({
            id: `osm-${p.osm_id}`,
            name: p.display_name.split(',')[0],
            category: p.type || p.class || 'other',
            address: p.display_name,
            lat: parseFloat(p.lat),
            lon: parseFloat(p.lon),
            source: 'external',
            isCached: false
          }))
          // Avoid duplicates with DB results
          .filter(ext => !combinedResults.some(db => 
            db.name.toLowerCase() === ext.name.toLowerCase() || 
            (Math.abs(db.lat - ext.lat) < 0.0001 && Math.abs(db.lon - ext.lon) < 0.0001)
          ));

        combinedResults = [...combinedResults, ...externalResults];
      }

      setSuggestions(combinedResults);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleManualAdd = async () => {
    if (!manualPlace.name) {
      toast.error("Please enter a place name");
      return;
    }

    setIsSubmitting(true);
    try {
      const id = `user-${crypto.randomUUID()}`;
      const newPlace = {
        id,
        name: manualPlace.name,
        category: manualPlace.category,
        address: 'Added by user',
        lat: userCoords?.lat || 29.3909,
        lon: userCoords?.lng || 76.9635,
        source: 'user'
      };

      const { error } = await supabase.from('places').insert(newPlace);
      if (error) throw error;

      setSelectedPlace(newPlace as any);
      setIsAddingManual(false);
      setSearchQuery(manualPlace.name);
      toast.success("New place added!");
    } catch (err) {
      console.error('Manual add error:', err);
      toast.error("Failed to add place");
    } finally {
      setIsSubmitting(false);
    }
  };

  const debouncedSearch = useCallback(
    debounce((query: string) => searchPlaces(query), 600),
    []
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    setShowSuggestions(true);
    debouncedSearch(value);
  };

  const handleSelectPlace = async (place: any) => {
    setSelectedPlace({
      id: place.id,
      name: place.name,
      category: place.category,
      address: place.address,
      lat: place.lat,
      lon: place.lon
    });
    setSearchQuery(place.name);
    setShowSuggestions(false);

    // Cache the place if it's not already cached
    if (!place.isCached) {
      try {
        await supabase.from('places').upsert({
          id: place.id,
          name: place.name,
          category: place.category,
          address: place.address,
          lat: place.lat,
          lon: place.lon,
          source: 'external'
        });
      } catch (err) {
        console.error('Cache save error:', err);
      }
    }
  };

  const onDrop = (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File too large (max 5MB)");
        return;
      }
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1
  } as any);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Rate Limiting Check
    const lastPostTime = localStorage.getItem('last_post_time');
    if (lastPostTime) {
      const diff = Date.now() - parseInt(lastPostTime);
      if (diff < RATE_LIMIT_MS) {
        const remaining = Math.ceil((RATE_LIMIT_MS - diff) / 1000);
        toast.error(`Please wait ${remaining} seconds before sharing another confession.`);
        return;
      }
    }

    if (!isInPanipat) {
      toast.error("You must be in Panipat to confess!");
      return;
    }
    if (!selectedPlace) {
      toast.error("Please select a place first");
      return;
    }
    if (!contentText && !image) {
      toast.error("Please add some text or an image");
      return;
    }

    const lowerText = contentText.toLowerCase();
    if (PROFANITY_LIST.some(word => lowerText.includes(word))) {
      toast.error("Please keep it clean.");
      return;
    }

    setIsSubmitting(true);
    try {
      let imageUrl = '';
      if (image) {
        const formData = new FormData();
        formData.append('image', image);
        
        const response = await fetch(`https://api.imgbb.com/1/upload?key=07356e8ab2a65f9583058fdc8d5495d0`, {
          method: 'POST',
          body: formData
        });

        const data = await response.json();
        if (!data.success) throw new Error('ImgBB upload failed');
        
        imageUrl = data.data.url;
      }

      const { error } = await supabase
        .from('posts')
        .insert({
          place_id: selectedPlace.id,
          place_name: selectedPlace.name,
          category: selectedPlace.category || 'general',
          content_text: contentText,
          image_url: imageUrl,
        });

      if (error) throw error;

      // Update Rate Limit
      localStorage.setItem('last_post_time', Date.now().toString());

      toast.success("Confession shared anonymously!");
      navigate('/');
    } catch (err) {
      console.error('Submit error:', err);
      toast.error("Failed to share confession");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto glass p-5 sm:p-12 shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl -z-10" />
      
      <h2 className="text-2xl sm:text-4xl font-black mb-8 sm:mb-10 flex items-center gap-3 sm:gap-4 italic tracking-tighter overflow-hidden">
        <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
          <Shield size={20} className="sm:w-6 sm:h-6" />
        </div>
        <span className="truncate">Share <span className="text-blue-600">Confession</span></span>
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-8 sm:gap-10">
        {/* Place Selection Flow */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="block text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] sm:tracking-[0.3em] ml-1">Where did it happen?</label>
            <div className="flex items-center gap-1.5 text-[8px] font-black text-zinc-400 uppercase tracking-widest opacity-60">
              <Info size={10} />
              OpenStreetMap Powered
            </div>
          </div>
          
          {!selectedPlace ? (
            <div className="space-y-6 relative">
              {/* Perfect Search (Nominatim) */}
              <div className="space-y-4">
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500 group-focus-within:scale-110 transition-transform" size={20} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => setShowSuggestions(true)}
                    placeholder="Search school, hospital, or shop..."
                    className="glass-input w-full pl-12 pr-4 py-3 sm:py-4 font-bold text-base sm:text-lg placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                  />
                  {isSearching && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                      <Loader2 className="animate-spin text-blue-500" size={20} />
                    </div>
                  )}
                </div>

                {/* Suggestions Dropdown */}
                <AnimatePresence>
                  {showSuggestions && (searchQuery.length >= 2 || suggestions.length > 0) && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-50 w-full mt-2 glass rounded-2xl overflow-hidden shadow-2xl border border-white/10 max-h-[400px] overflow-y-auto"
                    >
                      {suggestions.map((place) => (
                        <button
                          key={place.id}
                          type="button"
                          onClick={() => handleSelectPlace(place)}
                          className="w-full p-4 text-left hover:bg-blue-600/10 flex items-center justify-between group transition-colors border-b border-white/5 last:border-0 min-w-0 overflow-hidden gap-4"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className={cn(
                              "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center",
                              place.source === 'preset' ? "bg-blue-600 text-white" : "bg-blue-500/10 text-blue-500"
                            )}>
                              {place.source === 'preset' ? <Shield size={16} /> : <MapPin size={16} />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-sm group-hover:text-blue-500 transition-colors flex items-center gap-2 min-w-0">
                                <span className="truncate">{place.name}</span>
                                {place.source === 'preset' && (
                                  <span className="flex-shrink-0 text-[8px] bg-blue-600 text-white px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">Verified</span>
                                )}
                              </div>
                              <div className="text-[10px] text-zinc-500 uppercase tracking-widest truncate">{place.address}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-[8px] font-black bg-zinc-800 text-zinc-400 px-2 py-1 rounded uppercase tracking-tighter">
                              {place.category}
                            </span>
                            <ChevronRight size={16} className="text-zinc-400 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </button>
                      ))}

                      {/* Add New Place Option */}
                      <button
                        type="button"
                        onClick={() => { setIsAddingManual(true); setShowSuggestions(false); }}
                        className="w-full p-5 text-left bg-blue-600/5 hover:bg-blue-600/10 flex items-center gap-4 transition-colors border-t border-blue-500/20"
                      >
                        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
                          <Plus size={20} />
                        </div>
                        <div>
                          <div className="font-black text-blue-500 uppercase tracking-widest text-xs">Don't see your place?</div>
                          <div className="text-sm font-bold">+ Add "{searchQuery || 'this place'}" manually</div>
                        </div>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Manual Add Form */}
                <AnimatePresence>
                  {isAddingManual && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="glass p-6 space-y-6 border-blue-500/30 bg-blue-500/5 overflow-hidden"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black uppercase tracking-widest text-blue-500">Add New Place</h3>
                        <button type="button" onClick={() => setIsAddingManual(false)} className="text-zinc-500 hover:text-white">
                          <X size={16} />
                        </button>
                      </div>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Place Name</label>
                          <input
                            type="text"
                            value={manualPlace.name}
                            onChange={(e) => setManualPlace({ ...manualPlace, name: e.target.value })}
                            placeholder="e.g. Little Angels School"
                            className="glass-input w-full"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Category</label>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {CATEGORIES.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setManualPlace({ ...manualPlace, category: cat.id })}
                                className={cn(
                                  "p-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all",
                                  manualPlace.category === cat.id
                                    ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/20"
                                    : "bg-white/5 border-white/10 text-zinc-500 hover:border-blue-500/30"
                                )}
                              >
                                {cat.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleManualAdd}
                          disabled={isSubmitting}
                          className="glass-button-primary w-full py-4 text-xs"
                        >
                          {isSubmitting ? <Loader2 className="animate-spin" /> : <Check size={16} />}
                          Confirm & Add Place
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <p className="text-[10px] text-zinc-500 italic ml-1">
                  * Search for a specific location to tag your confession. This is mandatory.
                </p>
              </div>
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass overflow-hidden border-white/5 bg-zinc-500/5 dark:bg-white/5 rounded-[32px]"
            >
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-xl shadow-blue-600/20">
                    <MapPin size={28} strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="font-black text-xl tracking-tight text-zinc-900 dark:text-white">{selectedPlace.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-blue-500 font-black uppercase tracking-widest">{selectedPlace.category}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                      <span className="text-[10px] text-zinc-500 font-medium">{selectedPlace.address}</span>
                    </div>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setSelectedPlace(null)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-red-500/10 text-red-500 rounded-xl transition-all hover:scale-110"
                >
                  <X size={20} />
                </button>
              </div>
              
              {/* Map Preview */}
              <div className="h-[200px] w-full relative">
                <MapContainer 
                  center={[selectedPlace.lat as any, selectedPlace.lon as any]} 
                  zoom={15} 
                  scrollWheelZoom={false}
                  className="h-full w-full z-0"
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  <Marker position={[selectedPlace.lat as any, selectedPlace.lon as any]} />
                  <MapUpdater center={[selectedPlace.lat as any, selectedPlace.lon as any]} />
                </MapContainer>
              </div>
            </motion.div>
          )}
        </div>

        {/* Text Content */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] sm:tracking-[0.3em]">The Confession</label>
            <span className="text-[10px] font-mono text-zinc-400 uppercase opacity-60">{contentText.length} / 500</span>
          </div>
          <textarea
            value={contentText}
            onChange={(e) => setContentText(e.target.value.slice(0, 500))}
            placeholder="Be honest, be anonymous..."
            className="glass-input w-full p-6 sm:p-8 min-h-[200px] sm:min-h-[240px] resize-none font-medium text-lg sm:text-xl leading-relaxed placeholder:text-zinc-400 dark:placeholder:text-zinc-600 rounded-[24px] sm:rounded-[32px] whitespace-pre-wrap break-words"
          />
        </div>

        {/* Image Upload */}
        <div className="space-y-4">
          <label className="block text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] ml-1">Proof (Optional)</label>
          {imagePreview ? (
            <div className="relative rounded-[32px] overflow-hidden aspect-video group shadow-2xl border border-white/10 select-none">
              <img 
                src={imagePreview} 
                alt="Preview" 
                className="w-full h-full object-cover pointer-events-none" 
                onContextMenu={(e) => e.preventDefault()}
              />
              <div 
                className="absolute inset-0 z-10" 
                onContextMenu={(e) => e.preventDefault()}
              />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              <button
                type="button"
                onClick={() => { setImage(null); setImagePreview(null); }}
                className="absolute top-4 right-4 p-3 bg-black/50 text-white rounded-2xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 backdrop-blur-md z-20"
              >
                <X size={20} />
              </button>
            </div>
          ) : (
            <div
              {...getRootProps()}
              className={cn(
                "border-2 border-dashed rounded-[32px] p-12 text-center cursor-pointer transition-all duration-500",
                isDragActive 
                  ? "bg-blue-500/10 border-blue-500 scale-[0.98]" 
                  : "border-white/10 hover:bg-white/5 dark:hover:bg-black/5 hover:border-blue-500/30"
              )}
            >
              <input {...getInputProps()} />
              <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500 mx-auto mb-4">
                <Camera size={32} />
              </div>
              <p className="text-sm font-black text-zinc-500 uppercase tracking-widest">Drop image to upload</p>
              <p className="text-[10px] text-zinc-400 mt-2 uppercase tracking-[0.2em]">Max 5MB • JPG, PNG, WEBP</p>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="glass-button-primary w-full py-5 text-lg uppercase tracking-[0.2em] shadow-2xl shadow-blue-600/30"
        >
          {isSubmitting ? <Loader2 className="animate-spin" /> : <Send size={22} />}
          {isSubmitting ? "Sharing..." : "Confess Anonymously"}
        </button>
      </form>
    </div>
  );
}
