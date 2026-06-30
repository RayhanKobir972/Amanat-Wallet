import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, Language } from '../types';
import { CATEGORIES } from '../constants';
import LucideIcon from './LucideIcon';

interface BazaarTrackerProps {
  transactions: Transaction[];
  lang: Language;
  onSave: (tx: {
    id?: string;
    amount: number;
    category: string;
    description: string;
    date: string;
    type: 'income' | 'expense';
  }) => void;
  onDelete: (id: string) => void;
}

export const BazaarTracker: React.FC<BazaarTrackerProps> = ({
  transactions,
  lang,
  onSave,
  onDelete,
}) => {
  // Filter only transactions belonging to Bazaar categories
  const bazaarCategories = ['bazaar_sobji', 'bazaar_mach', 'bazaar_mangso', 'bazaar_groceries'];
  
  const bazaarTransactions = transactions.filter((tx) =>
    bazaarCategories.includes(tx.category) && tx.type === 'expense'
  );

  // States for form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('bazaar_sobji');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');

  // Selected Month filter - defaults to current month
  const currentMonthStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthStr);

  // Populate form if editing
  const handleEditClick = (tx: Transaction) => {
    setEditingId(tx.id);
    setDescription(tx.description);
    setAmount(tx.amount.toString());
    setCategory(tx.category);
    setDate(tx.date);
    setError('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setDescription('');
    setAmount('');
    setCategory('bazaar_sobji');
    setDate(new Date().toISOString().split('T')[0]);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError(lang === 'bn' ? 'দয়া করে সঠিক টাকার পরিমাণ লিখুন।' : 'Please enter a valid amount.');
      return;
    }

    if (!description.trim()) {
      setError(lang === 'bn' ? 'দয়া করে বাজার সদাইয়ের বিবরণ লিখুন।' : 'Please enter item details/description.');
      return;
    }

    onSave({
      id: editingId || undefined,
      amount: parsedAmount,
      category,
      description: description.trim(),
      date,
      type: 'expense',
    });

    // Reset Form
    handleCancelEdit();
  };

  // Calculations based on month selection
  const filteredByMonth = bazaarTransactions.filter((tx) => {
    if (selectedMonth === 'all') return true;
    return tx.date.startsWith(selectedMonth);
  });

  const totalBazaarExpense = filteredByMonth.reduce((sum, tx) => sum + tx.amount, 0);

  const getSubcategoryTotal = (catId: string) => {
    return filteredByMonth
      .filter((tx) => tx.category === catId)
      .reduce((sum, tx) => sum + tx.amount, 0);
  };

  const totals = {
    sobji: getSubcategoryTotal('bazaar_sobji'),
    mach: getSubcategoryTotal('bazaar_mach'),
    mangso: getSubcategoryTotal('bazaar_mangso'),
    groceries: getSubcategoryTotal('bazaar_groceries'),
  };

  // Get list of unique months for the dropdown selector
  const availableMonths: string[] = Array.from(
    new Set<string>(bazaarTransactions.map((tx) => tx.date.substring(0, 7)))
  ).sort((a, b) => b.localeCompare(a));

  // Add current month to dropdown list if it isn't already there
  const currentMonth = currentMonthStr();
  if (!availableMonths.includes(currentMonth)) {
    availableMonths.unshift(currentMonth);
  }

  // Filter list by category and search text
  const finalFilteredList = filteredByMonth.filter((tx) => {
    const matchesCategory = activeFilter === 'all' || tx.category === activeFilter;
    const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Title & Introduction banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-700 p-5 sm:p-6 rounded-2xl text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/10 rounded-xl">
            <LucideIcon name="ShoppingBasket" size={24} className="text-emerald-200" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {lang === 'bn' ? 'বাসার বাজার ট্র্যাকার' : 'Home Grocery & Bazaar Tracker'}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              {lang === 'bn' 
                ? 'সবজি, মাছ, মাংস ও মুদি সদাইয়ের আলাদা হিসাব রাখুন। খরচগুলো স্বয়ংক্রিয়ভাবে মূল ওয়ালেট ব্যালেন্স থেকে বাদ যাবে।' 
                : 'Keep separate logs for vegetables, fish, meat, and groceries. Spent amounts automatically deduct from your main wallet.'}
            </p>
          </div>
        </div>
      </div>

      {/* Grid: Stats & Filter Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-900 border border-slate-800/80 p-4 rounded-xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">
              {lang === 'bn' ? 'মাস নির্বাচন করুন:' : 'Select Month:'}
            </span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono cursor-pointer"
            >
              <option value="all">{lang === 'bn' ? 'সব সময়' : 'All Time'}</option>
              {availableMonths.map((m) => {
                const [year, month] = m.split('-');
                const monthName = lang === 'bn' 
                  ? `${month}/${year}` 
                  : new Date(parseInt(year), parseInt(month) - 1).toLocaleString('default', { month: 'short', year: 'numeric' });
                return (
                  <option key={m} value={m}>
                    {monthName}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="text-xs text-slate-400">
            {lang === 'bn' 
              ? `মোট বাজার খরচের সংখ্যা: ${filteredByMonth.length} টি` 
              : `Total Bazaar Records: ${filteredByMonth.length}`}
          </div>
        </div>

        {/* Bento Cards for Bazaar */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {/* Main Total */}
          <div className="col-span-2 bg-slate-900 border border-emerald-950/40 p-4 rounded-2xl relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/5 rounded-full -mr-4 -mt-4" />
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-400">
                {lang === 'bn' ? 'সর্বমোট বাজার খরচ' : 'Total Bazaar Spend'}
              </span>
              <div className="p-1.5 bg-emerald-950/50 text-emerald-400 border border-emerald-800/20 rounded-lg">
                <LucideIcon name="Receipt" size={16} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 font-mono">
                ৳ {totalBazaarExpense.toLocaleString()}
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                {selectedMonth === 'all' 
                  ? (lang === 'bn' ? 'সব সময়ের যোগফল' : 'All time total') 
                  : (lang === 'bn' ? 'চলতি নির্বাচিত মাস' : 'For selected month')}
              </span>
            </div>
          </div>

          {/* Vegetables & Fruits */}
          <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400">
                {lang === 'bn' ? 'সবজি ও ফল' : 'Veg & Fruits'}
              </span>
              <div className="p-1.5 bg-green-950/50 text-green-400 border border-green-800/20 rounded-lg">
                <LucideIcon name="Leaf" size={14} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-lg font-bold text-slate-100 font-mono">
                ৳ {totals.sobji.toLocaleString()}
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-green-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${totalBazaarExpense > 0 ? (totals.sobji / totalBazaarExpense) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Fish */}
          <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400">
                {lang === 'bn' ? 'মাছ' : 'Fish'}
              </span>
              <div className="p-1.5 bg-sky-950/50 text-sky-400 border border-sky-800/20 rounded-lg">
                <LucideIcon name="Fish" size={14} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-lg font-bold text-slate-100 font-mono">
                ৳ {totals.mach.toLocaleString()}
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-sky-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${totalBazaarExpense > 0 ? (totals.mach / totalBazaarExpense) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Meat */}
          <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400">
                {lang === 'bn' ? 'মাংস' : 'Meat'}
              </span>
              <div className="p-1.5 bg-rose-950/50 text-rose-400 border border-rose-800/20 rounded-lg">
                <LucideIcon name="Beef" size={14} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-lg font-bold text-slate-100 font-mono">
                ৳ {totals.mangso.toLocaleString()}
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-rose-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${totalBazaarExpense > 0 ? (totals.mangso / totalBazaarExpense) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Groceries & Others */}
          <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl flex flex-col justify-between col-span-2 md:col-span-1">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400">
                {lang === 'bn' ? 'মুদি ও অন্যান্য' : 'Groceries'}
              </span>
              <div className="p-1.5 bg-yellow-950/50 text-yellow-400 border border-yellow-800/20 rounded-lg">
                <LucideIcon name="ShoppingBasket" size={14} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-lg font-bold text-slate-100 font-mono">
                ৳ {totals.groceries.toLocaleString()}
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full mt-2 overflow-hidden">
                <div 
                  className="bg-yellow-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${totalBazaarExpense > 0 ? (totals.groceries / totalBazaarExpense) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Form Left & List Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Form panel */}
        <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800/60">
            <LucideIcon name={editingId ? "Edit" : "PlusCircle"} className="text-emerald-500" />
            <h3 className="font-bold text-sm text-slate-200">
              {editingId 
                ? (lang === 'bn' ? 'বাজার সংশোধন করুন' : 'Edit Bazaar Purchase') 
                : (lang === 'bn' ? 'নতুন বাজার সদাই যোগ' : 'Add New Bazaar Item')}
            </h3>
          </div>

          {error && (
            <div className="text-xs bg-rose-950/40 border border-rose-800/30 text-rose-300 p-2.5 rounded-lg font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Description Input */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1.5">
                {lang === 'bn' ? 'বিবরণ (যেমন: ইলিশ মাছ ২ কেজি)' : 'Description (e.g. Fish, Beef 2kg)'}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={lang === 'bn' ? 'বাজারের বিবরণ লিখুন...' : 'Enter details...'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Amount & Date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1.5">
                  {lang === 'bn' ? 'টাকার পরিমাণ (৳)' : 'Amount (৳)'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono font-semibold"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1.5">
                  {lang === 'bn' ? 'বাজারের তারিখ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                  required
                />
              </div>
            </div>

            {/* Category selection */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1.5">
                {lang === 'bn' ? 'বাজারের ক্যাটাগরি' : 'Category'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCategory('bazaar_sobji')}
                  className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-left transition duration-150 cursor-pointer ${
                    category === 'bazaar_sobji'
                      ? 'border-green-700 bg-green-950/20 text-green-400'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LucideIcon name="Leaf" size={12} className={category === 'bazaar_sobji' ? 'text-green-400' : 'text-slate-500'} />
                  <span className="text-xs truncate">{lang === 'bn' ? 'সবজি ও ফল' : 'Veg & Fruits'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('bazaar_mach')}
                  className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-left transition duration-150 cursor-pointer ${
                    category === 'bazaar_mach'
                      ? 'border-sky-700 bg-sky-950/20 text-sky-400'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LucideIcon name="Fish" size={12} className={category === 'bazaar_mach' ? 'text-sky-400' : 'text-slate-500'} />
                  <span className="text-xs truncate">{lang === 'bn' ? 'মাছ' : 'Fish'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('bazaar_mangso')}
                  className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-left transition duration-150 cursor-pointer ${
                    category === 'bazaar_mangso'
                      ? 'border-rose-700 bg-rose-950/20 text-rose-400'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LucideIcon name="Beef" size={12} className={category === 'bazaar_mangso' ? 'text-rose-400' : 'text-slate-500'} />
                  <span className="text-xs truncate">{lang === 'bn' ? 'মাংস' : 'Meat'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('bazaar_groceries')}
                  className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-left transition duration-150 cursor-pointer ${
                    category === 'bazaar_groceries'
                      ? 'border-yellow-700 bg-yellow-950/20 text-yellow-400'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <LucideIcon name="ShoppingBasket" size={12} className={category === 'bazaar_groceries' ? 'text-yellow-400' : 'text-slate-500'} />
                  <span className="text-xs truncate">{lang === 'bn' ? 'মুদি সওদা' : 'Groceries'}</span>
                </button>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-4 rounded-xl text-xs transition duration-150 cursor-pointer shadow-sm shadow-emerald-700/10 flex items-center justify-center gap-1"
              >
                <LucideIcon name={editingId ? "Save" : "Plus"} size={13} />
                {editingId 
                  ? (lang === 'bn' ? 'আপডেট করুন' : 'Update Record') 
                  : (lang === 'bn' ? 'যোগ করুন' : 'Add Item')}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2 px-4 rounded-xl text-xs transition duration-150 cursor-pointer border border-slate-800"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Ledger lists (Right 2/3) */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-800/60">
            <div className="flex items-center gap-2">
              <LucideIcon name="History" className="text-slate-400" />
              <h3 className="font-bold text-sm text-slate-200">
                {lang === 'bn' ? 'বাজারের হিসাব খাতা' : 'Bazaar Ledger & Records'}
              </h3>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-48">
              <input
                type="text"
                placeholder={lang === 'bn' ? 'খুঁজুন...' : 'Search...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500">
                <LucideIcon name="Search" size={12} />
              </span>
            </div>
          </div>

          {/* Quick Category filter buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer ${
                activeFilter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-300'
              }`}
            >
              {lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Items'}
            </button>
            <button
              onClick={() => setActiveFilter('bazaar_sobji')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer ${
                activeFilter === 'bazaar_sobji'
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-950 text-green-500 border border-slate-800 hover:bg-green-950/20'
              }`}
            >
              <LucideIcon name="Leaf" size={10} />
              {lang === 'bn' ? 'সবজি ও ফল' : 'Veg & Fruits'}
            </button>
            <button
              onClick={() => setActiveFilter('bazaar_mach')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer ${
                activeFilter === 'bazaar_mach'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-950 text-sky-500 border border-slate-800 hover:bg-sky-950/20'
              }`}
            >
              <LucideIcon name="Fish" size={10} />
              {lang === 'bn' ? 'মাছ' : 'Fish'}
            </button>
            <button
              onClick={() => setActiveFilter('bazaar_mangso')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer ${
                activeFilter === 'bazaar_mangso'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-950 text-rose-500 border border-slate-800 hover:bg-rose-950/20'
              }`}
            >
              <LucideIcon name="Beef" size={10} />
              {lang === 'bn' ? 'মাংস' : 'Meat'}
            </button>
            <button
              onClick={() => setActiveFilter('bazaar_groceries')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer ${
                activeFilter === 'bazaar_groceries'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-slate-950 text-yellow-500 border border-slate-800 hover:bg-yellow-950/20'
              }`}
            >
              <LucideIcon name="ShoppingBasket" size={10} />
              {lang === 'bn' ? 'মুদি সওদা' : 'Groceries'}
            </button>
          </div>

          {/* List items with AnimatePresence */}
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            <AnimatePresence mode="popLayout">
              {finalFilteredList.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-800/80 rounded-xl"
                >
                  <LucideIcon name="Inbox" className="mx-auto text-slate-600 mb-2" size={24} />
                  {lang === 'bn' ? 'এই ফিল্টারে কোনো বাজার সদাই রেকর্ড পাওয়া যায়নি।' : 'No bazaar purchase records found.'}
                </motion.div>
              ) : (
                finalFilteredList.map((tx) => {
                  const categoryObj = CATEGORIES.find((cat) => cat.id === tx.category) || {
                    icon: 'ShoppingBasket',
                    textColor: 'text-slate-300',
                    bgColor: 'bg-slate-800',
                    nameBn: 'মুদি সওদা',
                    nameEn: 'Groceries'
                  };

                  return (
                    <motion.div
                      key={tx.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="bg-slate-950/40 border border-slate-800/40 p-3 rounded-xl flex items-center justify-between gap-3 hover:border-slate-800 transition duration-150"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Icon */}
                        <div className={`p-2 rounded-lg shrink-0 ${categoryObj.bgColor} ${categoryObj.textColor}`}>
                          <LucideIcon name={categoryObj.icon} size={15} />
                        </div>

                        {/* Text details */}
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold text-slate-200 truncate" title={tx.description}>
                            {tx.description}
                          </h4>
                          <div className="flex items-center gap-1.5 text-[9px] text-slate-500 mt-1">
                            <span className="font-mono">{tx.date}</span>
                            <span className="w-1 h-1 rounded-full bg-slate-700" />
                            <span className="font-medium">
                              {lang === 'bn' ? categoryObj.nameBn : categoryObj.nameEn}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Amount & Actions */}
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-xs font-bold text-slate-200 font-mono">
                          ৳ {tx.amount.toLocaleString()}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEditClick(tx)}
                            className="p-1 text-slate-400 hover:text-blue-400 rounded transition duration-150 hover:bg-slate-800/80 cursor-pointer"
                            title={lang === 'bn' ? 'সম্পাদনা' : 'Edit'}
                          >
                            <LucideIcon name="Edit" size={12} />
                          </button>
                          <button
                            onClick={() => onDelete(tx.id)}
                            className="p-1 text-slate-400 hover:text-rose-400 rounded transition duration-150 hover:bg-slate-800/80 cursor-pointer"
                            title={lang === 'bn' ? 'মুছে ফেলুন' : 'Delete'}
                          >
                            <LucideIcon name="Trash2" size={12} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BazaarTracker;
