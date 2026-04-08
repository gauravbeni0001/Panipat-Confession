import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'sonner';
import { ThemeProvider } from './components/ThemeProvider';
import { LocationProvider } from './components/LocationProvider';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { PlaceFeed } from './pages/PlaceFeed';
import { PostDetail } from './pages/PostDetail';
import { CreatePost } from './components/CreatePost';

export default function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <LocationProvider>
          <Router>
            <Layout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/post" element={<CreatePost />} />
                <Route path="/panipat/:placeName" element={<PlaceFeed />} />
                <Route path="/post/:postId" element={<PostDetail />} />
              </Routes>
            </Layout>
            <Toaster position="top-center" richColors />
          </Router>
        </LocationProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}
