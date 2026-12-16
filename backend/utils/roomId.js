const crypto = require('crypto');
const CodingRoom = require('../models/CodingRoom');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const randomCode = (length = 6) => {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
};

const generateUniqueRoomId = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `CC-${randomCode(6)}`;
    const exists = await CodingRoom.exists({ roomId: candidate });
    if (!exists) return candidate;
  }
  return `CC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
};

module.exports = { generateUniqueRoomId };
