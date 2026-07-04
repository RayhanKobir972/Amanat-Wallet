import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, CategoryBudget, Language, Person } from './types';
import { INITIAL_TRANSACTIONS, TRANSLATIONS } from './constants';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import BudgetSettings from './components/BudgetSettings';
import Reports from './components/Reports';
import BackupRestore from './components/BackupRestore';
import DebtTracker from './components/DebtTracker';
import BazaarTracker from './components/BazaarTracker';
import LucideIcon from './components/LucideIcon';
import { supabase } from './supabase';
import { Auth } from './components/Auth';


export default function App() {
  // 1. Initialize State with safe LocalStorage fallbacks
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('amanat_theme');
    return (saved === 'light' || saved === 'dark') ? saved : 'dark';
  });

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('amanat_lang');
    return (saved === 'en' || saved === 'bn') ? saved : 'bn'; // Default to Bangla since user requested in Bangla!
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('amanat_transactions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing transactions', e);
      }
    }
    return INITIAL_TRANSACTIONS;
  });

  const [overallBudgetLimit, setOverallBudgetLimit] = useState<number>(() => {
    const saved = localStorage.getItem('amanat_overall_budget');
    return saved ? parseFloat(saved) : 25000; // default 25,000 BDT
  });

  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudget[]>(() => {
    const saved = localStorage.getItem('amanat_category_budgets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing category budgets', e);
      }
    }
    return [
      { category: 'food', limit: 6000 },
      { category: 'transport', limit: 2000 },
      { category: 'rent', limit: 15000 },
      { category: 'shopping', limit: 4000 },
    ];
  });

  const [persons, setPersons] = useState<Person[]>(() => {
    const saved = localStorage.getItem('amanat_persons');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing persons', e);
      }
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'reports' | 'budget' | 'backup' | 'debts' | 'bazaar'>('dashboard');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auth state
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isRecovering, setIsRecovering] = useState(false);

  // Backend synchronization states
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');

  // Synchronize theme with DOM
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('amanat_theme', theme);
  }, [theme]);

  const handleUpdatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setIsRecovering(false);
  };

  // Listen to Supabase Auth changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovering(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch initial data from Supabase once logged in
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    const loadUserData = async () => {
      setIsLoading(true);
      try {
        // Fetch budget
        const { data: budgetData } = await supabase
          .from('budgets')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (budgetData) {
          setOverallBudgetLimit(Number(budgetData.overall_limit));
          if (Array.isArray(budgetData.category_budgets)) {
            setCategoryBudgets(budgetData.category_budgets);
          }
        } else {
          // Create default budget
          await supabase.from('budgets').insert({
            user_id: user.id,
            overall_limit: overallBudgetLimit,
            category_budgets: categoryBudgets
          });
        }

        // Fetch transactions
        const { data: txData } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user.id);

        if (txData && txData.length > 0) {
          const formattedTxs = txData.map(tx => ({
            id: tx.id,
            amount: Number(tx.amount),
            category: tx.category,
            description: tx.description || '',
            date: tx.date,
            type: tx.type as 'income' | 'expense'
          }));
          setTransactions(formattedTxs);
        } else {
          // If completely empty, seed with initial transactions for demo
          const batch = INITIAL_TRANSACTIONS.map(tx => ({
            id: tx.id,
            user_id: user.id,
            amount: tx.amount,
            category: tx.category,
            description: tx.description,
            date: tx.date,
            type: tx.type
          }));
          await supabase.from('transactions').insert(batch);
          setTransactions(INITIAL_TRANSACTIONS);
        }

        // Fetch persons (Debts)
        const { data: personData } = await supabase
          .from('persons')
          .select('*')
          .eq('user_id', user.id);

        if (personData) {
          const formattedPersons = personData.map(p => ({
            id: p.id,
            name: p.name,
            entries: Array.isArray(p.entries) ? p.entries : []
          }));
          setPersons(formattedPersons);
        }
      } catch (error) {
        console.error('Error loading data from Supabase:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [user]);

  // Debounced Sync for Persons (Debts) list
  useEffect(() => {
    if (!user || isLoading) return;

    const syncPersons = async () => {
      setSyncStatus('syncing');
      try {
        const { data: dbPersons } = await supabase
          .from('persons')
          .select('id')
          .eq('user_id', user.id);
        
        const dbIds = dbPersons?.map(p => p.id) || [];
        const currentIds = persons.map(p => p.id);
        const toDelete = dbIds.filter(id => !currentIds.includes(id));

        if (toDelete.length > 0) {
          await supabase.from('persons').delete().in('id', toDelete);
        }

        if (persons.length > 0) {
          const upsertData = persons.map(p => ({
            id: p.id,
            user_id: user.id,
            name: p.name,
            entries: p.entries
          }));
          const { error } = await supabase.from('persons').upsert(upsertData);
          if (error) throw error;
        }
        setSyncStatus('synced');
      } catch (error) {
        console.error('Error syncing persons:', error);
        setSyncStatus('error');
      }
    };

    const timeoutId = setTimeout(syncPersons, 1200);
    return () => clearTimeout(timeoutId);
  }, [persons, user, isLoading]);

  useEffect(() => {
    localStorage.setItem('amanat_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('amanat_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('amanat_overall_budget', overallBudgetLimit.toString());
  }, [overallBudgetLimit]);

  useEffect(() => {
    localStorage.setItem('amanat_category_budgets', JSON.stringify(categoryBudgets));
  }, [categoryBudgets]);

  useEffect(() => {
    localStorage.setItem('amanat_persons', JSON.stringify(persons));
  }, [persons]);

  // Show a temporary visual toast alert
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // 3. Handlers for CRUD Operations on Transactions
  const handleSaveTransaction = async (txData: {
    id?: string;
    amount: number;
    category: string;
    description: string;
    date: string;
    type: 'income' | 'expense';
  }) => {
    const t = TRANSLATIONS[lang];
    if (!user) return;

    const isEdit = !!txData.id;
    const txId = txData.id || `tx_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;

    const newTx: Transaction = {
      ...txData,
      id: txId,
    };

    if (isEdit) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === txId ? newTx : t))
      );
    } else {
      setTransactions((prev) => [newTx, ...prev]);
    }

    try {
      setSyncStatus('syncing');
      const { error } = await supabase.from('transactions').upsert({
        id: txId,
        user_id: user.id,
        amount: txData.amount,
        category: txData.category,
        description: txData.description,
        date: txData.date,
        type: txData.type
      });
      if (error) throw error;
      setSyncStatus('synced');
      triggerToast(isEdit ? t.successUpdate : t.successAdd);
    } catch (error) {
      console.error('Error saving transaction to Supabase:', error);
      setSyncStatus('error');
    }

    setIsFormOpen(false);
    setEditingTransaction(null);
  };

  const handleEditClick = (tx: Transaction) => {
    setEditingTransaction(tx);
    setIsFormOpen(true);
  };

  const handleDeleteTransaction = async (id: string) => {
    const t = TRANSLATIONS[lang];
    if (!user) return;

    if (window.confirm(lang === 'bn' ? 'আপনি কি নিশ্চিতভাবে এই লেনদেনটি মুছে ফেলতে চান?' : 'Are you sure you want to delete this transaction?')) {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      
      try {
        setSyncStatus('syncing');
        const { error } = await supabase.from('transactions').delete().eq('id', id);
        if (error) throw error;
        setSyncStatus('synced');
        triggerToast(t.successDelete);
      } catch (error) {
        console.error('Error deleting transaction from Supabase:', error);
        setSyncStatus('error');
      }
    }
  };

  // 4. Budget handlers
  const handleSaveBudget = async (overall: number, catBudgets: CategoryBudget[]) => {
    const t = TRANSLATIONS[lang];
    if (!user) return;

    setOverallBudgetLimit(overall);
    setCategoryBudgets(catBudgets);

    try {
      setSyncStatus('syncing');
      const { error } = await supabase.from('budgets').upsert({
        user_id: user.id,
        overall_limit: overall,
        category_budgets: catBudgets
      });
      if (error) throw error;
      setSyncStatus('synced');
      triggerToast(t.successBudgetUpdate);
    } catch (error) {
      console.error('Error saving budget to Supabase:', error);
      setSyncStatus('error');
    }
    setActiveTab('dashboard');
  };

  // 5. Restore data callback
  const handleImportSuccess = (imported: {
    transactions: Transaction[];
    overallBudgetLimit: number;
    categoryBudgets: CategoryBudget[];
    persons: Person[];
  }) => {
    setTransactions(imported.transactions);
    setOverallBudgetLimit(imported.overallBudgetLimit);
    setCategoryBudgets(imported.categoryBudgets);
    setPersons(imported.persons);
    triggerToast(TRANSLATIONS[lang].importSuccess);
  };

  const t = TRANSLATIONS[lang];

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans antialiased text-slate-100">
        <div className="space-y-4 text-center">
          <div className="relative flex items-center justify-center">
            {/* Outer spinning ring */}
            <div className="w-16 h-16 rounded-full border-4 border-slate-800 border-t-blue-600 animate-spin" />
            {/* Inner wallet icon */}
            <div className="absolute animate-pulse">
              <LucideIcon name="Wallet" size={24} className="text-blue-500" />
            </div>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-200">
              {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
            </h2>
          </div>
        </div>
      </div>
    );
  }

  if (!user || isRecovering) {
    return (
      <Auth
        lang={lang}
        setLang={setLang}
        isRecovering={isRecovering}
        onUpdatePassword={handleUpdatePassword}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans antialiased text-slate-100">
        <div className="space-y-4 text-center">
          <div className="relative flex items-center justify-center">
            {/* Outer spinning ring */}
            <div className="w-16 h-16 rounded-full border-4 border-slate-800 border-t-blue-600 animate-spin" />
            {/* Inner wallet icon */}
            <div className="absolute animate-pulse">
              <LucideIcon name="Wallet" size={24} className="text-blue-500" />
            </div>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-200">
              {lang === 'bn' ? 'ওয়ালেট লোড হচ্ছে...' : 'Loading Wallet...'}
            </h2>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {lang === 'bn' ? 'সার্ভার থেকে ডেটা সিঙ্ক করা হচ্ছে' : 'Synchronizing secure database state'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased transition-colors duration-300">
      {/* Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center text-white shrink-0 shadow-md shadow-blue-600/20">
              <LucideIcon name="Wallet" size={18} className="sm:hidden" />
              <LucideIcon name="Wallet" size={22} className="hidden sm:block" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base md:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                {t.title}
              </h1>
              <p className="text-[9px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium hidden sm:block truncate">
                {t.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Server Sync Indicator */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-200/40 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800/60 rounded-lg sm:rounded-xl text-[10px] font-semibold select-none">
              {syncStatus === 'syncing' && (
                <span className="flex items-center gap-1.5 text-amber-500 dark:text-amber-400 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="text-[10px] hidden xs:inline">{lang === 'bn' ? 'সেভ হচ্ছে...' : 'Saving...'}</span>
                </span>
              )}
              {syncStatus === 'synced' && (
                <span className="flex items-center gap-1.5 text-emerald-500 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-[10px] hidden xs:inline">{lang === 'bn' ? 'সেভড' : 'Saved'}</span>
                </span>
              )}
              {syncStatus === 'error' && (
                <span className="flex items-center gap-1.5 text-rose-500 dark:text-rose-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                  <span className="text-[10px] hidden xs:inline">{lang === 'bn' ? 'ইরর' : 'Sync Error'}</span>
                </span>
              )}
            </div>

            {user && (
              <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-200/30 dark:bg-slate-800/30 border border-slate-200/50 dark:border-slate-800/50 px-2.5 py-1.5 rounded-lg sm:rounded-xl">
                <LucideIcon name="User" size={12} />
                <span className="max-w-[120px] truncate">{user.email}</span>
              </div>
            )}

            {/* Theme Toggle Button */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-yellow-400 rounded-lg sm:rounded-xl transition duration-150 cursor-pointer flex items-center justify-center overflow-hidden w-8 h-8 sm:w-9 sm:h-9"
              aria-label="Toggle Theme"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={theme}
                  initial={{ y: -15, opacity: 0, rotate: -45 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  exit={{ y: 15, opacity: 0, rotate: 45 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center justify-center shrink-0"
                >
                  {theme === 'dark' ? (
                    <LucideIcon name="Sun" size={16} className="text-yellow-400" />
                  ) : (
                    <LucideIcon name="Moon" size={16} className="text-slate-700" />
                  )}
                </motion.div>
              </AnimatePresence>
            </button>

            {/* Bengali/English Switch Button */}
            <button
              id="btn-lang-toggle"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition duration-150 cursor-pointer"
            >
              <LucideIcon name="Globe" size={12} className="sm:size-3.5" />
              <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>

            {user && (
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  setTransactions([]);
                  setPersons([]);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition duration-150 cursor-pointer"
              >
                <LucideIcon name="LogOut" size={12} className="sm:size-3.5" />
                <span>{lang === 'bn' ? 'লগআউট' : 'Logout'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-4 sm:space-y-6">
        
        {/* Navigation Tabs - Responsive Grid & Flex Layout */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:flex md:flex-wrap md:items-center md:justify-start pb-3 border-b border-slate-200 dark:border-slate-800/60">
          <button
            id="tab-dashboard"
            onClick={() => { setActiveTab('dashboard'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="LayoutGrid" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{t.dashboard}</span>
          </button>

          <button
            id="tab-history"
            onClick={() => { setActiveTab('history'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'history'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="History" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{t.history}</span>
          </button>

          <button
            id="tab-bazaar"
            onClick={() => { setActiveTab('bazaar'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'bazaar'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="ShoppingBasket" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{lang === 'bn' ? 'বাসার বাজার' : 'Bazaar Tracker'}</span>
          </button>

          <button
            id="tab-debts"
            onClick={() => { setActiveTab('debts'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'debts'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="Users" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{lang === 'bn' ? 'ধার ও দেনা' : 'Debts & Loans'}</span>
          </button>

          <button
            id="tab-reports"
            onClick={() => { setActiveTab('reports'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'reports'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="BarChart3" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{t.reports}</span>
          </button>

          <button
            id="tab-budget"
            onClick={() => { setActiveTab('budget'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'budget'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="SlidersHorizontal" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{t.budgetSettings}</span>
          </button>

          <button
            id="tab-backup"
            onClick={() => { setActiveTab('backup'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'backup'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900/60'
            }`}
          >
            <LucideIcon name="ShieldCheck" size={13} className="sm:size-3.5 shrink-0" />
            <span className="truncate">{t.importExport}</span>
          </button>
        </div>

        {/* Content Stages */}
        <div className="relative">
          {/* Active form overlay / modal drawer style if form is open */}
          {isFormOpen ? (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="py-4"
            >
              <TransactionForm
                onClose={() => {
                  setIsFormOpen(false);
                  setEditingTransaction(null);
                }}
                onSave={handleSaveTransaction}
                editingTransaction={editingTransaction}
                lang={lang}
              />
            </motion.div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.15 }}
              >
                {activeTab === 'dashboard' && (
                  <Dashboard
                    transactions={transactions}
                    overallBudgetLimit={overallBudgetLimit}
                    categoryBudgets={categoryBudgets}
                    lang={lang}
                    onAddTransactionClick={() => {
                      setEditingTransaction(null);
                      setIsFormOpen(true);
                    }}
                    onViewAllTransactionsClick={() => setActiveTab('history')}
                    onSetBudgetClick={() => setActiveTab('budget')}
                  />
                )}

                {activeTab === 'history' && (
                  <TransactionList
                    transactions={transactions}
                    lang={lang}
                    onEdit={handleEditClick}
                    onDelete={handleDeleteTransaction}
                  />
                )}

                {activeTab === 'reports' && (
                  <Reports
                    transactions={transactions}
                    categoryBudgets={categoryBudgets}
                    overallBudgetLimit={overallBudgetLimit}
                    lang={lang}
                  />
                )}

                {activeTab === 'budget' && (
                  <BudgetSettings
                    overallLimit={overallBudgetLimit}
                    categoryBudgets={categoryBudgets}
                    lang={lang}
                    onSave={handleSaveBudget}
                    onCancel={() => setActiveTab('dashboard')}
                  />
                )}

                {activeTab === 'backup' && (
                  <BackupRestore
                    transactions={transactions}
                    overallBudgetLimit={overallBudgetLimit}
                    categoryBudgets={categoryBudgets}
                    persons={persons}
                    lang={lang}
                    onImportSuccess={handleImportSuccess}
                  />
                )}

                {activeTab === 'debts' && (
                  <DebtTracker
                    lang={lang}
                    persons={persons}
                    onUpdatePersons={setPersons}
                  />
                )}

                {activeTab === 'bazaar' && (
                  <BazaarTracker
                    transactions={transactions}
                    lang={lang}
                    onSave={handleSaveTransaction}
                    onDelete={handleDeleteTransaction}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Footer credits */}
      <footer className="mt-auto bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <p className="font-semibold">
          {lang === 'bn' 
            ? 'আমানত ওয়ালেট ও মাসিক বাজেট ট্র্যাকার © ২০২৬' 
            : 'Amanat Wallet & Monthly Budget Tracker © 2026'}
        </p>
        <p className="mt-1 text-[10px]">
          {lang === 'bn' 
            ? 'আপনার সকল ফাইন্যান্সিয়াল ডাটা আপনার ব্রাউজারেই সুরক্ষিত এবং এনক্রিপ্টেড থাকে' 
            : 'All your financial transactions and datasets are stored locally inside your browser secure chamber'}
        </p>
      </footer>

      {/* Floating Animated Toast Alert */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg border border-slate-800 flex items-center gap-2"
          >
            <LucideIcon name="CheckCircle2" className="text-blue-500" size={16} />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
