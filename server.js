const express = require('express');
const path = require('path');
const app = express();
// ส่งค่า public config (anon key ปลอดภัยให้อยู่ฝั่งเบราว์เซอร์ เพราะมี RLS คุมอยู่)
app.get('/config.js', (req, res) => {
  res.type('js').send('window.CFG=' + JSON.stringify({
    url: process.env.SUPABASE_URL, key: process.env.SUPABASE_ANON_KEY }));
});
app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3000, () => console.log('running'));
