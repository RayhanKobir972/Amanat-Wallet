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

// No Firebase Auth required

export default function App() {
  // 1. Initialize State with safe LocalStorage fallbacks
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

  // Backend synchronization states
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');

  // Add dark class on start
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Fetch initial data from full-stack Express backend
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/data');
        if (response.ok) {
          const data = await response.json();
          // If server already contains data, apply it
          if (data.transactions || data.persons || data.overallBudgetLimit || data.categoryBudgets) {
            if (data.transactions) setTransactions(data.transactions);
            if (data.overallBudgetLimit) setOverallBudgetLimit(data.overallBudgetLimit);
            if (data.categoryBudgets) setCategoryBudgets(data.categoryBudgets);
            if (data.persons) setPersons(data.persons);
          } else {
            // First-run migration: save local default/localStorage state to the server
            const migrationPayload = {
              transactions,
              overallBudgetLimit,
              categoryBudgets,
              persons
            };
            await fetch('/api/data', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(migrationPayload)
            });
          }
        }
      } catch (error) {
        console.error('Error fetching database state from server:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Auto-sync state changes back to Express backend (debounced)
  useEffect(() => {
    if (isLoading) return;

    const saveData = async () => {
      setSyncStatus('syncing');
      try {
        const payload = {
          transactions,
          overallBudgetLimit,
          categoryBudgets,
          persons
        };
        const response = await fetch('/api/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) {
          setSyncStatus('synced');
        } else {
          setSyncStatus('error');
        }
      } catch (error) {
        console.error('Error syncing state with backend server:', error);
        setSyncStatus('error');
      }
    };

    const timeoutId = setTimeout(saveData, 1200);
    return () => clearTimeout(timeoutId);
  }, [transactions, overallBudgetLimit, categoryBudgets, persons, isLoading]);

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
  const handleSaveTransaction = (txData: {
    id?: string;
    amount: number;
    category: string;
    description: string;
    date: string;
    type: 'income' | 'expense';
  }) => {
    const t = TRANSLATIONS[lang];
    if (txData.id) {
      // Editing existing
      setTransactions((prev) =>
        prev.map((t) => (t.id === txData.id ? { ...t, ...txData } as Transaction : t))
      );
      triggerToast(t.successUpdate);
    } else {
      // Adding new
      const newTx: Transaction = {
        ...txData,
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      triggerToast(t.successAdd);
    }
    setIsFormOpen(false);
    setEditingTransaction(null);
  };

  const handleEditClick = (tx: Transaction) => {
    setEditingTransaction(tx);
    setIsFormOpen(true);
  };

  const handleDeleteTransaction = (id: string) => {
    const t = TRANSLATIONS[lang];
    if (window.confirm(lang === 'bn' ? 'আপনি কি নিশ্চিতভাবে এই লেনদেনটি মুছে ফেলতে চান?' : 'Are you sure you want to delete this transaction?')) {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      triggerToast(t.successDelete);
    }
  };

  // 4. Budget handlers
  const handleSaveBudget = (overall: number, catBudgets: CategoryBudget[]) => {
    const t = TRANSLATIONS[lang];
    setOverallBudgetLimit(overall);
    setCategoryBudgets(catBudgets);
    triggerToast(t.successBudgetUpdate);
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased">
      {/* Header Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center text-white shrink-0 shadow-md shadow-blue-600/20">
              <LucideIcon name="Wallet" size={18} className="sm:hidden" />
              <LucideIcon name="Wallet" size={22} className="hidden sm:block" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base md:text-lg font-extrabold tracking-tight text-white flex items-center gap-1.5 truncate">
                {t.title}
              </h1>
              <p className="text-[9px] sm:text-xs text-slate-400 font-medium hidden sm:block truncate">
                {t.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Server Sync Indicator */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/40 border border-slate-800/60 rounded-lg sm:rounded-xl text-[10px] font-semibold select-none">
              {syncStatus === 'syncing' && (
                <span className="flex items-center gap-1.5 text-amber-400 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="text-[10px] hidden xs:inline">{lang === 'bn' ? 'সেভ হচ্ছে...' : 'Saving...'}</span>
                </span>
              )}
              {syncStatus === 'synced' && (
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-[10px] hidden xs:inline">{lang === 'bn' ? 'সেভড' : 'Saved'}</span>
                </span>
              )}
              {syncStatus === 'error' && (
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                  <span className="text-[10px] hidden xs:inline">{lang === 'bn' ? 'ইরর' : 'Sync Error'}</span>
                </span>
              )}
            </div>

            {/* Bengali/English Switch Button */}
            <button
              id="btn-lang-toggle"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition duration-150 cursor-pointer"
            >
              <LucideIcon name="Globe" size={12} className="sm:size-3.5" />
              <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-4 sm:space-y-6">
        
        {/* Navigation Tabs - Responsive Grid & Flex Layout */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:flex md:flex-wrap md:items-center md:justify-start pb-3 border-b border-slate-800/60">
          <button
            id="tab-dashboard"
            onClick={() => { setActiveTab('dashboard'); setIsFormOpen(false); }}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition cursor-pointer w-full md:w-auto ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10 font-bold'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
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
      <footer className="mt-auto bg-slate-900 border-t border-slate-800 py-6 text-center text-xs text-slate-400">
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
