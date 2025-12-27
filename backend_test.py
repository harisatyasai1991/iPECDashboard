#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ProjectTrackingAPITester:
    def __init__(self, base_url="https://trackwise-67.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details:
            print(f"    Details: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=True):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {"status": "success"}
            return None

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return None

    def test_auth(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication...")
        
        # Test login with admin credentials
        login_data = {"username": "admin", "password": "admin123"}
        response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data=login_data,
            auth_required=False
        )
        
        if response and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_phases(self):
        """Test phase management endpoints"""
        print("\n📋 Testing Phase Management...")
        
        # Get phases
        phases = self.run_test("Get Phases", "GET", "phases", 200)
        
        # Create a test phase
        phase_data = {
            "name": f"Test Phase {datetime.now().strftime('%H%M%S')}",
            "substation_count": 5,
            "start_date": "2024-01-01",
            "target_end_date": "2024-06-30"
        }
        
        created_phase = self.run_test(
            "Create Phase",
            "POST",
            "phases",
            200,
            data=phase_data
        )
        
        if created_phase:
            phase_id = created_phase.get('id')
            # Delete the test phase
            self.run_test(
                "Delete Phase",
                "DELETE",
                f"phases/{phase_id}",
                200
            )
            return phase_id
        return None

    def test_substations(self, phase_id=None):
        """Test substation management endpoints"""
        print("\n🏗️ Testing Substation Management...")
        
        # Get substations
        substations = self.run_test("Get Substations", "GET", "substations", 200)
        
        if phase_id:
            # Create a test substation
            substation_data = {
                "name": f"Test Substation {datetime.now().strftime('%H%M%S')}",
                "phase_id": phase_id,
                "region": "Central",
                "category": "Test"
            }
            
            created_substation = self.run_test(
                "Create Substation",
                "POST",
                "substations",
                200,
                data=substation_data
            )
            
            if created_substation:
                substation_id = created_substation.get('id')
                # Delete the test substation
                self.run_test(
                    "Delete Substation",
                    "DELETE",
                    f"substations/{substation_id}",
                    200
                )
                return substation_id
        
        return None

    def test_stages_activities(self):
        """Test stages and activities endpoints"""
        print("\n⚡ Testing Stages & Activities...")
        
        # Get stages
        stages = self.run_test("Get Stages", "GET", "stages", 200)
        
        # Get activities
        activities = self.run_test("Get Activities", "GET", "activities", 200)
        
        return stages, activities

    def test_progress(self):
        """Test progress endpoints"""
        print("\n📊 Testing Progress Management...")
        
        # Get progress
        progress = self.run_test("Get Progress", "GET", "progress", 200)
        return progress

    def test_dashboard(self):
        """Test dashboard analytics"""
        print("\n📈 Testing Dashboard Analytics...")
        
        analytics = self.run_test(
            "Get Dashboard Analytics",
            "GET",
            "dashboard/analytics",
            200,
            auth_required=False
        )
        return analytics

    def test_excel_export(self):
        """Test Excel export functionality"""
        print("\n📄 Testing Excel Export...")
        
        try:
            url = f"{self.api_url}/excel/export"
            headers = {}
            if self.token:
                headers['Authorization'] = f'Bearer {self.token}'
            
            response = requests.get(url, headers=headers, timeout=30)
            success = response.status_code == 200 and 'application/vnd.openxmlformats' in response.headers.get('content-type', '')
            
            details = f"Status: {response.status_code}, Content-Type: {response.headers.get('content-type', 'unknown')}"
            if success:
                details += f", Size: {len(response.content)} bytes"
            
            self.log_test("Excel Export", success, details)
            return success
            
        except Exception as e:
            self.log_test("Excel Export", False, f"Error: {str(e)}")
            return False

    def test_locking_mechanism(self):
        """Test substation locking mechanism"""
        print("\n🔒 Testing Locking Mechanism...")
        
        # Get first substation for testing
        substations = self.run_test("Get Substations for Lock Test", "GET", "substations", 200)
        
        if substations and len(substations) > 0:
            substation_id = substations[0]['id']
            
            # Test lock
            lock_result = self.run_test(
                "Lock Substation",
                "POST",
                f"lock/{substation_id}",
                200
            )
            
            if lock_result:
                # Test unlock
                self.run_test(
                    "Unlock Substation",
                    "DELETE",
                    f"lock/{substation_id}",
                    200
                )
                return True
        
        return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Project Tracking API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Test authentication first
        if not self.test_auth():
            print("❌ Authentication failed - stopping tests")
            return False
        
        # Test all endpoints
        phase_id = self.test_phases()
        self.test_substations(phase_id)
        self.test_stages_activities()
        self.test_progress()
        self.test_dashboard()
        self.test_excel_export()
        self.test_locking_mechanism()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ProjectTrackingAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'tests_run': tester.tests_run,
                'tests_passed': tester.tests_passed,
                'success_rate': (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())