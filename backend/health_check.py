#!/usr/bin/env python3
"""
Docker health check script for the music app.
"""
import sys
import os
import requests
import time

# Add the app directory to Python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.logger import get_logger

logger = get_logger("health_check")


def check_api_health():
    """Check if the API is responding."""
    try:
        response = requests.get("http://localhost:8000/audio/health", timeout=10)
        if response.status_code == 200:
            data = response.json()
            return data.get("status") == "healthy"
        return False
    except Exception as e:
        logger.error(f"API health check failed: {e}")
        return False


def main():
    """Run all health checks."""
    print("🏥 Music App Health Check")
    print("=" * 40)
    
    checks = [
        ("🌐 API Server", check_api_health),
    ]
    
    all_healthy = True
    
    for name, check_func in checks:
        try:
            result = check_func()
            status = "✅ HEALTHY" if result else "❌ UNHEALTHY"
            print(f"{name:<20} {status}")
            
            if not result:
                all_healthy = False
        except Exception as e:
            print(f"{name:<20} ❌ ERROR: {e}")
            all_healthy = False
    
    print("=" * 40)
    
    if all_healthy:
        print("🎉 All systems healthy!")
        sys.exit(0)
    else:
        print("⚠️  Some systems are unhealthy!")
        sys.exit(1)


if __name__ == "__main__":
    main()
