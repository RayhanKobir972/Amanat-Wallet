import React, { useState, useEffect } from 'react';
import { Transaction, Language } from '../types';
import { CATEGORIES, TRANSLATIONS } from '../constants';
import LucideIcon from './LucideIcon';

interface TransactionFormProps {
  onClose: () => void;
  onSave: (tx: { id?: string; amount: number; category: string; description: string; date: string; type: 'income' | 'expense' }) => void;
  editingTransaction: Transaction | null;
  lang: Language;
}

export const TransactionForm: React.FC<TransactionFormProps> = ({
  onClose,
  onSave,
  editingTransaction,
  lang,
}) => {
  const t = TRANSLATIONS[lang];

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [error, setError] = useState<string>('');

  // Sync state if editing a transaction
  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toString());
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description);
      setDate(editingTransaction.date);
    } else {
      // Default to today's date in local timezone YYYY-MM-DD
      const todayStr = new Date().toISOString().split('T')[0];
      setDate(todayStr);
      setType('expense');
      setAmount('');
      setCategory('');
      setDescription('');
    }
    setError('');
  }, [editingTransaction]);

  // When changing type, make sure category resets if not compatible
  useEffect(() => {
    if (!editingTransaction) {
      setCategory('');
    }
  }, [type]);

  // Filter categories based on transaction type
  const availableCategories = CATEGORIES.filter((cat) => {
    if (type === 'income') {
      return ['salary', 'business', 'others'].includes(cat.id);
    } else {
      // Expenses can be anything except pure income sources and bazaar categories
      const isBazaar = cat.id.startsWith('bazaar_');
      if (isBazaar) {
        return editingTransaction?.category === cat.id;
      }
      return !['salary', 'business'].includes(cat.id);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || parseFloat(amount) <= 0) {
      setError(lang === 'bn' ? 'দয়া করে একটি সঠিক পরিমাণ লিখুন।' : 'Please enter a valid amount.');
      return;
    }
    if (!category) {
      setError(lang === 'bn' ? 'দয়া করে একটি ক্যাটাগরি নির্বাচন করুন।' : 'Please select a category.');
      return;
    }
    if (!date) {
      setError(lang === 'bn' ? 'দয়া করে তারিখ নির্বাচন করুন।' : 'Please select a date.');
      return;
    }

    onSave({
      id: editingTransaction?.id,
      amount: parseFloat(amount),
      category,
      description,
      date,
      type,
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm max-w-lg mx-auto">
      <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800/60 mb-6">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <LucideIcon name={editingTransaction ? 'Edit2' : 'Plus'} className="text-blue-600" />
          {editingTransaction ? t.editTransaction : t.addTransaction}
        </h3>
        <button
          id="btn-close-form"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
        >
          <LucideIcon name="X" size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Type Toggle Tabs */}
        <div>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-2">{t.type}</label>
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              id="btn-toggle-expense"
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 rounded-lg text-sm font-medium transition duration-150 cursor-pointer ${
                type === 'expense'
                  ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              {lang === 'bn' ? 'ব্যয় / খরচ' : 'Expense'}
            </button>
            <button
              id="btn-toggle-income"
              type="button"
              onClick={() => setType('income')}
              className={`py-2 rounded-lg text-sm font-medium transition duration-150 cursor-pointer ${
                type === 'income'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              {lang === 'bn' ? 'আয় / জোগান' : 'Income'}
            </button>
          </div>
        </div>

        {/* Amount Field */}
        <div>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">{t.amount}</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold font-mono text-lg">
              {t.bdtSymbol}
            </span>
            <input
              id="input-amount"
              type="number"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono text-lg transition duration-150"
              required
            />
          </div>
        </div>

        {/* Category Selector Grid */}
        <div>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">{t.category}</label>
          <div className="grid grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
            {availableCategories.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  id={`btn-cat-${cat.id}`}
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? `border-slate-800 dark:border-slate-300 ${cat.bgColor} ${cat.textColor} ring-2 ring-slate-800/10`
                      : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className={`p-1 rounded-lg ${cat.bgColor} ${cat.textColor}`}>
                    <LucideIcon name={cat.icon} size={14} />
                  </span>
                  <span className="truncate">
                    {lang === 'bn' ? cat.nameBn : cat.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Selector */}
        <div>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">{t.date}</label>
          <div className="relative">
            <input
              id="input-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition duration-150 text-sm"
              required
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1.5">{t.description}</label>
          <input
            id="input-description"
            type="text"
            placeholder={lang === 'bn' ? 'যেমন: বাজারের খরচ, তরকারি ও চাল...' : 'e.g., Grocery shopping, rent, etc.'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition duration-150 text-sm"
          />
        </div>

        {error && (
          <div className="text-xs text-rose-500 font-medium bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-950/40 p-2.5 rounded-lg flex items-center gap-1.5">
            <LucideIcon name="AlertTriangle" size={14} />
            <span>{error}</span>
          </div>
        )}

        {/* Form Action Buttons */}
        <div className="flex gap-3 pt-3">
          <button
            id="btn-cancel-form"
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-sm font-medium transition duration-150 cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            id="btn-save-transaction"
            type="submit"
            className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium transition duration-150 shadow-sm cursor-pointer"
          >
            {t.save}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TransactionForm;
