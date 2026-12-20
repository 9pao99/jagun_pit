const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const app = express();
app.use(express.json());

const { SUPABASE_URL: URL_, SUPABASE_ANON_KEY: ANON, SUPABASE_SERVICE_ROLE_KEY: SRV } = process.env;

// ค่า public (anon key ปลอดภัยให้อยู่ฝั่งเบราว์เซอร์ เพราะมี RLS คุมอยู่)
app.get('/config.js', (req, res) => {
  res.type('js').send('window.CFG=' + JSON.stringify({ url: URL_, key: ANON }));
});

// ---- API สำหรับ admin: เพิ่ม/ลบผู้ใช้ (ใช้ service role key ที่เก็บเฉพาะบนเซิร์ฟเวอร์) ----
async function requireAdmin(req, res, next) {
  if (!SRV) return res.status(500).json({ error: 'ยังไม่ได้ตั้ง SUPABASE_SERVICE_ROLE_KEY ใน Railway Variables' });
  const sb = createClient(URL_, SRV, { auth: { persistSession: false, autoRefreshToken: false } });
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return res.status(401).json({ error: 'ยังไม่ได้เข้าสู่ระบบ' });
  const { data: p } = await sb.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (!p || p.role !== 'admin') return res.status(403).json({ error: 'ต้องเป็น admin เท่านั้น' });
  req.sb = sb; req.uid = data.user.id; next();
}

app.post('/api/admin/users', requireAdmin, async (req, res) => {
  const { email, password, role } = req.body || {};
  if (!email || !password || password.length < 6) return res.status(400).json({ error: 'กรอกอีเมลและรหัสผ่าน (อย่างน้อย 6 ตัว)' });
  const { data, error } = await req.sb.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return res.status(400).json({ error: error.message });
  await req.sb.from('profiles').upsert({ id: data.user.id, email, role: role === 'admin' ? 'admin' : 'user' });
  res.json({ ok: true });
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  if (req.params.id === req.uid) return res.status(400).json({ error: 'ลบบัญชีตัวเองไม่ได้' });
  const { error } = await req.sb.auth.admin.deleteUser(req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3000, () => console.log('running'));
