const crypto = require('crypto');

module.exports = {
  ensureSecure: () => {},
  subtle: crypto.webcrypto ? crypto.webcrypto.subtle : undefined,
  getRandomValues: (arr) => {
    if (crypto.webcrypto?.getRandomValues) {
      return crypto.webcrypto.getRandomValues(arr);
    }
    return crypto.randomFillSync(arr);
  },
};
