@echo off
echo Starting SpotDJ...

:: Open Browser first
start http://localhost:8888

:: Start Server and Client concurrently
echo Starting Server and Client...
call npx concurrently -k -n "SERVER,CLIENT" -c "blue,green" "cd server && npm run dev" "cd client && npm run dev"
