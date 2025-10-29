@echo off
echo ========================================
echo EHR AUDIT FRAMEWORK - LIVE DEMONSTRATION
echo ========================================
echo.

echo 1. STARTING SYSTEM HEALTH CHECK...
echo.
powershell -Command "Write-Host 'Backend Health:' -ForegroundColor Yellow; try { $health = Invoke-WebRequest -Uri 'http://localhost:3000/health' -UseBasicParsing; $data = $health.Content | ConvertFrom-Json; Write-Host '✅ Status: ' -NoNewline -ForegroundColor Green; Write-Host $data.status; Write-Host '✅ Version: ' -NoNewline -ForegroundColor Green; Write-Host $data.version } catch { Write-Host '❌ Backend not responding' -ForegroundColor Red }"

echo.
echo 2. TESTING AUTHENTICATION...
echo.
powershell -Command "$loginData = @{ username = 'admin'; password = 'secret123' } | ConvertTo-Json; try { $response = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/login' -Method POST -Body $loginData -ContentType 'application/json' -UseBasicParsing; $result = $response.Content | ConvertFrom-Json; Write-Host '✅ Login Successful!' -ForegroundColor Green; Write-Host '✅ User: ' -NoNewline -ForegroundColor Green; Write-Host $result.user.name; Write-Host '✅ Role: ' -NoNewline -ForegroundColor Green; Write-Host $result.user.role; $global:token = $result.token } catch { Write-Host '❌ Authentication failed' -ForegroundColor Red }"

echo.
echo 3. TESTING EHR ACCESS...
echo.
powershell -Command "$loginData = @{ username = 'admin'; password = 'secret123' } | ConvertTo-Json; $loginResponse = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/login' -Method POST -Body $loginData -ContentType 'application/json' -UseBasicParsing; $token = ($loginResponse.Content | ConvertFrom-Json).token; $headers = @{ Authorization = 'Bearer ' + $token }; try { $search = Invoke-WebRequest -Uri 'http://localhost:3000/api/ehr/patients/search?q=test' -Headers $headers -UseBasicParsing; Write-Host '✅ EHR Search: Accessible' -ForegroundColor Green } catch { Write-Host '❌ EHR Access failed' -ForegroundColor Red }"

echo.
echo 4. TESTING AUDIT LOGGING...
echo.
powershell -Command "$loginData = @{ username = 'admin'; password = 'secret123' } | ConvertTo-Json; $loginResponse = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/login' -Method POST -Body $loginData -ContentType 'application/json' -UseBasicParsing; $token = ($loginResponse.Content | ConvertFrom-Json).token; $headers = @{ Authorization = 'Bearer ' + $token }; $auditData = @{ userId = '1'; patientId = 'P123'; action = 'VIEW'; resource = 'EHR'; ipAddress = '127.0.0.1'; userAgent = 'Demo'; sessionId = 'demo123'; ehrSystem = 'Demo'; department = 'IT' } | ConvertTo-Json; try { $audit = Invoke-WebRequest -Uri 'http://localhost:3000/api/audit/log' -Method POST -Headers $headers -Body $auditData -ContentType 'application/json' -UseBasicParsing; Write-Host '✅ Audit Logging: Working' -ForegroundColor Green } catch { Write-Host '❌ Audit Logging failed' -ForegroundColor Red }"

echo.
echo 5. TESTING BLOCKCHAIN INTEGRATION...
echo.
powershell -Command "$loginData = @{ username = 'admin'; password = 'secret123' } | ConvertTo-Json; $loginResponse = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/login' -Method POST -Body $loginData -ContentType 'application/json' -UseBasicParsing; $token = ($loginResponse.Content | ConvertFrom-Json).token; $headers = @{ Authorization = 'Bearer ' + $token }; try { $blockchain = Invoke-WebRequest -Uri 'http://localhost:3000/api/blockchain/status' -Headers $headers -UseBasicParsing; Write-Host '✅ Blockchain: Connected' -ForegroundColor Green } catch { Write-Host '❌ Blockchain failed' -ForegroundColor Red }"

echo.
echo 6. TESTING AI ENGINE...
echo.
powershell -Command "$loginData = @{ username = 'admin'; password = 'secret123' } | ConvertTo-Json; $loginResponse = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/login' -Method POST -Body $loginData -ContentType 'application/json' -UseBasicParsing; $token = ($loginResponse.Content | ConvertFrom-Json).token; $headers = @{ Authorization = 'Bearer ' + $token }; try { $ai = Invoke-WebRequest -Uri 'http://localhost:3000/api/ai/model-status' -Headers $headers -UseBasicParsing; Write-Host '✅ AI Engine: Responding' -ForegroundColor Green } catch { Write-Host '❌ AI Engine failed' -ForegroundColor Red }"

echo.
echo 7. FRONTEND ACCESSIBILITY...
echo.
powershell -Command "try { $frontend = Invoke-WebRequest -Uri 'http://localhost:3001' -UseBasicParsing -TimeoutSec 3; Write-Host '✅ Frontend: Accessible at http://localhost:3001' -ForegroundColor Green } catch { Write-Host '❌ Frontend not accessible' -ForegroundColor Red }"

echo.
echo ========================================
echo DEMONSTRATION COMPLETE!
echo ========================================
echo.
echo 🌐 Access the system at: http://localhost:3001
echo 🔐 Login with: admin / secret123
echo 📊 API Documentation: http://localhost:3000/health
echo.
echo Press any key to continue...
pause >nul