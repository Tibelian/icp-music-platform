$ErrorActionPreference = 'Stop'

$outputDirectory = Join-Path $PSScriptRoot '..\frontend\public\audio'
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null

$sampleRate = 11025
$durationSeconds = 12
$songTones = @{
  'pequena-brujula-de-papel' = @(220, 277, 330, 392, 330, 277)
  'lluvia-dentro-del-vidrio' = @(196, 247, 294, 370, 294, 247)
  'mapa-de-los-musgos' = @(165, 220, 262, 330, 262, 220)
  'semilla-con-antenas' = @(247, 311, 370, 440, 370, 311)
  'costa-en-espiral' = @(185, 233, 277, 349, 277, 233)
  'dia-que-giro-arena' = @(207, 262, 311, 415, 311, 262)
}

foreach ($song in $songTones.GetEnumerator()) {
  $path = Join-Path $outputDirectory ($song.Key + '.wav')
  $stream = [System.IO.File]::Create($path)
  $writer = [System.IO.BinaryWriter]::new($stream)
  $sampleCount = $sampleRate * $durationSeconds
  $dataBytes = $sampleCount * 2
  $writer.Write([System.Text.Encoding]::ASCII.GetBytes('RIFF'))
  $writer.Write([int](36 + $dataBytes))
  $writer.Write([System.Text.Encoding]::ASCII.GetBytes('WAVE'))
  $writer.Write([System.Text.Encoding]::ASCII.GetBytes('fmt '))
  $writer.Write([int]16)
  $writer.Write([int16]1)
  $writer.Write([int16]1)
  $writer.Write([int]$sampleRate)
  $writer.Write([int]($sampleRate * 2))
  $writer.Write([int16]2)
  $writer.Write([int16]16)
  $writer.Write([System.Text.Encoding]::ASCII.GetBytes('data'))
  $writer.Write([int]$dataBytes)

  for ($sample = 0; $sample -lt $sampleCount; $sample++) {
    $time = $sample / $sampleRate
    $phraseIndex = [int][Math]::Floor($time / 2)
    $phraseTime = $time % 2
    $frequency = $song.Value[$phraseIndex % $song.Value.Count]
    $attack = [Math]::Min(1, $phraseTime / 0.08)
    $release = [Math]::Min(1, (2 - $phraseTime) / 0.16)
    $envelope = $attack * $release * (0.68 + 0.12 * [Math]::Sin($time * 0.7))
    $phase = 2 * [Math]::PI * $frequency * $time
    $wave = [Math]::Sin($phase) + 0.24 * [Math]::Sin($phase * 2.01) + 0.1 * [Math]::Sin($phase * 3.02)
    $value = [Math]::Max(-1, [Math]::Min(1, $wave * $envelope * 0.32))
    $writer.Write([int16][Math]::Round($value * 32767))
  }

  $writer.Dispose()
  $stream.Dispose()
  Write-Output "Generated $path"
}
