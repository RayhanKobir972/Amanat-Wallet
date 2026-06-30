import React, { useState } from 'react';
import { Transaction, Language } from '../types';
import { CATEGORIES, TRANSLATIONS } from '../constants';
import LucideIcon from './LucideIcon';

interface TransactionListProps {
  transactions: Transaction[];
  lang: Language;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  lang,
  onEdit,
  onDelete,
}) => {
  const t = TRANSLATIONS[lang];

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Filter transactions based on inputs
  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (CATEGORIES.find((c) => c.id === tx.category)?.nameEn.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (CATEGORIES.find((c) => c.id === tx.category)?.nameBn || '').includes(searchQuery.toLowerCase());

    const matchesType = filterType === 'all' || tx.type === filterType;
    const matchesCategory = selectedCategory === 'all' || tx.category === selectedCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  // Sort transactions by date descending, then by id descending (newest first)
  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    const dateComparison = b.date.localeCompare(a.date);
    if (dateComparison !== 0) return dateComparison;
    return b.id.localeCompare(a.id);
  });

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <LucideIcon name="History" className="text-blue-600" />
            {t.history}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {lang === 'bn' ? 'আয়-ব্যয়ের সব রেকর্ড অনুসন্ধান এবং ফিল্টার করুন' : 'Search and filter all income/expense records'}
          </p>
        </div>

        {/* Filter Tabs by Type */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-start md:self-center">
          <button
            id="btn-filter-type-all"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filterType === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {lang === 'bn' ? 'সব' : 'All'}
          </button>
          <button
            id="btn-filter-type-income"
            onClick={() => setFilterType('income')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filterType === 'income'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {t.income}
          </button>
          <button
            id="btn-filter-type-expense"
            onClick={() => setFilterType('expense')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              filterType === 'expense'
                ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            {t.expense}
          </button>
        </div>
      </div>

      {/* Search and Category Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        {/* Search Input */}
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <LucideIcon name="Search" size={16} />
          </span>
          <input
            id="input-tx-search"
            type="text"
            placeholder={t.search}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition duration-150"
          />
        </div>

        {/* Category Dropdown Selector */}
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <LucideIcon name="SlidersHorizontal" size={16} />
          </span>
          <select
            id="select-tx-cat-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-sm text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition duration-150 appearance-none"
          >
            <option value="all" className="dark:bg-slate-900">{t.filterAll}</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id} className="dark:bg-slate-900">
                {lang === 'bn' ? cat.nameBn : cat.nameEn}
              </option>
            ))}
          </select>
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            <LucideIcon name="ChevronRight" size={14} className="rotate-90" />
          </span>
        </div>
      </div>

      {/* Transaction Records Table / List */}
      {sortedTransactions.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <LucideIcon name="Inbox" className="mx-auto mb-2 opacity-30" size={40} />
          <p className="text-sm">{t.noTransactions}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          {/* Desktop Table View */}
          <table className="w-full text-left border-collapse hidden sm:table">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 text-xs text-slate-400 font-semibold">
                <th className="pb-3 pl-2">{t.description}</th>
                <th className="pb-3">{t.category}</th>
                <th className="pb-3">{t.date}</th>
                <th className="pb-3 text-right">{t.amount}</th>
                <th className="pb-3 text-right pr-2">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
              {sortedTransactions.map((tx) => {
                const categoryObj = CATEGORIES.find((cat) => cat.id === tx.category) || CATEGORIES[CATEGORIES.length - 1];
                const formattedDate = new Date(tx.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });

                return (
                  <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 group transition-colors">
                    <td className="py-3.5 pl-2">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {tx.description || (lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn)}
                      </div>
                    </td>
                    <td className="py-3.5">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${categoryObj.bgColor} ${categoryObj.textColor}`}>
                        <LucideIcon name={categoryObj.icon} size={12} />
                        {lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn}
                      </span>
                    </td>
                    <td className="py-3.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {formattedDate}
                    </td>
                    <td className="py-3.5 text-right font-bold font-mono">
                      <span className={tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
                        {tx.type === 'income' ? '+' : '-'} {t.bdtSymbol} {tx.amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 text-right pr-2">
                      <div className="flex items-center justify-end gap-1.5 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <button
                          id={`btn-edit-tx-${tx.id}`}
                          onClick={() => onEdit(tx)}
                          className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-400 text-slate-500 dark:text-slate-400 rounded-lg transition cursor-pointer"
                          title={t.editTransaction}
                        >
                          <LucideIcon name="Edit2" size={14} />
                        </button>
                        <button
                          id={`btn-delete-tx-${tx.id}`}
                          onClick={() => onDelete(tx.id)}
                          className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 text-slate-500 dark:text-slate-400 rounded-lg transition cursor-pointer"
                          title={t.delete}
                        >
                          <LucideIcon name="Trash2" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Mobile Cards View */}
          <div className="block sm:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
            {sortedTransactions.map((tx) => {
              const categoryObj = CATEGORIES.find((cat) => cat.id === tx.category) || CATEGORIES[CATEGORIES.length - 1];
              const formattedDate = new Date(tx.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div key={tx.id} className="py-4 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                        {tx.description || (lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn)}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                        {formattedDate}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className={`font-bold font-mono text-sm ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                        {tx.type === 'income' ? '+' : '-'} {t.bdtSymbol} {tx.amount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${categoryObj.bgColor} ${categoryObj.textColor}`}>
                      <LucideIcon name={categoryObj.icon} size={10} />
                      {lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        id={`btn-mob-edit-${tx.id}`}
                        onClick={() => onEdit(tx)}
                        className="p-1.5 bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 rounded-lg hover:text-blue-600 transition cursor-pointer"
                      >
                        <LucideIcon name="Edit2" size={13} />
                      </button>
                      <button
                        id={`btn-mob-delete-${tx.id}`}
                        onClick={() => onDelete(tx.id)}
                        className="p-1.5 bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 rounded-lg hover:text-rose-50 transition cursor-pointer"
                      >
                        <LucideIcon name="Trash2" size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionList;
