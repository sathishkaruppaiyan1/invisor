import React from 'react';
import { Box } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { supabase } from '../lib/supabase';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const user = data.user;
      const session = data.session;
      if (!user || !session) throw new Error('Failed to create session');

      setAuth(
        {
          id: user.id,
          email: user.email || email,
          name: (user.user_metadata?.name as string) || (user.email || email),
          role: (user.user_metadata?.role as string) || 'STAFF',
        },
        session.access_token
      );
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary/20 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-2xl p-8 space-y-8 animate-in zoom-in-95 duration-500">
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <Box className="text-primary-foreground" size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mt-4">Welcome to Invisor</h1>
          <p className="text-sm text-muted-foreground">Sign in to manage your inventory</p>
        </div>

        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium px-1">Email Address</label>
            <input
              type="email"
              placeholder="admin@invisor.co"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium px-1">Password</label>
            <input
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <button
            disabled={isLoading}
            className="w-full bg-primary text-primary-foreground font-semibold py-4 rounded-xl shadow-lg shadow-primary/20 hover:opacity-90 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-muted-foreground pt-4">
          Need help? <a href="#" className="text-primary hover:underline">Contact system architect</a>
        </p>
      </div>
    </div>
  );
};

export default Login;
