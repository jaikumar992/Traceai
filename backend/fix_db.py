"""Run once to add detected_location columns to database"""
import sqlite3

conn = sqlite3.connect("antigravity.db")
cur  = conn.cursor()

cur.execute("PRAGMA table_info(missing_persons)")
cols = [r[1] for r in cur.fetchall()]
print("Existing columns:", cols)

if "detected_location" not in cols:
    cur.execute("ALTER TABLE missing_persons ADD COLUMN detected_location TEXT DEFAULT ''")
    print("✅ Added detected_location")
if "detected_at" not in cols:
    cur.execute("ALTER TABLE missing_persons ADD COLUMN detected_at TEXT DEFAULT ''")
    print("✅ Added detected_at")
if "detected_coords" not in cols:
    cur.execute("ALTER TABLE missing_persons ADD COLUMN detected_coords TEXT DEFAULT ''")
    print("✅ Added detected_coords")

conn.commit()
conn.close()
print("✅ Database updated! Restart backend.")