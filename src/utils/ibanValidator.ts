export interface IbanValidationResult {
  isValid: boolean;
  bankName?: string;
  network?: string;
  errorMessage?: string;
}

const KNOWN_BANKS: Record<string, { bankName: string; network: string }> = {
  PT500035: { bankName: 'Caixa Geral de Depósitos', network: 'SEPA Instant' },
  PT500033: { bankName: 'Millennium bcp', network: 'SEPA Instant' },
  PT500018: { bankName: 'Santander Totta', network: 'SEPA Instant' },
  PT500007: { bankName: 'Novo Banco', network: 'SEPA Instant' },
  PT500036: { bankName: 'Montepio', network: 'SEPA Credit' },
  DE893704: { bankName: 'Commerzbank AG', network: 'SEPA Instant' },
  ES912100: { bankName: 'CaixaBank', network: 'SEPA Instant' },
  FR763000: { bankName: 'Société Générale', network: 'SEPA Instant' },
};

export function formatIban(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 34);
  return cleaned.replace(/(.{4})/g, '$1 ').trim();
}

export function validateIban(formattedIban: string): IbanValidationResult {
  const iban = formattedIban.replace(/\s+/g, '').toUpperCase();

  if (!iban) {
    return { isValid: false, errorMessage: 'Invalid IBAN. Check the digits and try again.' };
  }

  if (iban.length < 15 || !/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(iban)) {
    return {
      isValid: false,
      errorMessage: 'Invalid IBAN. Check the digits and try again.',
    };
  }

  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const numericString = rearranged
    .split('')
    .map((char) => {
      const code = char.charCodeAt(0);
      return code >= 65 && code <= 90 ? (code - 55).toString() : char;
    })
    .join('');

  let remainder = 0;
  for (let i = 0; i < numericString.length; i++) {
    remainder = (remainder * 10 + Number(numericString[i])) % 97;
  }

  if (remainder !== 1) {
    return {
      isValid: false,
      errorMessage: 'Invalid IBAN. Check the digits and try again.',
    };
  }

  const prefix = iban.slice(0, 8);
  const matchedBank = KNOWN_BANKS[prefix];

  if (matchedBank) {
    return {
      isValid: true,
      bankName: matchedBank.bankName,
      network: matchedBank.network,
    };
  }

  const countryCode = iban.slice(0, 2);
  return {
    isValid: true,
    bankName: `${countryCode} Partner Bank`,
    network: 'SEPA Instant',
  };
}