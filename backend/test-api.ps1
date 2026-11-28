$ErrorActionPreference = 'Stop'
$base = 'http://localhost:5000/api'
$script:passed = 0
function Assert-Test($condition, [string]$name) {
    if (-not $condition) { throw "FAIL: $name (unexpected response)" }
    $script:passed++
    Write-Host "PASS: $name" -ForegroundColor Green
}
function Call-Api([string]$method, [string]$route, $body = $null, $headers = @{}) {
    $params = @{ Uri = "$base$route"; Method = $method; Headers = $headers; TimeoutSec = 20; ErrorAction = 'Stop' }
    if ($null -ne $body) { $params.ContentType = 'application/json'; $params.Body = ConvertTo-Json -InputObject $body -Compress }
    $result = Invoke-RestMethod @params
    $result | ForEach-Object { $_ }
}
function Expect-Status([int]$expected, [scriptblock]$action, [string]$name) {
    $actual = 200
    try { & $action | Out-Null }
    catch {
        if (-not $_.Exception.Response) { throw }
        $actual = [int]$_.Exception.Response.StatusCode
    }
    Assert-Test ($actual -eq $expected) "$name (HTTP $expected)"
}
try {
    $health = Invoke-RestMethod -Uri 'http://localhost:5000/' -TimeoutSec 10
    if ($health.message -ne 'FinTrack Backend is Running') { throw 'Wrong server on port 5000' }
    $email = "student$([guid]::NewGuid().ToString('N').Substring(0,12))@example.com"
    $date = Get-Date -Format 'yyyy-MM-dd'
    $month = Get-Date -Format 'yyyy-MM'
    $credentials = @{ email = $email; password = 'Student@123' }
    $signup = Call-Api POST '/auth/signup' (@{ name = 'Demo Student'; email = $email; password = 'Student@123' })
    Assert-Test ($signup.token -and $signup.user.email -eq $email) 'Registration'
    $login = Call-Api POST '/auth/login' $credentials
    Assert-Test ($login.token -and $login.user.email -eq $email) 'Login'
    $headers = @{ Authorization = "Bearer $($login.token)" }
    $profile = Call-Api GET '/auth/me' $null $headers
    Assert-Test ($profile.email -eq $email -and -not $profile.passwordHash) 'User profile'
    $income = Call-Api POST '/finance/transactions' (@{ type='income'; amount=10000; category='Pocket Money'; description='Allowance'; date=$date }) $headers
    Assert-Test ($income._id -and $income.amount -eq 10000) 'Add income'
    $expense = Call-Api POST '/finance/transactions' (@{ type='expense'; amount=1500; category='Food'; description='College lunch'; date=$date }) $headers
    Assert-Test ($expense._id -and $expense.amount -eq 1500) 'Add expense'
    $transactions = @(Call-Api GET '/finance/transactions' $null $headers)
    Assert-Test ($transactions.Count -eq 2 -and $transactions._id -contains $income._id -and $transactions._id -contains $expense._id) 'Retrieve transactions'
    $updated = Call-Api PUT "/finance/transactions/$($expense._id)" (@{ type='expense'; amount=2000; category='Food'; description='Updated'; date=$date }) $headers
    Assert-Test ($updated.amount -eq 2000) 'Update transaction'
    $budget = Call-Api PUT "/finance/budget/$month" (@{ limit=5000 }) $headers
    Assert-Test ($budget.limit -eq 5000 -and $budget.month -eq $month) 'Set monthly budget'
    $budget = Call-Api GET "/finance/budget/$month" $null $headers
    Assert-Test ($budget.limit -eq 5000) 'Retrieve budget'
    $goal = Call-Api POST '/finance/goals' (@{ name='Buy a new phone'; target=30000; saved=5000 }) $headers
    Assert-Test ($goal._id -and $goal.saved -eq 5000) 'Create savings goal'
    $goals = @(Call-Api GET '/finance/goals' $null $headers)
    Assert-Test ($goals.Count -eq 1 -and $goals[0]._id -eq $goal._id) 'Retrieve savings goals'
    $updatedGoal = Call-Api PUT "/finance/goals/$($goal._id)" (@{ name='Buy a new phone'; target=30000; saved=8000 }) $headers
    Assert-Test ($updatedGoal.saved -eq 8000) 'Update savings goal'
    Call-Api DELETE "/finance/transactions/$($expense._id)" $null $headers | Out-Null
    $remaining = @(Call-Api GET '/finance/transactions' $null $headers)
    Assert-Test ($remaining.Count -eq 1 -and $remaining[0]._id -eq $income._id) 'Delete transaction'
    Call-Api DELETE "/finance/goals/$($goal._id)" $null $headers | Out-Null
    $remainingGoals = @(Call-Api GET '/finance/goals' $null $headers)
    Assert-Test ($remainingGoals.Count -eq 0) 'Delete savings goal'
    Expect-Status 401 { Call-Api GET '/finance/transactions' } 'Authentication security'
    Expect-Status 400 { Call-Api POST '/finance/transactions' (@{ type='expense'; amount=-50; category='Food'; date=$date }) $headers } 'Reject negative amount'
    Expect-Status 409 { Call-Api POST '/auth/signup' (@{ name='Duplicate'; email=$email; password='Student@123' }) } 'Reject duplicate email'
    Expect-Status 401 { Call-Api POST '/auth/login' (@{ email=$email; password='WrongPassword' }) } 'Reject wrong password'
    $otherEmail = "other$([guid]::NewGuid().ToString('N').Substring(0,12))@example.com"
    $other = Call-Api POST '/auth/signup' (@{ name='Second Student'; email=$otherEmail; password='Student@123' })
    $otherHeaders = @{ Authorization = "Bearer $($other.token)" }
    Expect-Status 404 { Call-Api DELETE "/finance/transactions/$($income._id)" $null $otherHeaders } 'Reject cross-account deletion'
    $otherRecords = @(Call-Api GET '/finance/transactions' $null $otherHeaders)
    Assert-Test ($otherRecords.Count -eq 0) 'Keep user records separate'
    Write-Host "`nALL $script:passed API TESTS PASSED" -ForegroundColor Green
    Write-Host "Local demo login: $email / Student@123"
} catch {
    Write-Host "`nTEST STOPPED after $script:passed passed: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) { Write-Host $_.ErrorDetails.Message }
    exit 1
}
