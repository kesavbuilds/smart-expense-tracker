const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../supabase');

const router = express.Router();

function makeToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

router.post('/register', async (req, res) => {
  try {
    const { fullName, email, password } = req.body || {};
    if (!fullName?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

    const normalizedEmail = email.trim().toLowerCase();
    const password_hash = await bcrypt.hash(password, 12);
    const { data, error } = await supabase
      .from('app_users')
      .insert({ full_name: fullName.trim(), email: normalizedEmail, password_hash })
      .select('id, full_name, email')
      .single();

    if (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
      throw error;
    }
    res.status(201).json({ token: makeToken(data), user: { id: data.id, fullName: data.full_name, email: data.email } });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Could not create account. Check backend/database configuration.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email?.trim() || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const { data, error } = await supabase
      .from('app_users').select('id, full_name, email, password_hash')
      .eq('email', email.trim().toLowerCase()).maybeSingle();

    if (error) throw error;
    if (!data || !(await bcrypt.compare(password, data.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    res.json({ token: makeToken(data), user: { id: data.id, fullName: data.full_name, email: data.email } });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Could not log in. Check backend/database configuration.' });
  }
});

module.exports = router;
