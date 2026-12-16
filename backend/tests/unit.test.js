const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { signToken, verifyToken, getJwtSecret } = require('../utils/token');
const { SUPPORTED_LANGUAGES, LANGUAGE_KEYS } = require('../config/languages');
const { checkRoomAccess } = require('../utils/roomAccess');
const CodingRoom = require('../models/CodingRoom');
const RoomMember = require('../models/RoomMember');
const { generateUniqueRoomId } = require('../utils/roomId');

test('JWT Token utilities sign and verify user ID payload', () => {
  const uid = new mongoose.Types.ObjectId();
  const token = signToken(uid);
  assert.equal(typeof token, 'string');
  assert.ok(token.split('.').length === 3);

  const decoded = verifyToken(token);
  assert.equal(decoded.id, uid.toString());
  assert.ok(getJwtSecret().length >= 16);
});

test('JWT Token verification rejects tampered signatures', () => {
  const uid = new mongoose.Types.ObjectId();
  const token = signToken(uid);
  const parts = token.split('.');
  parts[2] = 'tamperedSignatureValue123';
  assert.throws(() => verifyToken(parts.join('.')));
});

test('Supported languages config includes all 7 IDE languages with starter code', () => {
  assert.deepEqual(LANGUAGE_KEYS.sort(), ['c', 'cpp', 'css', 'html', 'java', 'javascript', 'python']);
  for (const key of LANGUAGE_KEYS) {
    const cfg = SUPPORTED_LANGUAGES[key];
    assert.equal(cfg.id, key);
    assert.ok(cfg.label.length > 0);
    assert.ok(cfg.extension.length > 0);
    assert.ok(cfg.starterCode.length > 10);
  }
});

test('Executable languages have valid Judge0 IDs while HTML/CSS use sandbox preview', () => {
  for (const key of ['javascript', 'python', 'java', 'c', 'cpp']) {
    assert.equal(SUPPORTED_LANGUAGES[key].executable, true);
    assert.equal(typeof SUPPORTED_LANGUAGES[key].judge0Id, 'number');
  }
  for (const key of ['html', 'css']) {
    assert.equal(SUPPORTED_LANGUAGES[key].executable, false);
    assert.equal(SUPPORTED_LANGUAGES[key].judge0Id, null);
  }
});

test('generateUniqueRoomId returns CC-XXXXXX format using unambiguous alphabet', async () => {
  const originalExists = CodingRoom.exists;
  CodingRoom.exists = async () => null;
  try {
    const seen = new Set();
    for (let i = 0; i < 20; i += 1) {
      const id = await generateUniqueRoomId();
      assert.match(id, /^CC-[A-Z2-9]{6}$/);
      assert.equal(seen.has(id), false);
      seen.add(id);
    }
  } finally {
    CodingRoom.exists = originalExists;
  }
});

test('generateUniqueRoomId falls back to 8-char hex if all short codes collide', async () => {
  const originalExists = CodingRoom.exists;
  CodingRoom.exists = async () => ({ _id: 'collision' });
  try {
    const id = await generateUniqueRoomId();
    assert.match(id, /^CC-[0-9A-F]{8}$/);
  } finally {
    CodingRoom.exists = originalExists;
  }
});

test('checkRoomAccess grants access to public room for non-member', async () => {
  const creatorId = new mongoose.Types.ObjectId();
  const visitorId = new mongoose.Types.ObjectId();
  const originalFindOne = RoomMember.findOne;
  RoomMember.findOne = async () => null;
  try {
    const res = await checkRoomAccess(
      { _id: new mongoose.Types.ObjectId(), creator: creatorId, visibility: 'public', invitedUsers: [] },
      visitorId
    );
    assert.equal(res.allowed, true);
    assert.equal(res.isCreator, false);
  } finally {
    RoomMember.findOne = originalFindOne;
  }
});

test('checkRoomAccess denies private room to uninvited non-member', async () => {
  const creatorId = new mongoose.Types.ObjectId();
  const intruderId = new mongoose.Types.ObjectId();
  const originalFindOne = RoomMember.findOne;
  RoomMember.findOne = async () => null;
  try {
    const res = await checkRoomAccess(
      { _id: new mongoose.Types.ObjectId(), creator: creatorId, visibility: 'private', invitedUsers: [] },
      intruderId
    );
    assert.equal(res.allowed, false);
    assert.match(res.reason, /private room/i);
  } finally {
    RoomMember.findOne = originalFindOne;
  }
});

test('checkRoomAccess allows private room creator and invited users', async () => {
  const creatorId = new mongoose.Types.ObjectId();
  const invitedId = new mongoose.Types.ObjectId();
  const originalFindOne = RoomMember.findOne;
  RoomMember.findOne = async () => null;
  try {
    const room = {
      _id: new mongoose.Types.ObjectId(),
      creator: creatorId,
      visibility: 'private',
      invitedUsers: [invitedId],
    };
    const creatorRes = await checkRoomAccess(room, creatorId);
    assert.equal(creatorRes.allowed, true);
    assert.equal(creatorRes.isCreator, true);

    const invitedRes = await checkRoomAccess(room, invitedId);
    assert.equal(invitedRes.allowed, true);
    assert.equal(invitedRes.isCreator, false);
  } finally {
    RoomMember.findOne = originalFindOne;
  }
});

test('checkRoomAccess handles null room safely', async () => {
  const res = await checkRoomAccess(null, new mongoose.Types.ObjectId());
  assert.equal(res.allowed, false);
  assert.equal(res.reason, 'Room not found');
});
