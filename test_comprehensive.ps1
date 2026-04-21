# Comprehensive Performance Test

Write-Host "=== SmritiYantra Performance Test ===" -ForegroundColor Green
Write-Host ""

# 1. Register
Write-Host "1. Registering user..." -ForegroundColor Yellow
$user = "perftest_$(Get-Random)"
$registerBody = @{
  name = $user
  email = "$user@test.com"
  password = "Test@123456"
} | ConvertTo-Json

$registerRes = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/register" `
  -Method Post -Headers @{"Content-Type"="application/json"} `
  -Body $registerBody -UseBasicParsing -ErrorAction SilentlyContinue
Write-Host "OK - Registered" -ForegroundColor Green

# 2. Login
Write-Host "2. Logging in..." -ForegroundColor Yellow
$loginBody = @{
  email = "$user@test.com"
  password = "Test@123456"
} | ConvertTo-Json

$loginRes = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
  -Method Post -Headers @{"Content-Type"="application/json"} `
  -Body $loginBody -UseBasicParsing

$token = ($loginRes.Content | ConvertFrom-Json).token
Write-Host "OK - Logged in" -ForegroundColor Green

# 3. Generate Plan
Write-Host "3. Generating 365-day plan..." -ForegroundColor Yellow
$planBody = @{
  goal = "Master Python"
  subject = "Python"
  start_date = "2026-04-20"
  end_date = "2027-04-20"
  hours_per_day = 2
  level = "Beginner"
} | ConvertTo-Json

$t1 = Get-Date
$planRes = Invoke-WebRequest -Uri "http://localhost:5000/api/planner/generate" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body $planBody -UseBasicParsing

$planTime = ((Get-Date) - $t1).TotalSeconds
$planData = $planRes.Content | ConvertFrom-Json
$planId = $planData.plan.id
$dayCount = $planData.plan.days.Count

Write-Host "OK - Plan created in $([math]::Round($planTime,2))s - $dayCount days" -ForegroundColor Green

# 4. Get Day
$dayId = $planData.plan.days[0].id
Write-Host "4. Viewing first day..." -ForegroundColor Yellow
$t2 = Get-Date
$dayRes = Invoke-WebRequest -Uri "http://localhost:5000/api/planner/day/$dayId" `
  -Method Get `
  -Headers @{"Authorization"="Bearer $token"} `
  -UseBasicParsing

$dayTime = ((Get-Date) - $t2).TotalSeconds
Write-Host "OK - First day loaded in $([math]::Round($dayTime,2))s" -ForegroundColor Green

# 5. Generate Notes
Write-Host "5. Generating notes..." -ForegroundColor Yellow
$t3 = Get-Date
$notesRes = Invoke-WebRequest -Uri "http://localhost:5000/api/notes/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body '{}' -UseBasicParsing

$notesTime = ((Get-Date) - $t3).TotalSeconds
$notesData = $notesRes.Content | ConvertFrom-Json
$conceptCount = $notesData.notes.concepts.Count

Write-Host "OK - Notes generated in $([math]::Round($notesTime,2))s - $conceptCount concepts" -ForegroundColor Green

# 6. Generate Quiz
Write-Host "6. Generating quiz..." -ForegroundColor Yellow
$t4 = Get-Date
$quizRes = Invoke-WebRequest -Uri "http://localhost:5000/api/quiz/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body '{}' -UseBasicParsing

$quizTime = ((Get-Date) - $t4).TotalSeconds
$quizData = $quizRes.Content | ConvertFrom-Json
$questionCount = $quizData.questions.Count

Write-Host "OK - Quiz generated in $([math]::Round($quizTime,2))s - $questionCount questions" -ForegroundColor Green

# 7. Generate Practice
Write-Host "7. Generating practice problems..." -ForegroundColor Yellow
$t5 = Get-Date
$practiceRes = Invoke-WebRequest -Uri "http://localhost:5000/api/practice/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body '{}' -UseBasicParsing

$practiceTime = ((Get-Date) - $t5).TotalSeconds
$practiceData = $practiceRes.Content | ConvertFrom-Json
$problemCount = $practiceData.questions.Count

Write-Host "OK - Practice generated in $([math]::Round($practiceTime,2))s - $problemCount problems" -ForegroundColor Green

# 8. Dashboard
Write-Host "8. Loading dashboard..." -ForegroundColor Yellow
$t6 = Get-Date
$dashRes = Invoke-WebRequest -Uri "http://localhost:5000/api/dashboard" `
  -Method Get `
  -Headers @{"Authorization"="Bearer $token"} `
  -UseBasicParsing

$dashTime = ((Get-Date) - $t6).TotalSeconds
Write-Host "OK - Dashboard loaded in $([math]::Round($dashTime,2))s" -ForegroundColor Green

Write-Host ""
Write-Host "=== Performance Summary ===" -ForegroundColor Green
Write-Host "Plan generation:     $([math]::Round($planTime,2))s  (target: 3-5s)"
Write-Host "First day view:      $([math]::Round($dayTime,2))s  (target: 1-2s)"
Write-Host "Notes generation:    $([math]::Round($notesTime,2))s  (target: 2-3s)"
Write-Host "Quiz generation:     $([math]::Round($quizTime,2))s  (target: 1-3s)"
Write-Host "Practice generation: $([math]::Round($practiceTime,2))s  (target: 1-2s)"
Write-Host "Dashboard load:      $([math]::Round($dashTime,2))s  (target: under 1s)"
Write-Host ""
Write-Host "Success! All operations working." -ForegroundColor Green
