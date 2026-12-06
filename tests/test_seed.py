import sqlite3, unittest, pathlib, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'backend'))
from seed import generate

class SeedTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:'); self.db.execute('PRAGMA foreign_keys=ON'); self.db.executescript((ROOT/'backend/schema.sql').read_text()); self.db.executescript(generate())
    def tearDown(self): self.db.close()
    def value(self,sql): return self.db.execute(sql).fetchone()[0]
    def test_counts(self):
        for table,n in [('residences',2),('rooms',120),('users',122),('categories',4),('requests',100),('status_history',198)]: self.assertEqual(self.value(f'SELECT COUNT(*) FROM {table}'),n)
    def test_balanced_residences(self):
        self.assertEqual(self.db.execute('SELECT u.residence_id, COUNT(*) FROM requests r JOIN users u ON u.id=r.user_id GROUP BY u.residence_id').fetchall(),[(1,50),(2,50)])
    def test_all_stages(self): self.assertEqual(self.value('SELECT COUNT(DISTINCT status) FROM requests'),3)
    def test_foreign_keys(self): self.assertEqual(self.db.execute('PRAGMA foreign_key_check').fetchall(),[])
    def test_history_matches_status(self): self.assertEqual(self.value('SELECT COUNT(*) FROM requests r WHERE status != (SELECT new_status FROM status_history h WHERE h.request_id=r.id ORDER BY h.changed_at DESC LIMIT 1)'),0)
    def test_idempotence(self): self.db.executescript(generate()); self.assertEqual(self.value('SELECT COUNT(*) FROM requests'),100)
    def test_history_same_residence(self): self.assertEqual(self.value('SELECT COUNT(*) FROM status_history h JOIN requests r ON r.id=h.request_id JOIN users owner ON owner.id=r.user_id JOIN users actor ON actor.id=h.changed_by WHERE owner.residence_id != actor.residence_id'),0)
    def test_committed_seed_matches_generator(self): self.assertEqual((ROOT/'backend/seed.sql').read_text(),generate())
if __name__=='__main__': unittest.main()
