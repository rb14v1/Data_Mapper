import requests

BASE_URL = "http://127.0.0.1:8000/api"

# 1. Get IDs (Assuming standard seed data)
src_id = requests.get(f"{BASE_URL}/source-systems").json()[0]['id']
src_table_id = requests.get(f"{BASE_URL}/source-systems/{src_id}/tables").json()[0]['id']
tgt_table_id = requests.get(f"{BASE_URL}/target-systems").json()[0]['id']

print("🔄 Run 1: Processing...")
requests.post(f"{BASE_URL}/process-mapping/{src_table_id}/{tgt_table_id}")

# Count Rows
data_1 = requests.get(f"{BASE_URL}/final-mapped-data?source_ref=src_customers_legacy&target_ref=tgt_gold_contacts").json()
count_1 = len(data_1)
print(f"   Rows after Run 1: {count_1}")

print("🔄 Run 2: Processing AGAIN (Should be 0 new rows)...")
requests.post(f"{BASE_URL}/process-mapping/{src_table_id}/{tgt_table_id}")

# Count Rows Again
data_2 = requests.get(f"{BASE_URL}/final-mapped-data?source_ref=src_customers_legacy&target_ref=tgt_gold_contacts").json()
count_2 = len(data_2)
print(f"   Rows after Run 2: {count_2}")

if count_1 == count_2:
    print("\n✅ PASS: Incremental Update Verified (No Duplicates).")
else:
    print(f"\n❌ FAIL: Row count changed! ({count_1} -> {count_2})")