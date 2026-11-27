import { formatINR } from './format.js';

const NUMBER_WORDS = {
  aadha: 0.5,
  half: 0.5,
  ek: 1,
  ik: 1,
  one: 1,
  a: 1,
  an: 1,
  do: 2,
  two: 2,
  teen: 3,
  tin: 3,
  three: 3,
  chaar: 4,
  char: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  panj: 5,
  five: 5,
  chhe: 6,
  che: 6,
  six: 6,
  saat: 7,
  sat: 7,
  seven: 7,
  aath: 8,
  ath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
  barah: 12,
  twelve: 12,
  pandrah: 15,
  fifteen: 15,
  bees: 20,
  twenty: 20,
  pachees: 25,
  thirty: 30,
  tees: 30,
  pachaas: 50,
  fifty: 50,
};

function normalizeText(input) {
  return input
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findCustomerInText(normalized, customers) {
  for (const c of customers) {
    const fullLower = c.name.toLowerCase();
    if (normalized.includes(fullLower)) {
      return c;
    }
    const firstWord = fullLower.split(' ')[0];
    if (firstWord.length >= 3 && new RegExp(`\\b${firstWord}\\b`).test(normalized)) {
      return c;
    }
  }
  return null;
}

function extractPaymentMethod(normalized) {
  if (
    /\b(udhaar|udhar|credit|khata|khaata|baaki|baki|pending|account)\b/.test(
      normalized
    )
  ) {
    return 'Udhaar';
  }
  if (/\b(upi|gpay|phonepe|paytm|online|qr|scanner)\b/.test(normalized)) {
    return 'UPI';
  }
  return 'Cash';
}

function parseQuantityBeforeIndex(tokens, aliasStartIndex) {
  for (let offset = 1; offset <= 3; offset++) {
    const idx = aliasStartIndex - offset;
    if (idx < 0) break;
    const tok = tokens[idx];
    if (/^\d+(\.\d+)?$/.test(tok)) {
      return parseFloat(tok);
    }
    if (NUMBER_WORDS[tok] !== undefined) {
      return NUMBER_WORDS[tok];
    }
  }
  return 1;
}

function extractProductsFromText(normalized, products) {
  const tokens = normalized.split(' ');
  const foundMap = new Map();

  for (const product of products) {
    const candidates = [
      ...product.localAliases.map((a) => a.toLowerCase()),
      product.name.toLowerCase(),
    ].sort((a, b) => b.length - a.length);

    for (const alias of candidates) {
      const aliasTokens = alias.split(' ');
      for (let i = 0; i <= tokens.length - aliasTokens.length; i++) {
        const slice = tokens.slice(i, i + aliasTokens.length).join(' ');
        if (slice === alias) {
          if (!foundMap.has(product.id)) {
            const qty = parseQuantityBeforeIndex(tokens, i);
            foundMap.set(product.id, {
              productId: product.id,
              name: product.name,
              quantity: qty,
              unit: product.unit,
              unitPrice: product.price,
              total: Math.round(qty * product.price),
            });
          }
          break;
        }
      }
      if (foundMap.has(product.id)) break;
    }
  }

  return Array.from(foundMap.values());
}

function buildReply(language, intent, summary) {
  if (intent === 'error') {
    switch (language) {
      case 'Punjabi':
        return 'Maaf karna, main command samajh nahi sakya. Kirpa karke item da naam te customer dobara bolo.';
      case 'Hindi':
        return 'Kshama karein, main command samajh nahi paaya. Kripya item ka naam aur matra dobara bolein.';
      case 'English':
        return 'Sorry, I could not detect a product or payment amount. Please try speaking the item and quantity clearly.';
      default:
        return 'Samajh nahi aaya — kripya item ka naam aur quantity clearly bolein (jaise "2 kilo aata").';
    }
  }

  if (intent === 'payment') {
    const amt = formatINR(summary.total || 0);
    switch (language) {
      case 'Punjabi':
        return `${summary.customer} de ${amt} (${summary.method}) jama karn layi taiyaar han. Confirm karo ji.`;
      case 'Hindi':
        return `${summary.customer} ke ${amt} (${summary.method}) jama karne ke liye taiyaar hain. Kripya confirm karein.`;
      case 'English':
        return `Ready to record ${amt} payment (${summary.method}) from ${summary.customer}. Please confirm.`;
      default:
        return `${summary.customer} ke ${amt} (${summary.method}) payment entry taiyaar hai. Confirm karein?`;
    }
  }

  if (intent === 'restock') {
    switch (language) {
      case 'Punjabi':
        return `${summary.item} de ${summary.qty} ${summary.unit} stock vich add karn layi taiyaar han.`;
      case 'Hindi':
        return `${summary.item} ke ${summary.qty} ${summary.unit} stock mein jodne ke liye taiyaar hain.`;
      case 'English':
        return `Ready to add ${summary.qty} ${summary.unit} of ${summary.item} to inventory.`;
      default:
        return `${summary.item} ka ${summary.qty} ${summary.unit} stock update karne ke liye ready hai.`;
    }
  }

  const totalStr = formatINR(summary.total || 0);
  switch (language) {
    case 'Punjabi':
      return `${summary.customer} layi ${totalStr} da ${summary.method} bill taiyaar hai. Check karke confirm karo.`;
    case 'Hindi':
      return `${summary.customer} ke liye ${totalStr} ka ${summary.method} bill taiyaar hai. Kripya jaanch kar confirm karein.`;
    case 'English':
      return `Prepared a ${summary.method} entry of ${totalStr} for ${summary.customer}. Please review and confirm.`;
    default:
      return `${summary.customer} ke liye ${totalStr} ka ${summary.method} entry ready hai. Review karke confirm karein.`;
  }
}

export function parseVoiceCommand(rawText, customers, products, language) {
  const normalized = normalizeText(rawText);
  if (!normalized) {
    return {
      ok: false,
      errorMessage: buildReply(language, 'error', {}),
    };
  }

  const matchedCustomer = findCustomerInText(normalized, customers);

  const isPaymentIntent =
    /\b(jama|wapas|vapas|paid|payment|received|diya|diye|bhugtaan|bhugtan|settle|settled|return)\b/.test(
      normalized
    );

  if (isPaymentIntent && matchedCustomer) {
    const numMatch = normalized.match(/\b(\d{2,6})\b/);
    let amount = numMatch ? parseInt(numMatch[1], 10) : 0;
    if (!amount) {
      for (const [word, val] of Object.entries(NUMBER_WORDS)) {
        if (new RegExp(`\\b${word}\\s*(sau|hundred)\\b`).test(normalized)) {
          amount = val * 100;
          break;
        }
      }
    }
    if (amount > 0) {
      const paymentMode =
        extractPaymentMethod(normalized) === 'UPI' ? 'UPI' : 'Cash';
      return {
        ok: true,
        intent: {
          kind: 'payment',
          customerId: matchedCustomer.id,
          customerName: matchedCustomer.name,
          amount,
          paymentMode,
          assistantReply: buildReply(language, 'payment', {
            customer: matchedCustomer.name,
            total: amount,
            method: paymentMode,
          }),
        },
      };
    }
  }

  const isRestockIntent = /\b(stock|restock|godown|maal|inventory)\b/.test(normalized);
  const extractedItems = extractProductsFromText(normalized, products);

  if (isRestockIntent && extractedItems.length > 0) {
    const first = extractedItems[0];
    return {
      ok: true,
      intent: {
        kind: 'restock',
        productId: first.productId,
        productName: first.name,
        quantity: first.quantity,
        unit: first.unit,
        assistantReply: buildReply(language, 'restock', {
          item: first.name,
          qty: first.quantity,
          unit: first.unit,
        }),
      },
    };
  }

  if (extractedItems.length > 0) {
    const paymentMethod = extractPaymentMethod(normalized);
    const totalAmount = extractedItems.reduce((sum, i) => sum + i.total, 0);
    const customerName = matchedCustomer ? matchedCustomer.name : 'Walk-in Customer';
    const customerId = matchedCustomer ? matchedCustomer.id : null;

    return {
      ok: true,
      intent: {
        kind: 'sale',
        customerId,
        customerName,
        items: extractedItems,
        totalAmount,
        paymentMethod,
        assistantReply: buildReply(language, 'sale', {
          customer: customerName,
          total: totalAmount,
          method: paymentMethod,
        }),
      },
    };
  }

  return {
    ok: false,
    errorMessage: buildReply(language, 'error', {}),
  };
}
