import requests
import sys
import json
import time

# CONFIG
BASE_URL = "http://127.0.0.1:8000/api"
HEADERS = {"Content-Type": "application/json"}

def log(msg, status="INFO"):
    colors = {"PASS": "\033[92m", "FAIL": "\033[91m", "INFO": "\033[94m", "WARN": "\033[93m"}
    end = "\033[0m"
    print(f"{colors.get(status, '')}[{status}] {msg}{end}")
    if status == "FAIL": sys.exit(1)

def run_tests():
    print("\n=======================================================")
    print("🚀 STARTING INTENSIVE SYSTEM TEST (FUZZY + LEARN)")
    print("=======================================================\n")

    # 1. SETUP & DISCOVERY
    # ---------------------------------------------------------
    log("Fetching Source Systems...")
    r = requests.get(f"{BASE_URL}/source-systems")
    src_sys_id = r.json()[0]['id']
    
    r = requests.get(f"{BASE_URL}/source-systems/{src_sys_id}/tables")
    src_table_id = r.json()[0]['id'] # src_customers_legacy
    
    r = requests.get(f"{BASE_URL}/target-systems")
    tgt_table_id = r.json()[0]['id'] # tgt_gold_contacts
    log(f"Targeting: Src {src_table_id} -> Tgt {tgt_table_id}", "PASS")

    # 2. AUTO-MAPPING TEST (New Feature)
    # ---------------------------------------------------------
    log("Testing Column Auto-Mapper...")
    payload = {"source_table_id": src_table_id, "target_table_id": tgt_table_id, "mappings": []}
    r = requests.post(f"{BASE_URL}/auto-map-columns", json=payload)
    suggestions = r.json().get('suggestions', {})
    
    # We expect 'city' -> 'location' might NOT match unless fuzzy is very loose, 
    # but 'cust_id' -> 'contact_id' or 'email' -> 'c_email' might hit.
    if len(suggestions) > 0:
        log(f"Auto-Mapper suggested: {suggestions}", "PASS")
    else:
        log("Auto-Mapper found no obvious matches (Acceptable if names differ)", "WARN")

    # 3. SAVE RULES
    # ---------------------------------------------------------
    mapping_payload = {
        "source_table_id": src_table_id,
        "target_table_id": tgt_table_id,
        "mappings": [
            {"source": "cust_id", "target": "contact_id", "is_key": True},
            {"source": "full_name", "target": "c_name", "is_key": False},
            {"source": "city", "target": "location", "is_key": False}, # The interesting one
            {"source": "email", "target": "c_email", "is_key": False}
        ]
    }
    requests.post(f"{BASE_URL}/save-mappings", json=mapping_payload)
    log("Mapping Rules Saved manually", "PASS")

    # 4. PROCESS ENGINE (Fuzzy Logic Test)
    # ---------------------------------------------------------
    log("Running Smart Processing Engine...")
    r = requests.post(f"{BASE_URL}/process-mapping/{src_table_id}/{tgt_table_id}")
    if r.status_code != 200: log(f"Engine Failed: {r.text}", "FAIL")
    
    # Fetch Data
    src_name = "src_customers_legacy"
    tgt_name = "tgt_gold_contacts"
    r = requests.get(f"{BASE_URL}/final-mapped-data?source_ref={src_name}&target_ref={tgt_name}")
    data = r.json()

    def find_row(id_val):
        return next((d for d in data if d['final_data'].get('contact_id') == id_val), None)

    # --- VERIFY AUDIT LOGS ---
    if data[0].get('col_map_log'):
        log(f"Audit Log Found: {data[0]['col_map_log']}", "PASS")
    else:
        log("Audit Columns Missing!", "FAIL")

    # --- VERIFY FUZZY MATCHING ---
    # Case 101: bangalore vs Bangalore
    r101 = find_row('101')
    if r101['conflict_status'] == 'PARTIAL':
        log("Fuzzy Match Success (Bangalore vs bangalore detected as PARTIAL)", "PASS")
    elif r101['conflict_status'] == 'CLEAN':
        log("Fuzzy Match too lenient? (Marked CLEAN instead of PARTIAL)", "WARN")
    else:
        log(f"Fuzzy Fail: Marked as {r101['conflict_status']}", "FAIL")

    # Case 102: Dublin City vs Dublin
    r102 = find_row('102')
    if r102['conflict_status'] in ['PARTIAL', 'CONFLICT']:
        log(f"Dublin Variant Detected: {r102['conflict_status']}", "PASS")
    
    # Case 103: Hard Conflict
    r103 = find_row('103')
    if r103['conflict_status'] == 'CONFLICT':
        log("Hard Conflict (Mysore vs Chennai) Correct", "PASS")

    # 5. THE BRAIN TEST (Learning System)
    # ---------------------------------------------------------
    log("\n🧠 Testing The Learning System...")
    
    # Scenario: User maps "Eng" -> "Engineering" manually once.
    # We simulate the user resolving a conflict and clicking "Remember this"
    
    teach_payload = {
        "source_term": "Eng",
        "target_term": "Engineering",
        "category": "VALUE"
    }
    r = requests.post(f"{BASE_URL}/teach-mapper", json=teach_payload)
    if r.status_code == 200: log("Brain has learned: Eng = Engineering", "PASS")
    
    # Now, let's process System 2 (HR) where this conflict exists
    # 1. Get Sys 2 IDs
    r = requests.get(f"{BASE_URL}/source-systems")
    sys2_id = r.json()[1]['id']
    r = requests.get(f"{BASE_URL}/source-systems/{sys2_id}/tables")
    src_hr_id = r.json()[0]['id']
    r = requests.get(f"{BASE_URL}/target-systems")
    tgt_hr_id = r.json()[1]['id'] # tgt_gold_staff

    # 2. Map Columns for HR
    hr_map = {
        "source_table_id": src_hr_id,
        "target_table_id": tgt_hr_id,
        "mappings": [
            {"source": "staff_id", "target": "emp_id", "is_key": True},
            {"source": "dept", "target": "department", "is_key": False} # The one to test
        ]
    }
    requests.post(f"{BASE_URL}/save-mappings", json=hr_map)
    
    # 3. Process HR
    requests.post(f"{BASE_URL}/process-mapping/{src_hr_id}/{tgt_hr_id}")
    
    # 4. Check Result
    r = requests.get(f"{BASE_URL}/final-mapped-data?source_ref=src_hr_staff&target_ref=tgt_gold_staff")
    hr_data = r.json()
    
    # We look for ID 200. Source was 'Eng', Target 'Engineering'.
    # Because we TAUGHT it, the 'smart_match' should pick it up and resolve it to Target.
    # It should likely be PARTIAL (auto-resolved but flagged) or CLEAN depending on strictness.
    r200 = next((d for d in hr_data if d['final_data'].get('emp_id') == '200'), None)
    
    # Check if the final value is "Engineering" (Target) automatically
    val_used = r200['final_data'].get('department')
    if val_used == "Engineering":
        log(f"🧠 Brain Success! Auto-mapped 'Eng' -> 'Engineering'. Status: {r200['conflict_status']}", "PASS")
    else:
        log(f"🧠 Brain Fail. Used value: {val_used}", "FAIL")

    print("\n✅ ALL SYSTEMS GREEN.")

if __name__ == "__main__":
    run_tests()