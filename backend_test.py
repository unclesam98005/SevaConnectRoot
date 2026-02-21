import requests
import sys
import json
from datetime import datetime

class SevaConnectAPITester:
    def __init__(self, base_url="https://cloud-excel-portal.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.admin_user_id = None
        self.created_contact_id = None
        self.created_visit_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.text else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "response": response.text[:200]
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_seed_data(self):
        """Seed demo data"""
        success, response = self.run_test("Seed Demo Data", "POST", "seed", 200)
        return success

    def test_login(self, phone="1234567890", password="admin123"):
        """Test login and get token"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"phone": phone, "password": password}
        )
        if success and 'token' in response:
            self.token = response['token']
            self.admin_user_id = response.get('user', {}).get('id')
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_get_me(self):
        """Test get current user info"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_register_user(self):
        """Test user registration"""
        test_phone = f"555{datetime.now().strftime('%H%M%S')}"
        success, response = self.run_test(
            "Register New User",
            "POST",
            "auth/register",
            200,
            data={
                "phone": test_phone,
                "password": "testpass123",
                "name": "Test User",
                "role": "standard"
            }
        )
        return success

    def test_dashboard_metrics(self):
        """Test dashboard metrics"""
        return self.run_test("Dashboard Metrics", "GET", "dashboard/metrics", 200)

    def test_recent_visits(self):
        """Test recent visits"""
        return self.run_test("Recent Visits", "GET", "dashboard/recent-visits", 200)

    def test_volunteer_guide(self):
        """Test volunteer guide endpoints"""
        # Get all guide items
        success1, response = self.run_test("Get Volunteer Guide", "GET", "volunteer-guide", 200)
        
        # Get specific category
        success2, _ = self.run_test("Get Guide by Category", "GET", "volunteer-guide?category=city", 200)
        
        return success1 and success2

    def test_contacts_crud(self):
        """Test contacts CRUD operations"""
        # Create contact
        contact_data = {
            "household_name": "Test Family",
            "first_name": "John",
            "last_name": "Doe",
            "cultural_background": "Gujarati",
            "primary_language": "English",
            "address_line_1": "123 Test St",
            "city": "Bellevue",
            "zip_code": "98004",
            "phone_1": "4251234567",
            "phone_1_type": "Mobile",
            "email": "test@example.com",
            "preferred_contact_channel": "Phone",
            "kids_in_household": "Yes",
            "seniors_in_household": "No",
            "consent_to_contact": "Yes",
            "do_not_contact": "No",
            "notes": "Test contact for API testing"
        }
        
        success1, response = self.run_test("Create Contact", "POST", "contacts", 200, data=contact_data)
        if success1 and 'contact_id' in response:
            self.created_contact_id = response['contact_id']
            print(f"   Created contact ID: {self.created_contact_id}")
        
        # Get all contacts
        success2, _ = self.run_test("Get All Contacts", "GET", "contacts", 200)
        
        # Search contacts
        success3, _ = self.run_test("Search Contacts", "GET", "contacts?search=Test", 200)
        
        # Filter contacts
        success4, _ = self.run_test("Filter Contacts", "GET", "contacts?city=Bellevue", 200)
        
        # Get specific contact
        success5 = True
        if self.created_contact_id:
            success5, _ = self.run_test("Get Contact by ID", "GET", f"contacts/{self.created_contact_id}", 200)
        
        return success1 and success2 and success3 and success4 and success5

    def test_visits_crud(self):
        """Test visits CRUD operations"""
        if not self.created_contact_id:
            print("❌ Cannot test visits - no contact created")
            return False
        
        # Create visit
        visit_data = {
            "contact_id": self.created_contact_id,
            "visit_date": "2024-01-15",
            "visit_type": "Door-to-door",
            "city": "Bellevue",
            "team_members": "John, Jane",
            "purpose": "Introduction visit",
            "summary_notes": "Friendly family, interested in cultural events",
            "follow_up_action": "Send event calendar",
            "follow_up_due_date": "2024-01-22",
            "follow_up_owner": "John",
            "outcome_status": "Completed",
            "next_planned_visit": "2024-02-15"
        }
        
        success1, response = self.run_test("Create Visit", "POST", "visits", 200, data=visit_data)
        if success1 and 'visit_id' in response:
            self.created_visit_id = response['visit_id']
            print(f"   Created visit ID: {self.created_visit_id}")
        
        # Get all visits
        success2, _ = self.run_test("Get All Visits", "GET", "visits", 200)
        
        # Search visits
        success3, _ = self.run_test("Search Visits", "GET", "visits?search=Introduction", 200)
        
        # Filter visits
        success4, _ = self.run_test("Filter Visits", "GET", "visits?visit_type=Door-to-door", 200)
        
        return success1 and success2 and success3 and success4

    def test_user_management(self):
        """Test user management (admin only)"""
        # Get all users
        success1, users_response = self.run_test("Get All Users", "GET", "users", 200)
        
        # Create a test user for role update
        test_phone = f"999{datetime.now().strftime('%H%M%S')}"
        success2, user_response = self.run_test(
            "Create Test User for Management",
            "POST",
            "auth/register",
            200,
            data={
                "phone": test_phone,
                "password": "testpass123",
                "name": "Management Test User",
                "role": "standard"
            }
        )
        
        test_user_id = None
        if success2 and 'user' in user_response:
            test_user_id = user_response['user']['id']
        
        # Update user role
        success3 = True
        if test_user_id:
            success3, _ = self.run_test(
                "Update User Role",
                "PUT",
                f"users/{test_user_id}/role?role=admin",
                200
            )
        
        return success1 and success2 and success3

    def test_error_handling(self):
        """Test error handling"""
        # Test invalid login
        success1, _ = self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            401,
            data={"phone": "invalid", "password": "wrong"}
        )
        
        # Test unauthorized access (without token)
        old_token = self.token
        self.token = None
        success2, _ = self.run_test("Unauthorized Access", "GET", "users", 401)
        self.token = old_token
        
        # Test invalid contact creation
        success3, _ = self.run_test(
            "Invalid Contact Creation",
            "POST",
            "contacts",
            422,
            data={"invalid_field": "test"}
        )
        
        return success1 and success2 and success3

def main():
    print("🚀 Starting SevaConnect CRM API Tests")
    print("=" * 50)
    
    tester = SevaConnectAPITester()
    
    # Test sequence
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Seed Demo Data", tester.test_seed_data),
        ("Admin Login", tester.test_login),
        ("Get Current User", tester.test_get_me),
        ("User Registration", tester.test_register_user),
        ("Dashboard Metrics", tester.test_dashboard_metrics),
        ("Recent Visits", tester.test_recent_visits),
        ("Volunteer Guide", tester.test_volunteer_guide),
        ("Contacts CRUD", tester.test_contacts_crud),
        ("Visits CRUD", tester.test_visits_crud),
        ("User Management", tester.test_user_management),
        ("Error Handling", tester.test_error_handling),
    ]
    
    for test_name, test_func in tests:
        print(f"\n📋 Running {test_name} tests...")
        try:
            success = test_func()
            if not success:
                print(f"⚠️  {test_name} had some failures")
        except Exception as e:
            print(f"💥 {test_name} crashed: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print("📊 FINAL TEST RESULTS")
    print("=" * 50)
    print(f"✅ Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"❌ Tests failed: {len(tester.failed_tests)}")
    
    if tester.failed_tests:
        print("\n🔍 Failed Tests Details:")
        for i, failure in enumerate(tester.failed_tests, 1):
            print(f"{i}. {failure.get('test', 'Unknown')}")
            if 'error' in failure:
                print(f"   Error: {failure['error']}")
            else:
                print(f"   Expected: {failure.get('expected')}, Got: {failure.get('actual')}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"\n🎯 Success Rate: {success_rate:.1f}%")
    
    return 0 if success_rate >= 80 else 1

if __name__ == "__main__":
    sys.exit(main())