const jwt = require('jsonwebtoken');
const db = require('../../config/database');
const { generateOTP } = require('../../utils/otp');

async function requestOTP(req, res) {
  try {
    const { phone } = req.body;
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 5) * 60000);

    // Invalidate previous OTPs for this phone
    await db('otp_codes').where({ phone, used: false }).update({ used: true });

    await db('otp_codes').insert({ phone, code, expires_at: expiresAt });

    // In production, send SMS via provider (e.g. Twilio, Orange SMS API)
    // For MVP/dev, return the code in response
    const response = { message: 'Code OTP envoyé' };
    if (process.env.NODE_ENV !== 'production') {
      response.code = code; // Only in dev
    }

    res.json(response);
  } catch (error) {
    console.error('requestOTP error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function verifyOTP(req, res) {
  try {
    const { phone, code } = req.body;

    const otp = await db('otp_codes')
      .where({ phone, code, used: false })
      .where('expires_at', '>', new Date())
      .orderBy('created_at', 'desc')
      .first();

    if (!otp) {
      return res.status(400).json({ error: 'Code OTP invalide ou expiré' });
    }

    // Mark OTP as used
    await db('otp_codes').where({ id: otp.id }).update({ used: true });

    // Find or create user
    let user = await db('users').where({ phone }).first();
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      [user] = await db('users').insert({ phone, is_verified: true }).returning('*');

      // Award points for registration
      await db('points_history').insert({
        user_id: user.id,
        points: 10,
        action: 'register',
      });
      await db('users').where({ id: user.id }).increment('points', 10);
    } else {
      await db('users').where({ id: user.id }).update({ is_verified: true });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    });

    res.json({
      token,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        photo_url: user.photo_url,
        is_new: isNewUser,
      },
    });
  } catch (error) {
    console.error('verifyOTP error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { requestOTP, verifyOTP };
