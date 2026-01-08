# This is the sample way of adding the data

from django.core.management.base import BaseCommand
from django.db import connection
from api.models import (
    SourceSystemDB, SourceTablesList, TargetSystem,
    IntermediaryMappingRules, FinalMappedTable, MappingMemory
)

class Command(BaseCommand):
    help = "Seed data with clean rows + mixed conflicts for CRM, Products, HR"

    def handle(self, *args, **kwargs):
        self.stdout.write("🔥 NUKING all existing data...")

        IntermediaryMappingRules.objects.all().delete()
        FinalMappedTable.objects.all().delete()
        SourceTablesList.objects.all().delete()
        SourceSystemDB.objects.all().delete()
        TargetSystem.objects.all().delete()
        MappingMemory.objects.all().delete()

        names = [
            "Ganesh Rao", "Anirudh Iyer", "Ramya Shetty", "Dhanushree Kulkarni",
            "Vikram Singh", "Priya Nair", "Arjun Mehta", "Sneha Patil",
            "Rohan Verma", "Meera Joshi",
            "Sean Murphy", "Aoife OConnor", "Liam Walsh", "Niamh Byrne",
            "Conor Kelly", "Patrick Ryan"
        ]

        cities = ["Bangalore", "Mumbai", "Hyderabad", "Delhi", "Dublin", "Cork"]
        domains = ["version1.com", "infosys.com", "tcs.com"]

        with connection.cursor() as cursor:

            # =====================================================
            # SYSTEM 1 — Legacy CRM (Customers)
            # =====================================================
            self.stdout.write("🏗️  System 1: Legacy CRM (Customers)")

            sys1 = SourceSystemDB.objects.create(system_name="Legacy_CRM_v1")
            SourceTablesList.objects.create(
                source_system=sys1, table_name="src_customers_legacy"
            )
            TargetSystem.objects.create(
                target_table_name="tgt_gold_contacts"
            )

            cursor.execute("DROP TABLE IF EXISTS src_customers_legacy;")
            cursor.execute("DROP TABLE IF EXISTS tgt_gold_contacts;")

            cursor.execute("""
                CREATE TABLE src_customers_legacy (
                    cust_id VARCHAR(50),
                    full_name VARCHAR(100),
                    email VARCHAR(100),
                    city VARCHAR(50)
                );
            """)

            cursor.execute("""
                CREATE TABLE tgt_gold_contacts (
                    contact_id VARCHAR(50) PRIMARY KEY,
                    c_name VARCHAR(100),
                    c_email VARCHAR(100),
                    location VARCHAR(50)
                );
            """)

            # ---------- CLEAN MATCHES (20) ----------
            for i in range(20):
                cid = str(100 + i)
                name = names[i % len(names)]
                city = cities[i % len(cities)]
                email = f"{name.split()[0].lower()}@{domains[i % len(domains)]}"

                cursor.execute(
                    "INSERT INTO src_customers_legacy VALUES (%s,%s,%s,%s)",
                    [cid, name, email, city]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_contacts VALUES (%s,%s,%s,%s)",
                    [cid, name, email, city]
                )

            # ---------- SINGLE-FIELD CONFLICTS (City) ----------
            for i in range(5):
                cid = str(200 + i)
                cursor.execute(
                    "INSERT INTO src_customers_legacy VALUES (%s,%s,%s,%s)",
                    [cid, f"CityConflict_{i}", "city@version1.com", "Bangalore"]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_contacts VALUES (%s,%s,%s,%s)",
                    [cid, f"CityConflict_{i}", "city@version1.com", "Mumbai"]
                )

            # ---------- MULTI-FIELD CONFLICTS (City + Email) ----------
            for i in range(5):
                cid = str(300 + i)
                cursor.execute(
                    "INSERT INTO src_customers_legacy VALUES (%s,%s,%s,%s)",
                    [cid, f"MultiConflict_{i}", "new@tcs.com", "Cork"]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_contacts VALUES (%s,%s,%s,%s)",
                    [cid, f"MultiConflict_{i}", "old@infosys.com", "Dublin"]
                )

            # ---------- SOURCE ONLY ----------
            for i in range(3):
                cid = str(400 + i)
                cursor.execute(
                    "INSERT INTO src_customers_legacy VALUES (%s,%s,%s,%s)",
                    [cid, f"SourceOnly_{i}", "source@tcs.com", "Hyderabad"]
                )

            # ---------- TARGET ONLY ----------
            for i in range(3):
                cid = str(500 + i)
                cursor.execute(
                    "INSERT INTO tgt_gold_contacts VALUES (%s,%s,%s,%s)",
                    [cid, f"TargetOnly_{i}", "target@version1.com", "Delhi"]
                )

            # =====================================================
            # SYSTEM 1 — Legacy CRM (Products)
            # =====================================================
            self.stdout.write("🏗️  System 1: Legacy CRM (Products)")

            SourceTablesList.objects.create(
                source_system=sys1, table_name="src_products"
            )
            TargetSystem.objects.create(
                target_table_name="tgt_gold_products"
            )

            cursor.execute("DROP TABLE IF EXISTS src_products;")
            cursor.execute("DROP TABLE IF EXISTS tgt_gold_products;")

            cursor.execute("""
                CREATE TABLE src_products (
                    prod_id VARCHAR(50),
                    prod_name VARCHAR(100),
                    category VARCHAR(50),
                    price NUMERIC(10,2)
                );
            """)

            cursor.execute("""
                CREATE TABLE tgt_gold_products (
                    product_id VARCHAR(50) PRIMARY KEY,
                    product_name VARCHAR(100),
                    product_category VARCHAR(50),
                    unit_price NUMERIC(10,2)
                );
            """)

            products = [
                "CRM License", "HR Suite", "Payroll Engine", "Analytics Pro",
                "Compliance Tool", "Sales Tracker", "API Gateway",
                "Cloud Connector", "Security Shield", "Workflow Engine"
            ]
            categories = ["Software", "Subscription", "Enterprise"]
            prices = [4999, 7999, 12999, 19999]

            # CLEAN (20)
            for i in range(20):
                pid = f"P{100+i}"
                cursor.execute(
                    "INSERT INTO src_products VALUES (%s,%s,%s,%s)",
                    [pid, products[i % 10], categories[i % 3], prices[i % 4]]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_products VALUES (%s,%s,%s,%s)",
                    [pid, products[i % 10], categories[i % 3], prices[i % 4]]
                )

            # PRICE CONFLICTS
            for i in range(5):
                pid = f"P{200+i}"
                cursor.execute(
                    "INSERT INTO src_products VALUES (%s,%s,%s,%s)",
                    [pid, f"PriceConflict_{i}", "Software", 9999]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_products VALUES (%s,%s,%s,%s)",
                    [pid, f"PriceConflict_{i}", "Software", 12999]
                )

            # =====================================================
            # SYSTEM 2 — HR Portal
            # =====================================================
            self.stdout.write("🏗️  System 2: HR Employee Portal")

            sys2 = SourceSystemDB.objects.create(system_name="HR_Employee_Portal")
            SourceTablesList.objects.create(
                source_system=sys2, table_name="src_hr_staff"
            )
            TargetSystem.objects.create(
                target_table_name="tgt_gold_staff"
            )

            cursor.execute("DROP TABLE IF EXISTS src_hr_staff;")
            cursor.execute("DROP TABLE IF EXISTS tgt_gold_staff;")

            cursor.execute("""
                CREATE TABLE src_hr_staff (
                    staff_id VARCHAR(50),
                    name VARCHAR(100),
                    department VARCHAR(50),
                    role VARCHAR(100)
                );
            """)

            cursor.execute("""
                CREATE TABLE tgt_gold_staff (
                    emp_id VARCHAR(50) PRIMARY KEY,
                    full_name VARCHAR(100),
                    dept_name VARCHAR(50),
                    designation VARCHAR(100)
                );
            """)

            departments = ["IT", "HR", "Finance", "Engineering"]
            roles = ["Engineer", "Senior Engineer", "Manager", "Analyst"]

            # CLEAN (20)
            for i in range(20):
                sid = str(1000 + i)
                cursor.execute(
                    "INSERT INTO src_hr_staff VALUES (%s,%s,%s,%s)",
                    [sid, names[i % len(names)],
                     departments[i % 4], roles[i % 4]]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_staff VALUES (%s,%s,%s,%s)",
                    [sid, names[i % len(names)],
                     departments[i % 4], roles[i % 4]]
                )

            # DEPT CONFLICTS
            for i in range(5):
                sid = str(1100 + i)
                cursor.execute(
                    "INSERT INTO src_hr_staff VALUES (%s,%s,%s,%s)",
                    [sid, f"DeptConflict_{i}", "IT", "Engineer"]
                )
                cursor.execute(
                    "INSERT INTO tgt_gold_staff VALUES (%s,%s,%s,%s)",
                    [sid, f"DeptConflict_{i}", "HR", "Engineer"]
                )

            # =====================================================
            # HISTORIC FINAL DATA
            # =====================================================
            for i in range(5):
                FinalMappedTable.objects.create(
                    source_table_ref="src_customers_legacy",
                    target_table_ref="tgt_gold_contacts",
                    final_data={
                        "contact_id": f"H{i}",
                        "c_name": f"Historic_User_{i}",
                        "location": "London"
                    },
                    conflict_status="RESOLVED",
                    user_decision="SOURCE"
                )

        self.stdout.write(self.style.SUCCESS("✅ SEED COMPLETE — MIXED CONFLICT DATA READY"))
