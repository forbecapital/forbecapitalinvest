import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { WithdrawModal } from './WithdrawModal';
import { TawkSupport } from './TawkSupport';
import {
  ShieldCheck,
  Wallet,
  TrendingUp,
  Clock,
  ArrowRight,
  Copy,
  Check,
  LogOut,
  LayoutDashboard,
  Layers,
  Menu,
  X,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ChevronRight,
  Sparkles,
  Lock,
  Mail,
  User as UserIcon,
  Info,
  DollarSign,
  Calendar,
  Hash,
  MessageCircle,
} from 'lucide-react';

// ============================================================================
// ENVIRONMENT CONFIGURATION & CONSTANTS
// ============================================================================

const getEnv = (key, fallback = '') => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key];
    }
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch {
    // ignore env lookup errors in sandboxed previews
  }
  return fallback;
};

const SUPABASE_URL = getEnv('VITE_SUPABASE_URL', '');
const SUPABASE_ANON_KEY = getEnv('VITE_SUPABASE_ANON_KEY', '');
const USDC_WALLET_ADDRESS = getEnv(
  'VITE_USDC_WALLET_ADDRESS',
  '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
);
const USDC_NETWORK = getEnv('VITE_USDC_NETWORK', 'ERC-20 / Base');
const TAWK_PROPERTY_ID = getEnv('VITE_TAWK_PROPERTY_ID', '');
const TAWK_WIDGET_ID = getEnv('VITE_TAWK_WIDGET_ID', '');

const IS_SUPABASE_CONFIGURED =
  Boolean(SUPABASE_URL) &&
  Boolean(SUPABASE_ANON_KEY) &&
  SUPABASE_URL.startsWith('http');

const STORAGE_KEYS = {
  USERS: 'veltrix_demo_users',
  SESSION: 'veltrix_demo_session',
  DEPOSITS: 'veltrix_demo_deposits',
  WITHDRAWALS: 'forbe_withdrawals',
};

const DEFAULT_PLANS = [
  {
    id: 'starter',
    name: 'Starter Plan',
    min_amount: 250,
    max_amount: 999,
    roi_percent: 300,
    duration_days: 7,
    description:
      'Ideal for first-time crypto investors testing automated USDC yield strategies with fast 7-day cycles.',
    badge: 'Beginner',
  },
  {
    id: 'growth',
    name: 'Growth Plan',
    min_amount: 1000,
    max_amount: 4999,
    roi_percent: 500,
    duration_days: 14,
    description:
      'Balanced risk-reward allocation across vetted DeFi liquidity pools for steady bi-weekly returns.',
    badge: 'Most Popular',
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    min_amount: 5000,
    max_amount: 19999,
    roi_percent: 700,
    duration_days: 30,
    description:
      'Institutional-grade multi-chain yield routing with priority verification and higher monthly APY.',
    badge: 'High Yield',
  },
  {
    id: 'vip',
    name: 'VIP Plan',
    min_amount: 20000,
    max_amount: 100000,
    roi_percent: 1000,
    duration_days: 45,
    description:
      'Dedicated treasury management strategy designed for high-net-worth portfolios seeking maximum compounding.',
    badge: 'Exclusive',
  },
];

// ============================================================================
// UTILITY FUNCTIONS & DEMO STORAGE HELPERS
// ============================================================================

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

const formatDate = (iso) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
};

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
};

const supabaseFetch = async (path, { method = 'GET', body, token } = {}) => {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg =
      (data && (data.msg || data.message || data.error_description || data.error)) ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
};

const ensureDemoSeed = () => {
  const users = readStorage(STORAGE_KEYS.USERS, []);
  if (users.length === 0) {
    const demoUser = {
      id: 'demo-user-001',
      full_name: 'Alex Rivera',
      email: 'demo@veltrix.app',
      password: 'password123',
      balance: 2500.0,
      total_profit: 375.0,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
    };
    writeStorage(STORAGE_KEYS.USERS, [demoUser]);
  }
  const deposits = readStorage(STORAGE_KEYS.DEPOSITS, []);
  if (deposits.length === 0) {
    writeStorage(STORAGE_KEYS.DEPOSITS, [
      {
        id: 'dep-seed-1',
        user_id: 'demo-user-001',
        plan_id: 'growth',
        plan_name: 'Growth Plan',
        amount: 2500,
        tx_hash: '0x9a4f8b2e...71c4d9',
        status: 'confirmed',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
      },
      {
        id: 'dep-seed-2',
        user_id: 'demo-user-001',
        plan_id: 'starter',
        plan_name: 'Starter Plan',
        amount: 450,
        tx_hash: '0x3c1d7e0a...88b2f1',
        status: 'pending',
        created_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
      },
    ]);
  }
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [route, setRoute] = useState('login');
  const [selectedPlanId, setSelectedPlanId] = useState(null);

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawals, setWithdrawals] = useState([]);
  const [tawkApi, setTawkApi] = useState(null);

  const [user, setUser] = useState(null);
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [deposits, setDeposits] = useState([]);
  const [authReady, setAuthReady] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback(
    (targetRoute, planId = null) => {
      const protectedRoutes = ['dashboard', 'plans', 'deposit'];
      if (protectedRoutes.includes(targetRoute) && !user) {
        setRoute('login');
        return;
      }
      if (targetRoute === 'deposit' && planId) {
        setSelectedPlanId(planId);
      }
      setRoute(targetRoute);
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  useEffect(() => {
    ensureDemoSeed();
    const savedSession = readStorage(STORAGE_KEYS.SESSION, null);
    if (savedSession && savedSession.user) {
      setUser(savedSession.user);
      setRoute('dashboard');
    }
    setAuthReady(true);
  }, []);

  useEffect(() => {
    if (!user) {
      setDeposits([]);
      setWithdrawals([]);
      return;
    }
    const loadData = async () => {
      if (IS_SUPABASE_CONFIGURED && user.access_token) {
        try {
          const remotePlans = await supabaseFetch('/rest/v1/plans?select=*', {
            token: user.access_token,
          });
          if (Array.isArray(remotePlans) && remotePlans.length > 0) {
            setPlans(remotePlans);
          }
          const remoteDeposits = await supabaseFetch(
            `/rest/v1/deposits?user_id=eq.${user.id}&order=created_at.desc`,
            { token: user.access_token }
          );
          if (Array.isArray(remoteDeposits)) {
            setDeposits(remoteDeposits);
          }
          try {
            const remoteWithdrawals = await supabaseFetch(
              `/rest/v1/withdrawals?user_id=eq.${user.id}&order=created_at.desc`,
              { token: user.access_token }
            );
            if (Array.isArray(remoteWithdrawals)) {
              setWithdrawals(remoteWithdrawals);
            }
          } catch {
            // ignore if withdrawals table is not created yet
          }
          return;
        } catch (err) {
          console.warn('Falling back to demo data:', err.message);
        }
      }

      const allDeposits = readStorage(STORAGE_KEYS.DEPOSITS, []);
      const userDeposits = allDeposits
        .filter((d) => d.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setDeposits(userDeposits);

      const allWithdrawals = readStorage(STORAGE_KEYS.WITHDRAWALS, []);
      const userWithdrawals = allWithdrawals
        .filter((w) => w.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setWithdrawals(userWithdrawals);
    };
    loadData();
  }, [user]);

  const stats = useMemo(() => {
    const confirmedDeposits = deposits.filter((d) => d.status === 'confirmed');
    const pendingDeposits = deposits.filter((d) => d.status === 'pending');

    const confirmedSum = confirmedDeposits.reduce((s, d) => s + Number(d.amount || 0), 0);
    const pendingSum = pendingDeposits.reduce((s, d) => s + Number(d.amount || 0), 0);

    const computedProfit = confirmedDeposits.reduce((sum, d) => {
      const plan = plans.find((p) => p.id === d.plan_id);
      const roi = plan ? Number(plan.roi_percent) : 10;
      return sum + (Number(d.amount) * roi) / 100;
    }, 0);

    // Deduct all non-rejected withdrawals (rejected ones are automatically refunded)
    const withdrawnSum = withdrawals
      .filter((w) => w.status !== 'rejected')
      .reduce((s, w) => s + Number(w.amount || 0), 0);

    const baseBalance = Math.max(Number(user?.balance || 0), confirmedSum);
    const totalProfit = Math.max(Number(user?.total_profit || 0), computedProfit);
    const totalBalance = Math.max(0, baseBalance + totalProfit - withdrawnSum);

    return {
      totalBalance,
      activeInvestments: confirmedSum,
      activeCount: confirmedDeposits.length,
      totalProfit,
      pendingAmount: pendingSum,
      pendingCount: pendingDeposits.length,
      withdrawnAmount: withdrawnSum,
    };
  }, [deposits, withdrawals, plans, user]);

  // Block opening the withdrawal modal when balance is zero
  const handleOpenWithdraw = useCallback(() => {
    if (stats.totalBalance <= 0) {
      showToast('Insufficient fund: your available balance is $0.00.', 'error');
      return;
    }
    setWithdrawOpen(true);
  }, [stats.totalBalance, showToast]);

  const handleOpenSupport = useCallback(() => {
    if (!TAWK_PROPERTY_ID || !TAWK_WIDGET_ID) {
      showToast('Live support is not configured yet.', 'info');
      return;
    }
    if (tawkApi?.toggle) {
      tawkApi.toggle();
      return;
    }
    window.Tawk_API?.toggle?.();
  }, [tawkApi, showToast]);

  const handleRegister = async ({ fullName, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (IS_SUPABASE_CONFIGURED) {
      const data = await supabaseFetch('/auth/v1/signup', {
        method: 'POST',
        body: {
          email: cleanEmail,
          password,
          data: { full_name: fullName.trim() },
        },
      });
      const newUser = {
        id: data.user?.id || `sb-${Date.now()}`,
        full_name: fullName.trim(),
        email: cleanEmail,
        balance: 0,
        total_profit: 0,
        access_token: data.access_token || null,
      };
      writeStorage(STORAGE_KEYS.SESSION, { user: newUser });
      setUser(newUser);
      setRoute('dashboard');
      showToast('Account created successfully! Welcome to Forbe Capital Investment.');
      return;
    }

    const users = readStorage(STORAGE_KEYS.USERS, []);
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const newUser = {
      id: `demo-${Date.now()}`,
      full_name: fullName.trim(),
      email: cleanEmail,
      password,
      balance: 0,
      total_profit: 0,
      created_at: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.USERS, [...users, newUser]);
    const sessionUser = { ...newUser };
    delete sessionUser.password;
    writeStorage(STORAGE_KEYS.SESSION, { user: sessionUser });
    setUser(sessionUser);
    setRoute('dashboard');
    showToast('Welcome aboard! Your account is ready.');
  };

  const handleLogin = async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (IS_SUPABASE_CONFIGURED) {
      const data = await supabaseFetch('/auth/v1/token?grant_type=password', {
        method: 'POST',
        body: { email: cleanEmail, password },
      });
      const sessionUser = {
        id: data.user.id,
        full_name: data.user.user_metadata?.full_name || 'Investor',
        email: data.user.email,
        balance: 0,
        total_profit: 0,
        access_token: data.access_token,
      };
      writeStorage(STORAGE_KEYS.SESSION, { user: sessionUser });
      setUser(sessionUser);
      setRoute('dashboard');
      showToast(`Welcome back, ${sessionUser.full_name}!`);
      return;
    }

    const users = readStorage(STORAGE_KEYS.USERS, []);
    const found = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );
    if (!found) {
      throw new Error('Invalid email or password. Try demo@veltrix.app / password123');
    }
    const sessionUser = { ...found };
    delete sessionUser.password;
    writeStorage(STORAGE_KEYS.SESSION, { user: sessionUser });
    setUser(sessionUser);
    setRoute('dashboard');
    showToast(`Welcome back, ${sessionUser.full_name}!`);
  };

  const handleLogout = () => {
    writeStorage(STORAGE_KEYS.SESSION, null);
    setUser(null);
    setDeposits([]);
    setWithdrawals([]);
    setWithdrawOpen(false);
    setRoute('login');
    showToast('You have been logged out safely.', 'info');
  };

  const handleCreateDeposit = async ({ plan, amount, txHash }) => {
    const newDeposit = {
      id: `dep-${Date.now()}`,
      user_id: user.id,
      plan_id: plan.id,
      plan_name: plan.name,
      amount: Number(amount),
      tx_hash: txHash.trim() || 'Pending verification',
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    if (IS_SUPABASE_CONFIGURED && user.access_token) {
      await supabaseFetch('/rest/v1/deposits', {
        method: 'POST',
        token: user.access_token,
        body: {
          user_id: user.id,
          plan_id: plan.id,
          plan_name: plan.name,
          amount: Number(amount),
          tx_hash: txHash.trim() || null,
          status: 'pending',
        },
      });
    }

    const allDeposits = readStorage(STORAGE_KEYS.DEPOSITS, []);
    writeStorage(STORAGE_KEYS.DEPOSITS, [newDeposit, ...allDeposits]);
    setDeposits((prev) => [newDeposit, ...prev]);

    setRoute('dashboard');
    showToast(
      `Deposit of ${formatCurrency(amount)} for ${plan.name} submitted for verification!`
    );
  };

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || plans[0],
    [plans, selectedPlanId]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
      {!IS_SUPABASE_CONFIGURED && !demoBannerDismissed && (
        <div className="bg-slate-900/95 border-b border-slate-800 px-4 py-2 text-xs text-slate-300 sticky top-0 z-40 backdrop-blur">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300 border border-amber-500/30">
                <Sparkles className="w-3 h-3" /> Demo Mode
              </span>
              <span className="text-slate-400">
                Running locally with <code className="text-slate-200">localStorage</code> fallback. Connect Supabase env vars to go live.
              </span>
            </div>
            <button
              onClick={() => setDemoBannerDismissed(true)}
              className="text-slate-500 hover:text-slate-300"
              aria-label="Dismiss banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {!user || route === 'login' || route === 'register' ? (
        <div className="min-h-screen flex flex-col">
          <header className="px-6 py-5 max-w-7xl w-full mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <ShieldCheck className="w-5 h-5 text-slate-950" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                Forbe<span className="text-emerald-400">Capital</span>
              </span>
            </div>
          </header>

          <main className="flex-1 flex items-center justify-center px-4 py-8">
            {route === 'register' ? (
              <RegisterPage
                onRegister={handleRegister}
                onSwitchToLogin={() => setRoute('login')}
              />
            ) : (
              <LoginPage
                onLogin={handleLogin}
                onSwitchToRegister={() => setRoute('register')}
                showToast={showToast}
              />
            )}
          </main>

          <footer className="py-6 text-center text-xs text-slate-500">
            Forbe Capital &bull; Ready for Cloudflare Pages &amp; Supabase Free Tier
          </footer>
        </div>
      ) : (
        <div className="flex min-h-screen">
          <aside className="hidden lg:flex flex-col w-64 bg-[#0F172A] border-r border-slate-800/80 shrink-0 sticky top-0 h-screen">
            <div className="p-6 flex items-center gap-2.5 border-b border-slate-800/80">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <ShieldCheck className="w-5 h-5 text-slate-950" />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight text-white leading-none">
                  Forbe<span className="text-emerald-400">Capital</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">USDC Yield Platform</div>
              </div>
            </div>

            <nav className="flex-1 p-4 space-y-1.5">
              <NavItem
                icon={LayoutDashboard}
                label="Dashboard"
                active={route === 'dashboard'}
                onClick={() => navigate('dashboard')}
              />
              <NavItem
                icon={Layers}
                label="Investment Plans"
                active={route === 'plans' || route === 'deposit'}
                onClick={() => navigate('plans')}
              />
              <button
                type="button"
                onClick={handleOpenSupport}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/70 border border-transparent transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Live Support
              </button>
            </nav>

            <div className="p-4 border-t border-slate-800/80 space-y-3">
              <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-slate-900/70 border border-slate-800">
                <div className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-semibold text-sm border border-emerald-500/30">
                  {user.full_name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-white truncate">
                    {user.full_name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{user.email}</div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all"
              >
                <LogOut className="w-4 h-4" /> Log Out
              </button>
            </div>
          </aside>

          <div className="flex-1 flex flex-col min-w-0">
            <header className="lg:hidden flex items-center justify-between px-4 py-3.5 bg-[#0F172A] border-b border-slate-800/80 sticky top-0 z-30">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-slate-950" />
                </div>
                <span className="font-bold text-white">
                  Forbe<span className="text-emerald-400">Capital</span>
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </header>

            {mobileMenuOpen && (
              <div className="lg:hidden bg-[#0F172A] border-b border-slate-800 p-4 space-y-2">
                <NavItem
                  icon={LayoutDashboard}
                  label="Dashboard"
                  active={route === 'dashboard'}
                  onClick={() => navigate('dashboard')}
                />
                <NavItem
                  icon={Layers}
                  label="Investment Plans"
                  active={route === 'plans' || route === 'deposit'}
                  onClick={() => navigate('plans')}
                />
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenSupport();
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/70"
                >
                  <MessageCircle className="w-4 h-4" />
                  Live Support
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10"
                >
                  <LogOut className="w-4 h-4" /> Log Out
                </button>
              </div>
            )}

            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
              {route === 'dashboard' && (
                <DashboardPage
                  user={user}
                  stats={stats}
                  deposits={deposits}
                  withdrawals={withdrawals}
                  onNavigatePlans={() => navigate('plans')}
                  onWithdraw={handleOpenWithdraw}
                />
              )}
              {route === 'plans' && (
                <PlansPage
                  plans={plans}
                  onSelectPlan={(planId) => navigate('deposit', planId)}
                />
              )}
              {route === 'deposit' && (
                <DepositPage
                  plan={selectedPlan}
                  onBack={() => navigate('plans')}
                  onSubmitDeposit={handleCreateDeposit}
                  showToast={showToast}
                />
              )}
            </main>
          </div>
        </div>
      )}

      <WithdrawModal
        isOpen={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        user={user}
        availableBalance={stats.totalBalance}
        supabaseFetch={supabaseFetch}
        isSupabaseConfigured={IS_SUPABASE_CONFIGURED}
        storageKey={STORAGE_KEYS.WITHDRAWALS}
        readStorage={readStorage}
        writeStorage={writeStorage}
        onCreated={(newRow) => setWithdrawals((prev) => [newRow, ...prev])}
        showToast={showToast}
      />

      <TawkSupport
        propertyId={TAWK_PROPERTY_ID}
        widgetId={TAWK_WIDGET_ID}
        user={user}
        onReady={setTawkApi}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border backdrop-blur ${
              toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                : toast.type === 'info'
                ? 'bg-slate-900/95 border-slate-700 text-slate-200'
                : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {toast.type === 'error' ? (
              <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
            ) : toast.type === 'info' ? (
              <Info className="w-5 h-5 text-slate-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
            <p className="text-sm font-medium">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// NAVIGATION ITEM
// ============================================================================

function NavItem({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
        active
          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
          : 'text-slate-400 hover:text-white hover:bg-slate-800/70 border border-transparent'
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}

// ============================================================================
// LOGIN PAGE
// ============================================================================

function LoginPage({ onLogin, onSwitchToRegister, showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setLoading(true);
    try {
      await onLogin({ email, password });
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = (e) => {
    e.preventDefault();
    if (!resetEmail) return;
    showToast(`Password reset link sent to ${resetEmail} (if registered).`, 'info');
    setForgotOpen(false);
    setResetEmail('');
  };

  return (
    <div className="w-full max-w-md bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white tracking-tight">Welcome back</h1>
        <p className="text-sm text-slate-400 mt-1">
          Sign in to manage your USDC investments and deposits.
        </p>
      </div>

      {!IS_SUPABASE_CONFIGURED && (
        <div className="mb-5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            Demo credentials pre-filled: <strong>demo@veltrix.app</strong> /{' '}
            <strong>password123</strong>. Or register a brand new account.
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-slate-300">Password</label>
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-xs text-emerald-400 hover:text-emerald-300"
            >
              Forgot Password?
            </button>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          {loading ? 'Signing in...' : 'Sign In'}
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <p className="text-center text-sm text-slate-400 mt-6">
        New to Forbe Capital Investment?{' '}
        <button
          onClick={onSwitchToRegister}
          className="text-emerald-400 hover:text-emerald-300 font-medium"
        >
          Create an account
        </button>
      </p>

      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl max-w-sm w-full p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-white">Reset Password</h3>
              <button
                onClick={() => setForgotOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Enter your email address and we will send you a password reset link.
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
              />
              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-2.5 rounded-xl text-sm"
              >
                Send Reset Link
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// REGISTER PAGE
// ============================================================================

function RegisterPage({ onRegister, onSwitchToLogin }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await onRegister({ fullName, email, password });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white tracking-tight">Create account</h1>
        <p className="text-sm text-slate-400 mt-1">
          Start earning automated yield with USDC deposits via Cash App.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Full Name
          </label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Jordan Smith"
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          {loading ? 'Creating account...' : 'Create Free Account'}
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <p className="text-center text-sm text-slate-400 mt-6">
        Already have an account?{' '}
        <button
          onClick={onSwitchToLogin}
          className="text-emerald-400 hover:text-emerald-300 font-medium"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}

// ============================================================================
// DASHBOARD PAGE
// ============================================================================

function DashboardPage({ user, stats, deposits, withdrawals = [], onNavigatePlans, onWithdraw }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Welcome back, {user.full_name?.split(' ')[0] || 'Investor'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track your USDC portfolio, pending deposits, and active yields.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onWithdraw}
            className="inline-flex items-center justify-center gap-2 border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/10 font-semibold px-5 py-2.5 rounded-xl transition-all"
          >
            Withdraw
          </button>
          <button
            onClick={onNavigatePlans}
            className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 transition-all"
          >
            Invest Now / View Plans
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Balance"
          value={formatCurrency(stats.totalBalance)}
          sub="Confirmed + Profit"
          icon={Wallet}
          accent="emerald"
        />
        <StatCard
          title="Active Investments"
          value={formatCurrency(stats.activeInvestments)}
          sub={`${stats.activeCount} active plan${stats.activeCount === 1 ? '' : 's'}`}
          icon={Layers}
          accent="blue"
        />
        <StatCard
          title="Total Profit"
          value={formatCurrency(stats.totalProfit)}
          sub="Estimated ROI earned"
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Pending Deposits"
          value={formatCurrency(stats.pendingAmount)}
          sub={`${stats.pendingCount} awaiting verification`}
          icon={Clock}
          accent="amber"
        />
      </div>

      {withdrawals.length > 0 && (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800">
            <h2 className="text-base font-semibold text-white">Withdrawal Requests</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/50">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Cashtag</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {withdrawals.map((wd) => (
                  <tr key={wd.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4 text-slate-300 whitespace-nowrap">
                      {formatDate(wd.created_at)}
                    </td>
                    <td className="px-5 py-4 font-mono text-emerald-300 whitespace-nowrap">
                      {wd.cashtag}
                    </td>
                    <td className="px-5 py-4 font-semibold text-white whitespace-nowrap">
                      {formatCurrency(wd.amount)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <StatusBadge status={wd.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Recent Deposit &amp; Transaction History
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Deposits are confirmed once verified on-chain.
            </p>
          </div>
        </div>

        {deposits.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Wallet className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-medium text-white">No deposits yet</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Select an investment plan and make your first USDC deposit using Cash App.
            </p>
            <button
              onClick={onNavigatePlans}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 hover:text-emerald-300"
            >
              Explore Investment Plans <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/50">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Plan Name</th>
                  <th className="px-5 py-3 font-medium">Amount (USD/USDC)</th>
                  <th className="px-5 py-3 font-medium">Tx Hash</th>
                  <th className="px-5 py-3 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {deposits.map((dep) => (
                  <tr
                    key={dep.id}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-5 py-4 text-slate-300 whitespace-nowrap">
                      {formatDate(dep.created_at)}
                    </td>
                    <td className="px-5 py-4 font-medium text-white whitespace-nowrap">
                      {dep.plan_name}
                    </td>
                    <td className="px-5 py-4 font-semibold text-white whitespace-nowrap">
                      {formatCurrency(dep.amount)}
                    </td>
                    <td className="px-5 py-4 text-slate-400 font-mono text-xs whitespace-nowrap">
                      {dep.tx_hash || '—'}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <StatusBadge status={dep.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <HowItWorksSection onNavigatePlans={onNavigatePlans} onWithdraw={onWithdraw} />
      <InvestorReviewsSection />
    </div>
  );
}

// ============================================================================
// HOW TO INVEST & INVESTOR REVIEWS
// ============================================================================

function HowItWorksSection({ onNavigatePlans, onWithdraw }) {
  const steps = [
    {
      step: '01',
      title: 'Pick a Yield Plan',
      desc: 'Choose Starter (300%), Growth (500%), Premium (700%), or VIP (1000%) based on your deposit range.',
    },
    {
      step: '02',
      title: 'Send USDC via Cash App',
      desc: 'Copy the receiving wallet address on the deposit screen and send USDC on the matching network.',
    },
    {
      step: '03',
      title: 'Submit Tx Hash & Track',
      desc: 'Paste your transaction ID so the deposit enters Pending review, then monitor profit on your dashboard.',
    },
    {
      step: '04',
      title: 'Withdraw to Cash App',
      desc: 'Tap Withdraw, enter your $Cashtag and amount, review the BTC fee notice, and track status.',
    },
  ];

  return (
    <section className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">How to Invest</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Four steps from funding your plan to requesting a Cash App payout.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onWithdraw}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/10 transition-colors"
          >
            Withdraw
          </button>
          <button
            type="button"
            onClick={onNavigatePlans}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
          >
            View Plans
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {steps.map((item) => (
          <div
            key={item.step}
            className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2"
          >
            <span className="inline-block text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
              STEP {item.step}
            </span>
            <h3 className="text-sm font-semibold text-white">{item.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const INVESTOR_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Marcus T.',
    plan: 'Growth Plan',
    rating: 5,
    quote:
      'Funding with USDC from Cash App was straightforward, and seeing my pending deposit update cleanly on the dashboard made tracking easy.',
    date: 'Dec 2026',
  },
  {
    id: 'rev-2',
    name: 'Elena R.',
    plan: 'Starter Plan',
    rating: 5,
    quote:
      'Started on the 7-day Starter cycle to test the flow before sizing up. Clear breakdown of deposit limits and estimated returns.',
    date: 'Dec 2026',
  },
  {
    id: 'rev-3',
    name: 'Devon K.',
    plan: 'Premium Plan',
    rating: 5,
    quote:
      'Having the $Cashtag withdrawal modal and status badges right in the header keeps everything in one place.',
    date: 'Nov 2026',
  },
];

function InvestorReviewsSection() {
  return (
    <section className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">Investor Reviews</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Feedback from members using Forbe Capital plans.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 text-xs font-semibold text-emerald-300">
          <span>4.9 / 5</span>
          <span className="text-slate-400 font-normal">&bull; Sample member notes</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {INVESTOR_REVIEWS.map((rev) => (
          <article
            key={rev.id}
            className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-amber-300">
                <span aria-label={`${rev.rating} out of 5 stars`}>
                  {'★'.repeat(rev.rating)}
                </span>
                <span className="text-slate-500">{rev.date}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">“{rev.quote}”</p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="font-semibold text-white">{rev.name}</span>
              <span className="text-emerald-400">{rev.plan}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function StatCard({ title, value, sub, icon: Icon, accent }) {
  const accentMap = {
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
    blue: 'bg-sky-500/15 text-sky-400 border-sky-500/20',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  };
  return (
    <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-700 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{title}</span>
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center ${
            accentMap[accent] || accentMap.emerald
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-4">
        <div className="text-2xl font-bold text-white tracking-tight">{value}</div>
        <div className="text-xs text-slate-500 mt-1">{sub}</div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  if (status === 'confirmed' || status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium">
        <CheckCircle2 className="w-3 h-3" /> {status === 'completed' ? 'Completed' : 'Confirmed'}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30 px-2.5 py-0.5 text-xs font-medium">
        <XCircle className="w-3 h-3" /> Rejected
      </span>
    );
  }
  if (status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2.5 py-0.5 text-xs font-medium">
        <Clock className="w-3 h-3" /> Processing
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 text-xs font-medium">
        <Clock className="w-3 h-3" /> Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 text-xs font-medium">
      <Clock className="w-3 h-3" /> Pending
    </span>
  );
}

// ============================================================================
// INVESTMENT PLANS PAGE
// ============================================================================

function PlansPage({ plans, onSelectPlan }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Investment Plans
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Choose a USDC yield plan that matches your goals and deposit easily using Cash App.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {plans.map((plan) => {
          const isPopular = plan.id === 'growth';
          return (
            <div
              key={plan.id}
              className={`bg-[#111827] rounded-2xl p-6 flex flex-col justify-between border transition-all ${
                isPopular
                  ? 'border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-white">{plan.name}</h2>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {plan.description}
                    </p>
                  </div>
                  {plan.badge && (
                    <span
                      className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                        isPopular
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-emerald-400">
                    {plan.roi_percent}%
                  </span>
                  <span className="text-sm text-slate-400">
                    expected ROI / {plan.duration_days} days
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 pt-5 border-t border-slate-800/80 text-sm">
                  <div className="bg-slate-900/70 rounded-xl p-3 border border-slate-800">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <DollarSign className="w-3 h-3" /> Deposit Range
                    </div>
                    <div className="font-semibold text-white mt-0.5">
                      {formatCurrency(plan.min_amount).replace('.00', '')} –{' '}
                      {formatCurrency(plan.max_amount).replace('.00', '')}
                    </div>
                  </div>
                  <div className="bg-slate-900/70 rounded-xl p-3 border border-slate-800">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Duration
                    </div>
                    <div className="font-semibold text-white mt-0.5">
                      {plan.duration_days} Days
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onSelectPlan(plan.id)}
                className={`mt-6 w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                  isPopular
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                    : 'bg-slate-800 hover:bg-emerald-500 text-white hover:text-slate-950'
                }`}
              >
                Select Plan
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// DEPOSIT PAGE (/deposit/:planId)
// ============================================================================

function DepositPage({ plan, onBack, onSubmitDeposit, showToast }) {
  const [amount, setAmount] = useState(String(plan.min_amount));
  const [txHash, setTxHash] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setAmount(String(plan.min_amount));
  }, [plan]);

  const numericAmount = Number(amount) || 0;
  const estimatedProfit = (numericAmount * Number(plan.roi_percent)) / 100;
  const totalReturn = numericAmount + estimatedProfit;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(USDC_WALLET_ADDRESS);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = USDC_WALLET_ADDRESS;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    showToast('USDC wallet address copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (numericAmount < plan.min_amount || numericAmount > plan.max_amount) {
      setError(
        `Amount must be between ${formatCurrency(plan.min_amount)} and ${formatCurrency(
          plan.max_amount
        )} for the ${plan.name}.`
      );
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitDeposit({ plan, amount: numericAmount, txHash });
    } catch (err) {
      setError(err.message || 'Could not submit deposit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <button
        onClick={onBack}
        className="text-sm text-slate-400 hover:text-white inline-flex items-center gap-1 transition-colors"
      >
        &larr; Back to Investment Plans
      </button>

      <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Selected Plan
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5">{plan.name}</h1>
          <p className="text-xs text-slate-400 mt-1">
            Min {formatCurrency(plan.min_amount)} &bull; Max{' '}
            {formatCurrency(plan.max_amount)} &bull; {plan.duration_days} Days Duration
          </p>
        </div>
        <div className="sm:text-right bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 rounded-xl">
          <div className="text-xs text-emerald-300">Expected ROI</div>
          <div className="text-2xl font-extrabold text-emerald-400">
            +{plan.roi_percent}%
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">
                Send USDC to This Wallet
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 px-2.5 py-0.5 text-xs font-medium">
                Network: {USDC_NETWORK}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-3 font-mono text-xs sm:text-sm text-emerald-300 break-all select-all">
                {USDC_WALLET_ADDRESS}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className={`shrink-0 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-semibold text-sm transition-all ${
                  copied
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 hover:bg-emerald-500 text-white hover:text-slate-950 border border-slate-700'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" /> Copy Address
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-amber-300/90 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Only send <strong>USDC</strong> on the <strong>{USDC_NETWORK}</strong> network.
              </span>
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-white">Confirm Your Deposit</h2>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Deposit Amount (USD / USDC)
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  step="any"
                  min={plan.min_amount}
                  max={plan.max_amount}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <div className="mt-2 p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">
                  Est. Profit ({plan.roi_percent}%):{' '}
                  <strong className="text-emerald-400">
                    +{formatCurrency(estimatedProfit)}
                  </strong>
                </span>
                <span className="text-slate-400">
                  Total Return:{' '}
                  <strong className="text-white">{formatCurrency(totalReturn)}</strong>
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Transaction Hash / ID{' '}
                <span className="text-slate-500 font-normal">(recommended)</span>
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={txHash}
                  onChange={(e) => setTxHash(e.target.value)}
                  placeholder="Paste Cash App / blockchain tx hash"
                  className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 font-mono outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'I Have Sent the Payment'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 space-y-5 sticky top-6">
            <h2 className="text-base font-semibold text-white">
              How to Deposit via Cash App
            </h2>
            <ol className="space-y-4">
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-bold shrink-0">
                  1
                </span>
                <div>
                  <h3 className="text-sm font-medium text-white">Copy the wallet</h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Click the <strong>Copy Address</strong> button above to copy the exact
                    USDC deposit address.
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-bold shrink-0">
                  2
                </span>
                <div>
                  <h3 className="text-sm font-medium text-white">Send in Cash App</h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Open Cash App, go to your crypto / USDC send screen, paste the
                    address, and send the exact amount (double-check the network matches{' '}
                    <strong>{USDC_NETWORK}</strong>).
                  </p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-bold shrink-0">
                  3
                </span>
                <div>
                  <h3 className="text-sm font-medium text-white">Submit for review</h3>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Paste your Transaction Hash/ID and click{' '}
                    <strong>I Have Sent the Payment</strong>. Your deposit will appear as{' '}
                    <em>Pending</em> on your dashboard until confirmed.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
