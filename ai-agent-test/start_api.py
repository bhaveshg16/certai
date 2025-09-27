#!/usr/bin/env python3
"""
Startup script for the Security Analyzer API
"""

import subprocess
import sys
import os

def check_dependencies():
    """Check if required dependencies are installed"""
    try:
        import fastapi
        import uvicorn
        import pydantic
        print("✅ All dependencies are installed")
        return True
    except ImportError as e:
        print(f"❌ Missing dependency: {e}")
        print("📦 Please install dependencies:")
        print("   pip install fastapi uvicorn pydantic")
        return False

def start_server():
    """Start the FastAPI server"""
    print("🚀 Starting Security Analyzer API...")
    print("📡 Server will be available at: http://localhost:8000")
    print("📚 API documentation: http://localhost:8000/docs")
    print("🔍 Health check: http://localhost:8000/health")
    print("\n" + "="*50)
    
    try:
        # Start the server
        subprocess.run([
            sys.executable, "-m", "uvicorn", 
            "api:app", 
            "--host", "0.0.0.0", 
            "--port", "8000", 
            "--reload"
        ])
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
    except Exception as e:
        print(f"❌ Error starting server: {e}")

def main():
    """Main startup function"""
    print("🛡️ Security Analyzer API Startup")
    print("=" * 40)
    
    # Check if we're in the right directory
    if not os.path.exists("api.py"):
        print("❌ api.py not found. Please run this script from the project directory.")
        return
    
    if not os.path.exists("agent.py"):
        print("❌ agent.py not found. Please run this script from the project directory.")
        return
    
    # Check dependencies
    if not check_dependencies():
        return
    
    # Start the server
    start_server()

if __name__ == "__main__":
    main()
