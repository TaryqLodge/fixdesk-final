"""Ticket 1: generate deterministic, synthetic SQL for a fresh Fixdesk database.
Run: python backend/seed.py (writes backend/seed.sql). No dependencies.
"""
from pathlib import Path
from datetime import datetime, timedelta

CATEGORIES = [(1, 'HVAC'), (2, 'Plumbing'), (3, 'Electrical'), (4, 'Internet')]
TITLES = [('Air conditioner not cooling', 'AC runs but does not cool.'), ('Bathroom tap leaking', 'Tap drips even when closed.'), ('Loose desk socket', 'Socket cover is loose.'), ('Wi-Fi disconnecting', 'Connection drops repeatedly.')]
STAGES = ('Submitted', 'In progress', 'Resolved')

def literal(value):
    if value is None: return 'NULL'
    if isinstance(value, int): return str(value)
    return "'" + str(value).replace("'", "''") + "'"

def insert(table, columns, values):
    return f"INSERT INTO {table} ({', '.join(columns)}) VALUES ({', '.join(map(literal, values))}) ON CONFLICT (id) DO NOTHING;"

def generate():
    rows = ['-- Synthetic fixtures only. Run after schema.sql on a demo database.', 'BEGIN;']
    def add(t,c,*v): rows.append(insert(t,c,v))
    for r,name in [(1,'Residence A'),(2,'Residence B')]:
        add('residences',['id','name'],r,name)
    for cid,name in CATEGORIES: add('categories',['id','name'],cid,name)
    for r in (1,2):
        staff= r*1000
        add('users',['id','residence_id','room_id','email','role'],staff,r,None,f'staff{r}@example.invalid','staff')
        for i in range(1,61):
            uid=r*1000+i
            add('rooms',['id','residence_id','label'],uid,r,f'{chr(64+r)}-{200+i}')
            add('users',['id','residence_id','room_id','email','role'],uid,r,uid,f'student{r}-{i}@example.invalid','student')
        for i in range(1,51):
            rid=r*10000+i; uid=r*1000+i; cat=(i-1)%4+1; stage=(i-1)%3
            created=datetime(2026,11,1,9)+timedelta(days=i%25)
            title,description=TITLES[cat-1]
            add('requests',['id','user_id','category_id','title','description','status','created_at'],rid,uid,cat,title,description,STAGES[stage],created.isoformat(sep=' '))
            for j in range(stage+1):
                add('status_history',['id','request_id','changed_by','old_status','new_status','changed_at'],rid*10+j,rid,uid if j==0 else staff,STAGES[j-1] if j else None,STAGES[j],(created+timedelta(hours=24*j)).isoformat(sep=' '))
    rows.append('COMMIT;')
    return '\n'.join(rows)+'\n'

if __name__ == '__main__':
    out=Path(__file__).with_name('seed.sql'); out.write_text(generate()); print(f'Wrote {out.name}')
