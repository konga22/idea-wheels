# 12주차 실습: 배포 중 Pod가 바뀌는 순간과 health가 끊기지 않았는지 자동으로 기록한다.
# 사용 예 (PowerShell):
#   .\watch-rollout.ps1                              # 교수님 예제 team namespace, Spring
#   .\watch-rollout.ps1 -Namespace team1 -App idea-wheels -Service idea-wheels -HealthMode endpoints   # 우리 팀
#   (학생 권한은 team1 Service 의 health 주소를 열 수 없다. 대신 Service 의 연결 대상(endpoints) 중
#    Ready 인 수를 본다. 이 수가 한 번도 0 이 되지 않았으면 서비스가 끊기지 않은 것이다)
# 끝낼 때는 Ctrl+C. 기록은 같은 폴더의 rollout-<namespace>-<시각>.md 에 남는다.
param(
  [string]$Context = 'classroom-team1',
  [string]$Namespace = 'team',
  [string]$App = 'spring',          # Pod 라벨 app=<App>
  [string]$Service = 'spring',      # health 를 부를 Service 이름
  [int]$ProxyPort = 8011,           # 이 PC는 8001 을 Docker Desktop 이 쓰고 있어서 8011
  [int]$IntervalSeconds = 1,
  [ValidateSet('proxy', 'endpoints')]
  [string]$HealthMode = 'proxy'     # proxy: /common/health 를 부름, endpoints: Service 의 Ready 연결 대상 수를 봄
)

$ErrorActionPreference = 'Stop'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$log = Join-Path $PSScriptRoot "rollout-$Namespace-$stamp.md"
$healthUrl = "http://127.0.0.1:$ProxyPort/api/v1/namespaces/$Namespace/services/${Service}:http/proxy/common/health"

function Write-Log([string]$line) {
  $text = '{0}  {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $line
  Write-Host $text
  Add-Content -Path $log -Value "- $text" -Encoding utf8
}

# kubectl proxy 가 없으면 띄운다 (끝날 때 같이 끈다)
$proxy = $null
if ($HealthMode -eq 'proxy' -and -not (Get-NetTCPConnection -State Listen -LocalPort $ProxyPort -ErrorAction SilentlyContinue)) {
  $proxy = Start-Process kubectl -ArgumentList '--context', $Context, 'proxy', "--port=$ProxyPort" -WindowStyle Hidden -PassThru
  Start-Sleep -Seconds 3
  if ($proxy.HasExited) { throw "kubectl proxy 를 $ProxyPort 포트로 띄우지 못했어요. 다른 포트를 -ProxyPort 로 주세요." }
}

Set-Content -Path $log -Encoding utf8 -Value @"
# 배포 관찰 기록 ($Namespace / $App)

- 시작: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
- health 확인 방식: $HealthMode $(if ($HealthMode -eq 'proxy') { "($healthUrl)" } else { "(Service $Service 의 Ready 연결 대상 수)" })
- Pod 상태가 바뀔 때와 health 결과가 바뀔 때만 한 줄씩 적는다.

"@

$previous = @{}
$lastHealth = ''
$healthFails = 0
try {
  Write-Log "관찰 시작. 끝내려면 Ctrl+C"
  while ($true) {
    # Pod 상태: 이름 → 'Ready 1/1 Running' / 'Terminating' 등
    $current = @{}
    try {
      $json = kubectl --context $Context get pods -n $Namespace -l "app=$App" -o json 2>$null | ConvertFrom-Json
      foreach ($pod in $json.items) {
        $ready = @($pod.status.containerStatuses | Where-Object { $_.ready }).Count
        $total = @($pod.spec.containers).Count
        $state = if ($pod.metadata.deletionTimestamp) { 'Terminating' } else { $pod.status.phase }
        $current[$pod.metadata.name] = "Ready $ready/$total $state"
      }
    } catch { }

    foreach ($name in $current.Keys) {
      if (-not $previous.ContainsKey($name)) { Write-Log "새 Pod 생김: $name ($($current[$name]))" }
      elseif ($previous[$name] -ne $current[$name]) { Write-Log "상태 바뀜: $name  $($previous[$name]) → $($current[$name])" }
    }
    foreach ($name in $previous.Keys) {
      if (-not $current.ContainsKey($name)) { Write-Log "Pod 사라짐: $name" }
    }
    if ($current.Count -ne $previous.Count -and $previous.Count -gt 0) { Write-Log "지금 $App Pod 수: $($current.Count)" }
    $previous = $current

    # health: 결과가 바뀔 때만 기록하고, 실패는 횟수를 센다
    if ($HealthMode -eq 'proxy') {
      try {
        $r = Invoke-RestMethod $healthUrl -TimeoutSec 3
        $health = "health status=$($r.status) database=$($r.database)"
      } catch {
        $health = "health 응답 실패: $($_.Exception.Message)"
        $healthFails++
      }
    } else {
      try {
        $slices = kubectl --context $Context get endpointslices -n $Namespace -l "kubernetes.io/service-name=$Service" -o json 2>$null | ConvertFrom-Json
        $readyPods = @($slices.items | ForEach-Object { $_.endpoints } | Where-Object { $_.conditions.ready } | ForEach-Object { $_.targetRef.name }) | Sort-Object
        $health = "Service 연결 대상 Ready $($readyPods.Count)개: $($readyPods -join ', ')"
        if ($readyPods.Count -eq 0) { $healthFails++; $health += '  ← 요청 받을 Pod 없음(끊김)' }
      } catch {
        $health = "연결 대상 조회 실패: $($_.Exception.Message)"
      }
    }
    if ($health -ne $lastHealth) { Write-Log $health; $lastHealth = $health }

    Start-Sleep -Seconds $IntervalSeconds
  }
} finally {
  Add-Content -Path $log -Encoding utf8 -Value "`n- 끝: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), health 실패 횟수: $healthFails"
  if ($proxy -and -not $proxy.HasExited) { Stop-Process -Id $proxy.Id }
  Write-Host "기록 파일: $log"
}
