import requests
import sys

BASE_URL = "http://127.0.0.1:8000/api"

def log(msg, status="INFO"):
    colors = {"PASS": "\033[92m", "FAIL": "\033[91m", "INFO": "\033[94m"}
    end = "\033[0m"
    print(f"{colors.get(status, '')}[{status}] {msg}{end}")
    if status == "FAIL": sys.exit(1)

# 1. SETUP: Make sure data exists!
# ---------------------------------------------------------
log("Initializing...", "INFO")

# Get Table IDs
src_sys = requests.get(f"{BASE_URL}/source-systems").json()[0]
src_table_id = requests.get(f"{BASE_URL}/source-systems/{src_sys['id']}/tables").json()[0]['id']
tgt_table_id = requests.get(f"{BASE_URL}/target-systems").json()[0]['id']

# Define Mappings (Ensure 'city' maps to 'location')
mapping_payload = {
    "source_table_id": src_table_id,
    "target_table_id": tgt_table_id,
    "mappings": [
        {"source": "cust_id", "target": "contact_id", "is_key": True},
        {"source": "full_name", "target": "c_name", "is_key": False},
        {"source": "city", "target": "location", "is_key": False}, # Conflict field
        {"source": "email", "target": "c_email", "is_key": False}
    ]
}
requests.post(f"{BASE_URL}/save-mappings", json=mapping_payload)

# Run Processor to populate FinalMappedTable
log("Running Processor...", "INFO")
requests.post(f"{BASE_URL}/process-mapping/{src_table_id}/{tgt_table_id}")

# 2. FIND THE REAL DB ID for Customer 103
# ---------------------------------------------------------
log("Looking up DB ID for Customer '103'...", "INFO")
r = requests.get(f"{BASE_URL}/final-mapped-data?source_ref=src_customers_legacy&target_ref=tgt_gold_contacts")
data = r.json()

# Find the row where business key contact_id == '103'
target_row = next((d for d in data if d['final_data'].get('contact_id') == '103'), None)

if not target_row:
    log("Row 103 not found in processed data!", "FAIL")

real_db_id = target_row['id'] # THIS is the ID we need (e.g., 4 or 5)
log(f"Found Row 103 -> DB ID: {real_db_id}", "PASS")

# 3. TEST GRANULAR RESOLUTION
# ---------------------------------------------------------
col_1 = "location" # The conflict is Mysore vs Chennai

# STEP 1: Resolve 'location' -> SOURCE (Mysore)
log(f"👉 Resolving '{col_1}' (picking Source)...", "INFO")
payload_1 = {
    "decision": "SOURCE",
    "column": col_1,
    "manual_value": None
}
r = requests.put(f"{BASE_URL}/resolve-conflict/{real_db_id}", json=payload_1)

if r.status_code != 200:
    log(f"API Failed: {r.text}", "FAIL")

res = r.json()
print(f"   API Response: {res}")

# Validation: Status should still be CONFLICT if there are other conflicts, 
# or RESOLVED if that was the only one. 
# (In our seed data, ID 103 usually only has the City conflict, so it might fully resolve here).

if res['row_status'] == 'RESOLVED':
    log("Step 1 Pass: Row fully resolved (as expected if only 1 conflict existed).", "PASS")
elif res['row_status'] == 'CONFLICT':
    log("Step 1 Pass: Row updated, but other conflicts remain.", "PASS")
else:
    log(f"Unexpected status: {res['row_status']}", "FAIL")

print("\n✅ Granular Update Verified.")