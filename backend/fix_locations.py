import sys
sys.path.insert(0, '.')

from database import SessionLocal, init_db
from models import MissingPerson

init_db()
db = SessionLocal()

persons = db.query(MissingPerson).all()

print(f"\n📋 Total persons in DB: {len(persons)}\n")

for p in persons:
    print(f"ID: {p.id[:8]}... | Name: {p.name} | Location: '{p.last_seen_location}'")

print("\n🔧 Fixing locations...\n")

fixed = 0
for p in persons:
    loc = p.last_seen_location.strip()
    original = loc

    # Common fixes
    fixes = {
        'jaipur ,rajassthan': 'Jaipur, Rajasthan',
        'jaipur ,rajasthan': 'Jaipur, Rajasthan',
        'jaipur, rajasthan': 'Jaipur, Rajasthan',
        'jaipur,rajasthan': 'Jaipur, Rajasthan',
        'jaipur': 'Jaipur, Rajasthan',
        'ajmer': 'Ajmer, Rajasthan',
        'ajmer, rajasthan': 'Ajmer, Rajasthan',
        'bangalore, karnataka': 'Bengaluru, Karnataka',
        'bangalore,karnataka': 'Bengaluru, Karnataka',
        'bangalore': 'Bengaluru, Karnataka',
        'bengaluru': 'Bengaluru, Karnataka',
        'mumbai': 'Mumbai, Maharashtra',
        'delhi': 'New Delhi, Delhi',
        'new delhi': 'New Delhi, Delhi',
        'chennai': 'Chennai, Tamil Nadu',
        'hyderabad': 'Hyderabad, Telangana',
        'pune': 'Pune, Maharashtra',
        'kolkata': 'Kolkata, West Bengal',
        'surat': 'Surat, Gujarat',
        'ahmedabad': 'Ahmedabad, Gujarat',
        'lucknow': 'Lucknow, Uttar Pradesh',
        'patna': 'Patna, Bihar',
        'bhopal': 'Bhopal, Madhya Pradesh',
        'indore': 'Indore, Madhya Pradesh',
        'nagpur': 'Nagpur, Maharashtra',
        'jodhpur': 'Jodhpur, Rajasthan',
        'udaipur': 'Udaipur, Rajasthan',
        'kota': 'Kota, Rajasthan',
    }

    for wrong, correct in fixes.items():
        if loc.lower() == wrong or loc.lower().replace(' ', '') == wrong.replace(' ', ''):
            p.last_seen_location = correct
            print(f"✅ Fixed: {p.name}: '{original}' → '{correct}'")
            fixed += 1
            break

db.commit()
db.close()

print(f"\n✅ Done! Fixed {fixed} locations.")
print("Now refresh your Map View page!\n")
