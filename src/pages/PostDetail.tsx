import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/src/lib/supabase';
import { PostCard } from '@/src/components/PostCard';
import { Loader2, ChevronLeft, AlertCircle } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

export function PostDetail() {
  const { postId } = useParams<{ postId: string }>();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('posts')
          .select('*')
          .eq('id', postId)
          .single();

        if (error) throw error;
        setPost(data);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [postId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-6">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <p className="text-zinc-500 font-black uppercase tracking-widest text-[10px]">Fetching confession...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center py-24 space-y-8 glass p-12">
        <AlertCircle size={64} className="mx-auto text-red-400" />
        <div className="space-y-2">
          <h2 className="text-3xl font-black italic tracking-tighter">Confession not found</h2>
          <p className="text-zinc-500">This experience might have expired or been removed.</p>
        </div>
        <Link to="/" className="glass-button-secondary inline-flex">Back to Feed</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Helmet>
        <title>{post.place_name} Experience | Panipat Confessions</title>
        <meta name="description" content={post.content_text?.substring(0, 160) || `Anonymous experience at ${post.place_name} in Panipat.`} />
        <meta property="og:title" content={`Confession about ${post.place_name} | Panipat Confessions`} />
        <meta property="og:description" content={post.content_text?.substring(0, 160)} />
        {post.image_url && <meta property="og:image" content={post.image_url} />}
      </Helmet>

      <Link to="/" className="inline-flex items-center gap-3 text-zinc-500 hover:text-blue-600 transition-all font-black uppercase tracking-widest text-[10px] glass px-4 py-2">
        <ChevronLeft size={16} /> Back to Feed
      </Link>

      <PostCard post={post} />
    </div>
  );
}
