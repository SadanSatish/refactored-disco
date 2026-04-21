# Test Quiz Generation

# 1. Register user
$registerBody = @{
  name = "TestUser"
  email = "test@example.com"
  password = "Test@123456"
} | ConvertTo-Json

Write-Host "Registering user..."
$registerRes = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/register" `
  -Method Post -Headers @{"Content-Type"="application/json"} `
  -Body $registerBody -ErrorAction SilentlyContinue
Write-Host "Register response: $($registerRes.StatusCode)"

# 2. Login
Write-Host "Logging in..."
$loginBody = @{
  email = "test@example.com"
  password = "Test@123456"
} | ConvertTo-Json

$loginRes = Invoke-WebRequest -Uri "http://localhost:5000/api/auth/login" `
  -Method Post -Headers @{"Content-Type"="application/json"} `
  -Body $loginBody

$token = ($loginRes.Content | ConvertFrom-Json).token
Write-Host "Login successful, token: $($token.Substring(0, 20))..."

# 3. Create plan
Write-Host "Creating plan..."
$planBody = @{
  goal = "Learn Python"
  subject = "Python"
  start_date = "2026-04-20"
  end_date = "2026-04-22"
  hours_per_day = 2
  level = "Beginner"
} | ConvertTo-Json

$planRes = Invoke-WebRequest -Uri "http://localhost:5000/api/planner/generate" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -Body $planBody

$planData = $planRes.Content | ConvertFrom-Json
$planId = $planData.plan.id
$dayId = $planData.plan.days[0].id
Write-Host "Plan created: $planId, Day 1 ID: $dayId"

# 4. Test quiz generation
Write-Host "`nTesting Quiz Generation..."
$startTime = Get-Date
$quizRes = Invoke-WebRequest -Uri "http://localhost:5000/api/quiz/generate/$dayId" `
  -Method Post `
  -Headers @{"Authorization"="Bearer $token"; "Content-Type"="application/json"} `
  -ErrorAction SilentlyContinue

$elapsed = ((Get-Date) - $startTime).TotalSeconds
$quizData = $quizRes.Content | ConvertFrom-Json

Write-Host "Status: $($quizRes.StatusCode)"
Write-Host "Time taken: $($elapsed)s"
Write-Host "Questions generated: $($quizData.questions.Count)"
if ($quizData.questions.Count -gt 0) {
  Write-Host "First question: $($quizData.questions[0].question.Substring(0, 80))..."
  Write-Host "Question type: $($quizData.questions[0].question_type)"
}
