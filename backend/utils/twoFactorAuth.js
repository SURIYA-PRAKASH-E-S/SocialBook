const speakeasy = require('speakeasy');
// const qrcode = require('qrcode');

const generateTwoFactorAuthSecret = async (accountLabel) => {
  return speakeasy.generateSecret({
    name: `SocialBook (${accountLabel})`,
    issuer: 'SocialBook',
    length: 20
  });
};

const verifyToken = (token, secret) => {
  const normalizedToken = String(token || '').replace(/\s/g, '');
  const base32Secret = typeof secret === 'string' ? secret : secret?.base32;

  if (!/^\d{6}$/.test(normalizedToken) || !base32Secret) {
    return false;
  }

  return speakeasy.totp.verify({
    secret: base32Secret,
    encoding: 'base32',
    token: normalizedToken,
    window: 1
  });
};

module.exports = {
  generateTwoFactorAuthSecret,
  verifyToken
};