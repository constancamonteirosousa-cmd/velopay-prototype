import React, { useState, useEffect } from 'react';
import {
  Lock,
  Zap,
  ReceiptText,
  Check,
  AlertCircle,
  ArrowLeft,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import { formatIban, validateIban } from './utils/ibanValidator';

type Step = 1 | 2 | 3 | 4;
type RecipientType = 'business' | 'individual';

const EXCHANGE_RATES: Record<string, { rate: number; symbol: string; flag: string }> = {
  EUR: { rate: 0.921, symbol: '€', flag: '🇪🇺' },
  GBP: { rate: 0.788, symbol: '£', flag: '🇬🇧' },
};

export function App() {
  const [step, setStep] = useState<Step>(1);

  // Step 1 state
  const [sendAmountInput, setSendAmountInput] = useState<string>('5,000.00');
  const [targetCurrency, setTargetCurrency] = useState<'EUR' | 'GBP'>('EUR');
  const [secondsLeft, setSecondsLeft] = useState<number>(29 * 60 + 45);

  // Step 2 state
  const [recipientType, setRecipientType] = useState<RecipientType>('business');
  const [recipientName, setRecipientName] = useState<string>('Constança Sousa Design');
  const [iban, setIban] = useState<string>('DE89 3704 0044 0532 0130 00');
  const [isVerifyingIban, setIsVerifyingIban] = useState<boolean>(false);

  // Step 3 state
  const [paymentReference, setPaymentReference] = useState<string>('INV-2026-042 · Design retainer');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Step 4 state
  const [referenceId, setReferenceId] = useState<string>('VP-849201');

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 29 * 60 + 45));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const numericSend = Math.max(0, parseFloat(sendAmountInput.replace(/,/g, '')) || 0);
  const feeRate = 0.0009;
  const transferFee = numericSend > 0 ? Math.max(4.5, Number((numericSend * feeRate).toFixed(2))) : 0;
  const netConvertedUsd = Math.max(0, numericSend - transferFee);
  const activeRate = EXCHANGE_RATES[targetCurrency].rate;
  const recipientGets = Number((netConvertedUsd * activeRate).toFixed(2));
  const swiftSavings = numericSend > 0 ? Number(Math.max(25, numericSend * 0.0284).toFixed(2)) : 0;

  const formatMoney = (value: number) =>
    value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleSendInputBlur = () => {
    setSendAmountInput(formatMoney(numericSend));
  };

  const handleIbanChange = (value: string) => {
    const formatted = formatIban(value);
    setIban(formatted);
    setIsVerifyingIban(true);
  };

  useEffect(() => {
    if (!isVerifyingIban) return;
    const timeout = setTimeout(() => setIsVerifyingIban(false), 320);
    return () => clearTimeout(timeout);
  }, [iban, isVerifyingIban]);

  const ibanStatus = validateIban(iban);

  const handleConfirmSend = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      setReferenceId(`VP-${randomDigits}`);
      setIsSubmitting(false);
      setStep(4);
    }, 850);
  };

  const handleDownloadReceipt = () => {
    const receiptText = [
      'VELOPAY INTERNATIONAL TRANSFER RECEIPT',
      '======================================',
      `Reference ID: ${referenceId}`,
      `Status: In transit · ${ibanStatus.network ?? 'SEPA Instant'}`,
      `Date: ${new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })}`,
      '',
      `Amount sent: $${formatMoney(numericSend)} USD`,
      `Transfer fee: $${formatMoney(transferFee)} USD`,
      `Guaranteed rate: 1 USD = ${activeRate.toFixed(4)} ${targetCurrency}`,
      `Recipient gets: ${EXCHANGE_RATES[targetCurrency].symbol}${formatMoney(recipientGets)} ${targetCurrency}`,
      '',
      `Recipient: ${recipientName} (${recipientType === 'business' ? 'Business / Contractor' : 'Individual'})`,
      `IBAN: ${iban}`,
      `Bank: ${ibanStatus.bankName ?? 'Partner Bank'}`,
      `Payment reference: ${paymentReference}`,
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${referenceId}-receipt.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleResetFlow = () => {
    setStep(1);
    setSendAmountInput('5,000.00');
  };

  const navSteps = [
    { num: 1, label: '1. Amount' },
    { num: 2, label: '2. Recipient' },
    { num: 3, label: '3. Review' },
    { num: 4, label: '4. Done' },
  ];

  return (
    <div className="min-h-screen bg-[#E5E9F0] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="w-full bg-white border-b border-slate-200/80 px-6 md:px-12 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={handleResetFlow}
          className="text-xl font-bold tracking-tight text-[#0F172A] cursor-pointer"
        >
          VeloPay
        </button>

        <nav aria-label="Transfer progress" className="flex items-center gap-2 sm:gap-3">
          {navSteps.map((item, idx) => {
            const isActive = step === item.num;
            const isCompleted = step > item.num;
            return (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  disabled={item.num > step || step === 4}
                  onClick={() => {
                    if (item.num < step && step !== 4) setStep(item.num as Step);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#DBEAFE] text-[#1D4ED8] font-semibold'
                      : isCompleted
                      ? 'text-slate-700 hover:text-[#1D4ED8] cursor-pointer'
                      : 'text-slate-400 cursor-default'
                  }`}
                >
                  {item.label}
                </button>
                {idx < navSteps.length - 1 && (
                  <span className="hidden sm:inline-block w-5 h-[1px] bg-slate-200" />
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </header>

      {/* Centered Card Canvas */}
      <main className="flex-1 flex items-start justify-center px-4 pt-10 pb-16 sm:pt-14">
        <div className="w-full max-w-[540px] bg-white rounded-3xl border border-slate-200/70 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] p-7 sm:p-8 transition-all duration-300">
          {/* STEP 1 — AMOUNT & FEES */}
          {step === 1 && (
            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
                STEP 1 · AMOUNT & FEES
              </p>
              <h1 className="text-2xl font-bold text-[#0F172A] mt-1.5">Cross-border payment</h1>

              <div className="inline-flex items-center gap-2 bg-[#F1F0EC] text-slate-700 text-xs font-medium px-3 py-1.5 rounded-full mt-3">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  1 USD = {activeRate.toFixed(4)} {targetCurrency} · Rate locked{' '}
                  {formatTimer(secondsLeft)}
                </span>
              </div>

              <div className="mt-6">
                <label className="block text-xs font-medium text-slate-600 mb-2">
                  You send exactly
                </label>
                <div className="flex items-center justify-between gap-4">
                  <div className="inline-flex items-center gap-2 bg-[#F1F0EC] px-3.5 py-2 rounded-full text-sm font-semibold text-slate-800 shrink-0">
                    <span>🇺🇸</span>
                    <span>USD</span>
                  </div>
                  <div className="inline-flex items-baseline justify-end">
                    <span className="text-3xl sm:text-[34px] font-bold text-[#0F172A] mr-0.5 select-none">
                      $
                    </span>
                    <input
                      type="text"
                      value={sendAmountInput}
                      onChange={(e) => setSendAmountInput(e.target.value)}
                      onBlur={handleSendInputBlur}
                      aria-label="You send amount in USD"
                      className="w-[155px] sm:w-[175px] text-right text-3xl sm:text-[34px] font-bold text-[#0F172A] bg-transparent border-b border-transparent focus:border-[#1D4ED8] focus:outline-none tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 pb-6 border-b border-slate-100">
                <label className="block text-xs font-medium text-slate-600 mb-2">
                  Recipient gets
                </label>
                <div className="flex items-center justify-between gap-4">
                  <div className="relative inline-flex items-center">
                    <select
                      value={targetCurrency}
                      onChange={(e) => setTargetCurrency(e.target.value as 'EUR' | 'GBP')}
                      aria-label="Target currency"
                      className="appearance-none bg-[#F1F0EC] pl-9 pr-8 py-2 rounded-full text-sm font-semibold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                    >
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                    <span className="pointer-events-none absolute left-3 text-sm">
                      {EXCHANGE_RATES[targetCurrency].flag}
                    </span>
                    <ChevronDown className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-slate-500" />
                  </div>
                  <div className="text-right text-3xl sm:text-[34px] font-bold text-[#0F172A] tabular-nums">
                    {EXCHANGE_RATES[targetCurrency].symbol}
                    {formatMoney(recipientGets)}
                  </div>
                </div>
              </div>

              <div className="py-5 space-y-4 border-b border-slate-100">
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Arrives</p>
                    <p className="text-sm font-semibold text-[#0F172A]">Today - in seconds</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3.5">
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                      <ReceiptText className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-medium text-slate-600">Transfer fee</p>
                  </div>
                  <p className="text-xs font-semibold text-[#0F172A] tabular-nums">
                    → ${formatMoney(transferFee)} (0.09%)
                  </p>
                </div>
              </div>

              <div className="mt-5 bg-[#EFF4FF] text-slate-700 text-xs px-4 py-3 rounded-xl">
                <span className="font-semibold text-[#0F172A]">
                  Estimated savings: ${formatMoney(swiftSavings)}
                </span>{' '}
                vs. SWIFT bank wire.
              </div>

              <button
                type="button"
                disabled={numericSend <= 0}
                onClick={() => setStep(2)}
                className="mt-5 w-full bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] disabled:bg-slate-300 text-white font-semibold text-sm py-3.5 rounded-full transition-all cursor-pointer"
              >
                Continue to recipient
              </button>
            </div>
          )}

          {/* STEP 2 — RECIPIENT & VALIDATION */}
          {step === 2 && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
                  STEP 2 · RECIPIENT DETAILS
                </p>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              <h1 className="text-2xl font-bold text-[#0F172A] mt-1.5">
                Who are you sending money to?
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Sending ${formatMoney(numericSend)} · Recipient gets {formatMoney(recipientGets)}{' '}
                {targetCurrency}
              </p>

              <div className="mt-5 grid grid-cols-2 bg-[#F1F5F9] rounded-lg overflow-hidden border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => setRecipientType('business')}
                  className={`py-2.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    recipientType === 'business'
                      ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Business / Contractor
                </button>
                <button
                  type="button"
                  onClick={() => setRecipientType('individual')}
                  className={`py-2.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    recipientType === 'individual'
                      ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Individual
                </button>
              </div>

              <div className="mt-5">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Recipient name
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Constança Sousa Design"
                  className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">IBAN</label>
                <input
                  type="text"
                  value={iban}
                  onChange={(e) => handleIbanChange(e.target.value)}
                  placeholder="DE89 3704 0044 0532 0130 00"
                  className={`w-full px-3.5 py-2.5 text-sm font-mono text-[#0F172A] bg-white border rounded-xl focus:outline-none transition-colors ${
                    isVerifyingIban
                      ? 'border-slate-300'
                      : ibanStatus.isValid
                      ? 'border-slate-300 focus:border-[#1D4ED8]'
                      : 'border-[#DC2626] ring-2 ring-[#DC2626]/10'
                  }`}
                />

                <div className="mt-3">
                  {isVerifyingIban ? (
                    <div className="flex items-center gap-2 bg-slate-50 text-slate-600 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200">
                      <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
                      <span>Verifying IBAN checksum...</span>
                    </div>
                  ) : ibanStatus.isValid ? (
                    <div className="flex items-center gap-2 bg-[#ECFDF5] text-[#065F46] text-xs px-3.5 py-2.5 rounded-xl">
                      <span className="w-4 h-4 rounded-full bg-[#D1FAE5] flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-[#059669]" />
                      </span>
                      <span>
                        <strong className="font-semibold">Verified:</strong> {ibanStatus.bankName} ·{' '}
                        {ibanStatus.network}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-[#FEF2F2] text-[#B91C1C] text-xs px-3.5 py-2.5 rounded-xl">
                      <span className="w-4 h-4 rounded-full bg-[#FEE2E2] flex items-center justify-center shrink-0">
                        <AlertCircle className="w-3 h-3 text-[#DC2626]" />
                      </span>
                      <span>
                        <strong className="font-semibold">Invalid IBAN.</strong> Check the digits
                        and try again.
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500">
                  <span>Quick test:</span>
                  <button
                    type="button"
                    onClick={() => handleIbanChange('DE89 3704 0044 0532 0130 00')}
                    className="font-mono font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    DE89 3704...0130 00
                  </button>
                  <button
                    type="button"
                    onClick={() => handleIbanChange('ES91 2100 0418 4502 0005 1332')}
                    className="font-mono font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    ES91 2100...05 1332
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => handleIbanChange('DE89 3704 0044 0532 0130 99')}
                    className="font-medium text-[#B91C1C] hover:underline cursor-pointer"
                  >
                    Test invalid
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!ibanStatus.isValid || !recipientName.trim() || isVerifyingIban}
                onClick={() => setStep(3)}
                className="mt-6 w-full bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm py-3.5 rounded-full transition-all cursor-pointer"
              >
                Continue to review
              </button>
            </div>
          )}

          {/* STEP 3 — REVIEW & CONFIRM */}
          {step === 3 && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
                  STEP 3 · REVIEW & CONFIRM
                </p>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              <h1 className="text-2xl font-bold text-[#0F172A] mt-1.5">Review payment details</h1>

              <div className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC]/70 p-4 space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">You send</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    ${formatMoney(numericSend)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Transfer fee</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    ${formatMoney(transferFee)}
                  </span>
                </div>
                <div className="flex justify-between text-xs pb-2.5 border-b border-slate-200/70">
                  <span className="text-slate-500">Guaranteed rate</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    1 USD = {activeRate.toFixed(4)} {targetCurrency}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-xs font-semibold text-[#0F172A]">Recipient gets</span>
                  <span className="text-lg font-bold text-[#1D4ED8] tabular-nums">
                    {EXCHANGE_RATES[targetCurrency].symbol}
                    {formatMoney(recipientGets)}
                  </span>
                </div>
              </div>

              <div className="mt-5 pb-4 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Recipient</span>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
                <p className="text-sm font-bold text-[#0F172A] mt-1">{recipientName}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {recipientType === 'business' ? 'Business / Contractor' : 'Individual'}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-xs font-mono text-slate-700">{iban}</span>
                  <span className="inline-flex items-center gap-1 bg-[#ECFDF5] text-[#065F46] text-[11px] font-medium px-2 py-0.5 rounded-full">
                    <Check className="w-3 h-3 text-[#059669]" />
                    {ibanStatus.network ?? 'SEPA Instant'} · Verified
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs text-slate-500 mb-1">Payment reference</label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  className="w-full text-xs font-semibold text-[#0F172A] bg-transparent border-b border-slate-200 focus:border-[#1D4ED8] py-1 focus:outline-none"
                />
              </div>

              <div className="mt-4 bg-[#FEF3C7]/70 text-[#92400E] text-xs px-3.5 py-2.5 rounded-xl">
                <strong className="font-semibold">
                  Rate locked for {formatTimer(secondsLeft)}.
                </strong>{' '}
                Once sent, transfers cannot be cancelled.
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmSend}
                className="mt-5 w-full bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] disabled:bg-[#1D4ED8]/80 text-white font-semibold text-sm py-3.5 rounded-full transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending payment...</span>
                  </>
                ) : (
                  <span>Confirm and send ${formatMoney(numericSend)}</span>
                )}
              </button>
            </div>
          )}

          {/* STEP 4 — TRACKING & RECEIPT */}
          {step === 4 && (
            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
                STEP 4 · TRACKING & RECEIPT
              </p>
              <h1 className="text-2xl font-bold text-[#0F172A] mt-1.5">Transfer initiated</h1>

              <div className="mt-4 flex items-center justify-between bg-[#EFF6FF] px-4 py-3 rounded-xl text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#1D4ED8]">
                  <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                  <span>In transit · {ibanStatus.network ?? 'SEPA Instant'}</span>
                </div>
                <span className="text-slate-600 font-medium">Ref: {referenceId}</span>
              </div>

              <p className="text-xs text-slate-600 mt-3">
                <strong className="font-semibold text-[#0F172A]">Estimated arrival:</strong> Today,
                within minutes
              </p>

              <div className="mt-4 rounded-2xl border border-slate-200/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-3 border-b border-slate-100">
                  <span className="font-semibold text-[#0F172A]">
                    Sent: ${formatMoney(numericSend)}
                  </span>
                  <span className="text-slate-500">
                    ${formatMoney(transferFee)} fee · 1 USD = {activeRate.toFixed(4)}{' '}
                    {targetCurrency}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3">
                  <span className="text-xs font-semibold text-[#0F172A]">Recipient gets</span>
                  <span className="text-lg font-bold text-[#1D4ED8] tabular-nums">
                    {EXCHANGE_RATES[targetCurrency].symbol}
                    {formatMoney(recipientGets)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {recipientName} ({iban.slice(0, 4)} •••• {iban.slice(-6)})
                </p>
              </div>

              <div className="mt-5">
                <p className="text-xs font-semibold text-[#0F172A] mb-3">Transfer timeline</p>
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#DCFCE7] text-[#15803D] font-bold flex items-center justify-center text-[11px]">
                        1
                      </span>
                      <span className="font-medium text-[#0F172A]">Payment received</span>
                    </div>
                    <span className="font-semibold text-[#15803D]">Completed</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#DCFCE7] text-[#15803D] font-bold flex items-center justify-center text-[11px]">
                        2
                      </span>
                      <span className="font-semibold text-[#0F172A]">Converted & routed</span>
                    </div>
                    <span className="font-semibold text-[#15803D]">Completed</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-bold flex items-center justify-center text-[11px]">
                        3
                      </span>
                      <span className="text-slate-600">Delivered to recipient bank</span>
                    </div>
                    <span className="font-medium text-slate-500">Next</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="mt-6 w-full bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] text-white font-semibold text-sm py-3.5 rounded-full transition-all cursor-pointer"
              >
                Download receipt (PDF)
              </button>

              <button
                type="button"
                onClick={handleResetFlow}
                className="mt-3 w-full text-center text-xs font-semibold text-[#1D4ED8] hover:underline py-1 cursor-pointer"
              >
                Send another payment
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;