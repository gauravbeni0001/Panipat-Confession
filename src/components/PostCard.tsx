import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ThumbsUp, Laugh, AlertCircle, Flag, Clock, MapPin, Share2, TrendingUp } from 'lucide-react';
import { cn, formatDate, getRemainingDays } from '@/src/lib/utils';
import { supabase, getSessionId } from '@/src/lib/supabase';
import { toast } from 'sonner';

interface Post {
  id: string;
  place_id: string;
  place_name: string;
  content_text: string;
  image_url: string;
  created_at: string;
  expires_at: string;
  likes_count: number;
  funny_count: number;
  shocked_count: number;
}

export function PostCard(props: any) {
  const { post } = props;
  const [likes, setLikes] = useState(post.likes_count);
  const [hasLiked, setHasLiked] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleLike = async () => {
    if (hasLiked) return;
    const sessionId = getSessionId();
    try {
      const { error } = await supabase
        .from('reactions')
        .insert({ post_id: post.id, type: 'like', session_id: sessionId });

      if (error) {
        if (error.code === '23505') {
          toast.error("Already liked!");
        } else {
          throw error;
        }
        return;
      }

      setLikes(prev => prev + 1);
      setHasLiked(true);
      toast.success("Liked!");
    } catch (err) {
      console.error('Like error:', err);
      toast.error("Failed to like");
    }
  };

  const handleReport = async () => {
    const sessionId = getSessionId();
    try {
      const { error } = await supabase
        .from('reports')
        .insert({ post_id: post.id, session_id: sessionId, reason: 'User reported' });

      if (error) throw error;
      toast.success("Post reported.");
    } catch (err) {
      console.error('Report error:', err);
      toast.error("Failed to report");
    }
  };

  const remainingDays = getRemainingDays(post.expires_at);
  const timeAgo = formatDate(post.created_at);
  const isLongText = post.content_text?.length > 280;
  const displayedText = isExpanded ? post.content_text : post.content_text?.slice(0, 280);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="glass-card overflow-hidden mb-6 relative group border-white/10 shadow-xl"
      style={{
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Header Section */}
      <div className="p-4 sm:p-6 flex items-center justify-between gap-4 overflow-hidden">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
            <MapPin size={20} className="sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-base sm:text-xl leading-tight text-zinc-900 dark:text-zinc-100 font-display tracking-tight line-clamp-2">
              {post.place_name}
            </h3>
            <p className="text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-[0.2em] opacity-70 truncate">
              Panipat, Haryana
            </p>
          </div>
        </div>
        <div className="flex-shrink-0">
          <span className="text-[9px] sm:text-[10px] font-black bg-gradient-to-r from-blue-600 to-blue-500 text-white px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl uppercase tracking-widest shadow-lg shadow-blue-500/20">
            {post.category}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-4 sm:space-y-6 overflow-hidden">
        {post.content_text && (
          <div className="space-y-3">
            <p className="text-zinc-800 dark:text-zinc-100 text-base sm:text-lg leading-relaxed font-medium tracking-tight break-words whitespace-pre-wrap">
              {displayedText}
              {!isExpanded && isLongText && "..."}
            </p>
            {isLongText && (
              <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-blue-600 dark:text-blue-400 text-xs sm:text-sm font-black uppercase tracking-widest hover:underline transition-all"
              >
                {isExpanded ? "Show less" : "Read more"}
              </button>
            )}
          </div>
        )}
        
        {post.image_url && (
          <div className="relative rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 aspect-video shadow-lg group/img select-none border border-white/5">
            <img 
              src={post.image_url} 
              alt={post.place_name} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105 pointer-events-none"
              referrerPolicy="no-referrer"
              onContextMenu={(e) => e.preventDefault()}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-300" />
          </div>
        )}

        {/* Metadata Strip */}
        <div className="flex items-center gap-4 pt-2">
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-400 opacity-60">
            <Clock size={12} />
            <span>Expires in {remainingDays}D</span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-zinc-500 dark:text-zinc-400 opacity-60">
            <TrendingUp size={12} />
            <span>Posted {timeAgo}</span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-3 sm:px-6 py-4 bg-white/5 dark:bg-white/5 border-t border-white/10 flex items-center justify-between gap-2 overflow-hidden">
        <div className="flex items-center gap-1.5 sm:gap-3 flex-1 min-w-0">
          <motion.button 
            whileTap={{ scale: 1.05 }}
            onClick={handleLike}
            className={cn(
              "flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 h-10 sm:h-11 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 flex-1 min-w-0",
              hasLiked 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30" 
                : "bg-white/10 dark:bg-white/10 hover:bg-white/20 text-zinc-600 dark:text-zinc-300"
            )}
          >
            <ThumbsUp size={16} className={cn("sm:w-[18px] sm:h-[18px] flex-shrink-0", hasLiked && "fill-current")} />
            <span className="truncate">{likes}</span>
          </motion.button>
          
          <motion.button 
            whileTap={{ scale: 1.05 }}
            onClick={() => {
              navigator.clipboard.writeText(`${window.location.origin}/panipat/${encodeURIComponent(post.place_name)}`);
              toast.success("Link copied!");
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 flex-shrink-0 flex items-center justify-center rounded-full bg-white/10 dark:bg-white/10 hover:bg-white/20 text-zinc-600 dark:text-zinc-300 transition-all"
          >
            <Share2 size={16} className="sm:w-[18px] sm:h-[18px]" />
          </motion.button>
        </div>

        <motion.button 
          whileTap={{ scale: 1.05 }}
          onClick={handleReport}
          className="flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-10 sm:h-11 rounded-full text-[9px] sm:text-xs font-bold uppercase tracking-wider text-zinc-500 hover:text-red-500 hover:bg-red-500/10 transition-all flex-1 min-w-0"
        >
          <Flag size={14} className="sm:w-[16px] sm:h-[16px] flex-shrink-0" />
          <span className="hidden xs:inline sm:inline truncate">Report</span>
        </motion.button>
      </div>
    </motion.div>
  );
}

function ReactionButton({ icon, count, active, onClick, color }: { icon: React.ReactNode, count: number, active?: boolean, onClick: () => void, color: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all",
        active ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100" : "text-zinc-500",
        color
      )}
    >
      {icon}
      <span>{count}</span>
    </button>
  );
}
