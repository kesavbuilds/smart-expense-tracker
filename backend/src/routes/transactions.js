const express = require('express');
const supabase = require('../supabase');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const allowedTypes = ['income', 'expense'];

router.get('/', async (req, res) => {
  try {
    let query = supabase.from('transactions').select('*')
      .eq('user_id', req.user.id).order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (req.query.type && allowedTypes.includes(req.query.type)) query = query.eq('type', req.query.type);
    if (req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)) {
      const [year, month] = req.query.month.split('-').map(Number);
      const start = `${year}-${String(month).padStart(2, '0')}-01`;
      const endDate = new Date(Date.UTC(year, month, 1));
      const end = `${endDate.getUTCFullYear()}-${String(endDate.getUTCMonth()+1).padStart(2,'0')}-01`;
      query = query.gte('transaction_date', start).lt('transaction_date', end);
    }
    const { data, error } = await query;
    if (error) throw error;
    res.json(data || []);
  } catch (err) {
    console.error('List transactions:', err.message);
    res.status(500).json({ error: 'Could not load transactions.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { type, amount, category, description = '', transaction_date } = req.body || {};
    const numericAmount = Number(amount);
    if (!allowedTypes.includes(type) || !Number.isFinite(numericAmount) || numericAmount <= 0 ||
        !category?.trim() || !transaction_date) {
      return res.status(400).json({ error: 'Enter a valid type, positive amount, category and date.' });
    }
    const { data, error } = await supabase.from('transactions').insert({
      user_id: req.user.id, type, amount: numericAmount, category: category.trim(),
      description: String(description).trim(), transaction_date
    }).select('*').single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    console.error('Create transaction:', err.message);
    res.status(500).json({ error: 'Could not save transaction.' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { type, amount, category, description = '', transaction_date } = req.body || {};
    const numericAmount = Number(amount);
    if (!allowedTypes.includes(type) || !Number.isFinite(numericAmount) || numericAmount <= 0 ||
        !category?.trim() || !transaction_date) {
      return res.status(400).json({ error: 'Enter valid transaction details.' });
    }
    const { data, error } = await supabase.from('transactions').update({
      type, amount: numericAmount, category: category.trim(),
      description: String(description).trim(), transaction_date
    }).eq('id', req.params.id).eq('user_id', req.user.id).select('*').single();
    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error('Update transaction:', err.message);
    res.status(500).json({ error: 'Could not update transaction.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { error, count } = await supabase.from('transactions').delete({ count: 'exact' })
      .eq('id', req.params.id).eq('user_id', req.user.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('Delete transaction:', err.message);
    res.status(500).json({ error: 'Could not delete transaction.' });
  }
});

module.exports = router;
