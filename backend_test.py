import requests
import sys
import json
from datetime import datetime

class CRMAPITester:
    def __init__(self, base_url="https://chromatic-crm.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.created_resources = {
            'clients': [],
            'contacts': [],
            'leads': [],
            'notes': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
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
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                if endpoint == 'auth/login':
                    # Special handling for login endpoint (form data)
                    form_data = {
                        'username': data.get('email', ''),
                        'password': data.get('password', '')
                    }
                    response = requests.post(url, data=form_data, headers={'Authorization': test_headers.get('Authorization', '')})
                else:
                    response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}")
                self.failed_tests.append({
                    'test': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:200]
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'error': str(e)
            })
            return False, {}

    def test_health_check(self):
        """Test API health check"""
        return self.run_test("Health Check", "GET", "", 200)

    def test_login(self):
        """Test login with demo credentials"""
        success, response = self.run_test(
            "Login with demo credentials",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@crm.com", "password": "admin123"}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response.get('user', {}).get('id')
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_auth_me(self):
        """Test getting current user info"""
        return self.run_test("Get current user", "GET", "auth/me", 200)

    def test_create_client(self):
        """Test creating a client"""
        client_data = {
            "name": "Test Client",
            "email": "test@client.com",
            "phone": "+1-555-0123",
            "company": "Test Company",
            "address": "123 Test St",
            "notes": "Test client for API testing"
        }
        success, response = self.run_test(
            "Create Client",
            "POST",
            "clients",
            200,
            data=client_data
        )
        if success and 'id' in response:
            self.created_resources['clients'].append(response['id'])
            return True, response
        return False, {}

    def test_get_clients(self):
        """Test getting all clients"""
        return self.run_test("Get all clients", "GET", "clients", 200)

    def test_create_contact(self, client_id):
        """Test creating a contact"""
        contact_data = {
            "client_id": client_id,
            "name": "Test Contact",
            "email": "contact@test.com",
            "phone": "+1-555-0456",
            "position": "Manager",
            "is_primary": True
        }
        success, response = self.run_test(
            "Create Contact",
            "POST",
            "contacts",
            200,
            data=contact_data
        )
        if success and 'id' in response:
            self.created_resources['contacts'].append(response['id'])
            return True, response
        return False, {}

    def test_get_contacts(self):
        """Test getting all contacts"""
        return self.run_test("Get all contacts", "GET", "contacts", 200)

    def test_create_lead(self, client_id):
        """Test creating a lead"""
        lead_data = {
            "client_id": client_id,
            "title": "Test Lead Deal",
            "value": 50000,
            "stage": "Prospect",
            "source": "API Test",
            "owner": "Test Owner",
            "next_action": "Follow up call",
            "status": "Open",
            "probability": 25
        }
        success, response = self.run_test(
            "Create Lead",
            "POST",
            "leads",
            200,
            data=lead_data
        )
        if success and 'id' in response:
            self.created_resources['leads'].append(response['id'])
            return True, response
        return False, {}

    def test_get_leads(self):
        """Test getting all leads"""
        return self.run_test("Get all leads", "GET", "leads", 200)

    def test_update_lead_stage(self, lead_id):
        """Test updating lead stage (drag-drop simulation)"""
        update_data = {"stage": "Negotiation"}
        return self.run_test(
            "Update Lead Stage",
            "PUT",
            f"leads/{lead_id}",
            200,
            data=update_data
        )

    def test_create_note(self, lead_id):
        """Test creating a note"""
        note_data = {
            "lead_id": lead_id,
            "content": "This is a test note for API testing",
            "created_by": self.user_id or "test-user"
        }
        success, response = self.run_test(
            "Create Note",
            "POST",
            "notes",
            200,
            data=note_data
        )
        if success and 'id' in response:
            self.created_resources['notes'].append(response['id'])
            return True, response
        return False, {}

    def test_get_notes(self, lead_id):
        """Test getting notes for a lead"""
        return self.run_test(
            "Get Lead Notes",
            "GET",
            f"notes?lead_id={lead_id}",
            200
        )

    def test_delete_note(self, note_id):
        """Test deleting a note"""
        return self.run_test(
            "Delete Note",
            "DELETE",
            f"notes/{note_id}",
            200
        )

    def test_analytics(self):
        """Test analytics endpoint"""
        return self.run_test("Get Analytics", "GET", "analytics", 200)

    def test_audit_logs(self):
        """Test audit logs endpoint"""
        return self.run_test("Get Audit Logs", "GET", "audit-logs", 200)

    def test_export_leads(self):
        """Test Excel export functionality"""
        return self.run_test("Export Leads", "GET", "export?entity=leads", 200)

    def cleanup_resources(self):
        """Clean up created test resources"""
        print("\n🧹 Cleaning up test resources...")
        
        # Delete notes
        for note_id in self.created_resources['notes']:
            self.run_test(f"Cleanup Note {note_id}", "DELETE", f"notes/{note_id}", 200)
        
        # Delete leads
        for lead_id in self.created_resources['leads']:
            self.run_test(f"Cleanup Lead {lead_id}", "DELETE", f"leads/{lead_id}", 200)
        
        # Delete contacts
        for contact_id in self.created_resources['contacts']:
            self.run_test(f"Cleanup Contact {contact_id}", "DELETE", f"contacts/{contact_id}", 200)
        
        # Delete clients
        for client_id in self.created_resources['clients']:
            self.run_test(f"Cleanup Client {client_id}", "DELETE", f"clients/{client_id}", 200)

def main():
    print("🚀 Starting CRM API Testing...")
    print("=" * 50)
    
    tester = CRMAPITester()
    
    # Test sequence
    try:
        # 1. Health check
        if not tester.test_health_check()[0]:
            print("❌ Health check failed, stopping tests")
            return 1

        # 2. Authentication
        if not tester.test_login():
            print("❌ Login failed, stopping tests")
            return 1

        if not tester.test_auth_me()[0]:
            print("❌ Auth/me failed")

        # 3. Client operations
        client_success, client_data = tester.test_create_client()
        if not client_success:
            print("❌ Client creation failed")
            return 1

        client_id = client_data.get('id')
        if not tester.test_get_clients()[0]:
            print("❌ Get clients failed")

        # 4. Contact operations
        contact_success, contact_data = tester.test_create_contact(client_id)
        if not contact_success:
            print("❌ Contact creation failed")

        if not tester.test_get_contacts()[0]:
            print("❌ Get contacts failed")

        # 5. Lead operations
        lead_success, lead_data = tester.test_create_lead(client_id)
        if not lead_success:
            print("❌ Lead creation failed")

        lead_id = lead_data.get('id')
        if not tester.test_get_leads()[0]:
            print("❌ Get leads failed")

        # Test lead stage update (Kanban drag-drop)
        if lead_id and not tester.test_update_lead_stage(lead_id)[0]:
            print("❌ Lead stage update failed")

        # 6. Notes operations
        if lead_id:
            note_success, note_data = tester.test_create_note(lead_id)
            if note_success:
                note_id = note_data.get('id')
                tester.test_get_notes(lead_id)
                if note_id:
                    tester.test_delete_note(note_id)

        # 7. Analytics and reporting
        if not tester.test_analytics()[0]:
            print("❌ Analytics failed")

        if not tester.test_audit_logs()[0]:
            print("❌ Audit logs failed")

        if not tester.test_export_leads()[0]:
            print("❌ Export leads failed")

    finally:
        # Cleanup
        tester.cleanup_resources()

    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.failed_tests:
        print("\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"   - {failure}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"📈 Success Rate: {success_rate:.1f}%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())