#!/bin/bash

# Cherokee Study Agent - Startup Script
# This script starts a simple HTTP server to run the application

echo "=========================================="
echo "  Cherokee Study Agent"
echo "  Starting development server..."
echo "=========================================="
echo ""

# Check if Python 3 is available
if command -v python3 &> /dev/null; then
    PORT=5500
    echo "Starting server on http://localhost:$PORT"
    echo ""
    echo "Press Ctrl+C to stop the server"
    echo ""

    # Start Python HTTP server
    python3 -m http.server $PORT

elif command -v python &> /dev/null; then
    PORT=5500
    echo "Starting server on http://localhost:$PORT"
    echo ""
    echo "Press Ctrl+C to stop the server"
    echo ""

    # Try Python 2 fallback
    python -m SimpleHTTPServer $PORT

else
    echo "Error: Python is not installed."
    echo "Please install Python 3 to run this server."
    echo ""
    echo "Alternatively, you can:"
    echo "  - Use 'npx http-server' if you have Node.js installed"
    echo "  - Open index.html directly in your browser"
    exit 1
fi
