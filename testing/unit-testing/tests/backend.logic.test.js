import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const mongoose = require('../../../backend/node_modules/mongoose');
const { signToken, verifyToken } = require('../../../backend/utils/token');
const { SUPPORTED_LANGUAGES, LANGUAGE_KEYS } = require('../../../backend/config/languages');
const CodingRoom = require('../../../backend/models/CodingRoom');
const RoomMember = require('../../../backend/models/RoomMember');
const { generateUniqueRoomId } = require('../../../backend/utils/roomId');
const { checkRoomAccess } = require('../../../backend/utils/roomAccess');

describe('CodeConnect Backend Core Logic Unit Tests', () => {
  it('signs and verifies JWT payload matching Mongo ObjectId', () => {
    const uid = new mongoose.Types.ObjectId();
    const token = signToken(uid);
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(uid.toString());
  });

  it('rejects tampered JWT signatures', () => {
    const uid = new mongoose.Types.ObjectId();
    const parts = signToken(uid).split('.');
    parts[2] = 'invalidSignature';
    expect(() => verifyToken(parts.join('.'))).toThrow();
  });

  it('exposes all 7 backend supported languages and Judge0 IDs', () => {
    expect([...LANGUAGE_KEYS].sort()).toEqual(['c', 'cpp', 'css', 'html', 'java', 'javascript', 'python']);
    expect(SUPPORTED_LANGUAGES.java.judge0Id).toBe(62);
    expect(SUPPORTED_LANGUAGES.python.judge0Id).toBe(71);
    expect(SUPPORTED_LANGUAGES.html.judge0Id).toBeNull();
  });

  it('generates CC-XXXXXX unique room codes', async () => {
    const orig = CodingRoom.exists;
    CodingRoom.exists = async () => null;
    try {
      const code = await generateUniqueRoomId();
      expect(code).toMatch(/^CC-[A-Z2-9]{6}$/);
    } finally {
      CodingRoom.exists = orig;
    }
  });

  it('falls back to 8-char hex room code after 10 collisions', async () => {
    const orig = CodingRoom.exists;
    CodingRoom.exists = async () => ({ _id: 'dup' });
    try {
      const code = await generateUniqueRoomId();
      expect(code).toMatch(/^CC-[0-9A-F]{8}$/);
    } finally {
      CodingRoom.exists = orig;
    }
  });

  it('enforces public grant and private denial rules in checkRoomAccess', async () => {
    const creator = new mongoose.Types.ObjectId();
    const outsider = new mongoose.Types.ObjectId();
    const invited = new mongoose.Types.ObjectId();
    const orig = RoomMember.findOne;
    RoomMember.findOne = async () => null;
    try {
      const pubRes = await checkRoomAccess(
        { _id: new mongoose.Types.ObjectId(), creator, visibility: 'public', invitedUsers: [] },
        outsider
      );
      expect(pubRes.allowed).toBe(true);

      const privBlocked = await checkRoomAccess(
        { _id: new mongoose.Types.ObjectId(), creator, visibility: 'private', invitedUsers: [invited] },
        outsider
      );
      expect(privBlocked.allowed).toBe(false);

      const privInvited = await checkRoomAccess(
        { _id: new mongoose.Types.ObjectId(), creator, visibility: 'private', invitedUsers: [invited] },
        invited
      );
      expect(privInvited.allowed).toBe(true);

      const missing = await checkRoomAccess(null, outsider);
      expect(missing.allowed).toBe(false);
    } finally {
      RoomMember.findOne = orig;
    }
  });
});
