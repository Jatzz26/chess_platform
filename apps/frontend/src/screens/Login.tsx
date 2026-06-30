import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useRecoilState } from 'recoil';
import { userAtom } from '@repo/store/userAtom';
import BackgroundSvg from '../components/BackgroundSvg';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Sparkles,
  Gamepad2,
  Shuffle,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';

const BACKEND_URL =
  import.meta.env.VITE_APP_BACKEND_URL ?? 'http://localhost:8080';

const Login = () => {
  const navigate = useNavigate();
  const [_, setUser] = useRecoilState(userAtom);
  const [activeTab, setActiveTab] = useState<'login' | 'signup' | 'guest'>('login');

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [guestUsername, setGuestUsername] = useState('');
  const [selectedBadge, setSelectedBadge] = useState(0);
  const [error, setError] = useState('');
  
  // Interaction states
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  // Helper to generate chess usernames
  const generateRandomUsername = () => {
    const adjectives = [
      'Grand', 'Clever', 'Blitz', 'Shadow', 'Royal', 'Mystic', 'Cosmic', 'Stealthy', 'Quantum', 
      'Golden', 'Swift', 'Tactical', 'Silent', 'Dynamic', 'Noble', 'Iron', 'Cunning', 'Ethereal', 
      'Sovereign', 'Fearless', 'Nimble'
    ];
    const nouns = [
      'Bishop', 'Rook', 'Knight', 'Pawn', 'Gambit', 'King', 'Queen', 'Checkmate', 'Grandmaster', 
      'Endgame', 'Castler', 'Fianchetto', 'Tactician', 'Pincer', 'Stalemate', 'Rank', 'File', 
      'Tempo', 'PassedPawn', 'Zugzwang', 'Squeeze'
    ];
    const randomAdj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
    const randomNum = Math.floor(Math.random() * 900) + 100; // 100-999
    return `${randomAdj}${randomNoun}${randomNum}`;
  };

  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-gray-700', width: 'w-0' };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 2) return { score, label: 'Weak', color: 'bg-red-500', width: 'w-1/3' };
    if (score <= 4) return { score, label: 'Medium', color: 'bg-yellow-500', width: 'w-2/3' };
    return { score, label: 'Strong', color: 'bg-green-500', width: 'w-full' };
  };

  const isEmailValid = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const getErrorMessage = (err: any) => {
    if (err?.message === 'Failed to fetch' || err?.message?.includes('fetch')) {
      return 'Unable to reach the server. Please check your internet connection or verify if the backend server is running.';
    }
    return err?.message || 'An unexpected error occurred';
  };

  const loginAsGuest = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${BACKEND_URL}/auth/guest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          name: guestUsername || undefined,
        }),
      });
      const user = await response.json();
      if (!response.ok) {
        throw new Error(user.message || 'Guest login failed');
      }
      setUser(user);
      navigate('/game/random');
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = activeTab === 'login' ? '/auth/login' : '/auth/signup';
    const body = activeTab === 'login' ? { email, password } : { email, password, name };

    try {
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      setUser(data);
      navigate('/game/random');
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bgMain text-textMain flex items-center justify-center p-4 md:p-8 overflow-hidden relative select-none">
      {/* Dynamic line background */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <BackgroundSvg />
      </div>

      {/* Radial glows */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-green-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-5xl bg-[#1d1b19]/75 border border-[#3e3a38]/80 backdrop-blur-xl rounded-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row relative z-10 animate-fade-in">
        
        {/* Left column (Branding & info - hidden on mobile) */}
        <div className="md:w-1/2 hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-[#23211f] to-[#121110] border-r border-[#3e3a38]/40 relative overflow-hidden">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-green-600/5 rounded-full blur-3xl pointer-events-none" />

          {/* Logo */}
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">100xchess</span>
          </div>

          {/* Slogan & list */}
          <div className="space-y-8 my-auto relative z-10">
            <h2 className="text-3xl font-extrabold text-white leading-tight">
              Experience Chess Like <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-500">
                Never Before
              </span>
            </h2>

            <div className="space-y-4">
              {[
                { title: 'Real-Time Matchmaking', desc: 'Instantly play with players around the globe.', icon: Sparkles },
                { title: 'Interactive Board themes', desc: 'Personalize board graphics, sound, and clocks.', icon: ShieldCheck },
                { title: 'Play Instantly', desc: 'Create a temporary guest profile and start immediately.', icon: Shuffle },
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 p-3 rounded-xl hover:bg-white/5 transition-all duration-300 group">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/25 group-hover:bg-emerald-500/20 transition-colors">
                    <item.icon className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white text-sm">{item.title}</h3>
                    <p className="text-gray-400 text-xs mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chess Quote */}
          <div className="border-t border-[#3e3a38]/60 pt-6 relative z-10">
            <p className="text-sm italic text-gray-400">
              "Every chess master was once a beginner."
            </p>
            <p className="text-xs text-emerald-500 font-semibold mt-1">— Irving Chernev</p>
          </div>
        </div>

        {/* Right column (Auth operations) */}
        <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-transparent">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              {activeTab === 'login' && 'Welcome Back'}
              {activeTab === 'signup' && 'Create Account'}
              {activeTab === 'guest' && 'Quick Play'}
            </h2>
            <p className="text-gray-400 text-sm mt-1.5">
              {activeTab === 'login' && 'Log in to start matching & climbing the ranks'}
              {activeTab === 'signup' && 'Register your profile to track lifetime rating'}
              {activeTab === 'guest' && 'Set a temporary moniker & hop straight into matching'}
            </p>
          </div>

          {/* Tabs */}
          <div className="flex bg-[#121110] p-1 rounded-xl mb-8 border border-[#3e3a38] relative">
            <button
              onClick={() => { setActiveTab('login'); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 relative z-10 ${
                activeTab === 'login' ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeTab === 'login' && (
                <span className="absolute inset-0 bg-[#282624] rounded-lg -z-10 border border-[#4e4945]/40" />
              )}
              Login
            </button>
            <button
              onClick={() => { setActiveTab('signup'); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 relative z-10 ${
                activeTab === 'signup' ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeTab === 'signup' && (
                <span className="absolute inset-0 bg-[#282624] rounded-lg -z-10 border border-[#4e4945]/40" />
              )}
              Sign Up
            </button>
            <button
              onClick={() => { setActiveTab('guest'); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 relative z-10 ${
                activeTab === 'guest' ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeTab === 'guest' && (
                <span className="absolute inset-0 bg-[#282624] rounded-lg -z-10 border border-[#4e4945]/40" />
              )}
              Guest Play
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="flex items-center gap-3 bg-red-950/40 border border-red-900/60 rounded-lg p-3.5 text-red-200 text-sm mb-6 animate-pulse">
              <AlertTriangle className="w-5 h-5 shrink-0 text-red-400" />
              <span className="flex-1 font-medium">{error}</span>
              <button
                type="button"
                onClick={() => setError('')}
                className="text-red-400 hover:text-red-200 font-bold px-1 transition-colors text-base"
              >
                &times;
              </button>
            </div>
          )}

          {/* Credentials Auth Form */}
          {activeTab !== 'guest' && (
            <form className="flex flex-col w-full" onSubmit={handleAuth}>
              {activeTab === 'signup' && (
                <div className="relative mb-4">
                  <User className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-[#121110] border border-[#3e3a38] text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/80 focus:ring-2 focus:ring-emerald-500/10 transition-all font-medium text-sm"
                    required
                  />
                </div>
              )}

              <div className="relative mb-4">
                <Mail className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-500" />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailTouched(true);
                  }}
                  className={`w-full pl-11 pr-4 py-3 rounded-lg bg-[#121110] border text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all font-medium text-sm ${
                    emailTouched && email && !isEmailValid(email)
                      ? 'border-red-500/60 focus:border-red-500/80'
                      : 'border-[#3e3a38] focus:border-emerald-500/80'
                  }`}
                  required
                />
                {emailTouched && email && !isEmailValid(email) && (
                  <span className="text-red-400 text-xs mt-1 block pl-1">Please enter a valid email address.</span>
                )}
              </div>

              <div className="relative mb-4">
                <Lock className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 rounded-lg bg-[#121110] border border-[#3e3a38] text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/80 focus:ring-2 focus:ring-emerald-500/10 transition-all font-medium text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-gray-500 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {/* Password strength meter */}
              {activeTab === 'signup' && password && (
                <div className="mb-6">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="text-gray-400">Password Strength:</span>
                    <span className={`font-bold ${
                      getPasswordStrength(password).score <= 2 ? 'text-red-400' :
                      getPasswordStrength(password).score <= 4 ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                      {getPasswordStrength(password).label}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPasswordStrength(password).color} transition-all duration-300 ${getPasswordStrength(password).width}`}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || (activeTab === 'signup' && getPasswordStrength(password).score <= 1) || !!(email && !isEmailValid(email))}
                className="bg-gradient-to-r from-emerald-500 to-green-600 text-white py-3.5 rounded-lg hover:from-emerald-400 hover:to-green-500 transition-all duration-300 w-full font-bold shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mb-4"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {activeTab === 'login' ? 'Login' : 'Create Account'}
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Guest Auth Section */}
          {activeTab === 'guest' && (
            <div className="flex flex-col w-full">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Guest Nickname</span>
              <div className="flex gap-2 mb-6">
                <div className="relative flex-1">
                  <User className="absolute left-3.5 top-3.5 w-5 h-5 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Guest Username (Optional)"
                    value={guestUsername}
                    onChange={(e) => setGuestUsername(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-lg bg-[#121110] border border-[#3e3a38] text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/80 focus:ring-2 focus:ring-emerald-500/10 transition-all font-medium text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGuestUsername(generateRandomUsername())}
                  className="px-4 py-3 rounded-lg bg-[#282624] border border-[#3e3a38] text-white hover:bg-[#34312e] hover:border-gray-500 transition-all flex items-center justify-center gap-2 font-medium shrink-0"
                  title="Generate Random Username"
                >
                  <Shuffle className="w-5 h-5 text-emerald-400" />
                  <span className="hidden sm:inline text-sm">Randomize</span>
                </button>
              </div>

              {/* Guest Profile Badges */}
              <div className="mb-8">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-3">Select Player Badge</span>
                <div className="flex gap-3 justify-center">
                  {['bg-red-500/80', 'bg-blue-500/80', 'bg-emerald-500/80', 'bg-amber-500/80', 'bg-purple-500/80'].map((color, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedBadge(idx)}
                      className={`w-9 h-9 rounded-full ${color} border-2 transition-all transform hover:scale-110 ${
                        selectedBadge === idx ? 'border-white scale-105 shadow-md shadow-white/10' : 'border-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                onClick={loginAsGuest}
                disabled={loading}
                className="bg-gradient-to-r from-emerald-500 to-green-600 text-white py-3.5 rounded-lg hover:from-emerald-400 hover:to-green-500 transition-all duration-300 w-full font-bold shadow-[0_0_20px_rgba(16,185,129,0.2)] flex items-center justify-center gap-2 hover:shadow-[0_0_25px_rgba(16,185,129,0.3)] disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Play as Guest <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Login;
