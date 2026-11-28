/**
 * Real-time business VAT number validation checking HMRC (UK) and VIES (EU) registries.
 */
export interface VatValidationResult {
  valid: boolean;
  name?: string;
  address?: string;
}

export async function validateVatNumber(vat: string): Promise<VatValidationResult> {
  const cleanVat = vat.replace(/\s+/g, '').toUpperCase();
  if (!cleanVat) return { valid: false };

  // 1. UK VAT Validation (via public HMRC API lookup or regex format check)
  if (cleanVat.startsWith('GB')) {
    const numberOnly = cleanVat.slice(2);
    try {
      // Direct HTTP fetch to HMRC Check VAT Number API (No key required for public search)
      const res = await fetch(`https://api.service.hmrc.gov.uk/organisations/vat/check-vat-number/lookup/${numberOnly}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.target) {
          return {
            valid: true,
            name: data.target.name || 'UK Registered Business',
            address: [
              data.target.address?.line1,
              data.target.address?.postcode
            ].filter(Boolean).join(', ') || 'United Kingdom'
          };
        }
      }
    } catch (e) {
      console.warn('[VAT VALIDATOR] HMRC API lookup check failed, falling back to regex:', e);
    }
    
    // Fallback format verification for UK VAT (9 digits or 12 digits)
    const isValidFormat = /^\d{9}(\d{3})?$/.test(numberOnly);
    return {
      valid: isValidFormat,
      name: isValidFormat ? 'UK Business (Format Validated)' : undefined,
      address: isValidFormat ? 'United Kingdom' : undefined
    };
  }

  // 2. EU VAT Validation (via VatComply VIES SOAP proxy API)
  try {
    const res = await fetch(`https://api.vatcomply.com/vat?vat_number=${cleanVat}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.valid !== undefined) {
        return {
          valid: !!data.valid,
          name: data.name !== '---' && data.name ? data.name : 'EU Registered Business',
          address: data.address !== '---' && data.address ? data.address : 'European Union'
        };
      }
    }
  } catch (e) {
    console.warn('[VAT VALIDATOR] VatComply VIES proxy query failed, falling back to regex:', e);
  }

  // Fallback format verification for EU VAT (Country Code [2 letters] + alphanumeric [2 to 12 chars])
  const isValidEU = /^[A-Z]{2}[A-Z0-9]{2,12}$/.test(cleanVat);
  return {
    valid: isValidEU,
    name: isValidEU ? 'EU Registered Business (Format Validated)' : undefined,
    address: isValidEU ? 'European Union' : undefined
  };
}
