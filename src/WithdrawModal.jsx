import React, { useState } from 'react';

const BTC_FEE_WALLET = 'bc1qhv8mfn4rdserq4xxaqfwhuk8j6vhypfr7e88q6';

export function WithdrawModal({
  isOpen,
  onClose,
  user,
  supabaseFetch,
  isSupabaseConfigured,
  storageKey,
  readStorage,
  writeStorage,
  onCreated,
  showToast,
}) {
  const [step, setStep] = useState('form'); // 'form' | 'fee'
  const [cashtag, setCashtag] = useState('');
  const [amount, setAmount] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const resetAndClose = () => {
    setStep('form');
    setCashtag('');
    setAmount('');
    setCopied(false);
    setError('');
    onClose();
  };

  const handleContinue = (e) => {
    e.preventDefault();
    const cleanTag = cashtag.trim();
    const numericAmount = Number(amount);

    if (!cleanTag.startsWith('$') || cleanTag.length < 2) {
      setError('Enter a valid Cash App $Cashtag (for example, $YourTag).');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a withdrawal amount greater than 0.');
      return;
    }

    setError('');
    setStep('fee');
  };

  const handleCopyBtc = async () => {
    try {
      await navigator.clipboard.writeText(BTC_FEE_WALLET);
      setCopied(true);
      showToast('BTC wallet address copied.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy automatically. Copy the BTC address manually.');
    }
  };

  const handleConfirmPaid = async () => {
    setSubmitting(true);
    setError('');

    const record = {
      user_id: user.id,
      cashtag: cashtag.trim(),
      amount: Number(amount),
      btc_address: BTC_FEE_WALLET,
      fee_paid: true,
      status: 'processing',
      created_at: new Date().toISOString(),
    };

    try {
      let saved = record;

      if (isSupabaseConfigured && user?.access_token) {
        const rows = await supabaseFetch('/rest/v1/withdrawals', {
          method: 'POST',
          token: user.access_token,
          body: {
            user_id: record.user_id,
            cashtag: record.cashtag,
            amount: record.amount,
            btc_address: record.btc_address,
            fee_paid: true,
            status: 'processing',
          },
        });
        if (Array.isArray(rows) && rows[0]) {
          saved = rows[0];
        }
      } else {
        const existing = readStorage(storageKey, []);
        const localRow = { ...record, id: `wd-${Date.now()}` };
        writeStorage(storageKey, [localRow, ...existing]);
        saved = localRow;
      }

      onCreated(saved);
      showToast('Withdrawal is now processing.');
      resetAndClose();
    } catch (err) {
      setError(err?.message || 'Failed to submit withdrawal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 text-white shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {step === 'form' ? 'Request Withdrawal' : 'BTC Transaction Fee'}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            className="text-slate-400 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        {step === 'form' ? (
          <form onSubmit={handleContinue} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-slate-300">
                Cash App $Cashtag
              </label>
              <input
                type="text"
                value={cashtag}
                onChange={(e) => setCashtag(e.target.value)}
                placeholder="$YourCashtag"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-400"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-slate-300">
                Amount (USD/USDC)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="250.00"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none focus:border-emerald-400"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 font-medium text-slate-950 hover:bg-emerald-400"
            >
              Continue
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-200">
              Kindly copy the BTC wallet and pay the transaction fee through Cash App.
              Once sent, tap <strong>I Have Paid</strong> to move your withdrawal to
              processing.
            </p>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-950 p-3">
              <span className="truncate font-mono text-xs text-emerald-300">
                {BTC_FEE_WALLET}
              </span>
              <button
                type="button"
                onClick={handleCopyBtc}
                className="shrink-0 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="w-1/3 rounded-lg border border-slate-700 px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPaid}
                className="w-2/3 rounded-lg bg-emerald-500 px-4 py-2.5 font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'I Have Paid'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
