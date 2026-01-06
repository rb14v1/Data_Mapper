import random
from django.core.management.base import BaseCommand
from django.db import connection
from api.models import SourceSystemDB, SourceTablesList, TargetSystem, IntermediaryMappingRules, FinalMappedTable

class Command(BaseCommand):
    help = 'Seeds: 3 Systems with Real-World Indian & Irish Data (Heavy Conflicts)'

    def handle(self, *args, **kwargs):
        self.stdout.write("🔥 NUKING all existing data...")

        # 1. Clear Django Metadata
        IntermediaryMappingRules.objects.all().delete()
        FinalMappedTable.objects.all().delete()
        SourceTablesList.objects.all().delete()
        SourceSystemDB.objects.all().delete()
        TargetSystem.objects.all().delete()

        # 2. Data Lists for Realism
        names_indian = [
            "Ganesh", "Anirudh", "Ramya", "Dhanushree", "Vikram", "Priya", "Arjun", "Sneha", 
            "Rohan", "Meera", "Karthik", "Anjali", "Varun", "Pooja", "Suresh"
        ]
        names_irish = [
            "Cillian", "Siobhan", "Liam", "Saoirse", "Conor", "Niamh", "Fionn", "Roisin", 
            "Padraig", "Aoife", "Declan", "Orla", "Sean", "Ciara", "Eoin"
        ]
        # Combine and multiply to ensure enough unique names
        all_names = (names_indian + names_irish) * 3 
        
        cities_indian = ["Bangalore", "Mumbai", "Hyderabad", "Chennai", "Delhi", "Pune", "Mysore"]
        cities_irish = ["Dublin", "Cork", "Galway", "Limerick", "Waterford", "Belfast", "Kilkenny"]

        # 3. Drop All Physical Tables
        with connection.cursor() as cursor:
            tables = [
                'src_customers_legacy', 'src_products_v1', 
                'src_campaign_leads', 'src_hr_staff',
                'tgt_gold_contacts', 'tgt_gold_products',
                'tgt_gold_leads', 'tgt_gold_staff'
            ]
            for t in tables:
                cursor.execute(f"DROP TABLE IF EXISTS {t};")

            # ==============================================================================
            # SYSTEM 1: Legacy CRM (Contacts) - Scenario: People Moving Cities
            # ==============================================================================
            self.stdout.write("🏗️  System 1: Legacy CRM (Global Contacts)...")
            sys1 = SourceSystemDB.objects.create(system_name="Legacy_CRM_v1")
            SourceTablesList.objects.create(source_system=sys1, table_name="src_customers_legacy")
            SourceTablesList.objects.create(source_system=sys1, table_name="src_products_v1")
            
            TargetSystem.objects.create(target_table_name="tgt_gold_contacts")
            TargetSystem.objects.create(target_table_name="tgt_gold_products")

            # Schema
            cursor.execute("CREATE TABLE src_customers_legacy (cust_id VARCHAR(50), full_name VARCHAR(100), email VARCHAR(100), city VARCHAR(50), status VARCHAR(20));")
            cursor.execute("CREATE TABLE tgt_gold_contacts (contact_id VARCHAR(50) PRIMARY KEY, c_name VARCHAR(100), c_email VARCHAR(100), location VARCHAR(50), active_flag VARCHAR(10));")
            
            # --- DATA INJECTION (60 Rows Total) ---
            
            # A. CLEAN MATCHES (IDs 101-120) - 20 Rows
            for i in range(20):
                cid = str(100 + i)
                name = all_names[i]
                city = random.choice(cities_indian)
                email = f"{name.lower()}{i}@techcorp.com"
                cursor.execute("INSERT INTO src_customers_legacy VALUES (%s, %s, %s, %s, %s)", [cid, name, email, city, 'Active'])
                cursor.execute("INSERT INTO tgt_gold_contacts VALUES (%s, %s, %s, %s, %s)",    [cid, name, email, city, 'Active'])

            # B. CONFLICTS (IDs 121-150) - 30 Rows (The "Move" Scenario)
            # Source has updated location (e.g., Moved from India to Ireland), Target has old.
            for i in range(20, 50):
                cid = str(100 + i)
                name = all_names[i]
                
                # Source = New Location (Irish City)
                src_city = cities_irish[i % len(cities_irish)]
                # Target = Old Location (Indian City)
                tgt_city = cities_indian[i % len(cities_indian)]
                
                email = f"{name.lower()}.dev@techcorp.com"
                
                cursor.execute("INSERT INTO src_customers_legacy VALUES (%s, %s, %s, %s, %s)", [cid, name, email, src_city, 'Active']) # New
                cursor.execute("INSERT INTO tgt_gold_contacts VALUES (%s, %s, %s, %s, %s)",    [cid, name, email, tgt_city, 'Active']) # Old

            # C. NEW ROWS (IDs 151-160) - 10 Rows
            for i in range(50, 60):
                cid = str(100 + i)
                name = f"NewUser_{all_names[i]}"
                cursor.execute("INSERT INTO src_customers_legacy VALUES (%s, %s, %s, %s, %s)", [cid, name, f"new.{name}@start.up", "Remote", 'Pending'])

            # --- Products (Keeping simple but clean) ---
            cursor.execute("CREATE TABLE src_products_v1 (sku_id VARCHAR(50), product_label VARCHAR(100), cost_price VARCHAR(20), stock_level VARCHAR(10));")
            cursor.execute("CREATE TABLE tgt_gold_products (pid VARCHAR(50) PRIMARY KEY, p_name VARCHAR(100), price_usd VARCHAR(20), inventory_count VARCHAR(10));")
            cursor.execute("INSERT INTO src_products_v1 VALUES ('P-100', 'MacBook Pro M3', '2000', '10')")
            cursor.execute("INSERT INTO tgt_gold_products VALUES ('P-100', 'MacBook Pro M3', '1800', '15')") # Price conflict

            # ==============================================================================
            # SYSTEM 2: Marketing (Leads) - Scenario: Score Updates
            # ==============================================================================
            self.stdout.write("🏗️  System 2: Marketing Analytics...")
            sys2 = SourceSystemDB.objects.create(system_name="Marketing_Analytics_DB")
            SourceTablesList.objects.create(source_system=sys2, table_name="src_campaign_leads")
            TargetSystem.objects.create(target_table_name="tgt_gold_leads")

            cursor.execute("CREATE TABLE src_campaign_leads (lead_id VARCHAR(50), lead_name VARCHAR(100), company VARCHAR(100), lead_score VARCHAR(10), source_channel VARCHAR(50));")
            cursor.execute("CREATE TABLE tgt_gold_leads (id VARCHAR(50) PRIMARY KEY, name VARCHAR(100), org_name VARCHAR(100), score VARCHAR(10), channel VARCHAR(50));")

            # A. CONFLICTS (IDs 200-225) - 25 Rows (Score Conflicts)
            # Source has high engagement (Score 90+), Target is cold (Score < 30)
            for i in range(25):
                lid = str(200 + i)
                name = all_names[i + 5] # Shift index for variety
                company = f"{name} Solutions Ltd"
                
                cursor.execute("INSERT INTO src_campaign_leads VALUES (%s, %s, %s, %s, %s)", [lid, name, company, str(90 + (i%9)), 'LinkedIn']) # Hot Lead
                cursor.execute("INSERT INTO tgt_gold_leads VALUES (%s, %s, %s, %s, %s)",    [lid, name, company, str(20 + (i%9)), 'LinkedIn']) # Cold Lead

            # B. CLEAN (IDs 226-240) - 15 Rows
            for i in range(25, 40):
                lid = str(200 + i)
                cursor.execute("INSERT INTO src_campaign_leads VALUES (%s, %s, %s, %s, %s)", [lid, f"Lead_{i}", "Test Corp", "50", "Web"])
                cursor.execute("INSERT INTO tgt_gold_leads VALUES (%s, %s, %s, %s, %s)",    [lid, f"Lead_{i}", "Test Corp", "50", "Web"])

            # ==============================================================================
            # SYSTEM 3: HR (Staff) - Scenario: Promotions
            # ==============================================================================
            self.stdout.write("🏗️  System 3: HR Employee Portal...")
            sys3 = SourceSystemDB.objects.create(system_name="HR_Employee_Portal")
            SourceTablesList.objects.create(source_system=sys3, table_name="src_hr_staff")
            TargetSystem.objects.create(target_table_name="tgt_gold_staff")

            cursor.execute("CREATE TABLE src_hr_staff (staff_id VARCHAR(50), full_name VARCHAR(100), dept VARCHAR(50), job_title VARCHAR(100), join_date VARCHAR(20));")
            cursor.execute("CREATE TABLE tgt_gold_staff (emp_id VARCHAR(50) PRIMARY KEY, emp_name VARCHAR(100), department VARCHAR(50), designation VARCHAR(100), start_date VARCHAR(20));")

            # A. CONFLICTS (IDs 300-330) - 30 Rows (Promotions & Dept Changes)
            job_titles_old = ["Intern", "Junior Associate", "Analyst", "Trainee"]
            job_titles_new = ["Full Time Dev", "Senior Associate", "Lead Analyst", "Manager"]
            
            for i in range(30):
                eid = str(300 + i)
                name = all_names[i]
                
                old_title = job_titles_old[i % 4]
                new_title = job_titles_new[i % 4]
                
                # Source: Promoted & Maybe moved dept
                cursor.execute("INSERT INTO src_hr_staff VALUES (%s, %s, %s, %s, %s)", 
                               [eid, name, "Engineering", new_title, '2022-01-01'])
                
                # Target: Old Data
                cursor.execute("INSERT INTO tgt_gold_staff VALUES (%s, %s, %s, %s, %s)", 
                               [eid, name, "Internship_Pool", old_title, '2022-01-01'])

            # B. NEW HIRES (IDs 331-340)
            for i in range(30, 40):
                eid = str(300 + i)
                cursor.execute("INSERT INTO src_hr_staff VALUES (%s, %s, %s, %s, %s)", [eid, f"NewHire_{i}", "Sales", "VP", "2024-06-01"])

        self.stdout.write(self.style.SUCCESS('✅ ALL SYSTEMS GO: Real Names, Real Cities, and MAJOR Conflicts injected!'))