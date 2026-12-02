const crypto = require('crypto');

const safeEqual = (a, b) => {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
};

// Active only when BASIC_AUTH_USER and BASIC_AUTH_PASS are set in .env
module.exports = (req, res, next) => {
  const user = process.env.BASIC_AUTH_USER;
  const pass = process.env.BASIC_AUTH_PASS;
  if (!user || !pass) return next();

  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type === 'Basic' && token) {
    const decoded = Buffer.from(token, 'base64').toString();
    const i = decoded.indexOf(':');
    if (i > -1 && safeEqual(decoded.slice(0, i), user) && safeEqual(decoded.slice(i + 1), pass)) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="Daybook"').status(401).send('Login required');
};
