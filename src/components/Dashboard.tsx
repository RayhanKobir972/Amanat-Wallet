import React from 'react';
import { motion } from 'motion/react';
import { Transaction, CategoryBudget, Language } from '../types';
import { CATEGORIES, TRANSLATIONS } from '../constants';
import LucideIcon from './LucideIcon';

interface DashboardProps {
  transactions: Transaction[];
  overallBudgetLimit: number;
  categoryBudgets: CategoryBudget[];
  lang: Language;
  onAddTransactionClick: () => void;
  onViewAllTransactionsClick: () => void;
  onSetBudgetClick: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  overallBudgetLimit,
  categoryBudgets,
  lang,
  onAddTransactionClick,
  onViewAllTransactionsClick,
  onSetBudgetClick,
}) => {
  const t = TRANSLATIONS[lang];

  // Calculations for current month (assume current system month or all time, but user specified "masik budget er sathe mil rekhe khoroch er report" i.e., monthly budget and monthly expense reports)
  // Let's filter transactions for the current month/year based on local time
  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; // e.g., "2026-06"

  const currentMonthTransactions = transactions.filter((tx) => tx.date.startsWith(currentMonthStr));

  const totalIncome = currentMonthTransactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpenses = currentMonthTransactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

  // Balance can be all-time or monthly. Let's do all-time balance for the "Wallet Balance" and monthly stats for budget comparison.
  const allTimeIncome = transactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const allTimeExpense = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalBalance = allTimeIncome - allTimeExpense;

  // Budget calculations
  const budgetPercentage = overallBudgetLimit > 0 ? (totalExpenses / overallBudgetLimit) * 100 : 0;
  const remainingBudget = Math.max(0, overallBudgetLimit - totalExpenses);

  // Category wise expenses
  const categoryExpenses = CATEGORIES.reduce((acc, cat) => {
    const amount = currentMonthTransactions
      .filter((tx) => tx.type === 'expense' && tx.category === cat.id)
      .reduce((sum, tx) => sum + tx.amount, 0);
    if (amount > 0) {
      acc.push({ category: cat, amount });
    }
    return acc;
  }, [] as { category: typeof CATEGORIES[0]; amount: number }[]);

  // Sort descending by amount
  categoryExpenses.sort((a, b) => b.amount - a.amount);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-600 p-6 rounded-2xl text-white shadow-md">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {lang === 'bn' ? 'আসসালামু আলাইকুম! 👋' : 'Assalamu Alaikum! 👋'}
          </h2>
          <p className="text-blue-100 mt-1 text-sm md:text-base">
            {t.subtitle}
          </p>
        </div>
        <button
          id="btn-quick-add"
          onClick={onAddTransactionClick}
          className="flex items-center justify-center gap-2 bg-white text-blue-700 hover:bg-blue-50 px-5 py-2.5 rounded-xl font-medium shadow-sm transition-all duration-200 active:scale-95 text-sm md:text-base cursor-pointer self-start md:self-center"
        >
          <LucideIcon name="Plus" size={18} />
          {t.addTransaction}
        </button>
      </div>

      {/* Primary Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Balance Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full -mr-6 -mt-6"></div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400 font-medium text-sm">{t.balance}</span>
            <div className="p-2 bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 rounded-xl">
              <LucideIcon name="Wallet" size={20} />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-800 dark:text-white font-mono">
              {t.bdtSymbol} {totalBalance.toLocaleString()}
            </span>
          </div>
        </motion.div>

        {/* Income Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full -mr-6 -mt-6"></div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 font-medium text-sm">{t.income}</span>
              <span className="text-xs text-slate-400 mt-0.5">{lang === 'bn' ? 'চলতি মাস' : 'This Month'}</span>
            </div>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <LucideIcon name="TrendingUp" size={20} />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">
              {t.bdtSymbol} {totalIncome.toLocaleString()}
            </span>
          </div>
        </motion.div>

        {/* Expense Card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full -mr-6 -mt-6"></div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-slate-500 dark:text-slate-400 font-medium text-sm">{t.expense}</span>
              <span className="text-xs text-slate-400 mt-0.5">{lang === 'bn' ? 'চলতি মাস' : 'This Month'}</span>
            </div>
            <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl">
              <LucideIcon name="TrendingDown" size={20} />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-rose-600 dark:text-rose-400 font-mono">
              {t.bdtSymbol} {totalExpenses.toLocaleString()}
            </span>
          </div>
        </motion.div>
      </div>

      {/* Budget Integration Progress Widget */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <LucideIcon name="SlidersHorizontal" className="text-blue-600" />
              {t.budgetUsageOverview}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === 'bn' ? 'মাসিক বাজেটের সাথে ব্যয়ের তুলনা' : 'Comparison of monthly budget vs actual spending'}
            </p>
          </div>
          <button
            id="btn-edit-budget"
            onClick={onSetBudgetClick}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1 cursor-pointer"
          >
            <LucideIcon name="Edit2" size={14} />
            {t.budgetSettings}
          </button>
        </div>

        {overallBudgetLimit === 0 ? (
          <div className="bg-slate-50 dark:bg-slate-800/40 p-6 rounded-xl text-center">
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              {lang === 'bn'
                ? 'আপনার কোনো মাসিক বাজেট সীমা নির্ধারণ করা নেই।'
                : 'You have not set any monthly budget limits yet.'}
            </p>
            <button
              id="btn-set-initial-budget"
              onClick={onSetBudgetClick}
              className="mt-3 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition duration-150 cursor-pointer"
            >
              <LucideIcon name="SlidersHorizontal" size={14} />
              {t.setBudget}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Visual Budget Meter */}
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-slate-500 dark:text-slate-400">
                  {t.monthlyBudget}: <strong className="text-slate-700 dark:text-slate-200 font-mono">{t.bdtSymbol}{overallBudgetLimit.toLocaleString()}</strong>
                </span>
                <span className="font-semibold text-slate-700 dark:text-slate-200 font-mono">
                  {budgetPercentage.toFixed(0)}%
                </span>
              </div>
              
              {/* Progress Track */}
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    budgetPercentage >= 100
                      ? 'bg-rose-600'
                      : budgetPercentage >= 85
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
                  }`}
                  style={{ width: `${Math.min(100, budgetPercentage)}%` }}
                ></div>
              </div>
            </div>

            {/* Quick Details Grid */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-50 dark:border-slate-800/80">
              <div>
                <span className="text-xs text-slate-400 block">{t.budgetUsed}</span>
                <span className="text-lg font-bold text-slate-700 dark:text-slate-200 font-mono">
                  {t.bdtSymbol} {totalExpenses.toLocaleString()}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block">{t.remaining}</span>
                <span
                  className={`text-lg font-bold font-mono ${
                    remainingBudget === 0 ? 'text-rose-500' : 'text-blue-600'
                  }`}
                >
                  {t.bdtSymbol} {remainingBudget.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Warning Banners */}
            {budgetPercentage >= 100 && (
              <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-3 rounded-xl flex items-center gap-2.5 text-rose-800 dark:text-rose-300 text-sm">
                <LucideIcon name="AlertTriangle" className="text-rose-600 flex-shrink-0" size={18} />
                <span>{t.budgetWarning}</span>
              </div>
            )}
            {budgetPercentage >= 85 && budgetPercentage < 100 && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-3 rounded-xl flex items-center gap-2.5 text-amber-800 dark:text-amber-300 text-sm">
                <LucideIcon name="AlertTriangle" className="text-amber-600 flex-shrink-0" size={18} />
                <span>{t.budgetNearWarning}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Two Column Layout: Quick Category Spends & Recent History */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Spends by Category (Left 2 cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm">
          <h3 className="text-base font-semibold text-slate-800 dark:text-white mb-4">
            {t.categoryBreakdown}
          </h3>

          {categoryExpenses.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <LucideIcon name="CircleEllipsis" className="mx-auto mb-2 opacity-40" size={32} />
              <p className="text-xs">{t.chartNoData}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {categoryExpenses.map(({ category, amount }) => {
                const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
                // find limit for this category budget
                const catBudget = categoryBudgets.find((cb) => cb.category === category.id);
                const limit = catBudget ? catBudget.limit : null;
                const limitPercent = limit && limit > 0 ? (amount / limit) * 100 : null;

                return (
                  <div key={category.id} className="group">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg ${category.bgColor} ${category.textColor}`}>
                          <LucideIcon name={category.icon} size={14} />
                        </span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {lang === 'bn' ? category.nameBn : category.nameEn}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                          {t.bdtSymbol} {amount.toLocaleString()}
                        </span>
                        <span className="text-slate-400 ml-1.5 font-mono">({percentage.toFixed(0)}%)</span>
                      </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          backgroundColor: category.color,
                          width: `${percentage}%`,
                        }}
                      ></div>
                    </div>
                    {/* Category Budget Warning */}
                    {limit && limit > 0 && amount > limit && (
                      <span className="text-[10px] text-rose-500 font-medium flex items-center gap-0.5 mt-1">
                        <LucideIcon name="AlertTriangle" size={10} />
                        {lang === 'bn' 
                          ? `ক্যাটাগরি বাজেট সীমা (${t.bdtSymbol}${limit.toLocaleString()}) ছাড়িয়ে গেছে!` 
                          : `Category limit (${t.bdtSymbol}${limit.toLocaleString()}) exceeded!`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Transactions (Right 3 cols) */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-800 dark:text-white">
                {lang === 'bn' ? 'সাম্প্রতিক লেনদেন' : 'Recent Transactions'}
              </h3>
              <button
                id="btn-view-all-recent"
                onClick={onViewAllTransactionsClick}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-0.5 cursor-pointer"
              >
                {t.viewAll}
                <LucideIcon name="ChevronRight" size={14} />
              </button>
            </div>

            {currentMonthTransactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <LucideIcon name="CircleEllipsis" className="mx-auto mb-2 opacity-40" size={32} />
                <p className="text-xs">{t.noTransactions}</p>
                <button
                  id="btn-add-first-from-empty"
                  onClick={onAddTransactionClick}
                  className="mt-3 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg font-medium transition duration-150 cursor-pointer"
                >
                  {t.addFirstTx}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-50 dark:divide-slate-800/80">
                {currentMonthTransactions.slice(0, 5).map((tx) => {
                  const categoryObj = CATEGORIES.find((cat) => cat.id === tx.category) || CATEGORIES[CATEGORIES.length - 1];
                  const formattedDate = new Date(tx.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });

                  return (
                    <div key={tx.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${categoryObj.bgColor} ${categoryObj.textColor}`}>
                          <LucideIcon name={categoryObj.icon} size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 max-w-[150px] sm:max-w-[260px] truncate">
                            {tx.description || (lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn)}
                          </p>
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            {formattedDate} • {lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`text-sm font-bold font-mono ${
                            tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'} {t.bdtSymbol} {tx.amount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
          {/* Quick Stats Footnote */}
          {transactions.length > 0 && (
            <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-4 border-t border-slate-50 dark:border-slate-800/80 pt-3 flex justify-between">
              <span>{t.quickStats}: {transactions.length} total entries</span>
              <span>
                {t.lastUpdated}: {new Date().toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
