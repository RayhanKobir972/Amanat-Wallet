import React, { useState } from 'react';
import { Person, DebtEntry, Language } from '../types';
import LucideIcon from './LucideIcon';

interface DebtTrackerProps {
  lang: Language;
  persons: Person[];
  onUpdatePersons: (updated: Person[]) => void;
}

export default function DebtTracker({ lang, persons, onUpdatePersons }: DebtTrackerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  
  // States for Adding a Person
  const [isAddingPerson, setIsAddingPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');

  // States for Adding a Debt Entry
  const [entryAmount, setEntryAmount] = useState('');
  const [entryType, setEntryType] = useState<'gave' | 'received' | 'took' | 'paid_back'>('gave');
  const [entryDate, setEntryDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [entryDescription, setEntryDescription] = useState('');

  // State for Custom Confirmation Modal
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Translations dictionary for Debt Tracker
  const dtTranslations = {
    bn: {
      tabTitle: 'ধার ও দেনা হিসাব',
      subtitle: 'কার কাছ থেকে কত ধার নিলেন বা কাকে কত দিলেন তার ব্যক্তিগত খতিয়ান',
      searchPlaceholder: 'ব্যক্তির নাম দিয়ে খুঁজুন...',
      addPerson: 'নতুন ব্যক্তি যোগ করুন',
      personName: 'ব্যক্তির নাম',
      enterName: 'যেমন: আসাদ, কবির ভাই...',
      save: 'সংরক্ষণ করুন',
      cancel: 'বাতিল',
      noPersons: 'এখনো কোনো ব্যক্তির প্রোফাইল তৈরি করা হয়নি।',
      totalLent: 'পাওনা (আমি ধার দিয়েছি)',
      totalBorrowed: 'দেনা (আমি ধার নিয়েছি)',
      netStatus: 'বর্তমান স্থিতি',
      theyOweMe: 'আমি পাব (পাওনা)',
      iOweThem: 'আমি দেব (দেনা)',
      settled: 'পরিশোধিত / সমান-সমান',
      history: 'লেনদেন ইতিহাস',
      noEntries: 'এই প্রোফাইলে কোনো লেনদেনের তথ্য নেই।',
      addTransaction: 'নতুন লেনদেন যোগ করুন',
      iGave: 'আমি টাকা দিয়েছি (ধার প্রদান)',
      theyReturned: 'সে ফেরত দিয়েছে (পাওনা আদায়)',
      iTook: 'আমি টাকা নিয়েছি (ধার গ্রহণ)',
      iReturned: 'আমি ফেরত দিয়েছি (দেনা পরিশোধ)',
      amount: 'টাকার পরিমাণ',
      date: 'তারিখ',
      note: 'বিবরণ / নোট',
      deletePerson: 'প্রোফাইল মুছুন',
      deleteConfirm: 'আপনি কি নিশ্চিতভাবে এই প্রোফাইলটি মুছে ফেলতে চান? সমস্ত লেনদেনের ইতিহাস মুছে যাবে!',
      deleteEntryConfirm: 'আপনি কি এই এন্ট্রিটি মুছে ফেলতে চান?',
      settleAccount: 'হিসাব নিষ্পত্তি করুন',
      settleConfirm: 'আপনি কি নিশ্চিতভাবে বর্তমান হিসাব নিষ্পত্তি করতে চান? এটি একটি কাউন্টার এন্ট্রি যোগ করে মোট ব্যালেন্স ০ করে দেবে।',
      settleNote: 'হিসাব নিষ্পত্তি এন্ট্রি',
      backToList: 'তালিকায় ফিরে যান',
      bdtSymbol: '৳',
    },
    en: {
      tabTitle: 'Debts & Loans Ledger',
      subtitle: 'Keep a personal ledger of who you lent money to or borrowed from',
      searchPlaceholder: 'Search person by name...',
      addPerson: 'Add New Person',
      personName: 'Person Name',
      enterName: 'e.g., Asad, Kabir Bhai...',
      save: 'Save',
      cancel: 'Cancel',
      noPersons: 'No person profiles created yet.',
      totalLent: 'Owed to Me (Lent)',
      totalBorrowed: 'I Owe (Borrowed)',
      netStatus: 'Net Status',
      theyOweMe: 'They Owe Me',
      iOweThem: 'I Owe Them',
      settled: 'Settled',
      history: 'Transaction History',
      noEntries: 'No transactions found for this profile.',
      addTransaction: 'Add Transaction Entry',
      iGave: 'I Gave / Lent Money',
      theyReturned: 'They Returned / Paid Me Back',
      iTook: 'I Took / Borrowed Money',
      iReturned: 'I Returned / Paid Them Back',
      amount: 'Amount',
      date: 'Date',
      note: 'Description / Note',
      deletePerson: 'Delete Profile',
      deleteConfirm: 'Are you sure you want to delete this profile? All transaction history will be lost!',
      deleteEntryConfirm: 'Are you sure you want to delete this entry?',
      settleAccount: 'Settle Account',
      settleConfirm: 'Are you sure you want to settle the account? This will insert a counter transaction to bring the balance to 0.',
      settleNote: 'Settlement Entry',
      backToList: 'Back to List',
      bdtSymbol: '৳',
    }
  };

  const t = dtTranslations[lang];

  // Helper calculation for a person
  const getPersonStats = (person: Person) => {
    const totalGave = person.entries
      .filter((e) => e.type === 'gave')
      .reduce((sum, e) => sum + e.amount, 0);
    const totalReceived = person.entries
      .filter((e) => e.type === 'received')
      .reduce((sum, e) => sum + e.amount, 0);
    const totalTook = person.entries
      .filter((e) => e.type === 'took')
      .reduce((sum, e) => sum + e.amount, 0);
    const totalPaidBack = person.entries
      .filter((e) => e.type === 'paid_back')
      .reduce((sum, e) => sum + e.amount, 0);

    const activeLent = Math.max(0, totalGave - totalReceived);
    const activeBorrowed = Math.max(0, totalTook - totalPaidBack);
    const net = activeLent - activeBorrowed;

    return {
      lent: activeLent,
      borrowed: activeBorrowed,
      totalGave,
      totalReceived,
      totalTook,
      totalPaidBack,
      net
    };
  };

  // 1. Add Person handler
  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;

    const newPerson: Person = {
      id: `person_${Date.now()}`,
      name: newPersonName.trim(),
      entries: [],
    };

    onUpdatePersons([newPerson, ...persons]);
    setNewPersonName('');
    setIsAddingPerson(false);
    setSelectedPersonId(newPerson.id);
  };

  // 2. Delete Person handler
  const handleDeletePerson = (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: t.deletePerson,
      message: t.deleteConfirm,
      onConfirm: () => {
        onUpdatePersons(persons.filter((p) => p.id !== id));
        setSelectedPersonId(null);
        setConfirmModal(null);
      },
    });
  };

  // 3. Add Debt Entry handler
  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPersonId) return;
    const amt = parseFloat(entryAmount);
    if (isNaN(amt) || amt <= 0) return;

    const newEntry: DebtEntry = {
      id: `entry_${Date.now()}`,
      amount: amt,
      type: entryType,
      date: entryDate,
      description: entryDescription.trim(),
    };

    const updated = persons.map((p) => {
      if (p.id === selectedPersonId) {
        return {
          ...p,
          entries: [newEntry, ...p.entries],
        };
      }
      return p;
    });

    onUpdatePersons(updated);
    setEntryAmount('');
    setEntryDescription('');
  };

  // 4. Delete individual entry
  const handleDeleteEntry = (personId: string, entryId: string) => {
    setConfirmModal({
      isOpen: true,
      title: lang === 'bn' ? 'লেনদেন মুছুন' : 'Delete Entry',
      message: t.deleteEntryConfirm,
      onConfirm: () => {
        const updated = persons.map((p) => {
          if (p.id === personId) {
            return {
              ...p,
              entries: p.entries.filter((e) => e.id !== entryId),
            };
          }
          return p;
        });
        onUpdatePersons(updated);
        setConfirmModal(null);
      },
    });
  };

  // 5. Settle entire balance with a counter-entry
  const handleSettleAccount = (personId: string) => {
    const person = persons.find((p) => p.id === personId);
    if (!person) return;

    const { net } = getPersonStats(person);
    if (net === 0) return;

    setConfirmModal({
      isOpen: true,
      title: t.settleAccount,
      message: t.settleConfirm,
      onConfirm: () => {
        const settleEntry: DebtEntry = {
          id: `entry_${Date.now()}`,
          amount: Math.abs(net),
          type: net > 0 ? 'received' : 'paid_back', // If they owed us (net > 0), we received back. If we owed them (net < 0), we paid back.
          date: new Date().toISOString().split('T')[0],
          description: t.settleNote,
        };

        const updated = persons.map((p) => {
          if (p.id === personId) {
            return {
              ...p,
              entries: [settleEntry, ...p.entries],
            };
          }
          return p;
        });

        onUpdatePersons(updated);
        setConfirmModal(null);
      },
    });
  };

  // Filters persons by search query
  const filteredPersons = persons.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedPerson = persons.find((p) => p.id === selectedPersonId);

  // Overall statistics for all profiles
  const overallStats = persons.reduce(
    (acc, p) => {
      const { lent, borrowed } = getPersonStats(p);
      acc.totalLent += lent;
      acc.totalBorrowed += borrowed;
      return acc;
    },
    { totalLent: 0, totalBorrowed: 0 }
  );

  const netOverall = overallStats.totalLent - overallStats.totalBorrowed;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-600 p-6 rounded-2xl text-white shadow-md">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight flex items-center gap-2">
            <LucideIcon name="Users" size={24} />
            {t.tabTitle}
          </h2>
          <p className="text-blue-100 mt-1 text-xs sm:text-sm">
            {t.subtitle}
          </p>
        </div>
        <button
          id="btn-add-person"
          onClick={() => setIsAddingPerson(true)}
          className="flex items-center justify-center gap-2 bg-white text-blue-700 hover:bg-blue-50 px-5 py-2.5 rounded-xl font-medium shadow-sm transition-all duration-200 active:scale-95 text-sm cursor-pointer self-start md:self-center"
        >
          <LucideIcon name="UserPlus" size={18} />
          {t.addPerson}
        </button>
      </div>

      {/* Main Grid View */}
      {!selectedPersonId ? (
        <div className="space-y-6">
          {/* Quick Stats Grid */}
          {persons.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400 font-medium">{t.totalLent}</span>
                  <div className="w-7 h-7 bg-emerald-500/10 text-emerald-500 rounded-lg flex items-center justify-center">
                    <LucideIcon name="ArrowUpRight" size={16} />
                  </div>
                </div>
                <span className="text-xl font-bold text-emerald-500 font-mono">
                  {t.bdtSymbol} {overallStats.totalLent.toLocaleString()}
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400 font-medium">{t.totalBorrowed}</span>
                  <div className="w-7 h-7 bg-rose-500/10 text-rose-500 rounded-lg flex items-center justify-center">
                    <LucideIcon name="ArrowDownLeft" size={16} />
                  </div>
                </div>
                <span className="text-xl font-bold text-rose-500 font-mono">
                  {t.bdtSymbol} {overallStats.totalBorrowed.toLocaleString()}
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400 font-medium">{t.netStatus}</span>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    netOverall > 0 ? 'bg-emerald-500/10 text-emerald-500' : netOverall < 0 ? 'bg-rose-500/10 text-rose-500' : 'bg-slate-800 text-slate-400'
                  }`}>
                    <LucideIcon name="TrendingUp" size={16} />
                  </div>
                </div>
                <span className={`text-xl font-bold font-mono ${
                  netOverall > 0 ? 'text-emerald-500' : netOverall < 0 ? 'text-rose-500' : 'text-slate-400'
                }`}>
                  {netOverall > 0 ? '+' : ''}{t.bdtSymbol} {netOverall.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 block mt-1">
                  {netOverall > 0 ? t.theyOweMe : netOverall < 0 ? t.iOweThem : t.settled}
                </span>
              </div>
            </div>
          )}

          {/* Search Bar */}
          <div className="flex items-center justify-between gap-4 bg-slate-900 border border-slate-800/80 p-4 rounded-2xl shadow-sm">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <LucideIcon name="Search" size={16} />
              </span>
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition duration-150"
              />
            </div>
          </div>

          {/* Add Person Modal/Card */}
          {isAddingPerson && (
            <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-md max-w-md mx-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                <h3 className="font-bold text-white flex items-center gap-1.5">
                  <LucideIcon name="UserPlus" className="text-blue-500" />
                  {t.addPerson}
                </h3>
                <button
                  onClick={() => setIsAddingPerson(false)}
                  className="text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <LucideIcon name="X" size={16} />
                </button>
              </div>
              <form onSubmit={handleAddPerson} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1.5">{t.personName}</label>
                  <input
                    type="text"
                    required
                    placeholder={t.enterName}
                    value={newPersonName}
                    onChange={(e) => setNewPersonName(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsAddingPerson(false)}
                    className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium transition cursor-pointer"
                  >
                    {t.save}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Person Profiles List */}
          {filteredPersons.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800/80 p-12 rounded-2xl text-center space-y-3">
              <div className="w-12 h-12 bg-slate-800 text-slate-500 rounded-full flex items-center justify-center mx-auto">
                <LucideIcon name="Users" size={22} />
              </div>
              <p className="text-slate-400 text-sm font-medium">{t.noPersons}</p>
              {!isAddingPerson && (
                <button
                  onClick={() => setIsAddingPerson(true)}
                  className="text-xs font-semibold text-blue-500 hover:underline cursor-pointer"
                >
                  {t.addPerson}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPersons.map((p) => {
                const { lent, borrowed, net } = getPersonStats(p);
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPersonId(p.id)}
                    className="bg-slate-900 hover:bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 p-5 rounded-2xl shadow-xs transition-all duration-200 cursor-pointer flex flex-col justify-between group relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-300 group-hover:bg-blue-600/10 group-hover:text-blue-400 transition">
                          <LucideIcon name="User" size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-white group-hover:text-blue-400 transition">
                            {p.name}
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            {p.entries.length} {lang === 'bn' ? 'টি লেনদেন' : 'Entries'}
                          </span>
                        </div>
                      </div>
                      <LucideIcon name="ChevronRight" size={16} className="text-slate-500 group-hover:text-slate-300 transition" />
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800/60 text-xs">
                      <div>
                        <span className="text-slate-400 text-[10px] block">{t.totalLent}</span>
                        <span className="font-mono font-bold text-emerald-500">
                          {t.bdtSymbol} {lent.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block">{t.totalBorrowed}</span>
                        <span className="font-mono font-bold text-rose-500">
                          {t.bdtSymbol} {borrowed.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Net balance ribbon */}
                    <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                      <span className="text-[10px] uppercase font-bold text-slate-400">{t.netStatus}</span>
                      <span className={`font-mono font-bold text-sm px-2 py-0.5 rounded-md ${
                        net > 0 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : net < 0 
                          ? 'bg-rose-500/10 text-rose-400' 
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {net > 0 ? 'আমি পাব' : net < 0 ? 'আমি দেব' : t.settled}: {t.bdtSymbol} {Math.abs(net).toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Detailed View of Selected Person's Profile */
        selectedPerson && (
          <div className="space-y-6">
            {/* Back Button and Actions Header */}
            <div className="flex items-center justify-between gap-4 bg-slate-900 border border-slate-800/80 p-4 rounded-2xl shadow-sm">
              <button
                onClick={() => setSelectedPersonId(null)}
                className="flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
              >
                <LucideIcon name="ArrowLeft" size={16} />
                {t.backToList}
              </button>

              <div className="flex gap-2">
                {getPersonStats(selectedPerson).net !== 0 && (
                  <button
                    onClick={() => handleSettleAccount(selectedPerson.id)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded-xl text-xs font-semibold transition cursor-pointer border border-emerald-500/20"
                  >
                    <LucideIcon name="CheckCircle2" size={14} />
                    {t.settleAccount}
                  </button>
                )}
                <button
                  onClick={() => handleDeletePerson(selectedPerson.id)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 rounded-xl text-xs font-semibold transition cursor-pointer border border-rose-500/20"
                >
                  <LucideIcon name="Trash2" size={14} />
                  {t.deletePerson}
                </button>
              </div>
            </div>

            {/* Profile Overview Card */}
            <div className="bg-slate-900 border border-slate-800/80 p-6 rounded-2xl shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-blue-600/10 text-blue-400 rounded-2xl flex items-center justify-center shadow-inner">
                  <LucideIcon name="User" size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-white">{selectedPerson.name}</h3>
                  <p className="text-slate-400 text-xs mt-1">
                    {lang === 'bn' ? 'প্রোফাইল খতিয়ান ও ধার রেকর্ড' : 'Personal ledger & loans tracking'}
                  </p>
                </div>
              </div>

              {/* Net Balance Panel */}
              <div className="flex items-center gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800/60">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wide">
                    {t.netStatus}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xl font-bold font-mono ${
                      getPersonStats(selectedPerson).net > 0 
                        ? 'text-emerald-400' 
                        : getPersonStats(selectedPerson).net < 0 
                        ? 'text-rose-400' 
                        : 'text-slate-400'
                    }`}>
                      {getPersonStats(selectedPerson).net > 0 ? '+' : ''}
                      {t.bdtSymbol} {getPersonStats(selectedPerson).net.toLocaleString()}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-md font-bold ${
                      getPersonStats(selectedPerson).net > 0 
                        ? 'bg-emerald-500/15 text-emerald-400' 
                        : getPersonStats(selectedPerson).net < 0 
                        ? 'bg-rose-500/15 text-rose-400' 
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {getPersonStats(selectedPerson).net > 0 
                        ? (lang === 'bn' ? 'আমি পাব' : 'Owed to Me') 
                        : getPersonStats(selectedPerson).net < 0 
                        ? (lang === 'bn' ? 'আমি দেব' : 'I Owe Them') 
                        : t.settled}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form to Add Transaction */}
              <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-sm lg:col-span-5 space-y-4">
                <h4 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800/80">
                  <LucideIcon name="PlusCircle" className="text-blue-500" size={18} />
                  {t.addTransaction}
                </h4>

                <form onSubmit={handleAddEntry} className="space-y-4">
                  {/* Ledger Entry Type Tabs */}
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setEntryType('gave')}
                      className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                        entryType === 'gave'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.iGave}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryType('received')}
                      className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                        entryType === 'received'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.theyReturned}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryType('took')}
                      className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                        entryType === 'took'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.iTook}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryType('paid_back')}
                      className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                        entryType === 'paid_back'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.iReturned}
                    </button>
                  </div>

                  {/* Amount Input */}
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1.5">{t.amount}</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 font-bold text-sm">
                        {t.bdtSymbol}
                      </span>
                      <input
                        type="number"
                        required
                        min="1"
                        placeholder="0.00"
                        value={entryAmount}
                        onChange={(e) => setEntryAmount(e.target.value)}
                        className="w-full pl-8 pr-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                      />
                    </div>
                  </div>

                  {/* Date Input */}
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1.5">{t.date}</label>
                    <input
                      type="date"
                      required
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>

                  {/* Note Input */}
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1.5">{t.note}</label>
                    <input
                      type="text"
                      placeholder={lang === 'bn' ? 'যেমন: হাত খরচ, ক্যাফে বিল পরিশোধ...' : 'e.g., Pocket money, cafe bill payback...'}
                      value={entryDescription}
                      onChange={(e) => setEntryDescription(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition duration-150 cursor-pointer"
                  >
                    {t.save}
                  </button>
                </form>
              </div>

              {/* Transaction History Log list */}
              <div className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl shadow-sm lg:col-span-7 space-y-4">
                <h4 className="text-sm font-bold text-white flex items-center gap-2 pb-3 border-b border-slate-800/80">
                  <LucideIcon name="History" className="text-blue-500" size={18} />
                  {t.history}
                </h4>

                 {selectedPerson.entries.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <div className="w-10 h-10 bg-slate-800 text-slate-500 rounded-full flex items-center justify-center mx-auto">
                      <LucideIcon name="Inbox" size={18} />
                    </div>
                    <p className="text-slate-400 text-xs font-medium">{t.noEntries}</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                    {selectedPerson.entries.map((entry) => {
                      const getEntryConfig = (type: 'gave' | 'received' | 'took' | 'paid_back') => {
                        switch (type) {
                          case 'gave':
                            return {
                              label: t.iGave,
                              bgClass: 'bg-blue-500/10 text-blue-400',
                              icon: 'ArrowUpRight',
                              amountClass: 'text-blue-400',
                              sign: '+'
                            };
                          case 'received':
                            return {
                              label: t.theyReturned,
                              bgClass: 'bg-emerald-500/10 text-emerald-400',
                              icon: 'ArrowDownLeft',
                              amountClass: 'text-emerald-400',
                              sign: '-'
                            };
                          case 'took':
                            return {
                              label: t.iTook,
                              bgClass: 'bg-rose-500/10 text-rose-400',
                              icon: 'ArrowDownLeft',
                              amountClass: 'text-rose-400',
                              sign: '+'
                            };
                          case 'paid_back':
                            return {
                              label: t.iReturned,
                              bgClass: 'bg-teal-500/10 text-teal-400',
                              icon: 'ArrowUpRight',
                              amountClass: 'text-teal-400',
                              sign: '-'
                            };
                        }
                      };

                      const cfg = getEntryConfig(entry.type);

                      return (
                        <div
                          key={entry.id}
                          className="p-3 bg-slate-950 rounded-xl border border-slate-800/60 flex items-center justify-between gap-4 group/item"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${cfg.bgClass}`}>
                              <LucideIcon name={cfg.icon} size={15} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-200">
                                  {cfg.label}
                                </span>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  {entry.date}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {entry.description || (lang === 'bn' ? 'কোনো বিবরণ নেই' : 'No description')}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className={`font-mono font-bold text-sm ${cfg.amountClass}`}>
                              {cfg.sign}{t.bdtSymbol}{entry.amount.toLocaleString()}
                            </span>
                            <button
                              onClick={() => handleDeleteEntry(selectedPerson.id, entry.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg transition hover:bg-slate-900 cursor-pointer"
                              title={lang === 'bn' ? 'মুছে ফেলুন' : 'Delete Entry'}
                            >
                              <LucideIcon name="Trash2" size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3 text-amber-500">
              <LucideIcon name="AlertTriangle" size={20} />
              <h3 className="text-sm font-bold text-slate-100">{confirmModal.title}</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{confirmModal.message}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition shadow-lg shadow-rose-600/10 cursor-pointer"
              >
                {lang === 'bn' ? 'হ্যাঁ, নিশ্চিত' : 'Yes, Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
