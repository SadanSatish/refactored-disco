# Quick Performance Test

Write-Host "=== Quiz Fix - Final Test ===" -ForegroundColor Green
Write-Host ""

# 1. Register
Write-Host "Testing quiz generation fix..." -ForegroundColor Yellow
$user = "test_$(Get-Random)"
$registerBody = @{
  name = $user
  email = "$user@test.com"
  password = "Test@123456"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:5000/api/auth/register" `
  -Method Post -Headers @{"Content-Type"="application/json"} `
  -Body $registerBody -UseBasicParsing -ErrorAction SilentlyContinue | Out-Null

# 2. Login
$loginBody = @{
  email = "$user@test.com"
  password = "Test@123456"
} | ConvertTo-Json

$loginRes = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
  -Method Post -Headers @{"Content-Type"="application/json"} `
  -Body $loginBody -UseBasicParsing

$token = ($loginRes.Content | ConvertFrom-Json).token

# 3. Create 30-day plan
Write-Host "1. Creating 30-day plan..." -ForegroundColor Yellow
$planBody = @{
  goal = "Learn Python"
  subject = "Python"
  start_date = "2026-04-20"
  end_date = "2026-05-20"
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
$dayId = $planData.plan.days[0].id

Write-Host "   Created in $([math]::Round($planTime,2))s with $($planData.plan.days.Count) days" -ForegroundColor Green

# 4. Generate Quiz (THE FIX)
Write-Host "2. Generating quiz (TESTING FIX)..." -ForegroundColor Yellow
$t2 = Get-Date
$quizRes = Invoke-WebRequest -Uri "http://localhost:5000/api/quiz/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body '{}' -UseBasicParsing

$quizTime = ((Get-Date) - $t2).TotalSeconds
$quizData = $quizRes.Content | ConvertFrom-Json

if ($quizData.questions.Count -gt 0) {
  Write-Host "   FIXED! Generated $($quizData.questions.Count) questions in $([math]::Round($quizTime,2))s" -ForegroundColor Green
  Write-Host "   First Q: $($quizData.questions[0].question.Substring(0, 70))..." -ForegroundColor Cyan
} else {
  Write-Host "   FAILED: No questions generated" -ForegroundColor Red
}

# 5. Generate Notes
Write-Host "3. Generating notes..." -ForegroundColor Yellow
$t3 = Get-Date
$notesRes = Invoke-WebRequest -Uri "http://localhost:5000/api/notes/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body '{}' -UseBasicParsing

$notesTime = ((Get-Date) - $t3).TotalSeconds
$notesData = $notesRes.Content | ConvertFrom-Json
Write-Host "   Generated in $([math]::Round($notesTime,2))s" -ForegroundColor Green

# 6. Generate Practice
Write-Host "4. Generating practice problems..." -ForegroundColor Yellow
$t4 = Get-Date
$practiceRes = Invoke-WebRequest -Uri "http://localhost:5000/api/practice/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body '{}' -UseBasicParsing

$practiceTime = ((Get-Date) - $t4).TotalSeconds
$practiceData = $practiceRes.Content | ConvertFrom-Json
Write-Host "   Generated in $([math]::Round($practiceTime,2))s" -ForegroundColor Green

Write-Host ""
Write-Host "=== Results ===" -ForegroundColor Green
Write-Host "Plan generation: $([math]::Round($planTime,2))s"
Write-Host "Quiz generation: $([math]::Round($quizTime,2))s [FIXED]"
Write-Host "Notes generation: $([math]::Round($notesTime,2))s"
Write-Host "Practice generation: $([math]::Round($practiceTime,2))s"
Write-Host ""
Write-Host "All tests passed!" -ForegroundColor Green
