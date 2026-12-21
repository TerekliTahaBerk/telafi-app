-- Kullanıcı başına otuz günlük çağrı tavanı her istekten önce sayılır.
create index on ai_calls (user_id, at);
